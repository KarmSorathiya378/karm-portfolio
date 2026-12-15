import { paint, drawSketch, fitImage } from './art.js'
import { projects } from './content.js'
import { chime } from './sound.js'

const get = (selector) => document.querySelector(selector)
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
  let data = projects[0]
  let timecode = 0
  let paused = false
  let dragX
  const speed = get('#study-controls input')
  const pause = get('#pause')
  function playStudy(stop) {
    paused = stop
    pause.textContent = stop ? 'Play' : 'Pause'
  }
  pause.onclick = () => playStudy(!paused)
  speed.oninput = () => playStudy(false)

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
    if (data.sketch) {
      if (dragX !== undefined && event.isPrimary) {
        timecode += (event.clientX - dragX) * 0.043
        dragX = event.clientX
        dirty = true
      }
      return
    }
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
    if (event.button !== 0 || !event.isPrimary) return
    if (data.sketch) {
      piece.setPointerCapture(event.pointerId)
      dragX = event.clientX
      return
    }
    if (reduced.matches) return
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
    dragX = undefined
    target = 0
    drag = null
    release = true
  }

  function preload(url) {
    const image = new Image()
    image.fetchPriority = 'low'
    image.onload = () => {
      dirty = true
      if (panel.open) pointToImage()
    }
    image.src = url
    images.set(url, image)
  }

  for (const data of projects) {
    for (const item of data.views || []) preload(item.image)
  }

  // Offsets are local to .experiment, independent of the entrance animation.
  // Point to the fitted artwork, including its letterboxing, on every view.
  function pointToImage() {
    if (data.sketch || reduced.matches) return
    const image = images.get(data.views[view].image)
    if (!image.naturalWidth) return
    const pull = get('.pull')
    const w = swatch.clientWidth,
      h = swatch.clientHeight
    const scale = fitImage(image, w, h)
    const x = pull.offsetLeft - 7
    const y = pull.offsetTop + pull.offsetHeight * 0.62
    const tx = Math.min(x - w * 0.043, w * 0.5 + image.width * scale * 0.226)
    const ty = h * 0.5 + image.height * scale * 0.5 + 3
    const head = Math.min(14, Math.max(7, w * 0.014))
    pull
      .querySelector('path')
      .setAttribute(
        'd',
        `M${x} ${y} Q${tx} ${y + head} ${tx} ${ty} m${-head * 0.68} ${head} l${head * 0.68} ${-head} ${head * 0.79} ${head * 0.9}`,
      )
  }
  const updateSize = () => {
    if (panel.open) {
      resize(piece)
      pointToImage()
    }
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

  function preview(index) {
    const project = projects[index]
    if (!project.sketch) return images.get(project.views[0].image)
    const canvas = document.createElement('canvas')
    canvas.width = 552
    canvas.height = 366
    drawSketch(canvas, project.sketch, 0)
    return canvas
  }

  function selectView(selected) {
    const views = data.views
    const previous = images.get(views[view].image)
    view = (selected + views.length) % views.length
    piece.setAttribute('aria-label', views[view].alt)
    get('#views').childNodes.forEach((button, i) => button.setAttribute('aria-pressed', view === i))
    chime(view + 2)
    pointToImage()
    reveal(previous, swatch)
  }

  document.addEventListener('keydown', (event) => {
    if (get('#work').inert || event.altKey || event.metaKey || event.ctrlKey) return
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return
    const offset = event.key === 'ArrowLeft' ? -1 : 1
    if (!panel.open) return
    if (data.sketch) {
      timecode += offset
      dirty = true
    } else selectView(view + offset)
  })

  const entrance = []
  function enterGlass() {
    // Match the preview texture at the instant of hand-off. Expand the rounded
    // CRT aperture and move the same artwork to its final layout in one shot.
    const tv = get('#machine')
    const r = tv.getBoundingClientRect()
    const side = r.width
    const cx = r.x + side * 0.5,
      cy = r.y + side * 0.425
    const left = cx - side * 0.2,
      top = cy - side * 0.137
    const right = innerWidth - cx - side * 0.2,
      bottom = innerHeight - cy - side * 0.137
    const glass = `inset(${top}px ${right}px ${bottom}px ${left}px round ${0.047 * side}px)`
    const rect = swatch.getBoundingClientRect()
    const image = data.sketch ? piece : images.get(data.views[0].image)
    const fit = image.width ? fitImage(image, rect.width, rect.height) : 1
    const from = image.width
      ? Math.min((side * 0.3) / image.width, (side * 0.208) / image.height)
      : (side * 0.3) / rect.width
    const scale = data.sketch ? (from * image.width) / rect.width : from / fit
    const x = cx - rect.left - rect.width * 0.5
    const y = cy - rect.top - rect.height * 0.5
    const timing = { duration: 880, easing: 'cubic-bezier(.46,.03,.13,1)' }
    // Keep the aperture inside the bezel right up to the viewport edges,
    // including when we have to zoom much further on a portrait display.
    const pose = tv.style.transform
    const zoom = Math.max((innerWidth + 50) / (0.4 * side), (innerHeight + 50) / (0.274 * side))
    const endY = 0.5 * (innerHeight - 0.274 * side * zoom)
    const endX = 0.5 * (innerWidth - 0.4 * side * zoom)
    const full = `inset(${endY}px ${endX}px ${endY}px ${endX}px round ${0.047 * side * zoom}px)`
    const rush = { duration: 710, easing: 'cubic-bezier(.5,.05,.27,1)' }
    entrance.push(
      panel.animate([{ clipPath: glass }, { clipPath: full }], rush),
      tv.animate(
        [{ transform: pose }, { transform: pose + ` translateY(${7.5 * zoom}%) scale(${zoom})` }],
        rush,
      ),
      swatch.animate(
        [
          { transform: `translate(${x}px,${y}px) scale(${scale})`, transformOrigin: 'center' },
          {
            transform: `translate(${x * 0.32}px,${y * 0.32}px) scale(1.08)`,
            transformOrigin: 'center',
            offset: 0.69,
          },
          { transform: 'none', transformOrigin: 'center' },
        ],
        timing,
      ),
    )
    for (const part of ['.controls', '.detail-bar']) {
      entrance.push(
        get(part).animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350, delay: 545, fill: 'backwards' }),
      )
    }
  }

  function open(index, disc, throughScreen) {
    data = projects[index]
    prepare()
    get('#detail-title').textContent = data.title
    get('#project-type').textContent = data.type
    get('#medium').textContent = data.medium
    get('#description').textContent = data.description
    get('.links').hidden = !data.url && !data.source
    get('#visit').hidden = !data.url
    get('#visit').href = data.url || ''
    get('#source').href = data.source || ''
    get('#source').hidden = !data.source
    view = 0
    dragX = undefined
    panel.classList.toggle('study', !!data.sketch)
    panel.classList.toggle('lab', data.title === 'PC Builder Lab')
    get('#views').hidden = !!data.sketch || data.views.length < 2
    get('#study-controls').hidden = !data.sketch
    get('.pull').hidden = !!data.sketch
    sheet.hidden = true
    lastFrame = -1
    if (data.sketch) {
      playStudy(reduced.matches)
      timecode = 0
      speed.value = 1
      piece.setAttribute('aria-label', data.title + ' animated study. Drag or use the arrow keys to scrub.')
    } else {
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
    }
    chime(4)
    panel.showModal()
    panel.scrollTop = 0
    updateSize()
    if (reduced.matches) return
    if (throughScreen) enterGlass()
    else if (!data.sketch) reveal(disc, swatch)
    entrance.push(
      get('.notes').animate(
        [
          { opacity: 0, transform: 'translateY(20px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 470, delay: throughScreen ? 475 : 260, fill: 'backwards', easing: 'ease-out' },
      ),
    )
    if (!throughScreen) panel.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 390 })
  }
  get('.close').onclick = get('.back').onclick = () => panel.close()
  panel.addEventListener('close', () => {
    for (const animation of entrance.splice(0)) animation.cancel()
    start = -Infinity
    reset()
    dirty = true
  })

  function draw(time, changed) {
    const still = reduced.matches
    const canvas = piece
    if (data.sketch) {
      const now = performance.now() / 1000
      const dt = Math.max(0, Math.min(0.09, now - lastFrame))
      if (!dirty && !changed && (paused || dt < 0.032)) return
      if (!paused && lastFrame >= 0) timecode += dt * Number(speed.value)
      lastFrame = now
      dirty = false
      drawSketch(canvas, data.sketch, timecode)
      return
    }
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
  return { draw, prepare, open, preview }
}
