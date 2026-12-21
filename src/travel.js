import { coverPoint, courseLength, signals } from './arcade.js'
import { clamp, mix, smooth } from './pose.js'
import { chime, whoosh } from './sound.js'

export function initTravel(reduced) {
  const dialog = document.querySelector('#travel')
  const back = document.querySelector('#travel-back')
  const next = document.querySelector('#travel-next')
  const left = document.querySelector('#travel-left')
  const right = document.querySelector('#travel-right')
  const pause = document.querySelector('#travel-pause')
  const score = document.querySelector('#signal-score')
  const prompt = document.querySelector('#signal-prompt')
  const lights = [...document.querySelectorAll('#signal-lights i')]
  const collected = new Set()
  const runDuration = 12400
  const gateDuration = 1120
  const end = runDuration + gateDuration
  const returnDuration = 420
  let showScene, onEnd, last, playhead, direction, speed, boost, revealed, returning, fade
  let targetLane, lane, pickup, paused, changed, gesture, lastInput, touch, backAtCover

  const gateProgress = () => clamp((playhead - runDuration) / gateDuration)
  const distance = () => clamp(playhead / runDuration) * courseLength
  const frame = () => ({
    distance: distance(),
    lane,
    collected,
    lean: reduced.matches ? 0 : targetLane - lane,
    pickup: !reduced.matches && playhead >= pickup ? clamp(1 - (playhead - pickup) / 520) : 0,
    time: reduced.matches ? 0 : playhead / 1000,
  })

  function status() {
    const upcoming = signals.findIndex(({ z }, i) => z >= distance() - 0.1 && !collected.has(i))
    const message = upcoming >= 0
      ? 'Next signal · ' + ['Left', 'Center', 'Right'][signals[upcoming].lane]
      : collected.size === signals.length ? 'All signals collected' : 'Gate ahead'
    if (message !== prompt.textContent) prompt.textContent = message
    left.disabled = targetLane === 0
    right.disabled = targetLane === 2
  }

  function collect(from, to) {
    if (to <= from) return
    for (const [i, signal] of signals.entries()) {
      if (from > signal.z || to < signal.z || Math.abs(signal.lane - lane) > 0.43 || collected.has(i)) continue
      collected.add(i)
      pickup = playhead
      score.textContent = collected.size + ' / ' + signals.length
      lights[collected.size - 1].classList.add('charged')
      chime(i + 1)
    }
  }

  function transportLabel() {
    pause.textContent = reduced.matches ? 'Step' : paused ? 'Resume' : 'Pause'
    pause.setAttribute('aria-label', reduced.matches ? 'Move forward' : paused ? 'Resume' : 'Pause')
  }

  function start(scene, done) {
    showScene = scene
    onEnd = done
    last = performance.now()
    playhead = boost = fade = gesture = 0
    direction = speed = 1
    targetLane = lane = 1
    pickup = -Infinity
    revealed = returning = backAtCover = false
    paused = reduced.matches
    changed = true
    lastInput = -Infinity
    touch = undefined
    collected.clear()
    score.textContent = '0 / ' + signals.length
    lights.forEach(light => light.classList.remove('charged'))
    transportLabel()
    status()
    dialog.style.setProperty('--game-hud', reduced.matches ? 1 : 0)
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
      backAtCover = true
      direction = -1
      paused = false
      boost = 0.6
      return
    }
    beginReturn()
  }

  function setLane(value) {
    if (returning || backAtCover || gateProgress() > 0) return
    targetLane = Math.round(clamp(value / 2) * 2)
    if (reduced.matches) lane = targetLane
    status()
    changed = true
  }

  function steer(sign, amount = 0) {
    if (returning || backAtCover) return
    direction = sign
    changed = true
    if (reduced.matches) {
      const from = distance()
      playhead = Math.max(0, Math.min(runDuration, playhead + sign * runDuration * (amount || 0.17)))
      collect(from, distance())
      status()
      if (playhead === 0 && sign < 0) beginReturn()
      else if (playhead === runDuration) {
        showScene('next')
        finish()
      }
      return
    }
    paused = false
    transportLabel()
    boost = Math.min(1.12, boost + amount)
  }

  function gestureMove(delta) {
    if (!delta) return
    const now = performance.now()
    if (now - lastInput > 180 || Math.sign(gesture) !== Math.sign(delta)) gesture = 0
    gesture += delta
    lastInput = now
    if (Math.sign(delta) !== direction && Math.abs(gesture) < 24) return
    steer(Math.sign(delta), Math.min(0.34, Math.abs(gesture) / 420))
    gesture = 0
  }

  function skip() {
    if (returning || backAtCover) return
    if (reduced.matches) {
      showScene('next')
      finish()
      return
    }
    direction = 1
    speed = Math.max(1, speed)
    paused = false
    playhead = Math.max(playhead, runDuration)
    transportLabel()
  }

  function togglePause() {
    if (returning || backAtCover) return
    if (reduced.matches) steer(1, 0.17)
    else {
      paused = !paused
      transportLabel()
    }
  }

  back.onclick = goBack
  left.onclick = () => setLane(targetLane - 1)
  right.onclick = () => setLane(targetLane + 1)
  pause.onclick = togglePause
  next.onclick = skip
  dialog.oncancel = (event) => {
    event.preventDefault()
    goBack()
  }
  dialog.onkeydown = (event) => {
    const { key } = event
    if (event.target.closest('button') && (key === 'Enter' || key === ' ')) return
    if (key === ' ') {
      event.preventDefault()
      if (!event.repeat) togglePause()
    } else if (key === 'Home') {
      event.preventDefault()
      goBack()
    } else if (key === 'End' || key === 'Enter') {
      event.preventDefault()
      skip()
    } else if (key === 'ArrowLeft' || key === 'ArrowRight') {
      event.preventDefault()
      if (!event.repeat) setLane(targetLane + (key === 'ArrowRight' ? 1 : -1))
    } else if (key === 'ArrowUp' || key === 'ArrowDown') {
      event.preventDefault()
      if (!event.repeat) steer(key === 'ArrowDown' ? 1 : -1, 0.18)
    }
  }
  dialog.onclick = (event) => {
    if (event.target === dialog) setLane(Math.min(2, Math.floor(event.clientX / innerWidth * 3)))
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
    const finger = event.touches[0]
    touch = event.touches.length === 1 && event.target === dialog
      ? { x: finger.clientX, y: finger.clientY, lastY: finger.clientY, axis: '' }
      : undefined
  }
  dialog.ontouchmove = (event) => {
    if (!touch || event.touches.length !== 1) return
    const { clientX: x, clientY: y } = event.touches[0]
    if (!touch.axis && Math.hypot(x - touch.x, y - touch.y) >= 23) {
      touch.axis = Math.abs(x - touch.x) > Math.abs(y - touch.y) ? 'x' : 'y'
      if (touch.axis === 'x') setLane(targetLane + Math.sign(x - touch.x))
    }
    if (touch.axis === 'y') {
      gestureMove(touch.lastY - y)
      touch.lastY = y
    }
  }
  dialog.ontouchend = dialog.ontouchcancel = () => { touch = undefined }

  function tick(ms) {
    const dt = Math.max(0, Math.min(120, ms - last))
    last = ms
    if (document.hidden) return false
    if (returning) {
      fade = clamp(fade + dt / returnDuration)
      dialog.style.setProperty('--game-hud', 1 - smooth(fade * 2.1))
      if (fade === 1) finish()
      return true
    }
    if (paused && !changed && lane === targetLane) return false
    changed = false
    lane = mix(lane, targetLane, reduced.matches ? 1 : 1 - Math.exp(-dt / 85))
    if (Math.abs(lane - targetLane) < 0.005) lane = targetLane
    if (!paused && !reduced.matches) {
      const target = (direction < 0 ? -2.48 : 1) + direction * boost
      speed = mix(speed, target, 1 - Math.exp(-dt / 150))
      boost *= Math.exp(-dt / 560)
      const before = playhead
      const from = distance()
      playhead = Math.max(0, Math.min(end, playhead + dt * speed))
      collect(from, distance())
      if (before < runDuration && playhead >= runDuration && speed > 0) whoosh('enter')
      const covered = gateProgress() >= coverPoint
      if (covered !== revealed) {
        revealed = covered
        if (!covered && backAtCover) beginReturn()
        else showScene(covered ? 'next' : 'arcade')
      }
      if (playhead === end && direction > 0) finish()
      else if (playhead === 0 && direction < 0) beginReturn()
    }
    status()
    const arrival = reduced.matches ? 1 : smooth(playhead / 520)
    dialog.style.setProperty('--game-hud', arrival * (1 - smooth(gateProgress() / coverPoint)))
    return true
  }

  return { start, tick, gateProgress, fade: () => fade, open: () => dialog.open, frame }
}
