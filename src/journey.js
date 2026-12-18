import { coverPoint, drawMemories } from './travel.js'
import { clamp, mix, smooth } from './pose.js'
import { chime, whoosh } from './sound.js'

const tau = Math.PI * 2
const compact = matchMedia('(max-aspect-ratio:9/10), (max-width:740px) and (orientation:portrait)')

// A repeatable field keeps the same star in the same place when scrolling back.
const seed = (i) => Math.abs(Math.sin(i * 231.412 + 23.1) * 383.47) % 1
function circle(ctx, x, y, r, color) {
  ctx.beginPath()
  ctx.arc(x, y, Math.max(0.0001, r), 0, tau)
  ctx.fillStyle = color
  ctx.fill()
}
function shine(ctx, x, y, r, color) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(r, r * 1.2)
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(0, -1)
  for (let i = 0; i < 4; i++) {
    ctx.quadraticCurveTo(0.09, -0.09, 1, 0)
    ctx.rotate(Math.PI / 2)
  }
  ctx.fill()
  ctx.restore()
}
function glow(ctx, x, y, r, color) {
  const grad = ctx.createRadialGradient(x, y, 0, x, y, r)
  grad.addColorStop(0, color)
  grad.addColorStop(1, color.slice(0, 7) + '00')
  ctx.fillStyle = grad
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r)
}
function skyDesk(ctx, x, y, s, t, alpha) {
  if (alpha <= 0) return
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(s, s)
  ctx.globalAlpha = alpha
  for (const [i, [cx, cy, r, color]] of [
    [-0.33, -0.28, 0.028, '#fff'],
    [-0.288, -0.31, 0.011, '#ff581d'],
    [0.304, -0.238, 0.034, '#fff'],
    [0.359, -0.29, 0.011, '#fff'],
    [-0.423, 0.02, 0.012, '#fff'],
    [0.393, 0.14, 0.019, '#fff'],
    [-0.3, 0.31, 0.017, '#fff'],
  ].entries()) {
    shine(ctx, cx, cy + 0.008 * Math.cos(t + i), r * (1 + 0.16 * Math.sin(2 * t + i)), color)
  }
  // An elliptical dust trail threads through the diorama.
  ctx.rotate(-0.38)
  ctx.lineWidth = 0.00165
  ctx.strokeStyle = '#ffffff90'
  ctx.beginPath()
  ctx.ellipse(0, -0.01, 0.497, 0.194, 0, 2.17, 5.89)
  ctx.stroke()
  for (let i = 0; i < 25; i++) {
    const a = i * 2.4 + t * 0.067
    const u = 0.5 * Math.cos(a),
      v = 0.19 * Math.sin(a)
    circle(ctx, u, v - 0.01, 0.002 + 0.004 * seed(i), i % 4 ? '#fff' : '#7059da')
  }
  ctx.restore()
}
function thread(ctx, x, y, s, t, a) {
  if (a <= 0) return
  ctx.save()
  ctx.translate(x, y)
  ctx.globalAlpha = a
  glow(ctx, 0, 0, s * 0.71, '#fff7b3e8')
  ctx.rotate(-0.28 + t * 0.012)
  // A moving wave of points curves away from the disk in perspective.
  const colors = ['#278b87', '#fafed1', '#ff7142', '#298b98', '#327e76']
  for (let row = 0; row < 27; row++) {
    const v = row / 26
    const depth = 1.0 + v * 0.67
    for (let i = 0; i < 128; i++) {
      const u = i / 127
      const theta = u * 1.53 * Math.PI - 0.22 + t * 0.13
      const radius = s * (0.414 + 0.248 * v + 0.052 * Math.sin(theta * 4 + t + v * 2))
      const px = Math.cos(theta) * radius
      const py = radius * (Math.sin(theta) * 0.437 + 0.26 * Math.sin(theta * 2 + v * 2 + t * 0.51))
      ctx.globalAlpha =
        a * (0.12 + 0.72 * (1 - v)) * (0.6 + 0.4 * Math.cos(5 * theta + v * 5)) * Math.sin(u * Math.PI)
      ctx.fillStyle = colors[Math.floor(row / 6)]
      const size = Math.max(0.85, (s * 0.0029) / depth)
      ctx.fillRect(px, py, size, size)
    }
  }
  ctx.restore()
}
function circuit(ctx, x, y, s, t, a) {
  if (a <= 0) return
  ctx.save()
  ctx.globalAlpha = a
  glow(ctx, x, y, s * 0.76, '#815bffb0')
  ctx.translate(x, y)
  ctx.rotate(-0.27)
  ctx.lineWidth = Math.max(1, s * 0.00136)
  for (let side = 0; side < 4; side++) {
    ctx.rotate(Math.PI / 2)
    for (let i = -6; i <= 6; i++) {
      const lane = i * s * 0.023
      const end = s * (0.39 + seed(i + side * 9) * 0.43)
      const bend = s * (0.205 + 0.017 * Math.abs(i))
      const offset = s * (0.18 + 0.08 * seed(i + side))
      const path = new Path2D()
      path.moveTo(s * 0.035, lane)
      path.lineTo(bend, lane)
      path.lineTo(bend + offset, lane + Math.sign(i) * offset)
      path.lineTo(end + offset, lane + Math.sign(i) * offset)
      ctx.strokeStyle = '#a494ff37'
      ctx.stroke(path)
      circle(ctx, end + offset, lane + Math.sign(i) * offset, s * 0.004, '#d5cfff63')
      ctx.setLineDash([s * 0.023, s * 1.3])
      ctx.lineDashOffset = -s * ((t * 0.24 + seed(i * 3 + side)) % 1.323)
      ctx.strokeStyle = i % 3 ? '#b2b5ffbb' : '#ff946a'
      ctx.stroke(path)
      ctx.setLineDash([])
    }
  }
  ctx.restore()
}

