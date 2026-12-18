import { projects } from './content.js'
import { smooth, clamp } from './pose.js'
import { chime, whoosh } from './sound.js'

const tau = 2 * Math.PI
const ink = '#1a1633'
const foil = [
  '#a4b5bd',
  '#edf7ff',
  '#9ff5fc',
  '#c1a3fd',
  '#fed3e4',
  '#fff6b7',
  '#e7eee7',
  '#929aab',
  '#eff0fa',
  '#fefcfd',
  '#c7c8df',
  '#a298bd',
  '#ffe6ed',
  '#fcf8a5',
  '#85e6d7',
  '#a4b5bd',
]

// One printed surface, shared by the picker and the disc entering the drive.
export function printDisc(canvas, index) {
  const item = projects[index]
  const c = canvas.getContext('2d')
  canvas.width = canvas.height = 768
  c.translate(384, 384)
  function circle(r, color, stroke = 0) {
    c.beginPath()
    c.arc(0, 0, r, 0, tau)
    if (stroke) {
      c.lineWidth = stroke
      c.strokeStyle = color
      c.stroke()
    } else {
      c.fillStyle = color
      c.fill()
    }
  }
  const reflect = c.createConicGradient(-0.21, 0, 0)
  foil.forEach((color, i) => reflect.addColorStop(i / (foil.length - 1), color))
  circle(383, '#504b68')
  circle(380, '#fff')
  circle(376, reflect)
  circle(368, '#262041', 2)
  for (let r = 90; r < 370; r += 3) circle(r, r % 2 ? '#ffffff75' : '#0e042a3d', 1)
  circle(335, item.color)
  circle(335, ink, 3)
  c.save()
  c.beginPath()
  c.arc(0, 0, 334, 0, tau)
  c.clip()
  if (item.title === 'PC Builder Lab') {
    c.fillStyle = '#12489d'
    c.fillRect(-338, -338, 676, 676)
    for (let i = -6; i <= 6; i++) {
      c.fillStyle = '#6ac6ff70'
      c.fillRect(i * 52, -340, 2, 680)
      c.fillRect(-340, i * 52, 680, 2)
    }
    c.strokeStyle = '#91faff'
    c.lineWidth = 13
    for (const x of [-228, -192]) c.strokeRect(x, x, -2 * x, -2 * x)
    for (let i = -4; i <= 4; i++)
      for (let j = 0; j < 4; j++) {
        c.rotate(tau / 4)
        c.fillStyle = i % 2 ? '#fbffee' : '#35daff'
        c.fillRect(i * 43 - 10, -304, 20, 76)
      }
  } else if (item.title === '3DHV') {
    c.fillStyle = '#ffbf32'
    c.fillRect(-338, -338, 676, 676)
    for (let i = 0; i < 6; i++) {
      c.rotate(tau / 6)
      for (let j = 0; j < 5; j++) {
        c.fillStyle = j % 2 ? '#fff4be' : '#21183a'
        c.fillRect(-65, -300 + j * 27, 134, 14)
      }
    }
    circle(158, ink)
    circle(144, '#ff763b')
  } else if (item.sketch === 1) {
    for (let i = 0; i < 15; i++) {
      c.rotate(0.16)
      c.beginPath()
      c.ellipse(0, 0, 317, 128, 0, 0, tau)
      c.strokeStyle = i % 4 ? '#2b186e' : '#fef5ce'
      c.lineWidth = 4
      c.stroke()
    }
    for (let i = 0; i < 4; i++) {
      c.rotate(1.57)
      c.save()
      c.translate(251, 10)
      circle(i % 2 ? 26 : 39, i % 2 ? '#fcffaf' : ink)
      c.restore()
    }
  } else if (item.sketch === 2) {
    for (let i = 0; i < 12; i++) {
      c.rotate(tau / 12)
      c.beginPath()
      c.ellipse(0, -197, 67, 133, 0, 0, tau)
      c.fillStyle = i % 2 ? '#b10c48' : '#ffefe4'
      c.fill()
    }
    circle(136, '#ffca30')
  } else {
    c.fillStyle = ink
    c.fillRect(-371, 68, 750, 65)
    c.fillRect(-371, 143, 750, 20)
    c.fillRect(-371, 175, 750, 8)
    c.beginPath()
    for (const [x, y] of [
      [-131, -167],
      [-21, -287],
      [-43, -232],
      [30, -261],
      [12, -220],
      [137, -263],
      [29, -140],
      [47, -196],
      [-30, -166],
      [-13, -212],
    ])
      c.lineTo(x, y)
    c.fill()
    c.font = 'bold 61px "DM Sans", sans-serif'
    c.fillText('Marshell', -125, 248)
  }
  c.globalCompositeOperation = 'screen'
  c.globalAlpha = 0.34
  circle(335, reflect)
  c.restore()
  circle(121, ink)
  circle(113, reflect)
  circle(87, '#ffffff9c')
  circle(80, '#696a7b', 3)
  circle(57, '#f3f7ff', 6)
  circle(49, '#4b495e', 4)
  c.globalCompositeOperation = 'destination-out'
  circle(47, '#000')
}

