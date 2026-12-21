import { initKeyboard } from './keyboard.js'
import { initTravel } from './travel.js'
import { initPlayer } from './player.js'
import { initJourney } from './journey.js'
import { profile, projects as discCatalog } from './content.js'
import { initProjects } from './projects.js'
import { initAudio, chime } from './sound.js'
import { initMachine } from './machine.js'
import { screenEntry, smooth } from './pose.js'

const get = (selector) => document.querySelector(selector)
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const chapters = [...document.querySelectorAll('main section')]
const frames = chapters.map((section) => section.querySelector('.stage'))
const links = [...document.querySelectorAll('nav a')]
const markers = [...document.querySelectorAll('.steps a')]
const explore = get('.explore')
const scrollNote = get('#scroll-note')
const exploreLabel = get('#explore-label')
const viewer = get('#project')
const typing = get('#typing')
const startup = get('#startup')
startup.hidden = reduced.matches
const travel = initTravel(reduced)
const journey = initJourney(reduced)
const machine = initMachine(reduced, navigate, tipCup, (index) => player.choose(index))
const projects = initProjects(reduced)
const discSlug = new URLSearchParams(location.search).get('disc')
const initialDisc = discCatalog.findIndex(({ slug }) => slug === discSlug)
const player = initPlayer(machine, projects, reduced, arriveAtWork, Math.max(0, initialDisc))

// Wait for the first rendered pose and fonts, with a bounded fallback for slow networks.
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
async function boot() {
  if (startup.hidden) return
  await Promise.race([
    Promise.allSettled([document.fonts.ready, machine.ready, get('#poster').decode(), wait(560)]),
    wait(2300),
  ])
  startup.classList.add('ready')
  await wait(480)
  startup.hidden = true
}
boot()
function arriveAtWork() {
  clearTimeout(settleTimer)
  transition = null
  position = 2
  destination = 2
  window.scrollTo({ top: chapters[2].offsetTop, behavior: 'instant' })
  compose(position)
  dirty = true
  settle()
}
viewer.addEventListener('close', () => {
  dirty = true
  compose(2)
  if (!reduced.matches)
    document.querySelector('#work .copy').animate(
      [
        { opacity: 0, transform: 'translateY(14px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 460, easing: 'ease-out' },
    )
})
const signature = get('#signature')
function sign() {
  signature.classList.add('signed')
  if (reduced.matches) return
  let delay = 0
  signature.querySelectorAll('path').forEach((path, i) => {
    const duration = [540, 1020, 360, 220][i]
    path.getAnimations().forEach((a) => a.cancel())
    path.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], {
      delay,
      duration,
      fill: 'backwards',
      easing: 'ease-in-out',
    })
    delay += duration + 46
  })
}
signature.onclick = sign
let signed = false
function tipCup(button) {
  if (journey.busy()) return
  transition = null
  clearTimeout(settleTimer)
  journey.spill(button, machine, arriveAtWork)
}
const root = document.documentElement
const colors = [
  [224, 219, 252],
  [20, 45, 39],
  [176, 231, 216],
  [255, 210, 146],
  [255, 104, 48],
]
const screenLight = [248, 233, 212]
const labels = ['', 'Pick a disc', 'About me', 'Get in touch', 'Back to top']
let height = chapters[0].offsetHeight
let active = -1
let last = 0
let dirty = true
let position

initAudio(get('#sound'))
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
  if (index === 2) projects.prepare()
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
  scrollNote.hidden = index !== 0
  exploreLabel.hidden = index === 0
  exploreLabel.textContent = labels[index]
  if (index === 0) explore.setAttribute('aria-label', 'Scroll slowly or open Design and code')
  else explore.removeAttribute('aria-label')
  get('#chapter').textContent = ['Intro', 'Process', 'Work', 'About', 'Contact'][index]
  root.style.setProperty('--fg', index === 1 ? 'var(--paper)' : 'var(--ink)')
  root.style.setProperty('--accent', index === 4 ? 'var(--paper)' : 'var(--orange)')
  const meta = get('meta[name="theme-color"]')
  meta.content = 'rgb(' + colors[index].join(',') + ')'
}

