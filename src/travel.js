import { projects } from './content.js'
import { drawSketch } from './art.js'
import { clamp, mix, smooth } from './pose.js'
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

// Share the point where the star fills the screen with the renderer.
export const coverPoint = 0.54

export function initTravel(reduced) {
  const dialog = document.querySelector('#travel')
  const back = document.querySelector('#travel-back')
  const flightDuration = 12200
  const starDuration = 1060
  const end = flightDuration + starDuration
  const returnDuration = 330
  let showScene, onEnd, last, playhead, direction, speed, boost, revealed, returning, fade
  let paused, previous, changed, gesture, lastInput, touchY, backAtCover

  const warp = () => clamp((playhead - flightDuration) / starDuration)

  function start(scene, done) {
    showScene = scene
    onEnd = done
    last = performance.now()
    playhead = boost = fade = gesture = 0
    direction = speed = 1
    revealed = returning = backAtCover = false
    paused = reduced.matches
    changed = true
    previous = -1
    lastInput = -Infinity
    touchY = undefined
    prepare()
    dialog.showModal()
  }

  function finish() {
    dialog.close()
    onEnd()
  }

  function beginReturn() {
    returning = true
    showScene('source')
    if (reduced.matches) {
      fade = 1
      finish()
    }
  }

  function goBack() {
    if (returning) return
    if (revealed && !reduced.matches) {
      // Re-form the star to hide the camera swap if the reveal has begun.
      backAtCover = true
      direction = -1
      paused = false
      boost = 0.6
      return
    }
    beginReturn()
  }

  function steer(sign, amount = 0) {
    if (returning || backAtCover) return
    direction = sign
    changed = true
    if (reduced.matches) {
      playhead = Math.max(0, Math.min(flightDuration, playhead + sign * flightDuration * (amount || 0.18)))
      if (playhead === 0 && sign < 0) beginReturn()
      else if (playhead === flightDuration) {
        showScene('next')
        finish()
      }
      return
    }
    paused = false
    boost = Math.min(0.78, boost + amount)
  }

  function gestureMove(delta) {
    if (!delta) return
    const now = performance.now()
    if (now - lastInput > 180 || Math.sign(gesture) !== Math.sign(delta)) gesture = 0
    gesture += delta
    lastInput = now
    // Ignore a little trackpad or touch jitter before changing direction.
    if (Math.sign(delta) !== direction && Math.abs(gesture) < 26) return
    steer(Math.sign(delta), Math.min(0.32, Math.abs(gesture) / 460))
    gesture = 0
  }

  back.onclick = goBack
  dialog.oncancel = (event) => {
    event.preventDefault()
    goBack()
  }
  dialog.onkeydown = (event) => {
    const { key } = event
    if (event.target === back && (key === 'Enter' || key === ' ')) return
    if (key === ' ' && !reduced.matches) {
      event.preventDefault()
      if (!event.repeat && !returning && !backAtCover) paused = !paused
    } else if (key === 'Home') {
      event.preventDefault()
      goBack()
    } else if (key === 'End' || key === 'Enter') {
      event.preventDefault()
      if (returning || backAtCover) return
      if (reduced.matches) steer(1, 1)
      else {
        direction = 1
        speed = Math.max(1, speed)
        paused = false
        playhead = Math.max(playhead, flightDuration)
      }
    } else if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(key)) {
      event.preventDefault()
      if (!event.repeat) steer(key === 'ArrowRight' || key === 'ArrowDown' ? 1 : -1, 0.18)
    }
  }
  dialog.onclick = (event) => {
    if (reduced.matches && event.target === dialog) steer(1, 0.2)
  }
  dialog.addEventListener(
    'wheel',
    (event) => {
      if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return
      event.preventDefault()
      const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1
      gestureMove(event.deltaY * scale)
    },
    { passive: false },
  )
  dialog.ontouchstart = (event) => {
    touchY = event.touches.length === 1 ? event.touches[0].clientY : undefined
  }
  dialog.ontouchmove = (event) => {
    if (touchY === undefined || event.touches.length !== 1) return
    const y = event.touches[0].clientY
    gestureMove(touchY - y)
    touchY = y
  }

  function tick(ms) {
    const dt = Math.max(0, Math.min(120, ms - last))
    last = ms
    if (document.hidden) return false
    if (returning) {
      fade = clamp(fade + dt / returnDuration)
      if (fade === 1) finish()
      return true
    }
    if (paused && !changed) return false
    changed = false
    if (!paused && !reduced.matches) {
      const target = (direction < 0 ? -2.35 : 1) + direction * boost
      speed = mix(speed, target, 1 - Math.exp(-dt / 155))
      boost *= Math.exp(-dt / 535)
      const before = playhead
      // The camera keeps moving at the end. The star takes over on the same clock.
      playhead = Math.max(0, Math.min(end, playhead + dt * speed))
      if (before < flightDuration && playhead >= flightDuration && speed > 0) whoosh('enter')
      const covered = warp() >= coverPoint
      if (covered !== revealed) {
        revealed = covered
        if (!covered && backAtCover) beginReturn()
        else showScene(covered ? 'next' : 'tunnel')
      }
      if (playhead === end && direction > 0) finish()
      else if (playhead === 0 && direction < 0) beginReturn()
    }
    const current = Math.min(4, Math.floor((playhead / flightDuration) * 5))
    if (current !== previous) chime((previous = current))
    return true
  }

  return {
    start,
    tick,
    warp,
    fade: () => fade,
    open: () => dialog.open,
    distance: () => (playhead / flightDuration) * 5.55 - 0.65,
  }
}
