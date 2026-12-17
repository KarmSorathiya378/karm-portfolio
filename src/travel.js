import { projects } from './content.js'
import { drawSketch } from './art.js'
import { clamp, smooth } from './pose.js'
import { chime, whoosh } from './sound.js'

const order = [1, 2, 0, 3, 4]
const notes = [
  ['I test ideas', 'by making them.'],
  ['I like unusual', 'designs.'],
  ['I’m a UI designer', 'and full-stack dev.'],
  ['I like color that', 'catches your eye.'],
  ['I care about', 'typography.'],
]
const memories = []
function prepare() {
  if (memories.length) return
  order.forEach((id, i) => {
    const project = projects[id]
    const image = document.createElement(project.sketch ? 'canvas' : 'img')
    if (project.sketch) {
      image.width = 480
      image.height = 320
      drawSketch(image, project.sketch, 1)
    } else image.src = project.views.at(-1).image
    memories.push({ image, project, quote: notes[i] })
  })
}

// The frame, its screen and the handwritten note all share a depth.
// As the camera passes, the corners diverge and move behind the viewer.
export function drawMemories(ctx, w, h, distance) {
  prepare()
  const portrait = h > w
  const edge = 0.346
  for (let i = memories.length - 1; i >= 0; i--) {
    const { image, project, quote } = memories[i]
    const z = 0.99 + (i - distance) * 0.92
    if (z <= 0.36 || z > 3.2) continue
    const k = 1 / z
    const side = i % 4 === 0 || i % 4 === 3 ? -1 : 1
    const high = i % 4 < 2 ? -1 : 1
    const twist = 0.105 * Math.sin(i + distance * 0.85)
    const size = Math.min(w * (portrait ? 0.36 : 0.21), h * 0.325) * k
    const x = (portrait ? 0.26 : 0.323) * w * k * side
    const y = (portrait ? edge : 0.312) * h * k * high
    ctx.save()
    ctx.globalAlpha *= smooth((2.67 - z) / 1.31) * smooth((z - 0.36) / 0.28)
    ctx.rotate(twist)
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(0.064 * side * high)
    ctx.transform(1, -side * high * 0.045, 0, 1, 0, 0)
    ctx.scale(size / 300, size / 300)
    ctx.shadowColor = project.color + '80'
    ctx.shadowBlur = Math.min(35, size * 0.14)
    ctx.lineWidth = 2
    ctx.strokeStyle = project.color
    ctx.fillStyle = '#141128'
    ctx.beginPath()
    ctx.roundRect(-150, -115, 300, 230, 22)
    ctx.fill()
    ctx.stroke()
    ctx.shadowBlur = 0
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(-141, -106, 282, 177, 14)
    ctx.clip()
    if (image.width) {
      const fit = Math.max(282 / image.width, 177 / image.height)
      ctx.drawImage(
        image,
        -image.width * fit * 0.5,
        -17.5 - image.height * fit * 0.5,
        image.width * fit,
        image.height * fit,
      )
    }
    ctx.restore()
    ctx.fillStyle = project.color
    ctx.beginPath()
    ctx.arc(-122, 92, 5, 0, Math.PI * 2)
    ctx.fill()
    ctx.font = 'bold 22px "DM Sans",sans-serif'
    ctx.fillStyle = '#fff8ed'
    ctx.fillText(project.title, -106, 100)
    ctx.textAlign = 'right'
    ctx.font = '600 15px monospace'
    ctx.fillStyle = project.color
    ctx.fillText('0' + (i + 1), 127, 98)
    ctx.font = '630 15px monospace'
    ctx.fillStyle = '#ffedce'
    ctx.textAlign = 'left'
    ctx.fillText(['ASSEMBLE', 'EXPLORE', 'BUILD', 'MOVE', 'PLAY'][i], -143, -132)
    ctx.fillStyle = project.color
    ctx.fillRect(-151, -145, 3, 14)
    ctx.restore()
    // An inscription on the opposite curve of the same ring.
    ctx.translate(-x * 0.93, -y * 0.86)
    ctx.rotate(-0.13 * high * side)
    ctx.textAlign = 'center'
    ctx.fillStyle = '#fff7e2'
    const typeSize = Math.max(10, size * (portrait ? 0.164 : 0.153))
    ctx.font = '650 ' + typeSize + 'px Caveat,cursive'
    const lineHeight = typeSize * 1.05
    quote.forEach((line, row) =>
      ctx.fillText(line, 0, (row - (quote.length - 1) / 2) * lineHeight, size * 1.64),
    )
    ctx.strokeStyle = project.color
    ctx.lineWidth = Math.max(1.3, size * 0.011)
    ctx.beginPath()
    ctx.moveTo(-size * 0.44, size * 0.065 + lineHeight / 2)
    ctx.quadraticCurveTo(0, size * 0.02 + lineHeight / 2, size * 0.42, size * 0.06 + lineHeight / 2)
    ctx.stroke()
    ctx.restore()
  }
}

