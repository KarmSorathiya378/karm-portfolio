import { clamp, mix, smooth } from './pose.js'

export const courseLength = 104
export const coverPoint = 0.52
export const laneWidth = 3.25
export const signals = [
  { z: 23, lane: 0, color: '#ffd28a' },
  { z: 50, lane: 2, color: '#84ead4' },
  { z: 77, lane: 1, color: '#ffa678' },
]

const dark = ['#234648', '#1b3439', '#112b30']
const cream = ['#fce1b4', '#d2ac7d', '#a78264']
const orange = ['#ff9b58', '#d35b3c', '#963f2d']
const brass = ['#ecd49e', '#9a7951', '#735444']
const mint = ['#b4ebd7', '#5b9b89', '#377068']

const world = Array.from({ length: 26 }, (_, i) => ({
  z: 11 * i - 8,
  left: 9.2 + (i % 3) * 2.25,
  right: 9.4 + ((i * 5) % 3) * 2.3,
  height: 2.8 + (i * 7 % 8) * 0.48,
}))

function fill(ctx, points, color) {
  const first = points[0]
  ctx.beginPath()
  ctx.moveTo(first.x, first.y)
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y)
  ctx.closePath()
  ctx.fillStyle = color
  ctx.fill()
}

function light(ctx, x, y, radius, color) {
  const fade = ctx.createRadialGradient(x, y, 0, x, y, radius)
  fade.addColorStop(0, color)
  fade.addColorStop(1, color.slice(0, 7) + '00')
  ctx.fillStyle = fade
  ctx.fillRect(x - radius, y - radius, 2 * radius, 2 * radius)
}

function ground(ctx, point, left, right, near, far, paint, level = 0) {
  fill(ctx, [point(left, level, near), point(right, level, near), point(right, level, far), point(left, level, far)], paint)
}

function tube(ctx, point, a, b, color, weight = 1) {
  const from = point(...a)
  const to = point(...b)
  ctx.strokeStyle = color
  ctx.lineWidth = weight
  ctx.beginPath()
  ctx.moveTo(from.x, from.y)
  ctx.lineTo(to.x, to.y)
  ctx.stroke()
}

function block(ctx, point, x, y, z, w, h, d, paint, bevel = 0.12) {
  // Each slab has an eight-sided rim and a shallower chamfer at the top.
  const x0 = x - w / 2, x1 = x + w / 2
  const z0 = z - d / 2, z1 = z + d / 2
  const b = Math.min(bevel, w * 0.22, d * 0.22, h * 0.26)
  const corners = [[x0 + b, z0], [x1 - b, z0], [x1, z0 + b], [x1, z1 - b],
    [x1 - b, z1], [x0 + b, z1], [x0, z1 - b], [x0, z0 + b]]
  const top = corners.map(([cx, cz]) => point(mix(cx, x, b / w), y + h, mix(cz, z, b / d)))
  const rim = corners.map(([cx, cz]) => point(cx, y + h - b, cz))
  const base = corners.map(([cx, cz]) => point(cx, y, cz))
  // Paint only the faces visible from the camera at the near end of the board.
  fill(ctx, top, paint[0])
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8
    const a = rim[i], c = rim[j], d = base[i]
    if ((c.x - a.x) * (d.y - a.y) - (c.y - a.y) * (d.x - a.x) <= 0) continue
    fill(ctx, [a, c, base[j], d], i === 0 || i === 1 || i === 7 ? paint[1] : paint[2])
    fill(ctx, [top[i], top[j], c, a], i === 0 || i === 1 ? paint[0] : paint[1])
  }
}

function trace(ctx, point, x, z, turn, paint) {
  const finish = x + Math.sign(x) * turn
  const points = [[x, z - 4], [x, z + 1], [finish, z + 4.5], [finish, z + 8]]
  ctx.lineWidth = Math.max(0.6, point(x, 0, z).scale * 0.056)
  ctx.strokeStyle = paint
  ctx.beginPath()
  for (const [u, v] of points) {
    const p = point(u, 0.022, v)
    ctx.lineTo(p.x, p.y)
  }
  ctx.stroke()
  const end = point(finish, 0.022, z + 8)
  ctx.fillStyle = paint
  ctx.beginPath()
  ctx.ellipse(end.x, end.y, end.scale * 0.16, end.scale * 0.078, 0, 0, Math.PI * 2)
  ctx.fill()
}

