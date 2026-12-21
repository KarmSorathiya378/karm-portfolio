import { clamp, mix, smooth } from './pose.js'

export const coverPoint = 0.52
const desk = '#f4f2ee'
const matte = '#142d27'
const columns = 3
const frames = columns ** 2
let model
let loading
let stills
let revision = 0

export const mechanismRevision = () => revision

export function prepareMechanism() {
  if (loading) return
  stills = new Image()
  stills.onload = () => revision++
  stills.src = '/art/tv-cutaway.webp'
  loading = import('./mechanism-model.js')
    .then(({ createMechanism }) => {
      model = createMechanism()
      revision++
    })
    .catch(() => {})
}

function drawStill(ctx, w, h, progress, inspect) {
  ctx.fillStyle = desk
  ctx.fillRect(0, 0, w, h)
  if (!stills?.naturalWidth) return
  const frameWidth = stills.naturalWidth / columns
  const frameHeight = stills.naturalHeight / columns
  const position = clamp(progress) * (frames - 1)
  const frame = Math.floor(position)
  const mixAmount = position - frame
  const portrait = h > w
  const radius = 12.6 * Math.max(1, (portrait ? 1.1 : 1) / (w / h))
  const lift = portrait ? (radius - 12.6) * 0.42 : 0
  const size = h * Math.hypot(12.6, 6) / Math.hypot(radius, 6 + lift)
  const left = (w - size) / 2 + inspect * size * 0.018
  const top = (h - size) / 2

  const draw = (index) => ctx.drawImage(
    stills, (index % columns) * frameWidth, Math.floor(index / columns) * frameHeight, frameWidth, frameHeight,
    left, top, size, size,
  )
  draw(frame)
  if (mixAmount > 0) {
    ctx.globalAlpha *= mixAmount
    draw(frame + 1)
  }
}

export function drawMechanism(ctx, w, h, { progress, inspect }, exit, opacity = 1) {
  if (opacity <= 0 || exit >= 1) return
  ctx.save()
  ctx.globalAlpha = opacity
  if (exit < coverPoint) {
    prepareMechanism()
    const image = model?.draw(w, h, progress, inspect)
    if (image) ctx.drawImage(image, 0, 0, w, h)
    else {
      ctx.save()
      drawStill(ctx, w, h, progress, inspect)
      ctx.restore()
    }
    if (exit > 0) {
      ctx.globalAlpha *= smooth(exit / coverPoint)
      ctx.fillStyle = matte
      ctx.fillRect(0, 0, w, h)
    }
  } else {
    ctx.globalAlpha *= 1 - smooth((exit - coverPoint) / (1 - coverPoint))
    ctx.fillStyle = matte
    ctx.fillRect(0, 0, w, h)
  }
  ctx.restore()
}

export function previewMechanism(ctx, w, h, feed, opacity) {
  drawMechanism(ctx, w, h, { progress: 0, inspect: mix(0.29, 0, feed) }, 0, opacity)
}
