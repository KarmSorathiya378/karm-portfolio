const {sin, cos, PI} = Math
const circle = 2 * PI
const motes = Array.from({ length: 4500 }, () => ({
  a: Math.random() * circle, size: Math.random(), distance: Math.random(), offset: Math.random(),
}))

function gradient(ctx, x, y, radius, colors) {
  const glow = ctx.createRadialGradient(x, y, 0, x, y, radius)
  colors.forEach((color, i) => glow.addColorStop(i / (colors.length - 1), color))
  return glow
}

function tidal(ctx, w, h, time) {
  const t = time * .65
  ctx.fillStyle = gradient(ctx, w * .3, h * .65, w * .85, ['#142663', '#090e38', '#030617'])
  ctx.fillRect(0, 0, w, h)
  const ink = ctx.createLinearGradient(0, 0, w, h * .3)
  const colors = ['#313ffd', '#3aafff', '#59fff4', '#5152ff', '#c8adff', '#5bf0ff']
  colors.forEach((color, i) => ink.addColorStop(i / 5, color))
  ctx.globalCompositeOperation = 'lighter'
  ctx.lineWidth = .0013 * h
  ctx.strokeStyle = ink
  ctx.fillStyle = ink
  for (let row = 0; row < 175; row++) {
    const z = row / 175
    const sway = sin(z * 5.4 + t) * .12 + .45 + z * .22
    const phase = t * .43 + z * 4.3
    ctx.globalAlpha = .24 + .15 * sin(z * 6)
    ctx.beginPath()
    for (let i = 0; i <= 180; i++) {
      const u = i / 180
      const height = sway + .179 * cos(u * 6 + phase) + .086 * sin(u * 11 - phase * .6 + z)
        + .092 * sin(u * 4 + z * 1.9 - t)
      ctx.lineTo(u * w, height * h)
      if ((i + row) % 9 === 0) {
        const sparkle = motes[(i + row * 181) % motes.length]
        const r = sparkle.size * 1.85
        ctx.fillRect(u * w, (height + (sparkle.offset - .5) ** 3 * 1.5) * h, r, r)
      }
    }
    ctx.stroke()
  }
}

function orbit(ctx, w, h, time) {
  const t = time * .36
  const r = Math.min(h, w) * .21
  ctx.translate(w / 2, h / 2)
  ctx.fillStyle = gradient(ctx, 0, 0, r * 3.2, ['#ffcd7e', '#ed5722', '#660e28', '#1f0611', '#080411'])
  ctx.fillRect(-w, -h, 2 * w, 2 * h)
  ctx.rotate(-.33)
  ctx.scale(1, .54)
  for (let side = 0; side <= 1; side++) {
    ctx.globalCompositeOperation = 'lighter'
    for (const star of motes) {
      const radius = star.distance ** 3 * 2.5 + 1.03
      const angle = star.a + t / radius
      if ((sin(angle) > 0) !== Boolean(side)) continue
      const u = r * radius * cos(angle)
      const v = r * radius * sin(angle) + (star.offset - .5) * 9
      ctx.lineWidth = .35 + star.size * r / 90
      ctx.strokeStyle = star.size > .8 ? '#ffd380' : '#fe6242'
      ctx.globalAlpha = (.15 + star.size * .6) / radius
      ctx.beginPath()
      ctx.moveTo(u, v)
      const streak = (.03 + star.size * .07) * r
      ctx.lineTo(u - streak * sin(angle), v + streak * cos(angle))
      ctx.stroke()
    }
    if (!side) {
      ctx.save()
      ctx.globalCompositeOperation = 'source-over'
      ctx.globalAlpha = 1
      ctx.scale(1, 1 / (.54))
      ctx.fillStyle = gradient(ctx, r * .25, r * .33, r * 1.45, ['#090415','#130417','#411228','#ffa251'])
      ctx.beginPath()
      ctx.arc(0, 0, r, 0, circle)
      ctx.fill()
      ctx.restore()
    }
  }
}

function bloom(ctx, w, h, time) {
  const t = time * .42
  const size = Math.min(w, h * 1.16)
  const petals = 6
  ctx.translate(w / 2, h / 2)
  ctx.fillStyle = gradient(ctx, 0, 0, w * .65, ['#7d204c', '#290e34', '#110822'])
  ctx.fillRect(-w, -h, 2 * w, 2 * h)
  ctx.globalCompositeOperation = 'lighter'
  ctx.rotate(.14 * t + .5)
  ctx.lineWidth = .001 * size
  const ink = gradient(ctx, 0, 0, size * .44, ['#ffce3e', '#eb493b', '#ff64ae', '#f17aff', '#9b6cfb'])
  ctx.strokeStyle = ink
  ctx.globalAlpha = .35
  for (let line = 0; line < 245; line++) {
    const q = line / 245
    const radius = size * (.05 + q * .31)
    const twist = q * .85 + .17 * sin(t + q * 5)
    ctx.beginPath()
    for (let i = 0; i <= 300; i++) {
      const a = i / 300 * circle
      const r = radius * (1 + .26 * cos(a * petals) + .15 * sin(a * petals * 2 + q * 4 + t))
      ctx.lineTo(r * cos(a + twist), r * sin(a + twist))
    }
    ctx.stroke()
  }
}

const sketches = [tidal, orbit, bloom]
export function drawSketch(canvas, index, time) {
  const context = canvas.getContext('2d')
  context.save()
  sketches[index](context, canvas.width, canvas.height, time)
  context.restore()
}

// Draw the art into a texture, then bend its vertical strips like cloth.
const texture = document.createElement('canvas')
const ctx = texture.getContext('2d')
export function paint(canvas, image, time, pointer, fold) {
  const w = canvas.width
  const h = canvas.height
  if (w !== texture.width || h !== texture.height) {
    texture.width = w
    texture.height = h
  }
  const scale = Math.min(w / image.width, h / image.height)
  const width = image.width * scale
  const height = image.height * scale
  ctx.clearRect(0, 0, w, h)
  ctx.drawImage(image, (w - width) / 2, (h - height) / 2, width, height)
  const out = canvas.getContext('2d')
  out.clearRect(0, 0, w, h)
  if (fold < .001) {
    out.drawImage(texture, 0, 0)
    return
  }
  const stride = Math.ceil(w / 180)
  for (let i = 0; i < w; i += stride) {
    const ripple = Math.sin(i / w * 8 - time * 4) * fold * h * .068
    out.drawImage(texture, i, 0, stride, h, i, Math.abs(ripple) + ripple, stride, h - Math.abs(ripple) * 2)
  }
  if (pointer.hover < .1) return
  // A cluster of round lenses follows the pointer on the project cover.
  const unit = h * .059
  for (let i = 0; i < 66; i++) {
    const angle = i * 2.4 + time * .14
    const x = pointer.x * w + Math.sqrt(i) * unit * cos(angle)
    const y = pointer.y * h + Math.sqrt(i) * unit * sin(angle)
    const r = unit * (1 - i / 66) * .42 * pointer.hover
    out.save()
    out.beginPath()
    out.arc(x, y, r, 0, circle)
    out.clip()
    out.drawImage(texture, x - r * .45, y - r * .45, r * .9, r * .9, x - r, y - r, r * 2, r * 2)
    out.strokeStyle = '#ffffff88'
    out.stroke()
    out.restore()
  }
}