export function initPlayer(machine, viewer, reduced, arrive, initialDisc = 0) {
  const discs = document.querySelector('#discs')
  const skip = document.querySelector('#skip')
  const status = document.querySelector('#player-status')
  const deck = document.querySelector('#deck')
  const eject = document.querySelector('#eject')
  const play = document.querySelector('#play')
  const cue = deck.querySelector('.cue')
  const background = [...document.querySelectorAll('header,main,footer,#machine')]
  let session
  let current = 0
  const insert = document.querySelector('#insert-disc')
  const title = document.querySelector('#record-title')
  function select(index, preview = true) {
    current = (index + projects.length) % projects.length
    Array.from(discs.children).forEach((button, i) => {
      let delta = i - current
      if (delta > 2) delta -= projects.length
      if (delta < -2) delta += projects.length
      button.style.setProperty('--slot', delta)
      button.style.setProperty('--depth', Math.abs(delta))
      button.style.zIndex = 4 - Math.abs(delta)
      button.setAttribute('aria-current', delta === 0)
    })
    title.textContent = projects[current].title
    insert.setAttribute('aria-label', 'Insert selected disc for ' + projects[current].title)
    machine.preview(preview ? current : -1)
  }
  document.querySelector('#prev-disc').onclick = () => select(current - 1)
  document.querySelector('#next-disc').onclick = () => select(current + 1)
  insert.onclick = () => choose(current)
  let downX,
    swiped = false
  discs.onpointerdown = (e) => {
    downX = e.clientX
    swiped = false
  }
  discs.onpointerup = (e) => {
    if (downX == null || Math.abs(e.clientX - downX) < 28) {
      downX = null
      return
    }
    swiped = true
    select(current + Math.sign(downX - e.clientX))
    downX = null
  }
  discs.onpointercancel = () => (downX = null)
  document.querySelector('#work').onkeydown = (e) => {
    if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return
    e.preventDefault()
    select(current + (e.key === 'ArrowRight' ? 1 : -1))
    discs.children[current].focus({ preventScroll: true })
  }
  function finish(open, throughScreen = false) {
    const { index, canvas, button } = session
    session = null
    background.forEach((el) => (el.inert = false))
    deck.hidden = true
    machine.playback(null)
    button.classList.remove('selected')
    document.body.classList.remove('reading')
    skip.hidden = true
    status.textContent = ''
    button.focus({ preventScroll: true })
    if (open) viewer.open(index, canvas, throughScreen)
    else arrive()
  }
  function choose(index) {
    if (session || document.querySelector('#project').open || document.body.classList.contains('pouring'))
      return
    arrive()
    if (index < 0) index = current
    const button = discs.children[index]
    const canvas = button.querySelector('canvas')
    const r = canvas.getBoundingClientRect()
    session = {
      index,
      canvas,
      button,
      image: viewer.preview(index),
      start: performance.now(),
      origin: {
        x: r.x + r.width / 2,
        y: r.y + r.height / 2,
        size: canvas.offsetWidth * (1 - Math.abs(Number(button.style.getPropertyValue('--slot'))) * 0.1),
      },
      stage: -1,
    }
    select(index, false)
    background.forEach((el) => (el.inert = true))
    deck.classList.remove('launching')
    deck.hidden = false
    play.hidden = cue.hidden = true
    play.setAttribute('aria-label', 'Press the TV power button to play ' + projects[index].title)
    chime(index)
    document.body.classList.add('reading')
    button.classList.add('selected')
    skip.hidden = false
    skip.focus({ preventScroll: true })
  }
  function tick(ms) {
    if (!session) return
    const elapsed = session.fast || reduced.matches ? 2540 : Math.max(0, ms - session.start)
    const launch = session.launch == null ? 0 : Math.max(0, ms - session.launch)
    if (session.launch != null && (launch >= 510 || reduced.matches)) return finish(true, !reduced.matches)
    const stage = session.launch != null ? 3 : elapsed < 1410 ? 0 : elapsed < 2540 ? 1 : 2
    if (stage === 2 && session.stage === 2) return
    if (stage !== session.stage) {
      const title = projects[session.index].title
      status.textContent = [
        'Inserting ' + title,
        'Reading ' + title,
        title + ' ready. Press the orange power button to play.',
        'Opening ' + title,
      ][stage]
      if (stage === 1) whoosh('drive')
      if (stage === 2) {
        chime(4)
        skip.hidden = true
        play.hidden = cue.hidden = false
        play.focus({ preventScroll: true })
      }
      session.stage = stage
    }
    machine.playback({
      ...session,
      center: smooth(elapsed / 930),
      flight: smooth(elapsed / 940),
      feed: smooth((elapsed - 955) / 460),
      read: clamp((elapsed - 1410) / 1130),
      press: Math.sin(Math.PI * clamp(launch / 275)),
      load: smooth((launch - 145) / 330),
    })
  }
  projects.forEach((data, i) => {
    const button = document.createElement('button')
    const canvas = document.createElement('canvas')
    printDisc(canvas, i)
    canvas.setAttribute('aria-hidden', 'true')
    const label = document.createElement('strong')
    label.textContent = data.title
    const tag = document.createElement('span')
    tag.textContent = data.type
    button.append(canvas, label, tag)
    button.setAttribute('aria-label', 'Insert ' + data.title + ' disc')
    button.title = data.title
    button.onclick = (e) => {
      if (!swiped || !e.detail) choose(i)
    }

    button.onpointerenter = (e) => {
      if (!session && e.pointerType === 'mouse') machine.preview(i)
    }
    button.onfocus = () => {
      if (!session && button.matches(':focus-visible')) select(i)
    }
    button.onpointerleave = () => {
      if (!session) machine.preview(current)
    }

    discs.append(button)
    document.fonts.ready.then(() => printDisc(canvas, i))
  })
  select(initialDisc, false)
  skip.onclick = () => {
    if (session) session.fast = true
  }
  eject.onclick = () => {
    if (session) finish(false)
  }
  play.onclick = () => {
    if (!session || session.stage !== 2 || session.launch != null) return
    session.launch = performance.now()
    deck.classList.add('launching')
    chime(2)
  }
  window.addEventListener('keydown', (event) => {
    if (!session) return
    if (event.key === 'Escape') {
      event.preventDefault()
      finish(false)
    } else if (event.key === 'Tab') {
      event.preventDefault()
      const active = skip.hidden ? play : skip
      if (document.activeElement !== eject || active.hidden) eject.focus()
      else active.focus()
    }
  })
  return {
    tick,
    choose,
    waiting: () => session?.stage === 2 && session.launch == null,
    busy: () => !!session,
  }
}