function throughScreen(ctx, w, h, p, distance, warp, fade) {
  const star = '#ffedc4'
  if (warp >= coverPoint) {
    ctx.save()
    ctx.fillStyle = star
    ctx.globalAlpha = (1 - clamp((warp - coverPoint) / (1 - coverPoint))) ** 1.35 * (1 - fade)
    ctx.fillRect(0, 0, w, h)
    ctx.restore()
    return
  }
  const rush = warp / coverPoint
  const delta = p - 0.485
  const cover = distance == null ? 1 - smooth((Math.abs(delta) - 0.075) / 0.155) : 1 - fade
  if (cover <= 0) return
  ctx.save()
  ctx.globalAlpha = cover
  ctx.fillStyle = '#1c103e'
  ctx.fillRect(0, 0, w, h)
  const R = Math.hypot(w, h) * 0.5
  const x = w / 2,
    y = h / 2
  glow(ctx, x, y, R * 0.78, '#6939fbe0')
  glow(ctx, x, y, R * 0.31, '#c451a378')
  ctx.translate(x, y)
  const d = distance ?? (p < 0.485 ? -0.65 + (p - 0.485) * 6 : 4.9 + (p - 0.485) * 6)
  const unit = Math.min(w, h)
  const phase = (d + 12) * 0.92 + 2.6 * rush ** 2
  // Repeating CRT outlines with a shared vanishing point.
  glow(ctx, 0, 0, unit * 0.18, '#ff9e75ad')
  glow(ctx, 0, 0, unit * 0.047, '#fff6cecc')
  for (let j = 18; j >= 0; j--) {
    const z = (j + 1 - (phase % 1)) * 0.365 + 0.175
    const k = 1 / z
    const dx = w * 0.415 * k,
      dy = h * 0.412 * k
    ctx.save()
    ctx.rotate(0.105 * Math.sin(d * 1.85 + z))
    ctx.globalAlpha *= Math.min(1, 0.23 + 0.73 * k)
    ctx.beginPath()
    ctx.roundRect(-dx, -dy, 2 * dx, 2 * dy, Math.min(dx, dy) * 0.56)
    ctx.lineWidth = 0.65 + 1.83 * k
    ctx.strokeStyle = (j - Math.floor(phase)) % 4 === 0 ? '#ffa85aba' : '#ccbfff6a'
    ctx.stroke()
    ctx.setLineDash([1, 9])
    ctx.lineWidth = Math.max(1, 3.8 * k)
    ctx.strokeStyle = '#daccff64'
    ctx.stroke()
    ctx.restore()
  }
  ctx.save()
  for (let i = 0; i < 208; i++) {
    const a = seed(i) * tau
    const ratio = ((seed(i + 980) + phase * 0.26) % 1) ** 2
    const r = ratio + 0.022,
      trail = ratio * (0.033 + seed(i + 230) * 0.12 + 0.92 * rush ** 2)
    if (i % 13 === 0)
      shine(
        ctx,
        Math.cos(a) * r * w,
        Math.sin(a) * r * h,
        unit * (0.004 + 0.021 * ratio),
        i % 2 ? '#ffce59' : '#b6ffef',
      )
    ctx.beginPath()
    ctx.moveTo(Math.cos(a) * r * w, Math.sin(a) * r * h)
    ctx.lineTo(Math.cos(a) * (r + trail) * w, Math.sin(a) * (r + trail) * h)
    ctx.lineWidth = 0.6 + 2 * ratio
    ctx.strokeStyle = ['#ffb557', '#ffffffbf', '#af99ff8c', '#c1c3ff88'][i % 4]
    ctx.stroke()
  }
  ctx.restore()
  drawMemories(ctx, w, h, d)
  // The horizon light itself becomes the matte for the next scene.
  const radius = unit * (0.018 + 0.13 * rush ** 2) + 3.05 * R * rush ** 6
  if (rush) glow(ctx, 0, 0, unit * (0.09 + rush * 0.64), '#ffbe7799')
  shine(ctx, 0, 0, radius, star)
  ctx.restore()
}