export function initTravel(reduced) {
  const dialog = document.querySelector('#travel')
  const duration = 12200
  let paused, onCover, onEnd, last, progress, goal, previous, changed, warp, scrubbing
  function start(cover, done) {
    prepare()
    onCover = cover
    onEnd = done
    progress = goal = warp = 0
    scrubbing = false
    previous = -1
    last = performance.now()
    changed = true
    dialog.showModal()
    paused = reduced.matches
  }
  function arrive() {
    onCover?.()
    onCover = null
  }
  function finish() {
    if (!dialog.open) return
    arrive()
    dialog.close()
    onEnd()
  }
  function move(n, fromGesture = false) {
    if (warp) return
    scrubbing = fromGesture && !reduced.matches
    if (scrubbing) {
      // Keep flings from queuing more than a fraction of the next screen.
      const ahead = goal - progress
      n = n > 0 ? Math.min(n, Math.max(0, 0.075 - ahead)) : Math.max(n, Math.min(0, -0.075 - ahead))
    }
    goal = clamp(goal + n)
    if (reduced.matches) progress = goal
    changed = true
  }
  dialog.oncancel = (e) => {
    e.preventDefault()
    finish()
  }
  dialog.onkeydown = (e) => {
    if (e.key === ' ' && !warp && !reduced.matches) {
      e.preventDefault()
      if (!e.repeat) paused = !paused
      return
    }
    if (['End', 'Enter'].includes(e.key)) {
      e.preventDefault()
      move(1)
      return
    }
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return
    e.preventDefault()
    if (!e.repeat) move(['ArrowRight', 'ArrowDown'].includes(e.key) ? 0.16 : -0.16)
  }
  dialog.onclick = () => {
    if (reduced.matches) move(0.2)
  }
  dialog.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey) return
      e.preventDefault()
      move(Math.max(-0.04, Math.min(0.04, e.deltaY * 0.00019)), true)
    },
    { passive: false },
  )
  let y
  dialog.ontouchstart = (e) => {
    y = e.touches[0].clientY
  }
  dialog.ontouchmove = (e) => {
    const dy = y - e.touches[0].clientY
    move((dy / innerHeight) * 0.51, true)
    y = e.touches[0].clientY
  }
  function tick(ms) {
    const dt = Math.max(0, Math.min(120, ms - last))
    last = ms
    if (document.hidden) return false
    if (warp) {
      warp = clamp(warp + dt / 1370)
      if (warp >= 0.6) arrive()
      if (warp === 1) finish()
      return true
    }
    if (!paused) goal = clamp(goal + dt / duration)
    if (!changed && paused && Math.abs(goal - progress) < 0.0002) return false
    changed = false
    progress += (goal - progress) * (1 - Math.exp(-dt / (scrubbing ? 520 : 120)))
    if (goal === 1 && progress > 0.997) {
      if (reduced.matches) {
        finish()
        return false
      }
      whoosh('enter')
      warp = 0.001
    }
    const current = Math.min(4, Math.floor(progress * 5))
    if (current !== previous) chime((previous = current))
    return true
  }
  return { start, tick, warp: () => warp, open: () => dialog.open, distance: () => progress * 5.55 - 0.65 }
}
