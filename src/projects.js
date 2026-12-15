import { paint } from './art.js'
import { projects } from './content.js'
import { chime } from './sound.js'

const get = (selector) => document.querySelector(selector)
const cover = get('#turn')
const panel = get('#project')
const piece = get('#piece')
const sheet = get('#fabric')
const swatch = get('.swatch')

function resize(canvas) {
  const cssWidth = canvas.clientWidth
  const cssHeight = canvas.clientHeight
  const scale = Math.min(devicePixelRatio, 2, 1600 / cssWidth, 900 / cssHeight)
  canvas.width = Math.round(cssWidth * scale)
  canvas.height = Math.round(cssHeight * scale)
}

function dissolve(canvas) {
  const stamp = document.createElement('canvas')
  stamp.width = 85
  stamp.height = 54
  const sample = stamp.getContext('2d')
  sample.drawImage(canvas, 0, 0, 85, 54)
  const pixels = sample.getImageData(0, 0, 85, 54).data
  const dust = []
  for (let i = 0; i < pixels.length; i += 4) {
    const [r, g, b] = pixels.subarray(i, i + 3)
    if (pixels[i + 3] < 100 || r + g + b < 72) continue
    dust.push({
      x: ((i / 4) % 85) / 85,
      y: Math.floor(i / (4 * 85)) / 54,
      drift: Math.random() * 0.4 - 0.2,
      velocity: 0.1 + Math.random() * 0.43,
      color: 'rgb(' + [r, g, b].join(',') + ')',
    })
  }
  return dust
}

