import { projects } from './content.js'
import { drawSketch } from './art.js'
import { clamp, mix, reelEntry, smileProgress, smooth } from './pose.js'
import { showSmile } from './monitor.js'

export const coverPoint = 0.51
export const firstFrameDistance = -0.39

const order = [1, 2, 0, 3, 4]
export const reel = [
  'I test ideas by making them.',
  'I like designs that let you look closer.',
  'I build the tools I want to use.',
  'I’m drawn to color that catches your eye.',
  'I keep playing with form until something clicks.',
].map((note, index) => ({ project: projects[order[index]], note }))

const frames = []
const frameWidth = 660
const frameHeight = 350
let grain

export function prepareFilm() {
  if (frames.length) return
  for (const { project } of reel) {
    const canvas = document.createElement('canvas')
    canvas.width = frameWidth
    canvas.height = frameHeight
    const ctx = canvas.getContext('2d')
    const fill = ctx.createLinearGradient(0, 0, frameWidth, frameHeight)
    fill.addColorStop(0, '#182727')
    fill.addColorStop(1, project.color)
    ctx.fillStyle = fill
    ctx.fillRect(0, 0, frameWidth, frameHeight)
    if (project.sketch) drawSketch(canvas, project.sketch, 1.24)
    else {
      const image = new Image()
      image.onload = () => {
        const fit = Math.max(frameWidth / image.naturalWidth, frameHeight / image.naturalHeight)
        const width = image.naturalWidth * fit
        const height = image.naturalHeight * fit
        ctx.drawImage(image, (frameWidth - width) / 2, (frameHeight - height) / 2, width, height)
      }
      image.src = project.views.at(-1).image
    }
    frames.push(canvas)
  }

  grain = document.createElement('canvas')
  grain.width = grain.height = 144
  const pixel = grain.getContext('2d')
  const dots = pixel.createImageData(144, 144)
  let seed = 32
  for (let i = 0; i < dots.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const color = seed > 2147483648 ? 255 : 0
    dots.data[i] = dots.data[i + 1] = dots.data[i + 2] = color
    dots.data[i + 3] = (seed >>> 25) & 11
  }
  pixel.putImageData(dots, 0, 0)
}

function stretch(point, near, far, left, right) {
  return polygon([
    point(far, left),
    point(far, right),
    point(near, right),
    point(near, left),
  ])
}

function polygon(points) {
  const path = new Path2D()
  for (const { x, y } of points) path.lineTo(x, y)
  path.closePath()
  return path
}

function ribbon(point, near, far, left, right, steps = 34) {
  const outline = []
  for (let i = 0; i <= steps; i++) outline.push(point(mix(far, near, i / steps), left))
  for (let i = 0; i <= steps; i++) outline.push(point(mix(near, far, i / steps), right))
  return polygon(outline)
}

function lamp(ctx, x, y, radius, color) {
  const light = ctx.createRadialGradient(x, y, 0, x, y, radius)
  light.addColorStop(0, color)
  light.addColorStop(1, color.slice(0, 7) + '00')
  ctx.fillStyle = light
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2)
}

function stampFrame(ctx, image, point, offset) {
  // Map the picture in strips so it bends with the film.
  const cuts = 16
  ctx.save()
  ctx.clip(ribbon(point, offset - 0.414, offset + 0.414, -0.382, 0.382, 12))
  for (let i = 0; i < cuts; i++) {
    const from = offset + mix(0.414, -0.414, i / cuts)
    const to = offset + mix(0.414, -0.414, (i + 1) / cuts)
    const top = point(from, -0.382)
    const right = point(from, 0.382)
    const bottom = point(to, -0.382)
    ctx.save()
    ctx.transform(
      (right.x - top.x) / frameWidth,
      (right.y - top.y) / frameWidth,
      bottom.x - top.x,
      bottom.y - top.y,
      top.x,
      top.y,
    )
    ctx.drawImage(
      image,
      0, i * frameHeight / cuts, frameWidth, frameHeight / cuts,
      0, 0, frameWidth * 1.06, 1.065,
    )
    ctx.restore()
  }
  ctx.restore()
}

