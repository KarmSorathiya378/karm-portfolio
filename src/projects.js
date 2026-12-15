import { paint } from './art.js'
import { projects } from './content.js'
import { chime } from './sound.js'

const get = (selector) => document.querySelector(selector)
const cover = get('#turn')
const panel = get('#project')
const piece = get('#piece')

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
    if (r + g + b < 105) continue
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

  function preload(url) {
    const image = new Image()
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
    view = (selected + views.length) % views.length
    piece.setAttribute('aria-label', views[view].alt)
    get('#views').childNodes.forEach((button, i) => button.setAttribute('aria-pressed', view === i))
    chime(view + 2)
    reveal(piece, piece)
  }

  document.addEventListener('keydown', (event) => {
    if (get('#work').inert || event.altKey || event.metaKey || event.ctrlKey) return
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return
    const offset = event.key === 'ArrowLeft' ? -1 : 1
    if (panel.open) selectView(view + offset)
  })

  function open() {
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
    reveal(images.get(data.cover), piece)
    if (reduced.matches) return
    const from = cover.getBoundingClientRect()
    const to = piece.getBoundingClientRect()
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
    piece.animate([{ transform: origin }, { transform: 'none' }], {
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
    panel.animate([{ backgroundColor: '#19191800' }, { backgroundColor: '#191918' }], { duration: 420 })
  }
  get('#open-project').onclick = open
  get('.close').onclick = get('.back').onclick = () => panel.close()
  panel.addEventListener('close', () => {
    start = -Infinity
    dirty = true
  })

  function draw(time, changed) {
    const still = reduced.matches
    const canvas = piece
    const image = images.get(data.views[view].image)
    if (!image.naturalWidth) return
    const age = Math.max(0, Math.min(1, (performance.now() - start) / 960))
    if (!dirty && !changed) {
      if (still || time - lastFrame < 0.024) return
      if (age === 1 && lastFrame * 1000 - start >= 960) return
    }
    lastFrame = time
    dirty = false
    const fold = still ? 0 : Math.sin(age * Math.PI)
    paint(canvas, image, time, fold)
    if (age >= 1 || still) return
    const ctx = canvas.getContext('2d')
    ctx.globalAlpha = (1 - age) ** 2
    for (const mote of dust) {
      const x = canvas.width * (mote.x + age * mote.drift)
      const y = canvas.height * (mote.y + 0.7 * age * age - age * mote.velocity)
      const size = 7 * (1 - age)
      ctx.fillStyle = mote.color
      ctx.fillRect(x, y, size, size)
    }
    ctx.globalAlpha = 1
  }
  return { draw }
}