export function initProjects(reduced) {
  const data = projects[0]
  let view = 0
  let dirty = true
  let dust = []
  let start = -Infinity
  let lastFrame = -1
  const images = new Map()
  let fabric
  let drag
  let target = 0
  let release = false
  const touch = { x: 0.5, y: 0.5, dx: 0, dy: 0, force: 0 }
  function reset() {
    drag = null
    release = false
    target = 0
    touch.force = touch.dx = touch.dy = 0
  }

  // Reserve the second WebGL context for visitors who reach the project.
  let prepared = false
  function prepare() {
    if (prepared || reduced.matches || !sheet.getContext('webgl2', { alpha: true, antialias: true })) return
    prepared = true
    import('./fabric.js')
      .then(({ createFabric }) => {
        fabric = createFabric(sheet)
      })
      .catch(() => {
        fabric = null
      })
  }
  sheet.addEventListener('webglcontextlost', () => {
    fabric = null
    sheet.hidden = true
    dirty = true
  })
  function wave(event) {
    if (reduced.matches || !event.isPrimary) return
    const r = piece.getBoundingClientRect()
    const x = (event.clientX - r.left) / r.width
    const y = (event.clientY - r.top) / r.height
    if (drag) {
      drag.dx = 0.13 * Math.tanh((x - touch.x) * 7)
      drag.dy = 0.19 * Math.tanh((y - touch.y) * 5)
    } else {
      touch.x = x
      touch.y = y
      target = 0.34
      release = true
    }
    dirty = true
  }
  piece.onpointermove = wave
  piece.onpointerdown = (event) => {
    if (event.button !== 0 || !event.isPrimary || reduced.matches) return
    piece.setPointerCapture(event.pointerId)
    wave(event)
    drag = { dx: 0, dy: 0 }
    target = 1
    release = false
    chime(2)
  }
  piece.onpointerleave = () => {
    if (!drag) target = 0
  }
  piece.onlostpointercapture = () => {
    target = 0
    drag = null
    release = true
  }

  function preload(url) {
    const image = new Image()
    image.fetchPriority = 'low'
    image.onload = () => (dirty = true)
    image.src = url
    images.set(url, image)
  }

  for (const data of projects) {
    preload(data.cover)
    for (const item of data.views) preload(item.image)
  }

  const updateSize = () => {
    if (panel.open) resize(piece)
    dirty = true
  }
  window.addEventListener('resize', updateSize)
  updateSize()

  function reveal(from, to) {
    dirty = true
    if (reduced.matches) return
    dust = from.width ? dissolve(from) : []
    start = performance.now()
    to.animate(
      [
        { filter: 'grayscale(1)', opacity: 0.26 },
        { filter: 'grayscale(0)', opacity: 1 },
      ],
      { duration: 990, easing: 'ease-out' },
    )
  }

  get('#work-title').textContent = data.title
  get('#project-description').textContent = data.teaser

  function selectView(selected) {
    const views = data.views
    const previous = images.get(views[view].image)
    view = (selected + views.length) % views.length
    piece.setAttribute('aria-label', views[view].alt)
    get('#views').childNodes.forEach((button, i) => button.setAttribute('aria-pressed', view === i))
    chime(view + 2)
    reveal(previous, swatch)
  }

  document.addEventListener('keydown', (event) => {
    if (get('#work').inert || event.altKey || event.metaKey || event.ctrlKey) return
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return
    const offset = event.key === 'ArrowLeft' ? -1 : 1
    if (panel.open) selectView(view + offset)
  })

  function open() {
    prepare()
    get('#detail-title').textContent = data.title
    get('#medium').textContent = data.medium
    get('#description').textContent = data.description
    get('#visit').href = data.url
    get('#source').href = data.source
    get('#source').hidden = !data.source
    view = 0
    piece.setAttribute('aria-label', data.views[0].alt)
    get('#views').replaceChildren(
      ...data.views.map((item, i) => {
        const button = document.createElement('button')
        button.textContent = item.label
        button.setAttribute('aria-pressed', i === 0)
        button.onclick = () => selectView(i)
        return button
      }),
    )
    chime(4)
    panel.showModal()
    panel.scrollTop = 0
    updateSize()
    reveal(images.get(data.cover), swatch)
    if (reduced.matches) return
    const from = cover.getBoundingClientRect()
    const to = swatch.getBoundingClientRect()
    const origin =
      'translate(' +
      (from.x - to.x) +
      'px,' +
      (from.y - to.y) +
      'px) scale(' +
      from.width / to.width +
      ',' +
      from.height / to.height +
      ')'
    swatch.animate([{ transform: origin }, { transform: 'none' }], {
      duration: 880,
      easing: 'cubic-bezier(.22,.66,.2,1)',
    })
    get('.notes').animate(
      [
        { opacity: 0, transform: 'translateY(20px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 470, delay: 260, fill: 'backwards', easing: 'ease-out' },
    )
    panel.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 390 })
  }
  get('#open-project').onclick = open
  get('.close').onclick = get('.back').onclick = () => panel.close()
  panel.addEventListener('close', () => {
    start = -Infinity
    reset()
    dirty = true
  })

  function draw(time, changed) {
    const still = reduced.matches
    const canvas = piece
    const image = images.get(data.views[view].image)
    if (!image.naturalWidth) return
    const age = Math.max(0, Math.min(1, (performance.now() - start) / 960))
    if (!dirty && !changed) {
      if (still || time - lastFrame < 0.014) return
      if (age === 1 && lastFrame * 1000 - start >= 960 && !target && !touch.force) return
    }
    const dt = Math.min(0.1, Math.max(0, time - lastFrame))
    lastFrame = time
    dirty = false
    if (still) reset()
    if (release) target *= Math.exp(-dt * 3.4)
    if (target < 0.003) target = 0
    const ease = 1 - Math.exp(-dt * (drag ? 16 : 6))
    touch.force += (target - touch.force) * ease
    touch.dx += ((drag?.dx || 0) - touch.dx) * ease
    touch.dy += ((drag?.dy || 0) - touch.dy) * ease
    if (!target && touch.force < 0.004) reset()
    const fold = still ? 0 : Math.sin(age * Math.PI) + 0.86 * touch.force
    // Return to a flat, readable screenshot when the wave settles.
    sheet.hidden = !fabric || fold < 0.002
    if (sheet.hidden) paint(canvas, image, time, fold)
    else {
      canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height)
      fabric(image, canvas.width, canvas.height, time, fold, touch)
    }
    if (age >= 1 || still) return
    const ctx = canvas.getContext('2d')
    ctx.globalAlpha = (1 - age) ** 2
    for (const mote of dust) {
      const x = canvas.width * (mote.x + age * mote.drift)
      const y = canvas.height * (mote.y + 0.7 * age * age - age * mote.velocity)
      const size = canvas.width * 0.0055 * (1 - age)
      ctx.fillStyle = mote.color
      ctx.beginPath()
      ctx.arc(x, y, size, 0, 2 * Math.PI)
      ctx.fill()
    }
    ctx.globalAlpha = 1
  }
  return { draw, prepare }
}
