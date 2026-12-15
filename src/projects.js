import { paint } from './art.js'
import { projects } from './content.js'
import { chime } from './sound.js'

const get = selector => document.querySelector(selector)
const cover = get('#artwork')
const preview = get('#preview')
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
      x: (i / 4 % 85) / 85, y: Math.floor(i / (4 * 85)) / 54,
      drift: Math.random() * .4 - .2, velocity: .1 + Math.random() * .43,
      color: 'rgb(' + [r, g, b].join(',') + ')',
    })
  }
  return dust
}

export function initProjects(reduced) {
  let index = 0
  let view = 0
  let dirty = true
  let dust = []
  let start = -Infinity
  let lastFrame = -1
  const pointer = {x: .5, y: .5, hover: 0}
  let hovering = false
  const images = new Map()

  function preload(url) {
    const image = new Image()
    image.onload = () => dirty = true
    image.src = url
    images.set(url, image)
  }

  for (const data of projects) {
    preload(data.cover)
    for (const item of data.views) preload(item.image)
  }

  const updateSize = () => {
    resize(preview)
    if (panel.open) resize(piece)
    dirty = true
  }
  window.addEventListener('resize', updateSize)
  updateSize()

  function reveal(from, to) {
    dirty = true
    if (reduced.matches) return
    dust = dissolve(from)
    start = performance.now()
    to.animate([
      {filter: 'grayscale(1)', opacity: .26}, {filter: 'grayscale(0)', opacity: 1},
    ], {duration: 990, easing: 'ease-out'})
  }

  function select(change) {
    if (change) {
      reveal(preview, preview)
      chime(2)
    }
    index = (index + change + projects.length) % projects.length
    const data = projects[index]
    get('#project-title').textContent = data.title
    get('#project-description').textContent = data.teaser
    get('#project-index').textContent = (index + 1) + ' / ' + projects.length
    cover.setAttribute('aria-label', 'Open ' + data.title)
    dirty = true
  }

  select(0)
  get('.project-controls').hidden = projects.length < 2
  get('#previous').onclick = () => select(-1)
  get('#next').onclick = () => select(1)

  function selectView(selected) {
    const views = projects[index].views
    view = (selected + views.length) % views.length
    piece.setAttribute('aria-label', views[view].alt)
    get('#views').childNodes.forEach((button, i) => button.setAttribute('aria-pressed', view === i))
    chime(view + 2)
    reveal(piece, piece)
  }

  document.addEventListener('keydown', event => {
    if (get('#work').inert || event.altKey || event.metaKey || event.ctrlKey) return
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return
    const offset = event.key === 'ArrowLeft' ? -1 : 1
    if (panel.open) selectView(view + offset)
    else if (projects.length > 1) select(offset)
  })

  function open() {
    const data = projects[index]
    get('#detail-title').textContent = data.title
    get('#medium').textContent = data.medium
    get('#description').textContent = data.description
    get('#visit').href = data.url
    get('#source').href = data.source
    get('#source').hidden = !data.source
    view = 0
    piece.setAttribute('aria-label', data.views[0].alt)
    get('#views').replaceChildren(...data.views.map((item, i) => {
      const button = document.createElement('button')
      button.textContent = item.label
      button.setAttribute('aria-pressed', i === 0)
      button.onclick = () => selectView(i)
      return button
    }))
    chime(4)
    panel.showModal()
    panel.scrollTop = 0
    updateSize()
    pointer.hover = 0
    hovering = false
    reveal(preview, piece)
    if (reduced.matches) return
    const from = preview.getBoundingClientRect()
    const to = piece.getBoundingClientRect()
    const origin = 'translate(' + (from.x - to.x) + 'px,' + (from.y - to.y) + 'px) scale(' +
      from.width / to.width + ',' + from.height / to.height + ')'
    piece.animate([{transform: origin}, {transform: 'none'}],
      {duration: 880, easing: 'cubic-bezier(.22,.66,.2,1)'})
    get('.notes').animate([{opacity: 0, transform: 'translateY(20px)'}, {opacity: 1, transform: 'none'}],
      {duration: 470, delay: 260, fill: 'backwards', easing: 'ease-out'})
    panel.animate([{backgroundColor: '#070e2100'}, {backgroundColor: '#070e21'}], { duration: 420 })
  }
  cover.onclick = open
  get('#open-project').onclick = open
  get('.close').onclick = get('.back').onclick = () => panel.close()
  panel.addEventListener('close', () => {
    start = -Infinity
    dirty = true
  })

  cover.onpointermove = event => {
    const bounds = cover.getBoundingClientRect()
    pointer.x = (event.clientX - bounds.left) / bounds.width
    pointer.y = (event.clientY - bounds.top) / bounds.height
    dirty = true
  }
  cover.onpointerenter = () => {
    hovering = true
    chime(1)
  }
  cover.onpointerleave = () => hovering = false

  function draw(time, changed) {
    const still = reduced.matches
    const canvas = panel.open ? piece : preview
    const data = projects[index]
    const image = images.get(panel.open ? data.views[view].image : data.cover)
    if (!image.naturalWidth) return
    const age = Math.max(0, Math.min(1, (performance.now() - start) / 960))
    if (!dirty && !changed) {
      if (still || time - lastFrame < .024) return
      if (age === 1 && !hovering && pointer.hover < .002 && lastFrame * 1000 - start >= 960) return
    }
    lastFrame = time
    dirty = false
    pointer.hover = still ? 0 : pointer.hover + (Number(hovering) - pointer.hover) * .15
    const fold = still ? 0 : Math.sin(age * Math.PI) + pointer.hover * .2
    paint(canvas, image, time, pointer, fold)
    if (age >= 1 || still) return
    const ctx = canvas.getContext('2d')
    ctx.globalAlpha = (1 - age) ** 2
    for (const mote of dust) {
      const x = canvas.width * (mote.x + age * mote.drift)
      const y = canvas.height * (mote.y + .7 * age * age - age * mote.velocity)
      const size = 7 * (1 - age)
      ctx.fillStyle = mote.color
      ctx.fillRect(x, y, size, size)
    }
    ctx.globalAlpha = 1
  }
  return {draw}
}
