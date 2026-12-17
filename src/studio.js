import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

const room = document.querySelector('#room')
const canvas = document.querySelector('#room-canvas')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const note = document.querySelector('#station-note')
const noteTitle = document.querySelector('#spot-title')
const noteCopy = document.querySelector('#spot-copy')
const status = document.querySelector('#room-status')
const lightsButton = document.querySelector('#lighting')
const toolBar = document.querySelector('#room-tools')
const zoomIn = document.querySelector('#zoom-in')
const zoomOut = document.querySelector('#zoom-out')
const reset = document.querySelector('#reset-room')
const paletteButton = document.querySelector('#palette')
const links = [...document.querySelectorAll('[data-station]')]
const pinsHolder = document.querySelector('#room-pins')

const overview = { angle: 0.597, pitch: 0.48, zoom: 1, focus: new THREE.Vector3(0, 1.32, 0) }
const stations = {
  display: {
    title: 'Design it, then build it',
    anchor: [-0.6, 1.88, -1.46],
    focus: [-0.51, 1.54, -1.22],
    angle: 0.26,
    pitch: 0.28,
    zoom: 2.31,
  },
  type: {
    title: 'Color and typography',
    anchor: [-1.94, 2.48, -2.1],
    focus: [-1.64, 2.28, -1.95],
    angle: 0.29,
    pitch: 0.26,
    zoom: 2.6,
  },
  sketchbook: {
    title: 'Try a different way',
    anchor: [-1.76, 1.22, -0.84],
    focus: [-1.53, 1.21, -0.91],
    angle: 0.34,
    pitch: 0.58,
    zoom: 2.75,
  },
  tower: {
    title: 'See what’s inside',
    anchor: [2.12, 1.68, -0.93],
    focus: [2.05, 1.61, -1.2],
    angle: 0.39,
    pitch: 0.21,
    zoom: 2.56,
  },
  next: {
    title: 'A place to connect and learn',
    anchor: [2.17, 2.84, -2.11],
    focus: [2.02, 2.67, -1.98],
    angle: 0.24,
    pitch: 0.24,
    zoom: 2.81,
  },
}

let active = ''
let viewer

