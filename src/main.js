import { profile } from './content.js'
import { fly, resizeFlight } from './flight.js'
import { chime, initAudio } from './sound.js'
import { initProjects } from './projects.js'
import { initStudio } from './studio.js'

const get = selector => document.querySelector(selector)
const chapters = [...document.querySelectorAll('.chapter')]
const frames = chapters.map(section => section.querySelector('.frame'))
const nav = [...document.querySelectorAll('nav a')]
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const explore = get('.explore')
const track = get('.track i')
const viewer = get('#project')
const mouse = {x: 0, y: 0}
const target = {x: 0, y: 0}
let active = -1
let height
let dirty = true
let position
let lastTime = 0

document.title = profile.name + ' — ' + profile.role
get('[data-name]').textContent = profile.firstName
get('#intro-line').textContent = profile.intro
get('#story-title').textContent = profile.storyTitle
get('#story-line').textContent = profile.story
get('#contact-note').textContent = profile.contactNote || ''
get('#mailto').href = 'mailto:' + profile.email
get('#mailto').textContent = profile.email
let clearStatus
get('#copy-email').addEventListener('click', async () => {
  const status = get('#copied')
  clearTimeout(clearStatus)
  try {
    await navigator.clipboard.writeText(profile.email)
    status.textContent = 'Copied!'
  } catch {
    const selection = window.getSelection()
    selection.selectAllChildren(get('#mailto'))
    status.textContent = 'Email selected'
  }
  clearStatus = setTimeout(() => status.textContent = '', 2200)
})

initAudio(get('#sound'))
const projects = initProjects(reduced)
const studio = initStudio(reduced)
function resize() {
  height = chapters[0].getBoundingClientRect().height
  resizeFlight()
  dirty = true
}
resize()
window.addEventListener('resize', resize)
window.addEventListener('scroll', () => dirty = true, { passive: true })
reduced.addEventListener('change', () => dirty = true)
window.addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse' || event.target.closest('.spot')) return
  target.x = event.clientX / innerWidth * 2 - 1
  target.y = event.clientY / innerHeight * 2 - 1
})
document.addEventListener('pointerleave', () => target.x = target.y = 0)

const links = ['Scroll to explore', 'Selected work', 'About me', 'Get in touch', 'Back to top']
function enter(index) {
  if (active >= 0) chime(index)
  active = index
  chapters.forEach((section, i) => {
    section.classList.toggle('active', i === index)
    section.inert = i !== index
  })
  const current = index === 1 ? '#home' : '#' + chapters[index].id
  for (const link of nav) {
    if (link.hash === current) link.setAttribute('aria-current', 'page')
    else link.removeAttribute('aria-current')
  }
  explore.href = '#' + chapters[(index + 1) % chapters.length].id
  explore.classList.toggle('top', index === chapters.length - 1)
  get('#explore-label').textContent = links[index]
  get('#current').textContent = '0' + (index + 1)
  if (index >= 2) studio.load()
}

function navigate(destination) {
  destination.scrollIntoView({behavior: reduced.matches ? 'instant' : 'smooth'})
}

for (const link of document.querySelectorAll('a[href^="#"]')) {
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    navigate(get(link.hash))
  })
}

// A single wheel notch can be smaller than the browser's snap threshold.
// Group trackpad momentum into one gesture, leaving touch scrolling native.
let wheelDistance = 0
let previousWheel = -Infinity
let lastStep = -Infinity
window.addEventListener('wheel', event => {
  if (viewer.open || event.ctrlKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return
  event.preventDefault()
  const now = performance.now()
  const pause = now - previousWheel
  previousWheel = now
  if (pause > 140 || wheelDistance * event.deltaY < 0) wheelDistance = 0
  if (now - lastStep < 540 || (pause < 110 && now - lastStep < 1100)) return
  wheelDistance += event.deltaY * (event.deltaMode === 0 ? 1 : 34)
  if (Math.abs(wheelDistance) < 28) return
  const next = chapters[active + Math.sign(wheelDistance)]
  if (next) navigate(next)
  lastStep = now
  wheelDistance = 0
}, {passive: false})

let swipe
window.addEventListener('touchstart', event => {
  swipe = !viewer.open && event.touches.length === 1
    ? { y: event.touches[0].clientY, index: active }
    : null
}, {passive: true})
window.addEventListener('touchend', event => {
  if (!swipe || event.touches.length || viewer.open) return
  const distance = swipe.y - event.changedTouches[0].clientY
  const next = chapters[swipe.index + Math.sign(distance)]
  swipe = null
  if (next && Math.abs(distance) > Math.min(68, height * .13)) {
    requestAnimationFrame(() => navigate(next))
  }
}, {passive: true})

window.addEventListener('keydown', event => {
  if (viewer.open || event.metaKey || event.altKey || event.ctrlKey) return
  if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
  event.preventDefault()
  const next = chapters[active + (event.key === 'ArrowUp' ? -1 : 1)]
  if (next && !event.repeat) navigate(next)
})

function updateScenes(p, still) {
  const index = Math.round(p)
  if (active !== index) enter(index)
  track.style.transform = 'scaleX(' + (p + 1) / chapters.length + ')'
  frames.forEach((frame, i) => {
    const offset = i - p
    const distance = Math.abs(offset)
    const opacity = still ? Number(i === index) : Math.min(1, Math.max(0, (0.59 - distance) * 2.55))
    frame.style.visibility = opacity ? 'visible' : 'hidden'
    frame.style.opacity = opacity
    if (opacity) frame.style.transform = still ? '' : 'translate3d(0,' + offset * 36 + 'vh,0)'
  })
}

function tick(ms) {
  requestAnimationFrame(tick)
  const dt = Math.min(60, ms - lastTime)
  const still = reduced.matches
  if (dt < 14 && !dirty) return
  lastTime = ms
  const time = still ? 0 : ms / 1000
  const expected = Math.max(0, Math.min(chapters.length - 1, scrollY / height))
  const settled = position === expected
  if (still || position === undefined || Math.abs(expected - position) < .0005) position = expected
  else position += (expected - position) * (1 - Math.exp(-dt / 66))
  if (dirty || !settled) updateScenes(position, still)
  for (const key of ['x','y']) {
    const delta = target[key] - mouse[key]
    if (still) mouse[key] = 0
    else if (Math.abs(delta) < .002) mouse[key] = target[key]
    else mouse[key] += delta * (1 - Math.exp(-dt / 110))
  }
  if (!viewer.open && (!still || dirty)) fly(position, time, mouse, still)
  if (Math.abs(position - 2) < .64 || viewer.open) projects.draw(time, dirty)
  if (Math.abs(position - 3) < .65) studio.draw(time, mouse, dirty)
  dirty = false
}
tick(performance.now())
