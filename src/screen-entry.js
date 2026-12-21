import { prepareMechanism, previewMechanism } from './mechanism.js'
import { clamp, mix, screenEntry, smileProgress, smooth } from './pose.js'
import { showSmile } from './monitor.js'

function polygon(points) {
  const path = new Path2D()
  for (const { x, y } of points) path.lineTo(x, y)
  path.closePath()
  return path
}

export function drawScreenEntry(ctx, w, h, p, { outline, still }) {
  if (p >= 0.079) prepareMechanism()
  const tuning = smileProgress(p)
  const reveal = smooth((p - 0.17) / 0.17)
  const align = smooth((p - 0.276) / 0.184)
  if (reveal <= 0 && (!still || tuning <= 0)) return

  const left = Math.min(...outline.map(({ x }) => x))
  const top = Math.min(...outline.map(({ y }) => y))
  const width = Math.max(...outline.map(({ x }) => x)) - left
  const height = Math.max(...outline.map(({ y }) => y)) - top
  if (width < 1 || height < 1) return

  ctx.save()
  ctx.clip(polygon(outline))
  if (still) {
    // Animate the face in the same glass opening when using the rendered stills.
    ctx.save()
    ctx.translate(left, top)
    ctx.scale(width / 640, height / 440)
    ctx.globalAlpha = smooth(tuning * 4)
    ctx.fillStyle = '#1b1c1a'
    ctx.fillRect(0, 0, 640, 440)
    showSmile(ctx, 1, 0, 0, tuning)
    ctx.restore()
  }
  if (reveal > 0) {
    // The smile opens into a curved scan line. The cutaway stays inside the rim.
    const edge = top + height * mix(0.61, -0.09, reveal)
    const bend = height * 0.09 * (1 - reveal)
    const seam = new Path2D()
    seam.moveTo(left, edge)
    seam.quadraticCurveTo(left + width / 2, edge + bend, left + width, edge)
    ctx.save()
    const matte = new Path2D(seam)
    matte.lineTo(left + width, top + height)
    matte.lineTo(left, top + height)
    matte.closePath()
    ctx.clip(matte)
    ctx.translate(mix(left, 0, align), mix(top, 0, align))
    ctx.scale(mix(width / w, 1, align), mix(height / h, 1, align))
    const feed = clamp((p - 0.17) / (screenEntry - 0.17))
    previewMechanism(ctx, w, h, feed, smooth(reveal * 3.4))
    ctx.restore()
    ctx.globalAlpha = Math.sin(Math.PI * reveal) * 0.9
    ctx.shadowColor = '#ff9b55'
    ctx.shadowBlur = Math.min(19, width * 0.045)
    ctx.lineWidth = Math.min(5, width * 0.009)
    ctx.strokeStyle = '#ffd38c'
    ctx.stroke(seam)
  }
  ctx.restore()
}
