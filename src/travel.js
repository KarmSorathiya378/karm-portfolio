import { stops } from './content.js'
import { chime } from './sound.js'

export function initTravel(reduced) {
  const dialog = document.querySelector('#travel')
  const get = (selector) => dialog.querySelector(selector)
  const hold = get('#hold')
  const next = get('#next-stop')
  const track = get('#track')
  let index, paused, done, last, elapsed, lastWheel
  const duration = 7200
  const imageViewer = document.querySelector('#inspection')
  let resumeAfterImage = false
  get('#slide').onclick = () => {
    resumeAfterImage = !paused
    setPaused(true)
    const image = imageViewer.querySelector('img')
    image.src = stops[index].image
    image.alt = stops[index].alt
    imageViewer.showModal()
  }
  imageViewer.onclick = () => imageViewer.close()
  imageViewer.onclose = () => {
    if (resumeAfterImage) setPaused(false)
  }
  get('#stop-link').onfocus = () => setPaused(true)
  const segments = stops.map((stop, i) => {
    const button = document.createElement('button')
    button.setAttribute('aria-label', 'Show ' + stop.title)
    button.onclick = () => show(i)
    track.append(button)
    return button
  })
  function setPaused(state) {
    paused = state
    hold.textContent = paused ? 'Resume' : 'Pause'
    dialog.classList.toggle('paused', state)
  }
  function show(i) {
    if (i >= stops.length) return finish()
    index = i
    elapsed = 0
    last = performance.now()
    const stop = stops[i]
    chime(i + 1)
    get('#stop-index').textContent = '0' + (i + 1) + ' / 0' + stops.length + '   ·   ' + stop.tag
    get('#stop-title').textContent = stop.title
    get('#stop-info').textContent = stop.copy
    get('#slide').setAttribute('aria-label', 'Enlarge ' + stop.title + ' screenshot')
    get('#stop-shot').src = stop.image
    get('#stop-shot').alt = stop.alt
    get('#stop-link').href = stop.link
    get('#stop-link span').textContent = stop.link.includes('github.com')
      ? 'View on GitHub'
      : 'Visit Marshell'
    next.querySelector('span').textContent = i === stops.length - 1 ? 'Continue' : 'Next'
    segments.forEach((button, n) => {
      button.setAttribute('aria-current', n === i ? 'step' : 'false')
      button.style.setProperty('--fill', n < i ? 1 : 0)
    })
    if (reduced.matches) return
    const motion = { duration: 740, easing: 'cubic-bezier(.15,.72,.22,1)' }
    get('#slide').animate(
      [
        { opacity: 0, transform: 'rotateY(-24deg) translateZ(-750px) rotate(5deg)' },
        { opacity: 1, transform: 'rotateY(-9deg) rotate(2deg)' },
      ],
      motion,
    )
    get('.stop-copy').animate(
      [
        { opacity: 0, transform: 'translateY(24px)' },
        { opacity: 1, transform: 'none' },
      ],
      motion,
    )
  }
  function start(callback) {
    done = callback
    dialog.showModal()
    setPaused(reduced.matches)
    lastWheel = performance.now()
    show(0)
    for (const stop of stops.slice(1)) new Image().src = stop.image
  }
  function finish() {
    if (!dialog.open) return
    dialog.close()
    done()
  }
  function tick(ms) {
    if (!paused && !document.hidden) elapsed += Math.min(150, Math.max(0, ms - last))
    last = ms
    if (paused) return
    segments[index].style.setProperty('--fill', Math.min(1, elapsed / duration))
    if (elapsed >= duration) show(index + 1)
  }
  dialog.oncancel = (e) => {
    e.preventDefault()
    finish()
  }
  get('#skip-travel').onclick = finish
  hold.onclick = () => setPaused(!paused)
  next.onclick = () => show(index + 1)
  dialog.onkeydown = (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return
    e.preventDefault()
    if (!e.repeat) show(['ArrowRight', 'ArrowDown'].includes(e.key) ? index + 1 : Math.max(0, index - 1))
  }
  dialog.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || dialog.scrollHeight > dialog.clientHeight + 2) return
      e.preventDefault()
      const time = performance.now()
      if (time - lastWheel >= 950 && Math.abs(e.deltaY) > 16) {
        lastWheel = time
        show(e.deltaY > 0 ? index + 1 : Math.max(0, index - 1))
      }
    },
    { passive: false },
  )
  return { start, tick, open: () => dialog.open, paused: () => paused }
}
