import { createPrint } from './press-art.js'

const prints = {
  type: { title: 'Make it odd', palette: 0 },
  systems: { title: 'Look inside', palette: 1 },
  people: { title: 'Find your people', palette: 2 },
}

const palettes = [
  { name: 'Cobalt and vermilion', inks: ['#2736c1', '#ea512f'], table: '#dedfcf', heading: '#2736a3' },
  { name: 'Pine and marigold', inks: ['#1f553f', '#e78c15'], table: '#dfd8bf', heading: '#1f553f' },
  { name: 'Mulberry and turquoise', inks: ['#702757', '#00a69a'], table: '#ddd6d9', heading: '#702757' },
]

const canvas = document.querySelector('#print')
const bed = document.querySelector('#print-bed')
const slider = document.querySelector('#registration')
const offsetLabel = document.querySelector('#registration-value')
const inkButton = document.querySelector('#ink-button')
const saveButton = document.querySelector('#save-print')
const title = document.querySelector('#current-print')
const status = document.querySelector('#print-status')
const picker = document.querySelector('#print-picker')
const tabs = [...picker.querySelectorAll('button')]
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const legacyViews = ['display', 'type', 'sketchbook', 'tower', 'next', 'lamp']

function idFromLocation() {
  const id = location.hash.slice(1)
  return Object.hasOwn(prints, id) ? id : 'type'
}

function mount(renderer) {
  const state = Object.fromEntries(
    Object.entries(prints).map(([id, print]) => [id, { offset: 0, palette: print.palette }]),
  )
  let active = idFromLocation()
  let position = 0
  let fadeFrom = 0
  let frame = 0
  let last = 0
  let drag

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

  function draw(now) {
    frame = 0
    const dt = Math.min(Math.max(now - last, 0), 50)
    last = now
    const target = state[active].offset
    position += (target - position) * (reduced.matches ? 1 : 1 - Math.exp(-dt / 43))
    if (Math.abs(target - position) < 0.15) position = target
    const fade = reduced.matches || !fadeFrom ? 0 : clamp(1 - (now - fadeFrom) / 280, 0, 1)
    renderer.draw(position, fade ** 2)
    if (position !== target || fade > 0) schedule()
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw)
  }

  function refreshOffset() {
    const { offset } = state[active]
    slider.value = offset
    slider.setAttribute('aria-valuetext', offset === 0
      ? 'Aligned'
      : Math.abs(offset) + (offset > 0 ? ' pixels right' : ' pixels left'))
    offsetLabel.textContent = offset > 0 ? '+' + offset : String(offset)
  }

  function offsetTo(value) {
    state[active].offset = clamp(Math.round(value), Number(slider.min), Number(slider.max))
    refreshOffset()
    schedule()
  }

  function prepare(animate) {
    const palette = palettes[state[active].palette]
    for (const [name, value] of Object.entries({
      '--ink-a': palette.inks[0],
      '--ink-b': palette.inks[1],
      '--table': palette.table,
      '--ink-heading': palette.heading,
    })) document.documentElement.style.setProperty(name, value)
    inkButton.setAttribute('aria-label', 'Change inks. Current inks are ' + palette.name)
    if (animate) renderer.retain()
    fadeFrom = animate ? performance.now() : 0
    renderer.prepare(active, palette.inks)
    if (animate) schedule()
    else renderer.draw(position, 0)
  }

  function select(id, animate) {
    active = id
    position = state[id].offset
    title.textContent = prints[id].title
    for (const tab of tabs) {
      const selected = tab.dataset.print === id
      tab.setAttribute('aria-pressed', String(selected))
      document.querySelector('#note-' + tab.dataset.print).hidden = !selected
    }
    refreshOffset()
    prepare(animate)
  }

  select(active, false)
  canvas.hidden = false
  document.querySelector('#print-preview').hidden = true
  for (const id of ['print-picker', 'press-controls', 'drag-hint']) document.getElementById(id).hidden = false

  for (const tab of tabs) {
    tab.addEventListener('click', () => {
      const id = tab.dataset.print
      if (id === active) return
      select(id, true)
      const hash = id === 'type' ? '' : '#' + id
      history.replaceState(null, '', location.pathname + location.search + hash)
      status.textContent = prints[id].title + ' is on the press'
    })
  }

  window.addEventListener('hashchange', () => {
    const hash = location.hash.slice(1)
    if (legacyViews.includes(hash)) location.replace('/studio/workbench/' + location.search + location.hash)
    else select(idFromLocation(), true)
  })
  slider.addEventListener('input', () => offsetTo(Number(slider.value)))
  inkButton.addEventListener('click', () => {
    const current = state[active]
    current.palette = (current.palette + 1) % palettes.length
    prepare(true)
    status.textContent = palettes[current.palette].name + ' inks'
  })
  saveButton.addEventListener('click', () => {
    const name = 'karm-print-' + active + '.png'
    renderer.draw(state[active].offset, 0)
    canvas.toBlob(blob => {
      if (!blob) {
        status.textContent = 'The print could not be saved'
        return
      }
      const url = URL.createObjectURL(blob)
      const download = document.createElement('a')
      download.href = url
      download.download = name
      download.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      status.textContent = 'Your print is ready to save'
    }, 'image/png')
    position = state[active].offset
    fadeFrom = 0
  })

  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return
    drag = { id: event.pointerId, x: event.clientX, offset: state[active].offset }
    canvas.setPointerCapture(event.pointerId)
    bed.classList.add('dragging')
  })
  canvas.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return
    offsetTo(drag.offset + (event.clientX - drag.x) * canvas.width / canvas.clientWidth)
  })
  canvas.addEventListener('lostpointercapture', () => {
    drag = undefined
    bed.classList.remove('dragging')
  })
  canvas.addEventListener('dblclick', () => offsetTo(0))
}

if (legacyViews.includes(location.hash.slice(1))) {
  location.replace('/studio/workbench/' + location.search + location.hash)
} else {
  document.fonts.load('900 100px "DM Sans"').catch(() => {}).then(() => {
    const renderer = createPrint(canvas)
    if (renderer) mount(renderer)
  })
}
