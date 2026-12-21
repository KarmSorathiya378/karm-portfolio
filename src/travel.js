import { coverPoint, mechanismRevision, prepareMechanism } from './mechanism.js'
import { clamp, mix, smooth } from './pose.js'
import { whoosh } from './sound.js'

const openingEnd = 0.84
const veilAt = openingEnd + (1 - openingEnd) * coverPoint
const returnDuration = 420

export function initTravel(reduced) {
  const dialog = document.querySelector('#travel')
  const back = document.querySelector('#travel-back')
  const next = document.querySelector('#travel-next')
  let showScene, onEnd, progress, target, inspect, angle, last, revision, fade, drag
  let covered, returning, backAtCover, leaving

  const gateProgress = () => clamp((progress - openingEnd) / (1 - openingEnd))
  const frame = () => ({ progress: clamp(progress / openingEnd), inspect })

  function start(scene, done) {
    showScene = scene
    onEnd = done
    last = performance.now()
    revision = -1
    progress = target = inspect = angle = fade = 0
    covered = returning = backAtCover = leaving = false
    drag = undefined
    prepareMechanism()
    dialog.style.setProperty('--cutaway-controls', 1)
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
    if (covered && !reduced.matches) {
      backAtCover = true
      target = veilAt - 0.043
      return
    }
    beginReturn()
  }

  function move(amount) {
    if (returning || backAtCover) return
    target = clamp(target + amount)
    leaving = target === 0 && amount < 0
  }

  function turn(amount) {
    if (returning || backAtCover || gateProgress() > 0) return
    angle = Math.max(-1.05, Math.min(1.05, angle + amount))
  }

  function continueToSection() {
    if (returning || backAtCover) return
    move(1)
  }

  back.onclick = goBack
  next.onclick = continueToSection
  dialog.oncancel = (event) => {
    event.preventDefault()
    goBack()
  }
  dialog.onkeydown = (event) => {
    const { key } = event
    if (event.target.closest('button') && (key === 'Enter' || key === ' ')) return
    if (key === 'Home') {
      event.preventDefault()
      goBack()
    } else if (key === 'End' || key === 'Enter') {
      event.preventDefault()
      continueToSection()
    } else if (key === 'ArrowUp' || key === 'ArrowDown' || key === ' ') {
      event.preventDefault()
      move(key === 'ArrowUp' ? -0.145 : 0.145)
    } else if (key === 'ArrowLeft' || key === 'ArrowRight') {
      event.preventDefault()
      turn(key === 'ArrowLeft' ? -0.24 : 0.24)
    }
  }
  dialog.addEventListener('wheel', (event) => {
    if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return
    event.preventDefault()
    const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1
    move(Math.max(-0.3, Math.min(0.3, event.deltaY * scale / 920)))
  }, { passive: false })

  dialog.onpointerdown = (event) => {
    if (!event.isPrimary || event.button !== 0 || event.target !== dialog) return
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, axis: '' }
    dialog.setPointerCapture(event.pointerId)
  }
  dialog.onpointermove = (event) => {
    if (drag?.id !== event.pointerId) return
    const x = event.clientX - drag.x
    const y = event.clientY - drag.y
    if (!drag.axis) {
      if (Math.hypot(x, y) < 8) return
      drag.axis = Math.abs(x) > Math.abs(y) ? 'x' : 'y'
    }
    if (drag.axis === 'x') turn(x / 260)
    else move(-y / Math.max(340, innerHeight * 0.71))
    drag.x = event.clientX
    drag.y = event.clientY
  }
  dialog.onlostpointercapture = () => { drag = undefined }

  function tick(ms) {
    const dt = Math.max(0, Math.min(110, ms - last))
    last = ms
    if (document.hidden) return false
    if (returning) {
      fade = clamp(fade + dt / returnDuration)
      dialog.style.setProperty('--cutaway-controls', 1 - smooth(fade * 2))
      if (fade === 1) finish()
      return true
    }
    const before = progress
    const fromAngle = inspect
    const easing = reduced.matches ? 1 : 1 - Math.exp(-dt / 126)
    progress = mix(progress, target, easing)
    inspect = mix(inspect, angle, easing)
    if (Math.abs(progress - target) < 0.0018) progress = target
    if (Math.abs(inspect - angle) < 0.002) inspect = angle

    if (before < openingEnd && progress >= openingEnd && !reduced.matches) whoosh('enter')
    const nowCovered = progress >= veilAt
    if (covered !== nowCovered) {
      covered = nowCovered
      if (!covered && backAtCover) beginReturn()
      else showScene(covered ? 'next' : 'mechanism')
    }
    if (progress === 1) finish()
    else if (progress === 0 && leaving) beginReturn()
    dialog.style.setProperty('--cutaway-controls', 1 - smooth(gateProgress() / coverPoint))
    const updated = revision !== mechanismRevision()
    revision = mechanismRevision()
    return updated || before !== progress || fromAngle !== inspect || returning || progress === 1
  }

  return { start, tick, gateProgress, fade: () => fade, open: () => dialog.open, frame }
}