function tower(ctx, point, x, z, height, warm) {
  const paint = warm ? brass : dark
  block(ctx, point, x, 0, z, 4.8, 0.46, 5, dark, 0.3)
  block(ctx, point, x, 0.46, z, 3, height, 3.25, dark, 0.21)
  block(ctx, point, x, height + 0.28, z, 3.12, 0.37, 3.4, paint, 0.14)
  for (let i = 0; i < 4; i++) {
    const px = x - 1.05 + i * 0.7
    block(ctx, point, px, height + 0.66, z, 0.14, 0.33, 2.64, warm ? orange : mint, 0.044)
    ground(ctx, point, px - 0.055, px + 0.055, z - 2.04, z - 1.25, warm ? '#dba875' : '#62a697', 0.456)
  }
  block(ctx, point, x, 0.65, z - 1.66, 1.88, 0.19, 0.11, warm ? orange : mint, 0.023)
  for (let i = 0; i < 4; i++) {
    const y = height * 0.43 + i * 0.31
    const offset = i % 2 ? 0.19 : 0
    block(ctx, point, x - offset, y, z - 1.642, 1.56 - offset * 2, 0.052, 0.08,
      warm ? ['#d49662', '#7e5347', '#7e5347'] : ['#629d99', '#376668', '#376668'], 0.013)
  }
}

function core(ctx, point, x, z, time, color) {
  const base = point(x, 0.15, z)
  light(ctx, base.x, base.y, 1.48 * base.scale, color + '5c')
  block(ctx, point, x, 0.12, z, 1.45, 0.19, 1.55, brass, 0.12)
  const y = 1.55 + 0.2 * Math.sin(time * 3)
  const points = Array.from({ length: 6 }, (_, i) => {
    const a = i * Math.PI / 3 + time * 0.87
    return { x: x + Math.cos(a) * 0.63, z: z + Math.sin(a) * 0.63 }
  })
  const tip = point(x, y + 0.84, z)
  const bottom = point(x, y - 0.78, z)
  const faces = points.map((p, i) => {
    const next = points[(i + 1) % points.length]
    return { a: point(p.x, y, p.z), b: point(next.x, y, next.z), depth: p.z + next.z, i }
  })
  for (const { a, b, i } of faces.sort((a, b) => b.depth - a.depth)) {
    fill(ctx, [a, b, bottom], i % 2 ? color : '#cb8159')
    fill(ctx, [a, b, tip], i % 3 ? color : '#fff1c7')
  }
}

function receiver(ctx, project, x, time, charge, lean, pickup) {
  const z = 1.15
  const bob = 0.074 * Math.sin(time * 4.4)
  const lightOn = charge > 0
  const base = project(x, 0, z)
  const tilt = -lean * 0.19
  const c = Math.cos(tilt), s = Math.sin(tilt)
  const point = (px, py, pz) => project(
    x + (px - x) * c - (py - 0.34) * s,
    0.34 + (px - x) * s + (py - 0.34) * c,
    pz,
  )
  ctx.fillStyle = '#090f13a8'
  ctx.beginPath()
  ctx.ellipse(base.x, base.y, base.scale * 1.48, base.scale * 0.56, 0, 0, Math.PI * 2)
  ctx.fill()
  if (lightOn) light(ctx, base.x, base.y - base.scale * 0.45, base.scale * 1.94, '#ffca7767')
  block(ctx, point, x, 0.17 + bob, z + 0.13, 2.71, 0.31, 2.32, orange, 0.23)
  block(ctx, point, x, 0.37 + bob, z, 2.16, 1.17, 1.52, cream, 0.24)
  for (const side of [-1, 1]) {
    block(ctx, point, x + side * 1.1, 0.69 + bob, z, 0.39, 0.57, 0.87, brass, 0.13)
    block(ctx, point, x + side * 1.19, 0.75 + bob, z - 0.035, 0.33, 0.44, 0.72, orange, 0.095)
  }
  block(ctx, point, x, 0.56 + bob, z - 0.713, 1.68, 0.76, 0.15, ['#38545a', '#101e25', '#12262b'], 0.06)
  const face = (px, py) => point(x + px, py + bob, z - 0.798)
  ctx.lineCap = 'round'
  for (const dx of [-0.29, 0.29]) {
    const eye = face(dx, 1.03)
    ctx.strokeStyle = lightOn ? '#fff1b7' : '#ffbf69'
    ctx.lineWidth = Math.max(2, eye.scale * 0.069)
    ctx.beginPath()
    ctx.moveTo(eye.x, eye.y - eye.scale * 0.056)
    ctx.lineTo(eye.x, eye.y + eye.scale * 0.021)
    ctx.stroke()
  }
  const p = face(-0.25, 0.86), q = face(0.25, 0.86), middle = face(0, 0.695)
  ctx.beginPath()
  ctx.moveTo(p.x, p.y)
  ctx.quadraticCurveTo(middle.x, middle.y, q.x, q.y)
  ctx.stroke()
  ctx.lineCap = 'butt'
  block(ctx, point, x + 0.38, 1.37 + bob, z + 0.38, 0.065, 0.61, 0.065, brass, 0.013)
  block(ctx, point, x + 0.38, 1.91 + bob, z + 0.38, 0.25, 0.17, 0.25, orange, 0.07)
  if (pickup > 0) {
    ctx.save()
    ctx.globalAlpha *= pickup
    light(ctx, base.x, base.y - base.scale * 0.92, base.scale * 3.4, '#ffd08597')
    for (let i = 0; i < 12; i++) {
      const angle = Math.PI * 2 * i / 12
      const radius = 0.85 + (1 - pickup) * (i % 3 ? 2.8 : 1.6)
      const spark = project(x + Math.cos(angle) * radius, 0.56 + (1 - pickup) * 2.45, z + Math.sin(angle) * radius)
      ctx.fillStyle = i % 2 ? '#fff0bf' : '#ff985f'
      ctx.fillRect(spark.x, spark.y, spark.scale * 0.072, spark.scale * 0.072)
    }
    ctx.restore()
  }
}