function coffee(ctx, w, h, cx, cy, age) {
  // The impact travels in expanding irregular rings. Satellite drops are
  // launched before the rim and fold back into it as the pool spreads.
  const dist = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy))
  const out = smooth((age - 0.57) / 0.43)
  const grow = smooth((age - 0.14) / 0.36)
  const size = dist * (1.32 * grow + out * 0.4)
  const ox = mix(cx, w * 0.5, out)
  const oy = mix(cy, h * 0.5, out)
  function puddle(scale, color) {
    const r = size * scale
    ctx.beginPath()
    for (let i = 0; i <= 180; i++) {
      const theta = (i / 180) * tau
      const edge =
        1 +
        0.092 * Math.cos(5 * theta + grow * 3) +
        0.063 * Math.sin(9 * theta + age * 2) +
        0.046 * Math.cos(13 * theta - grow * 4)
      ctx.lineTo(cx + Math.cos(theta) * r * edge, cy + Math.sin(theta) * r * edge)
    }
    ctx.closePath()
    ctx.fillStyle = color
    ctx.fill()
  }
  if (age > 0.1 && grow < 1) {
    for (let i = 0; i < 44; i++) {
      const a = seed(314 + i) * tau
      const speed = 0.25 + 0.67 * seed(131 - i)
      const d = (age - 0.1) * dist * 4 * speed
      circle(
        ctx,
        cx + d * Math.cos(a),
        cy + d * Math.sin(a) + d * age * 0.36,
        (0.004 + seed(i) * 0.018) * dist * Math.sin(grow * Math.PI),
        i % 2 ? '#f66824' : '#321a3b',
      )
    }
  }
  if (!size) return
  puddle(1.045, '#ffedbf')
  puddle(1, '#fe661f')
  puddle(0.91, '#341830')
  puddle(0.81, '#1a152a')
  if (out > 0) {
    ctx.save()
    ctx.globalCompositeOperation = 'destination-out'
    const radius = out * dist
    circle(ctx, ox, oy, radius, 'black')
    for (let i = 0; i < 480; i++) {
      const a = i * 2.4
      const d = radius * (1.0 + 0.33 * seed(i))
      circle(ctx, ox + d * Math.cos(a), oy + d * Math.sin(a), (0.002 + 0.021 * seed(i + 11)) * dist, 'black')
    }
    ctx.restore()
  }
}

