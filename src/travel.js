import { coverPoint, firstFrameDistance, prepareFilm, reel } from './film.js'
import { clamp, mix, smooth } from './pose.js'
import { chime, whoosh } from './sound.js'

export function initTravel(reduced) {
  const dialog = document.querySelector('#travel')
  const back = document.querySelector('#travel-back')
  const caption = document.querySelector('.reel-caption')
  const title = document.querySelector('#reel-title')
  const note = document.querySelector('#reel-note')
  const medium = document.querySelector('#reel-medium')
  const reelDuration = 9600
  const exposureDuration = 1220
  const end = reelDuration + exposureDuration
  const returnDuration = 470
  let showScene, onEnd, last, playhead, direction, speed, boost, revealed, returning, fade
  let paused, previous, changed, gesture, lastInput, touchY, backAtCover

  const exposure = () => clamp((playhead - reelDuration) / exposureDuration)
  const distance = () => (playhead / reelDuration) * 5.14 + firstFrameDistance

  function showCaption(index) {
    const entry = reel[index]
    title.textContent = entry.project.title
    note.textContent = entry.note
    medium.textContent = entry.project.type
    if (!reduced.matches) {
      caption.getAnimations().forEach(animation => animation.cancel())
      caption.animate(
        [{ transform: 'translateY(7px)' }, { transform: 'none' }],
        { duration: 380, easing: 'ease-out' },
      )
    }
  }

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
    prepareFilm()
    dialog.style.setProperty('--reel-caption', reduced.matches ? 1 : 0)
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
      // Run the exposure back over the seam before restoring the previous section.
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
      playhead = Math.max(0, Math.min(reelDuration, playhead + sign * reelDuration * (amount || 0.18)))
      if (playhead === 0 && sign < 0) beginReturn()
      else if (playhead === reelDuration) {
        showScene('next')
        finish()
      }
      return
    }
    paused = false
    boost = Math.min(1.23, boost + amount)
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
        playhead = Math.max(playhead, reelDuration)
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
      dialog.style.setProperty('--reel-caption', 1 - smooth(fade * 2.1))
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
      // Keep the reel moving on the same clock as the light sweep.
      playhead = Math.max(0, Math.min(end, playhead + dt * speed))
      if (before < reelDuration && playhead >= reelDuration && speed > 0) whoosh('enter')
      const covered = exposure() >= coverPoint
      if (covered !== revealed) {
        revealed = covered
        if (!covered && backAtCover) beginReturn()
        else showScene(covered ? 'next' : 'reel')
      }
      if (playhead === end && direction > 0) finish()
      else if (playhead === 0 && direction < 0) beginReturn()
    }
    const arrival = reduced.matches ? 1 : smooth(playhead / 560)
    dialog.style.setProperty('--reel-caption', arrival * (1 - smooth(exposure() / coverPoint)))
    const current = Math.min(reel.length - 1, Math.max(0, Math.round(distance())))
    if (current !== previous) {
      previous = current
      showCaption(current)
      chime(current)
    }
    return true
  }

  return {
    start,
    tick,
    exposure,
    fade: () => fade,
    open: () => dialog.open,
    distance,
  }
}