function gate(ctx, point, z, count) {
  block(ctx, point, 0, 0, z, 11, 0.45, 4.5, brass, 0.15)
  for (const side of [-1, 1]) {
    block(ctx, point, 4.75 * side, 0.4, z, 1.15, 5.9, 1.9, cream, 0.24)
    block(ctx, point, 4.71 * side, 1.15, z - 0.9, 0.21, 4.9, 0.1, orange, 0.025)
  }
  block(ctx, point, 0, 5.7, z, 10.55, 1, 1.9, cream, 0.22)
  block(ctx, point, 0, 5.94, z - 0.93, 6.45, 0.52, 0.12, dark, 0.06)
  for (let i = 0; i < 3; i++) {
    block(ctx, point, (i - 1) * 1.38, 6.09, z - 1, 0.66, 0.22, 0.12, i < count ? orange : mint, 0.05)
  }
  const center = point(0, 2.75, z)
  light(ctx, center.x, center.y, 4.5 * center.scale, '#cceec44d')
}

function renderCourse(ctx, w, h, state) {
  const { distance, lane, collected, time, lean = 0, pickup = 0 } = state
  const mobile = h > w
  const horizon = h * (mobile ? 0.393 : 0.329)
  const focal = Math.min(w * (mobile ? 1.08 : 0.88), h * 0.9)
  const point = (x, y, z) => {
    const scale = focal / Math.max(2, z + 14.8)
    return { x: w / 2 + x * scale, y: horizon + (6.1 - y) * scale, scale }
  }
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.61)
  sky.addColorStop(0, '#101d28')
  sky.addColorStop(0.58, '#1a5559')
  sky.addColorStop(1, '#142d36')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, h)
  light(ctx, w * 0.61, horizon, Math.max(w, h) * 0.54, '#72bc9c9c')
  light(ctx, w * 0.76, horizon * 0.83, Math.max(w, h) * 0.23, '#e7a0726a')

  const sunX = w * 0.73
  const sunY = horizon - h * 0.085
  const radius = Math.min(w * 0.073, h * 0.091)
  ctx.fillStyle = '#ffcd96'
  ctx.beginPath()
  ctx.arc(sunX, sunY, radius, 0, Math.PI * 2)
  ctx.fill()
  ctx.save()
  ctx.clip()
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = '#be786982'
    ctx.fillRect(sunX - radius, sunY + radius * i * 0.18, radius * 2, Math.max(1, radius * 0.028 * (i + 1)))
  }
  ctx.restore()
  for (let i = 0; i < 32; i++) {
    const x = (i * 0.618033 % 1) * w
    const y = (i * 0.3923 % 1) * horizon * 0.87
    ctx.fillStyle = i % 4 ? '#d2ead591' : '#ffc579b8'
    ctx.fillRect(x, y, i % 3 ? 1.1 : 1.8, 1.15)
  }

  const base = ctx.createLinearGradient(0, horizon, 0, h)
  base.addColorStop(0, '#3f7775')
  base.addColorStop(0.26, '#244348')
  base.addColorStop(1, '#142932')
  ground(ctx, point, -160, 160, -11.9, 175, base)
  ground(ctx, point, -7.2, 7.2, -11.9, 170, '#365453')
  ground(ctx, point, -5.36, 5.36, -11.9, 170, '#17323a', 0.02)
  for (const side of [-1, 1]) {
    const x = 5.49 * side
    ground(ctx, point, x - 0.043, x + 0.043, -11.9, 170, '#fac580', 0.046)
    ground(ctx, point, x + 0.64 * side - 0.055, x + 0.64 * side + 0.055, -11.9, 170, '#72bcab', 0.046)
  }
  for (let i = Math.floor((distance - 10) / 7); i <= Math.ceil((distance + 126) / 7); i++) {
    const near = Math.max(-11.8, i * 7 - distance)
    const far = i * 7 + 7 - distance
    if (i % 2 === 0) ground(ctx, point, -5.32, 5.32, near, far, '#1c3941', 0.04)
    for (const x of [-laneWidth / 2, laneWidth / 2])
      ground(ctx, point, x - 0.022, x + 0.022, near, Math.min(near + 3.9, far), '#a8cdbe89', 0.05)
    for (const side of [-1, 1]) {
      const x = 6.27 * side
      ground(ctx, point, x - 0.19, x + 0.19, near + 0.65, near + 1.37, i % 3 ? '#609b91' : '#ffc47b', 0.07)
      const spark = near + (time * 1.75 + i * 0.794) % 6.9
      ground(ctx, point, x - 0.032, x + 0.032, spark, spark + 1.35, '#b1f7cdb3', 0.074)
    }
  }

  const objects = []
  for (const { z: worldZ, left, right, height } of world) {
    const z = worldZ - distance
    if (z < -7 || z > 142) continue
    trace(ctx, point, -7.7, z, 4 + (height % 2), '#538f83ac')
    trace(ctx, point, 7.8, z, 3.7, '#aa845989')
    objects.push([z, () => tower(ctx, point, -left, z, height, false)])
    objects.push([z + 3, () => tower(ctx, point, right, z + 3, height * 0.8, true)])
  }
  const finish = courseLength + 8 - distance
  if (finish <= 151 && finish > -6) objects.push([finish, () => gate(ctx, point, finish, collected.size)])
  for (const [i, signal] of signals.entries()) {
    const z = signal.z + 1.15 - distance
    if (z > -6 && !collected.has(i)) objects.push([z, () => core(ctx, point, (signal.lane - 1) * laneWidth, z, time, signal.color)])
  }
  objects.push([1.15, () => receiver(ctx, point, (lane - 1) * laneWidth, time, collected.size, lean, pickup)])
  for (const [, draw] of objects.sort((a, b) => b[0] - a[0])) draw()

  const fog = ctx.createLinearGradient(0, horizon - 10, 0, h)
  fog.addColorStop(0, '#132b3215')
  fog.addColorStop(0.72, '#0c1b2200')
  fog.addColorStop(1, '#08151bd0')
  ctx.fillStyle = fog
  ctx.fillRect(0, horizon - 10, w, h - horizon + 10)
}