export function initJourney(reduced) {
  const sky = document.querySelector('#sky')
  const screen = document.querySelector('#passage')
  const world = sky.getContext('2d')
  const ctx = screen.getContext('2d')
  let w, h
  function resize() {
    w = innerWidth
    h = innerHeight
    const scale = Math.min(1.55, devicePixelRatio, 2050 / w)
    for (const canvas of [sky, screen]) {
      canvas.width = w * scale
      canvas.height = h * scale
      canvas.getContext('2d').scale(scale, scale)
    }
  }
  resize()
  window.addEventListener('resize', resize)
  let cup,
    last = 0,
    portal = false,
    previous = -1,
    covered = false
  function spill(button, machine, jump) {
    if (cup) return
    if (reduced.matches) {
      jump()
      return
    }
    const rect = button.getBoundingClientRect()
    cup = {
      x: rect.left + rect.width * 0.42,
      y: rect.top + rect.height * 0.71,
      machine,
      jump,
      start: performance.now(),
      swapped: false,
    }
    document.body.classList.add('pouring')
    whoosh('spill')
  }
  function draw(ms, p, dirty, distance, warp = 0, fade = 0) {
    const time = reduced.matches ? 0 : ms / 1000
    const burst = distance != null || (p > 0.255 && p < 0.715 && !reduced.matches)
    if (burst && !portal) whoosh('enter')
    portal = burst
    if (distance != null && warp < coverPoint && fade === 0) {
      // The opaque tunnel covers the desk. Paint only the visible canvas.
      covered = true
      throughScreen(ctx, w, h, p, distance, warp, fade)
      return
    }
    if (!dirty && !cup && !covered && p === previous && (reduced.matches || ms - last < 42 || p === 4)) return
    last = ms
    previous = p
    world.clearRect(0, 0, w, h)
    const small = compact.matches
    const scale = document.querySelector('#machine').offsetWidth
    const offset = small ? 0 : Math.min(w * 0.215, 420)
    skyDesk(world, w * 0.5 + offset, h * (small ? 0.695 : 0.5), scale, time, 1 - smooth(p / 0.34))
    skyDesk(
      world,
      w * 0.5 - offset,
      h * (small ? 0.674 : 0.5),
      scale,
      time,
      1 - smooth(Math.abs(p - 3) / 0.36),
    )
    circuit(
      world,
      w * 0.5 - offset,
      h * (small ? 0.704 : 0.5),
      scale,
      time,
      1 - smooth(Math.abs(p - 1) / 0.64),
    )
    thread(
      world,
      w * 0.5 + offset,
      h * (small ? 0.696 : 0.5),
      scale,
      time,
      1 - smooth(Math.abs(p - 2) / 0.64),
    )
    if (covered) ctx.clearRect(0, 0, w, h)
    covered = burst || !!cup
    if (burst) throughScreen(ctx, w, h, p, distance, warp, fade)
    if (cup) {
      const age = clamp((ms - cup.start) / 1740)
      cup.machine.tip(smooth(age / 0.235))
      if (age >= 0.505 && !cup.swapped) {
        cup.swapped = true
        cup.jump()
        chime(4)
      }
      coffee(ctx, w, h, cup.x, cup.y, age)
      if (age === 1) {
        cup.machine.tip(0)
        cup = null
        ctx.clearRect(0, 0, w, h)
        document.body.classList.remove('pouring')
      }
    }
  }
  return { draw, spill, busy: () => !!cup }
}