function compose(progress) {
  if (progress > 3.94 && !signed) {
    sign()
    signed = true
  }
  if (progress < 3.6 && signed) {
    signed = false
    signature.classList.remove('signed')
  }
  root.style.setProperty('--progress', progress / 4)
  const nearest = Math.round(progress)
  if (active !== nearest) enter(nearest)
  const left = Math.min(chapters.length - 2, Math.floor(progress))
  const blend = smooth((progress - left - 0.18) / 0.64)
  const reversing = destination === 0 && document.body.classList.contains('approaching-screen')
  const entering =
    !reduced.matches && progress > 0.05 && progress <= screenEntry &&
    (destination === 1 || (active === 0 && (destination === null || reversing)))
  const color = entering
    ? colors[0].map((start, i) => Math.round(start + (screenLight[i] - start) * smooth(progress / screenEntry)))
    : colors[left].map((start, i) => Math.round(start + (colors[left + 1][i] - start) * blend))
  root.style.setProperty('--bg', 'rgb(' + color.join(',') + ')')
  const dusk = entering ? smooth((progress - 0.07) / 0.28) : smooth((progress - 0.12) / 0.38)
  root.style.setProperty('--day', 1 - dusk)
  document.body.classList.toggle('approaching-screen', entering)
  if (entering) root.style.setProperty('--desk-chrome', 1 - smooth((progress - 0.14) / 0.18))
  frames.forEach((frame, i) => {
    const offset = i - progress
    const alpha =
      i < 2 && progress < 1
        ? 1 - smooth((Math.abs(offset) - 0.035) / 0.245)
        : 1 - smooth((Math.abs(offset) - 0.12) / 0.347)
    frame.style.visibility = alpha > 0.001 ? 'visible' : 'hidden'
    frame.style.opacity = alpha
    if (alpha > 0) frame.style.transform = 'translateY(' + offset * 46 + 'svh)'
  })
  machine.arrange(progress, nearest, blend, left, entering)
}