const previewCores = new Set()

export function drawArcade(ctx, w, h, state, gateProgress, opacity = 1) {
  if (opacity <= 0 || gateProgress >= 1) return
  ctx.save()
  ctx.globalAlpha = opacity
  if (gateProgress < coverPoint) {
    const rush = gateProgress / coverPoint
    renderCourse(ctx, w, h, {
      ...state,
      distance: state.distance + rush * rush * 9,
      lane: mix(state.lane, 1, smooth(rush)),
    })
    if (rush > 0) {
      const radius = 10 + Math.hypot(w, h) * rush ** 2
      light(ctx, w * 0.5, h * 0.46, radius * 1.18, '#d7f5c4ce')
      ctx.fillStyle = '#f2e6bb'
      ctx.globalAlpha *= smooth((rush - 0.39) / 0.61)
      ctx.beginPath()
      ctx.roundRect((w - radius * 2.5) / 2, (h - radius * 1.7) / 2, radius * 2.5, radius * 1.7, radius * 0.28)
      ctx.fill()
    }
  } else {
    ctx.globalAlpha *= 1 - smooth((gateProgress - coverPoint) / (1 - coverPoint))
    ctx.fillStyle = '#f2e6bb'
    ctx.fillRect(0, 0, w, h)
  }
  ctx.restore()
}

export function previewArcade(ctx, w, h, feed, opacity) {
  drawArcade(ctx, w, h, { distance: -2.7 * (1 - feed), lane: 1, time: 0, collected: previewCores }, 0, opacity)
}
