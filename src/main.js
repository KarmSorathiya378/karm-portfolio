import { profile } from './content.js'
import { initProjects } from './projects.js'
import { initAudio, chime } from './sound.js'
import { initMachine } from './machine.js'

const get = (selector) => document.querySelector(selector)
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const chapters = [...document.querySelectorAll('main section')]
const frames = chapters.map((section) => section.querySelector('.stage'))
const links = [...document.querySelectorAll('nav a')]
const markers = [...document.querySelectorAll('.steps a')]
const explore = get('.explore')
const viewer = get('#project')
const machine = initMachine(reduced)
const projects = initProjects(reduced)
const root = document.documentElement
const colors = [
  [247, 245, 239],
  [194, 198, 251],
  [26, 26, 25],
  [255, 221, 166],
  [255, 104, 48],
]
const labels = ['Scroll to explore', 'Selected work', 'About me', 'Get in touch', 'Back to top']
let height = chapters[0].offsetHeight
let active = -1
let last = 0
let dirty = true
let position

initAudio(get('#sound'))
get('#contact-note').textContent = profile.contactNote
get('#mailto').textContent = profile.email
get('#github').href = profile.github
get('#mailto').href = 'mailto:' + profile.email
let timer
get('#copy-email').onclick = async () => {
  const status = get('#copied')
  clearTimeout(timer)
  try {
    await navigator.clipboard.writeText(profile.email)
    status.textContent = 'Copied!'
  } catch {
    getSelection().selectAllChildren(get('#mailto'))
    status.textContent = 'Email selected'
  }
  timer = setTimeout(() => (status.textContent = ''), 2000)
}

function enter(index) {
  if (active >= 0) chime(index)
  active = index
  chapters.forEach((section, i) => {
    section.classList.toggle('active', i === index)
    section.inert = i !== index
    if (i === index) markers[i].setAttribute('aria-current', 'step')
    else markers[i].removeAttribute('aria-current')
  })
  for (const link of links) {
    if (link.hash === '#' + chapters[index].id) link.setAttribute('aria-current', 'location')
    else link.removeAttribute('aria-current')
  }
  explore.hash = chapters[(index + 1) % chapters.length].id
  explore.classList.toggle('top', index === chapters.length - 1)
  get('#explore-label').textContent = labels[index]
  root.style.setProperty('--fg', index === 2 ? 'var(--paper)' : 'var(--ink)')
  root.style.setProperty('--accent', index === 4 ? 'var(--paper)' : 'var(--orange)')
  const meta = get('meta[name="theme-color"]')
  meta.content = 'rgb(' + colors[index].join(',') + ')'
}

function smooth(value) {
  const s = Math.min(1, Math.max(0, value))
  return s * s * (3 - 2 * s)
}

function compose(progress) {
  const nearest = Math.round(progress)
  if (active !== nearest) enter(nearest)
  const left = Math.min(chapters.length - 2, Math.floor(progress))
  const blend = smooth((progress - left - 0.18) / 0.64)
  const color = colors[left].map((start, i) => Math.round(start + (colors[left + 1][i] - start) * blend))
  root.style.setProperty('--bg', 'rgb(' + color.join(',') + ')')
  frames.forEach((frame, i) => {
    const offset = i - progress
    const alpha = 1 - smooth((Math.abs(offset) - 0.16) / 0.36)
    frame.style.visibility = alpha > 0.001 ? 'visible' : 'hidden'
    frame.style.opacity = alpha
    if (alpha > 0) frame.style.transform = 'translateY(' + offset * 46 + 'svh)'
  })
  machine.arrange(progress, nearest, blend, left)
}

function measure() {
  const previousHeight = height
  height = chapters[0].offsetHeight
  if (active >= 0 && previousHeight !== height) window.scrollTo(0, chapters[destination ?? active].offsetTop)
  dirty = true
}
window.addEventListener('resize', measure)
reduced.addEventListener('change', measure)
window.addEventListener('scroll', () => (dirty = true), { passive: true })

// Native scrolling keeps the virtual camera attached to the page, including
// on touch screens. Settle between scenes only after the gesture ends.
let settleTimer
let touching = false
let destination = null
function navigate(index) {
  if (!chapters[index]) return
  clearTimeout(settleTimer)
  destination = index
  window.scrollTo({ top: chapters[index].offsetTop, behavior: reduced.matches ? 'instant' : 'smooth' })
}
for (const link of document.querySelectorAll('a[href^="#"]')) {
  link.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
    event.preventDefault()
    navigate(chapters.indexOf(get(link.hash)))
  })
}
window.addEventListener('keydown', (event) => {
  if (viewer.open || event.metaKey || event.ctrlKey || event.altKey) return
  if (event.key === 'Home' || event.key === 'End') {
    event.preventDefault()
    navigate(event.key === 'Home' ? 0 : chapters.length - 1)
    return
  }
  if (event.key === ' ') destination = null
  const keys = { ArrowUp: -1, ArrowDown: 1, PageUp: -1, PageDown: 1 }
  if (!Object.hasOwn(keys, event.key)) return
  event.preventDefault()
  if (!event.repeat) navigate(active + keys[event.key])
})
let startIndex = 0
window.addEventListener(
  'touchstart',
  () => {
    touching = true
    destination = null
    startIndex = active
    clearTimeout(settleTimer)
  },
  { passive: true },
)
function settle() {
  clearTimeout(settleTimer)
  if (viewer.open || touching) return
  settleTimer = setTimeout(() => {
    const location = Math.max(0, Math.min(chapters.length - 1, scrollY / height))
    const nearest = Math.round(location)
    const travel = location - startIndex
    // Slow frames during a multi-chapter jump can outlast the idle timer.
    // Keep the clicked destination until arrival or a new user gesture.
    if (destination !== null && Math.abs(scrollY - chapters[destination].offsetTop) > 1) return
    if (destination === null && Math.abs(travel) > Math.min(0.072, 54 / height) && Math.abs(travel) < 0.5) {
      navigate(startIndex + Math.sign(travel))
    } else if (Math.abs(scrollY - chapters[nearest].offsetTop) > 1) {
      navigate(nearest)
    } else {
      destination = null
      startIndex = nearest
      const hash = nearest ? '#' + chapters[nearest].id : ''
      if (window.location.hash !== hash)
        history.replaceState(null, '', window.location.pathname + window.location.search + hash)
    }
  }, 160)
}
window.addEventListener(
  'touchend',
  () => {
    touching = false
    settle()
  },
  { passive: true },
)
window.addEventListener('touchcancel', () => (touching = false))
window.addEventListener('scroll', settle, { passive: true })
window.addEventListener(
  'wheel',
  () => {
    if (destination !== null) {
      destination = null
      startIndex = active
    }
  },
  { passive: true },
)

function tick(ms) {
  requestAnimationFrame(tick)
  const dt = Math.min(100, ms - last)
  if (dt < 14 && !dirty) return
  last = ms
  const raw = Math.min(chapters.length - 1, Math.max(0, scrollY / height))
  const moving = position !== raw
  if (reduced.matches || position === undefined || Math.abs(position - raw) < 0.0005) position = raw
  else position += (raw - position) * (1 - Math.exp(-dt / 68))
  if (moving || dirty) compose(reduced.matches ? Math.round(position) : position)
  const t = reduced.matches ? 0 : ms / 1000
  if (viewer.open) projects.draw(t, dirty)
  if (!viewer.open) machine.update(t, dt, dirty || moving)
  dirty = false
}
tick(performance.now())