function drawReel(ctx, w, h, distance) {
  const mobile = h > w
  const aperture = mobile ? 0.83 * w : Math.min(w * 0.54, h * 0.92)
  const point = (depth, edge) => {
    const scale = 1 / (1 + 0.38 * depth)
    const center = (mobile ? 0.51 : 0.657) + (1 - scale) * (mobile ? 0.3 : 0.415)
    const bend = Math.sin(0.92 * depth + 0.28)
    const across = edge * aperture * scale
    return {
      x: w * (center + bend * 0.039) + across,
      y: h * ((mobile ? 0.688 : 0.82) * scale - (mobile ? 0.242 : 0.269)) +
        across * (-0.125 + 0.112 * bend),
    }
  }

  ctx.fillStyle = '#101916'
  ctx.fillRect(0, 0, w, h)
  lamp(ctx, w * 0.72, h * 0.38, Math.max(w * 0.83, h * 0.62), '#3c5141')
  lamp(ctx, w * 0.95, h * 0.67, Math.max(w * 0.53, h * 0.49), '#a76a43a0')
  lamp(ctx, w * 0.05, h * 0.84, Math.max(w * 0.77, h * 0.63), '#0b110dd6')
  const warmth = 1 - smooth((distance - firstFrameDistance) / 1.35)
  if (warmth > 0) {
    const strength = Math.round(76 * warmth).toString(16).padStart(2, '0')
    lamp(ctx, w * 0.6, h * 0.53, Math.hypot(w, h) * 0.69, '#bd6847' + strength)
  }

  // A ruled plate and its brass edges stay fixed while the film slides over it.
  const table = ctx.createLinearGradient(w * 0.28, h * 0.68, w * 0.845, h * 0.1)
  table.addColorStop(0, '#12201c00')
  table.addColorStop(0.5, '#6d785416')
  table.addColorStop(1, '#d2b88749')
  ctx.fillStyle = table
  ctx.fill(ribbon(point, -1.29, 6.7, -0.59, 0.585))
  ctx.strokeStyle = '#e8bd794a'
  ctx.lineWidth = 1
  ctx.stroke(ribbon(point, -1.28, 6.65, -0.56, 0.557))

  const near = Math.max(-1.29, -1.25 - distance)
  const far = Math.min(6.7, 6.12 - distance)
  const tape = ribbon(point, near, far, -0.5, 0.5)
  const enamel = ctx.createLinearGradient(w * 0.16, h * 0.89, w * 0.925, h * 0.16)
  enamel.addColorStop(0, '#171d18')
  enamel.addColorStop(0.47, '#1f2a23')
  enamel.addColorStop(0.7, '#4e5140')
  enamel.addColorStop(1, '#1b2720')
  ctx.fillStyle = enamel
  ctx.shadowColor = '#070c0ab8'
  ctx.shadowBlur = mobile ? 14 : 32
  ctx.shadowOffsetY = 12
  ctx.fill(tape)
  ctx.shadowBlur = ctx.shadowOffsetY = 0
  ctx.strokeStyle = '#b599688c'
  ctx.lineWidth = 1.2
  ctx.stroke(tape)

  ctx.save()
  ctx.clip(tape)
  for (let i = reel.length; i >= -1; i--) {
    const offset = i - distance
    if (offset < -1.76 || offset > 7.3) continue
    const tile = stretch(point, Math.max(near, offset - 0.43), offset + 0.43, -0.387, 0.387)
    const light = Math.exp(-(((offset - 0.08) / 1.5) ** 2))
    const image = frames[i]
    if (image) stampFrame(ctx, image, point, offset)
    ctx.fillStyle = image ? 'rgba(6, 16, 13, ' + (0.46 - light * 0.39) + ')' : '#17231e'
    ctx.fill(tile)
    ctx.lineWidth = 0.9
    ctx.strokeStyle = 'rgba(237, 207, 143, ' + (0.21 + light * 0.5) + ')'
    ctx.stroke(tile)
    for (const side of [-1, 1]) {
      const left = side * 0.447 - 0.018
      for (let j = 0; j < 7; j++) {
        const at = offset - 0.445 + j * 0.145
        if (at < near || at > far) continue
        const notch = stretch(point, at - 0.04, at + 0.04, left, left + 0.036)
        ctx.fillStyle = '#121a14c4'
        ctx.fill(notch)
        ctx.strokeStyle = '#e7bd7d55'
        ctx.stroke(notch)
      }
    }
  }
  ctx.restore()

  // Brass jaws at the light gate cast a narrow reflection across the film edges.
  const beam = ctx.createLinearGradient(0, h * 0.2, 0, h * 0.85)
  beam.addColorStop(0.13, '#b586546c')
  beam.addColorStop(0.5, '#ffe0a6e4')
  beam.addColorStop(0.8, '#e8944e52')
  ctx.strokeStyle = beam
  ctx.lineWidth = 1.85
  ctx.stroke(ribbon(point, -0.655, 0.65, -0.525, 0.526))

  // Darken the foreground under the captions without dimming the light gate.
  const vignette = ctx.createLinearGradient(0, 0, mobile ? 0 : w * 0.55, mobile ? h : 0)
  vignette.addColorStop(0, mobile ? '#10191600' : '#101916f5')
  if (mobile) vignette.addColorStop(0.53, '#10191600')
  vignette.addColorStop(1, mobile ? '#101916fa' : '#10191600')
  ctx.fillStyle = vignette
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = ctx.createPattern(grain, 'repeat')
  ctx.fillRect(0, 0, w, h)
}