function measure() {
  const previousHeight = height
  height = chapters[0].offsetHeight
  if (travel.open() && position === screenEntry) window.scrollTo(0, height * position)
  else if (active >= 0 && previousHeight !== height) {
    transition = null
    window.scrollTo(0, chapters[destination ?? active].offsetTop)
  }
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
let transition = null
let armed = true
function park() {
  transition = null
  destination = null
  clearTimeout(settleTimer)
  touching = false
  dirty = true
}
initKeyboard(park, reduced, (index) => player.choose(index))
function visitMechanism(replay = false) {
  const positions = { source: replay ? 3 : 0, mechanism: replay ? 3 : screenEntry, next: replay ? 3 : 1 }
  park()
  armed = false
  if (!replay) {
    position = positions.mechanism
    window.scrollTo(0, height * position)
    compose(position)
  }
  travel.start(
    (scene) => {
      // Swap camera poses while the gate covers the view.
      position = positions[scene]
      window.scrollTo({ top: chapters[position]?.offsetTop ?? height * position, behavior: 'instant' })
      compose(position)
      machine.update(reduced.matches ? 0 : performance.now() / 1000, 16, true)
    },
    () => {
      dirty = true
      settle()
    },
  )
}
get('#replay').onclick = () => visitMechanism(true)
function navigate(index) {
  if (!chapters[index] || journey.busy() || player.busy()) return
  clearTimeout(settleTimer)
  destination = index
  const top = chapters[index].offsetTop
  const distance = Math.abs(scrollY - top) / height
  if (reduced.matches || distance < 0.01) {
    transition = null
    window.scrollTo({ top, behavior: 'instant' })
    settle()
    return
  }
  transition = {
    start: performance.now(),
    from: scrollY,
    top,
    duration:
      active === 0 && index === 1
        ? 3180 * Math.sqrt(distance)
        : Math.min(2860, (Math.min(index, active) === 0 ? 2820 : 1570) * Math.sqrt(distance)),
  }
}
for (const link of document.querySelectorAll('a[href^="#"]')) {
  link.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
    event.preventDefault()
    if (active === 0 && link.hash === '#work' && !get('.objects').hidden) tipCup(get('[data-object="mug"]'))
    else navigate(chapters.indexOf(get(link.hash)))
  })
}
window.addEventListener('keydown', (event) => {
  if (event.defaultPrevented || get('dialog[open]') || event.metaKey || event.ctrlKey || event.altKey) return
  if (player.busy()) {
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(event.key))
      event.preventDefault()
    return
  }
  if (journey.busy()) {
    if (['Enter', ' ', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(event.key))
      event.preventDefault()
    return
  }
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
    if (get('dialog[open]') || player.busy()) return
    transition = null
    touching = true
    destination = null
    startIndex = active
    clearTimeout(settleTimer)
  },
  { passive: true },
)
function settle() {
  clearTimeout(settleTimer)
  if (get('dialog[open]') || touching || transition) return
  settleTimer = setTimeout(() => {
    const location = Math.max(0, Math.min(chapters.length - 1, scrollY / height))
    const nearest = Math.round(location)
    const travel = location - startIndex
    // Slow frames during a multi-chapter jump can outlast the idle timer.
    // Keep the clicked destination until arrival or a new user gesture.
    if (destination !== null && Math.abs(scrollY - chapters[destination].offsetTop) > 1) return
    if (destination === null && Math.abs(travel) > Math.min(0.105, 70 / height) && Math.abs(travel) < 0.5) {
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
  }, 215)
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
// Accumulate high-resolution trackpad deltas into a single chapter move.
// The tail of a fling cannot race through the remaining chapters.
let wheelTotal = 0,
  lastWheel = -Infinity
window.addEventListener(
  'wheel',
  (event) => {
    if (
      event.defaultPrevented ||
      get('dialog[open]') ||
      event.ctrlKey ||
      Math.abs(event.deltaX) > Math.abs(event.deltaY)
    )
      return
    if (journey.busy() || player.busy()) {
      event.preventDefault()
      return
    }
    if (reduced.matches) {
      destination = null
      return
    }
    event.preventDefault()
    const now = performance.now()
    if (now - lastWheel > 180) wheelTotal = 0
    lastWheel = now
    const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? height : 1)
    if (
      transition &&
      (Math.sign(transition.top - transition.from) === Math.sign(delta) || now - transition.start < 300)
    )
      return
    if (Math.sign(wheelTotal) !== Math.sign(delta)) wheelTotal = 0
    wheelTotal += delta
    if (Math.abs(wheelTotal) < 32) return
    const next = transition ? Math.round(transition.from / height) : active + Math.sign(wheelTotal)
    wheelTotal = 0
    navigate(next)
  },
  { passive: false },
)

function tick(ms) {
  requestAnimationFrame(tick)
  const dt = Math.min(100, ms - last)
  if (dt < 14 && !dirty) return
  last = ms
  if (travel.open()) {
    const redraw = travel.tick(ms)
    if (redraw || dirty) journey.draw(ms, position, true, travel.frame(), travel.gateProgress(), travel.fade())
    dirty = !travel.open()
    return
  }
  if (typing.open) return
  if (transition) {
    const progress = Math.min(1, Math.max(0, (ms - transition.start) / transition.duration))
    window.scrollTo({
      top: transition.from + (transition.top - transition.from) * smooth(progress),
      behavior: 'instant',
    })
    if (progress === 1) {
      transition = null
      settle()
    }
    dirty = true
  }
  const loading = player.busy()
  if (loading) {
    if (!player.waiting()) dirty = true
    player.tick(ms)
    if (scrollY !== chapters[2].offsetTop) window.scrollTo(0, chapters[2].offsetTop)
  }
  const raw = Math.min(chapters.length - 1, Math.max(0, scrollY / height))
  const moving = position !== raw
  if (reduced.matches || position === undefined || Math.abs(position - raw) < 0.0005) position = raw
  else {
    const movement = (raw - position) * (1 - Math.exp(-dt / 104))
    const limit = transition ? Infinity : dt / (position < 1 ? 1210 : 800)
    position += Math.max(-limit, Math.min(limit, movement))
  }
  if (position < 0.04) armed = true
  if (armed && position >= screenEntry) {
    armed = false
    if (
      !reduced.matches &&
      active === 0 &&
      (destination === 1 || destination === null) &&
      !journey.busy() &&
      !loading
    ) {
      visitMechanism()
      journey.draw(ms, position, true, travel.frame())
      return
    }
  }
  if (!viewer.open && (moving || dirty)) compose(reduced.matches ? Math.round(position) : position)
  const t = reduced.matches ? 0 : ms / 1000
  if (viewer.open) projects.draw(t, dirty)
  if (!viewer.open) {
    machine.update(t, dt, dirty || moving)
    journey.draw(ms, reduced.matches ? Math.round(position) : position, dirty, undefined, 0, 0, machine.glass())
  }
  dirty = false
}
// A bookmarked chapter starts at its own camera pose, bypassing the intro.
const initial =
  chapters.find((section) => '#' + section.id === location.hash) ??
  (initialDisc >= 0 ? get('#work') : null)
if (initial) window.scrollTo({ top: initial.offsetTop, behavior: 'instant' })
tick(performance.now())