function select(id, writeHash = true) {
  active = Object.hasOwn(stations, id) ? id : ''
  for (const link of links) {
    if (link.dataset.station === active) link.setAttribute('aria-current', 'true')
    else link.removeAttribute('aria-current')
  }
  if (active) {
    noteTitle.textContent = stations[active].title
    noteCopy.textContent = document.getElementById(active).nextElementSibling.textContent
  } else {
    noteTitle.textContent = 'Explore the setup'
    noteCopy.textContent = 'Pick an object to see a little more about me and what I’m working on.'
  }
  paletteButton.hidden = !viewer || !['display', 'type'].includes(active)
  if (!reduced.matches) {
    for (const animation of note.getAnimations()) animation.cancel()
    note.animate(
      [
        { opacity: 0.46, transform: 'translateY(5px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ],
      { duration: 310, easing: 'cubic-bezier(.15,.7,.24,1)' },
    )
  }
  if (writeHash)
    history.replaceState(null, '', location.pathname + location.search + (active ? '#' + active : ''))
  viewer?.focus(active)
}
for (const link of links) {
  link.addEventListener('click', (event) => {
    if (event.metaKey || event.shiftKey || event.altKey || event.ctrlKey) return
    event.preventDefault()
    select(link.dataset.station)
  })
}
window.addEventListener('hashchange', () => select(location.hash.slice(1), false))
document.body.classList.add('hydrated')
if (location.hash) select(location.hash.slice(1), false)

const palettes = [
  { name: 'Violet and coral', paper: '#e8dafa', ink: '#1a1330', first: '#fc7951', second: '#a292e7' },
  { name: 'Mint and bronze', paper: '#bfe9d9', ink: '#173330', first: '#e7a653', second: '#65af99' },
  { name: 'Apricot and plum', paper: '#f7c69c', ink: '#2f1843', first: '#9049c9', second: '#e36e68' },
]

function textureFor(palette, portrait) {
  const surface = document.createElement('canvas')
  surface.width = portrait ? 480 : 960
  surface.height = portrait ? 624 : 540
  const ctx = surface.getContext('2d')
  const { width: w, height: h } = surface
  ctx.fillStyle = palette.paper
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = palette.ink
  ctx.font = '600 18px monospace'
  ctx.fillText('KARM / COLOR STUDY', 32, 49)
  ctx.font = '800 230px "DM Sans", sans-serif'
  ctx.fillText('Aa', 20, portrait ? 331 : 313)
  ctx.fillStyle = palette.first
  ctx.beginPath()
  ctx.arc(w * 0.74, portrait ? 407 : 214, portrait ? 74 : 143, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = palette.second
  ctx.beginPath()
  ctx.arc(w * 0.63, portrait ? 427 : 264, portrait ? 65 : 131, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = palette.ink
  ctx.font = '600 17px monospace'
  ctx.fillText(palette.name.toUpperCase(), 32, h - 47)
  const texture = new THREE.CanvasTexture(surface)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.flipY = false
  texture.anisotropy = 4
  return texture
}

const clamp = (n, min, max) => Math.max(min, Math.min(n, max))

async function openRoom() {
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' })
  if (!context) {
    status.textContent = 'Still view'
    return
  }
  const details = context.getExtension('WEBGL_debug_renderer_info')
  const software =
    details && /swiftshader|llvmpipe|softpipe/i.test(context.getParameter(details.UNMASKED_RENDERER_WEBGL))
  const renderer = new THREE.WebGLRenderer({ canvas, context })
  renderer.setClearColor(0x000000, 0)
  renderer.setPixelRatio(Math.min(devicePixelRatio, software ? 0.88 : innerWidth < 805 ? 1.55 : 1.75))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = software ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.14

  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 55)
  let envMap
  if (!software) {
    const environment = new RoomEnvironment()
    const pmrem = new THREE.PMREMGenerator(renderer)
    envMap = pmrem.fromScene(environment, 0.026, 0.1, 100, { size: 128 })
    scene.environment = envMap.texture
    scene.environmentIntensity = 0.41
    environment.dispose()
    pmrem.dispose()
  }

  const ambient = new THREE.HemisphereLight(0xf4ecff, 0x574058, 2.14)
  scene.add(ambient)
  const key = new THREE.DirectionalLight(0xffebd1, 3.07)
  key.position.set(1.8, 8.1, 6.1)
  key.target.position.set(-0.52, 0.53, -0.35)
  key.castShadow = true
  const shadowSize = software ? 1024 : 2048
  key.shadow.mapSize.set(shadowSize, shadowSize)
  Object.assign(key.shadow.camera, { left: -5.6, right: 5.6, top: 5.3, bottom: -5.3, near: 0.2, far: 23 })
  key.shadow.normalBias = 0.026
  key.shadow.bias = -0.00014
  scene.add(key, key.target)
  const rim = new THREE.DirectionalLight(0xd6c8ff, 1.42)
  rim.position.set(2.1, 4.6, -3.5)
  scene.add(rim)
  const lamp = new THREE.PointLight(0xffae63, 3.8, 3.5, 2)
  lamp.position.set(0.923, 1.735, -1.399)
  scene.add(lamp)
  const shadowCanvas = document.createElement('canvas')
  shadowCanvas.width = shadowCanvas.height = 128
  const ink = shadowCanvas.getContext('2d')
  const fade = ink.createRadialGradient(64, 64, 0, 64, 64, 64)
  fade.addColorStop(0.32, '#120a21bb')
  fade.addColorStop(0.74, '#120a214f')
  fade.addColorStop(1, '#120a2100')
  ink.fillStyle = fade
  ink.fillRect(0, 0, 128, 128)
  const shadow = new THREE.CanvasTexture(shadowCanvas)
  shadow.colorSpace = THREE.SRGBColorSpace
  const floorShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(10.6, 8.7),
    new THREE.MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false }),
  )
  floorShadow.rotation.x = -Math.PI / 2
  floorShadow.position.y = -0.368
  scene.add(floorShadow)

  let model
  try {
    model = (await new GLTFLoader().loadAsync('/studio/room.glb')).scene
  } catch (error) {
    renderer.dispose()
    envMap?.dispose()
    throw error
  }
  const fans = []
  let displayMaterial, printMaterial, diffuser, windowMaterial
  model.traverse((object) => {
    if (object.name.startsWith('Fan_')) fans.push(object)
    if (!object.isMesh) return
    object.castShadow = !object.material?.transparent && !object.name.startsWith('Fan_')
    object.receiveShadow = true
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      if (material.map) material.map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
      if (material.name === 'Monitor image') displayMaterial = material
      if (material.name === 'Printed color study') printMaterial = material
      if (material.name === 'Diffuser') diffuser = material
      if (material.name === 'Light through window') windowMaterial = material
      if (material.name === 'Tinted glass') {
        material.depthWrite = false
        object.renderOrder = 2
        object.castShadow = false
      }
    }
  })
  scene.add(model)
  renderer.shadowMap.needsUpdate = true
  const windowDay = windowMaterial?.emissive.clone()
  const windowNight = new THREE.Color(0x35487f)

  const pins = links.map((link) => {
    const id = link.dataset.station
    const button = document.createElement('button')
    const label = document.createElement('span')
    button.type = 'button'
    button.className = 'room-pin'
    button.setAttribute('aria-pressed', 'false')
    label.textContent = link.textContent
    button.append(label)
    button.addEventListener('click', () => select(id))
    pinsHolder.append(button)
    return { id, button, point: new THREE.Vector3(...stations[id].anchor) }
  })
  const desired = { ...overview, focus: overview.focus.clone(), night: 0 }
  const current = { ...desired, focus: desired.focus.clone() }
  const projected = new THREE.Vector3()
  let width = 0
  let height = 0
  let last = 0
  let request = 0
  let onScreen = true
  let lost = false
  let dirty = true
  let drag
  let palette = 0
  let customDisplay, customPrint
  const originalDisplay = displayMaterial?.map
  const originalPrint = printMaterial?.map

  function queue() {
    if (!request && onScreen && !lost && !document.hidden) request = requestAnimationFrame(draw)
  }

  function draw(now) {
    request = 0
    if (!width || !height || lost) return
    // Cap the idle fan animation at 30 FPS. Camera gestures can use the full refresh rate.
    const moving =
      Math.abs(desired.angle - current.angle) +
        Math.abs(desired.pitch - current.pitch) +
        Math.abs(desired.zoom - current.zoom) +
        Math.abs(desired.night - current.night) +
        desired.focus.distanceTo(current.focus) >
      0.001
    const animateFans = !reduced.matches && !software && active === 'tower'
    if (!dirty && !moving && (!animateFans || now - last < 41)) {
      if (animateFans) queue()
      return
    }
    const dt = Math.min(now - last || 16, 250)
    last = now
    const weight = reduced.matches ? 1 : 1 - Math.exp(-dt / (drag ? 46 : 152))
    current.angle = THREE.MathUtils.lerp(current.angle, desired.angle, weight)
    current.pitch = THREE.MathUtils.lerp(current.pitch, desired.pitch, weight)
    current.zoom = THREE.MathUtils.lerp(current.zoom, desired.zoom, weight)
    current.night = THREE.MathUtils.lerp(
      current.night,
      desired.night,
      reduced.matches ? 1 : 1 - Math.exp(-dt / 237),
    )
    current.focus.lerp(desired.focus, weight)
    const aspect = width / height
    const vertical = Math.max(7.18, 9.06 / aspect) / current.zoom
    Object.assign(camera, {
      left: (-vertical * aspect) / 2,
      right: (vertical * aspect) / 2,
      top: vertical / 2,
      bottom: -vertical / 2,
    })
    const radius = 16
    const floorRadius = Math.cos(current.pitch) * radius
    camera.position.set(
      current.focus.x + Math.sin(current.angle) * floorRadius,
      current.focus.y + Math.sin(current.pitch) * radius,
      current.focus.z + Math.cos(current.angle) * floorRadius,
    )
    camera.lookAt(current.focus)
    camera.updateProjectionMatrix()
    ambient.intensity = THREE.MathUtils.lerp(2.14, 0.68, current.night)
    key.intensity = THREE.MathUtils.lerp(3.07, 0.78, current.night)
    rim.intensity = THREE.MathUtils.lerp(1.42, 1.16, current.night)
    scene.environmentIntensity = THREE.MathUtils.lerp(0.41, 0.24, current.night)
    lamp.intensity = THREE.MathUtils.lerp(3.8, 31, current.night)
    if (diffuser) diffuser.emissiveIntensity = THREE.MathUtils.lerp(1.12, 2.4, current.night)
    if (windowMaterial) windowMaterial.emissive.lerpColors(windowDay, windowNight, current.night)
    if (animateFans) {
      for (const [i, fan] of fans.entries()) fan.rotation.z += dt * (0.0037 + i * 0.00043)
    }
    renderer.render(scene, camera)
    for (const pin of pins) {
      projected.copy(pin.point).project(camera)
      pin.button.hidden =
        (active && active !== pin.id && current.zoom > 1.55) ||
        Math.abs(projected.x) > 0.96 ||
        Math.abs(projected.y) > 0.92
      pin.button.style.left = ((projected.x + 1) * width) / 2 + 'px'
      pin.button.style.top = ((1 - projected.y) * height) / 2 + 'px'
    }
    dirty = false
    if (moving || animateFans) queue()
  }

  function resize() {
    const rect = room.getBoundingClientRect()
    width = Math.round(rect.width)
    height = Math.round(rect.height)
    renderer.setSize(width, height, false)
    dirty = true
    queue()
  }
  const resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(room)
  const intersectionObserver = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting
    if (onScreen) {
      dirty = true
      queue()
    }
  })
  intersectionObserver.observe(room)
  document.addEventListener('visibilitychange', queue)
  reduced.addEventListener('change', () => {
    dirty = true
    queue()
  })

  function zoom(amount) {
    desired.zoom = clamp(desired.zoom + amount, 0.88, 3.6)
    zoomOut.disabled = desired.zoom <= 0.88
    zoomIn.disabled = desired.zoom >= 3.6
    dirty = true
    queue()
  }
  zoomIn.onclick = () => zoom(0.22)
  zoomOut.onclick = () => zoom(-0.22)
  reset.onclick = () => select('')
  lightsButton.onclick = () => {
    desired.night = 1 - desired.night
    room.classList.toggle('night', !!desired.night)
    lightsButton.setAttribute('aria-pressed', String(!!desired.night))
    dirty = true
    queue()
  }
  paletteButton.onclick = () => {
    palette = (palette + 1) % palettes.length
    customDisplay?.dispose()
    customPrint?.dispose()
    customDisplay = palette ? textureFor(palettes[palette], false) : null
    customPrint = palette ? textureFor(palettes[palette], true) : null
    if (displayMaterial) {
      displayMaterial.map = customDisplay ?? originalDisplay
      displayMaterial.emissiveMap = displayMaterial.map
    }
    if (printMaterial) printMaterial.map = customPrint ?? originalPrint
    paletteButton.setAttribute(
      'aria-label',
      'Try another palette. Current palette is ' + palettes[palette].name,
    )
    dirty = true
    queue()
  }
  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || !event.isPrimary) return
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY }
    canvas.setPointerCapture(event.pointerId)
    canvas.classList.add('dragging')
  })
  canvas.addEventListener('pointermove', (event) => {
    if (drag?.id !== event.pointerId) return
    const dx = event.clientX - drag.x
    const dy = event.clientY - drag.y
    drag.x = event.clientX
    drag.y = event.clientY
    desired.angle = clamp(desired.angle - dx * 0.006, -0.12, 1.08)
    desired.pitch = clamp(desired.pitch + dy * 0.0035, 0.14, 0.86)
    dirty = true
    queue()
  })
  canvas.addEventListener('lostpointercapture', () => {
    drag = null
    canvas.classList.remove('dragging')
  })
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && active && !lost) select('')
  })
  canvas.addEventListener('webglcontextlost', () => {
    lost = true
    cancelAnimationFrame(request)
    request = 0
    pinsHolder.replaceChildren()
    room.classList.remove('live')
    status.textContent = 'Still view'
    status.hidden = false
    lightsButton.hidden = toolBar.hidden = paletteButton.hidden = true
    viewer = null
    intersectionObserver.disconnect()
    resizeObserver.disconnect()
  })

  const api = {
    focus(id) {
      const target = stations[id] || overview
      desired.angle = target.angle
      desired.pitch = target.pitch
      desired.zoom = target.zoom
      if (id) desired.focus.set(...target.focus)
      else desired.focus.copy(overview.focus)
      for (const pin of pins) pin.button.setAttribute('aria-pressed', String(pin.id === id))
      zoom(0)
    },
  }
  resize()
  // Render once before uncovering the canvas.
  draw(performance.now())
  room.classList.add('live')
  status.hidden = true
  lightsButton.hidden = toolBar.hidden = false
  return api
}

openRoom()
  .then((liveRoom) => {
    if (!liveRoom) return
    viewer = liveRoom
    viewer.focus(active)
    paletteButton.hidden = !['display', 'type'].includes(active)
  })
  .catch((error) => {
    console.warn('The 3D studio could not load.', error)
    status.textContent = 'Still view'
  })