function exposure(ctx, w, h, progress, reveal) {
  const slope = 0.26
  const start = -slope * h - 112
  const edge = mix(start, w + 112, smooth(progress))
  const paper = '#ffe0b1'
  const light = reveal ? '#f39352' : '#ec8b4d'
  const band = 62
  const wash = ctx.createLinearGradient(edge - band, 0, edge + band, 0)
  if (reveal) {
    wash.addColorStop(0, light + '00')
    wash.addColorStop(0.36, light + 'a8')
    wash.addColorStop(1, paper)
  } else {
    wash.addColorStop(0, paper)
    wash.addColorStop(0.59, paper)
    wash.addColorStop(0.83, light + 'e8')
    wash.addColorStop(1, light + '00')
  }
  ctx.fillStyle = wash
  ctx.transform(1, 0, slope, 1, 0, 0)
  if (reveal) ctx.fillRect(edge - band, 0, w + 200 - edge, h)
  else ctx.fillRect(start, 0, edge + band - start, h)
}

export function drawFilm(ctx, w, h, distance, warp, opacity) {
  if (opacity <= 0 || warp >= 1) return
  ctx.save()
  ctx.globalAlpha = opacity
  if (warp < coverPoint) {
    prepareFilm()
    const rush = warp / coverPoint
    drawReel(ctx, w, h, distance + 0.74 * rush ** 2)
    if (rush) exposure(ctx, w, h, rush, false)
  } else exposure(ctx, w, h, (warp - coverPoint) / (1 - coverPoint), true)
  ctx.restore()
}

export function drawScreenEntry(ctx, w, h, p, { outline, still }) {
  const tuning = smileProgress(p)
  const reveal = smooth((p - 0.17) / 0.17)
  const align = smooth((p - 0.276) / 0.184)
  if (tuning > 0) prepareFilm()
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
    // The smile opens into a curved scan line. The film stays inside the rim.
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
    const feed = clamp((p - 0.17) / (reelEntry - 0.17))
    const distance = firstFrameDistance - 0.27 * (1 - feed)
    drawFilm(ctx, w, h, distance, 0, smooth(reveal * 3.4))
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
