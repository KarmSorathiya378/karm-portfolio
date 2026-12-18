import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { createStudioObjects } from './studio-objects.js'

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
const actionButton = document.querySelector('#object-action')
const actionLabel = document.querySelector('#object-action-label')
const actionStatus = document.querySelector('#action-status')
const caseButton = document.querySelector('#case-action')
const gesture = document.querySelector('#room-gesture')
const stationWork = document.querySelector('#station-work')
const lightingLabel = document.querySelector('#lighting-label')
const links = [...document.querySelectorAll('[data-station]')]

const gesturePrompt = matchMedia('(pointer: coarse)').matches
  ? 'Tap an object · Drag to turn'
  : 'Click an object · Drag to turn'
const overviewCopy = 'I’m Karm. This is where I try out ideas in type, color, and code.'
const overview = { angle: 0.49, pitch: 0.4, zoom: 1, focus: [0, 1.42, -0.12] }
const stations = {
  display: {
    title: 'Type in motion',
    center: [-0.6, 1.833, -1.60],
    bounds: [2.44, 1.08, 0.31],
    focus: [-0.58, 1.7, -1.43],
    angle: 0.12,
    pitch: 0.23,
    zoom: 2.72,
    action: 'Change the lettering',
  },
  type: {
    title: 'Color & type',
    center: [-1.93, 2.38, -2.15],
    bounds: [0.75, 0.96, 0.15],
    focus: [-1.51, 2.22, -1.91],
    angle: 0.33,
    pitch: 0.26,
    zoom: 2.6,
    action: 'Change the palette',
  },
  sketchbook: {
    title: 'Try it another way',
    center: [-1.76, 1.16, -0.86],
    bounds: [0.77, 0.12, 0.52],
    focus: [-1.68, 1.16, -0.95],
    angle: 0.25,
    pitch: 0.8,
    zoom: 3.06,
    action: 'Turn the page',
  },
  tower: {
    title: 'What’s inside',
    center: [2.135, 1.66, -1.522],
    bounds: [0.95, 1.42, 1.19],
    focus: [2.13, 1.66, -1.53],
    angle: 0.83,
    pitch: 0.28,
    zoom: 2.88,
    action: 'Power off the PC',
  },
  next: {
    title: 'My next project',
    center: [2.16, 2.73, -2.16],
    bounds: [0.89, 0.9, 0.15],
    focus: [2, 2.61, -1.98],
    angle: 0.25,
    pitch: 0.29,
    zoom: 2.93,
    action: 'Trace a connection',
  },
  lamp: {
    title: 'Day into night',
    center: [0.95, 1.63, -1.49],
    bounds: [0.36, 0.91, 0.4],
    focus: [0.71, 1.52, -1.34],
    angle: 0.45,
    pitch: 0.34,
    zoom: 2.13,
    action: 'Switch to night',
  },
}

let active = ''
let viewer

function updateAction() {
  actionButton.hidden = !viewer || !active
  caseButton.hidden = !viewer || active !== 'tower'
  if (viewer && active) actionLabel.textContent = viewer.actionText(active)
  if (!caseButton.hidden) caseButton.textContent = viewer.actionText('tower-glass')
}

function select(id, writeHash = true) {
  const previous = active
  active = Object.hasOwn(stations, id) ? id : ''
  document.body.classList.toggle('focused', !!active)
  for (const link of links) {
    if (link.dataset.station === active) link.setAttribute('aria-current', 'true')
    else link.removeAttribute('aria-current')
  }
  noteTitle.hidden = !active
  noteTitle.textContent = active ? stations[active].title : ''
  noteCopy.textContent = active
    ? document.getElementById(active).nextElementSibling.textContent.trim()
    : overviewCopy
  stationWork.hidden = active !== 'tower'
  updateAction()
  if (!reduced.matches && previous !== active) {
    for (const animation of note.getAnimations()) animation.cancel()
    note.animate(
      [
        { opacity: 0.05, transform: 'translateY(8px)' },
        { opacity: 1, transform: 'none' },
      ],
      {
        duration: 440,
        easing: 'cubic-bezier(.17,.62,.21,1)',
      },
    )
  }
  if (writeHash)
    history.replaceState(null, '', location.pathname + location.search + (active ? '#' + active : ''))
  viewer?.focus(active)
}
function useObject(id) {
  if (id === 'tower-power' || id === 'tower-glass') {
    viewer?.act(id)
    return
  }
  const wasActive = id === active
  if (!wasActive) select(id)
  if (id !== 'tower' || wasActive) viewer?.act(id)
}
for (const link of links) {
  link.addEventListener('click', (event) => {
    if (event.metaKey || event.shiftKey || event.altKey || event.ctrlKey) return
    event.preventDefault()
    select(link.dataset.station)
  })
}
actionButton.onclick = () => viewer?.act(active)
caseButton.onclick = () => viewer?.act('tower-glass')
window.addEventListener('hashchange', () => select(location.hash.slice(1), false))
document.body.classList.add('hydrated')
if (location.hash) select(location.hash.slice(1), false)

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

  const ambient = new THREE.HemisphereLight(0xf2f6ed, 0x604536, 2.14)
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
  const rim = new THREE.DirectionalLight(0xcbdcf2, 1.42)
  rim.position.set(2.1, 4.6, -3.5)
  scene.add(rim)
  const lamp = new THREE.PointLight(0xffae63, 3.8, 3.5, 2)
  lamp.position.set(0.923, 1.735, -1.399)
  scene.add(lamp)
  const shadowCanvas = document.createElement('canvas')
  shadowCanvas.width = shadowCanvas.height = 128
  const ink = shadowCanvas.getContext('2d')
  const fade = ink.createRadialGradient(64, 64, 0, 64, 64, 64)
  fade.addColorStop(0.32, '#090f0cbb')
  fade.addColorStop(0.74, '#090f0c4f')
  fade.addColorStop(1, '#090f0c00')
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
    model = (await new GLTFLoader().loadAsync('/studio/room-hardware.glb')).scene
  } catch (error) {
    renderer.dispose()
    envMap?.dispose()
    throw error
  }
  let diffuser, windowMaterial
  model.traverse((object) => {
    if (!object.isMesh) return
    object.castShadow = !object.material?.transparent && !object.name.startsWith('Fan_')
    object.receiveShadow = true
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      if (material.map) material.map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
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
  const objects = createStudioObjects(scene, model, reduced, software)
  renderer.shadowMap.needsUpdate = true
  const windowDay = windowMaterial?.emissive.clone()
  const windowNight = new THREE.Color(0x283562)

  const regions = [
    ...Object.entries(stations),
    ['display', { center: [-0.58, 1.19, -1.13], bounds: [1.16, 0.16, 0.48] }],
    ['display', { center: [0.43, 1.18, -1.11], bounds: [0.27, 0.13, 0.39] }],
  ].map(([id, { center, bounds }]) => ({
    id,
    hit: new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(...center), new THREE.Vector3(...bounds)),
  }))
  const stationNames = new Map(links.map((link) => [link.dataset.station, link.textContent]))

  const desired = {
    angle: overview.angle,
    pitch: overview.pitch,
    zoom: 1,
    focus: new THREE.Vector3(...overview.focus),
    night: 0,
  }
  const current = { ...desired, focus: desired.focus.clone() }
  const raycaster = new THREE.Raycaster()
  const rayPoint = new THREE.Vector3()
  const pointer = new THREE.Vector2()
  let width = 0,
    height = 0,
    last = 0,
    request = 0
  let onScreen = true,
    lost = false,
    dirty = true,
    runningObject = false
  let drag,
    rail,
    hover = ''
  let powered = true,
    caseOpen = false

  function queue() {
    if (!request && onScreen && !lost && !document.hidden) request = requestAnimationFrame(draw)
  }
  function refresh() {
    dirty = true
    queue()
  }

  function draw(now) {
    request = 0
    if (!width || !height || lost) return
    const moving =
      !!rail ||
      Math.abs(desired.angle - current.angle) +
        Math.abs(desired.pitch - current.pitch) +
        Math.abs(desired.zoom - current.zoom) +
        Math.abs(desired.night - current.night) +
        desired.focus.distanceTo(current.focus) >
        0.001
    if (!dirty && !moving && (!runningObject || now - last < (software ? 49 : 15))) {
      if (runningObject) queue()
      return
    }
    const dt = Math.min(now - last || 16, 250)
    last = now
    const weight = reduced.matches ? 1 : 1 - Math.exp(-dt / (drag ? 43 : 171))
    if (rail) {
      const t = reduced.matches ? 1 : clamp((now - rail.start) / rail.duration, 0, 1)
      const ease = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2
      current.angle = THREE.MathUtils.lerp(rail.angle, desired.angle, ease)
      current.pitch = THREE.MathUtils.lerp(rail.pitch, desired.pitch, ease)
      current.focus.lerpVectors(rail.focus, desired.focus, ease)
      current.zoom =
        THREE.MathUtils.lerp(rail.zoom, desired.zoom, ease) - rail.retreat * Math.sin(Math.PI * t) ** 2
      if (t === 1) rail = null
    } else {
      current.angle = THREE.MathUtils.lerp(current.angle, desired.angle, weight)
      current.pitch = THREE.MathUtils.lerp(current.pitch, desired.pitch, weight)
      current.zoom = THREE.MathUtils.lerp(current.zoom, desired.zoom, weight)
      current.focus.lerp(desired.focus, weight)
    }
    current.night = THREE.MathUtils.lerp(
      current.night,
      desired.night,
      reduced.matches ? 1 : 1 - Math.exp(-dt / 251),
    )
    const aspect = width / height
    const vertical = Math.max(7.18, 8.64 / aspect) / current.zoom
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
    ambient.intensity = THREE.MathUtils.lerp(2.04, 0.58, current.night)
    key.intensity = THREE.MathUtils.lerp(2.97, 0.65, current.night)
    rim.intensity = THREE.MathUtils.lerp(1.42, 1.32, current.night)
    scene.environmentIntensity = THREE.MathUtils.lerp(0.41, 0.24, current.night)
    lamp.intensity = THREE.MathUtils.lerp(3.1, 33, current.night)
    if (diffuser) diffuser.emissiveIntensity = THREE.MathUtils.lerp(0.65, 2.5, current.night)
    if (windowMaterial) windowMaterial.emissive.lerpColors(windowDay, windowNight, current.night)
    runningObject = objects.animate(now, dt, active)
    renderer.render(scene, camera)
    dirty = false
    if (moving || runningObject) queue()
  }

  function resize() {
    width = Math.round(room.clientWidth)
    height = Math.round(room.clientHeight)
    renderer.setSize(width, height, false)
    refresh()
  }
  const resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(room)
  const intersectionObserver = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting
    if (onScreen) refresh()
  })
  intersectionObserver.observe(room)
  document.addEventListener('visibilitychange', queue)
  reduced.addEventListener('change', refresh)

  function pick(clientX, clientY) {
    const rect = canvas.getBoundingClientRect()
    pointer.set(((clientX - rect.x) * 2) / rect.width - 1, 1 - ((clientY - rect.y) * 2) / rect.height)
    raycaster.setFromCamera(pointer, camera)
    let nearest = Infinity,
      selected = ''
    if (active === 'tower') {
      for (const { id, mesh } of objects.controls) {
        const [hit] = raycaster.intersectObject(mesh, true)
        if (hit && hit.distance < nearest) {
          nearest = hit.distance
          selected = id
        }
      }
      if (selected) return selected
    }
    for (const { id, hit } of regions) {
      if (!raycaster.ray.intersectBox(hit, rayPoint)) continue
      const distance = rayPoint.distanceToSquared(raycaster.ray.origin)
      if (distance < nearest) {
        nearest = distance
        selected = id
      }
    }
    return selected
  }
  function highlight(id) {
    if (hover === id) return
    hover = id
    canvas.classList.toggle('available', !!id)
    gesture.classList.toggle('over-object', !!id)
    gesture.textContent = id
      ? id === 'tower' && active !== id
        ? 'PC · Look inside'
        : [stationNames.get(id), api.actionText(id)].filter(Boolean).join(' · ')
      : gesturePrompt
  }
  function bounds() {
    zoomOut.disabled = desired.zoom <= 0.86
    zoomIn.disabled = desired.zoom >= 3.76
    reset.disabled =
      !active && desired.zoom === 1 && desired.angle === overview.angle && desired.pitch === overview.pitch
  }
  function zoom(amount) {
    rail = null
    desired.zoom = clamp(desired.zoom + amount, 0.86, 3.76)
    bounds()
    refresh()
  }
  function light() {
    desired.night = 1 - desired.night
    document.body.classList.toggle('night', !!desired.night)
    document.querySelector('meta[name="theme-color"]').content = desired.night ? '#171c23' : '#222b26'
    lightingLabel.textContent = desired.night ? 'Day mode' : 'Night mode'
    lightsButton.setAttribute('aria-pressed', String(!!desired.night))
    return desired.night ? 'The desk lamp is on' : 'Daylight in the studio'
  }
  zoomIn.onclick = () => zoom(0.23)
  zoomOut.onclick = () => zoom(-0.23)
  reset.onclick = () => select('')
  lightsButton.onclick = () => {
    actionStatus.textContent = light()
    updateAction()
    refresh()
  }
  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || !event.isPrimary) return
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, dx: 0, dy: 0, moved: false }
    canvas.setPointerCapture(event.pointerId)
  })
  canvas.addEventListener('pointermove', (event) => {
    if (drag?.id !== event.pointerId) {
      if (event.pointerType === 'mouse' && !rail) highlight(pick(event.clientX, event.clientY))
      return
    }
    drag.dx += event.clientX - drag.x
    drag.dy += event.clientY - drag.y
    drag.x = event.clientX
    drag.y = event.clientY
    if (!drag.moved && Math.hypot(drag.dx, drag.dy) < 6) return
    drag.moved = true
    rail = null
    canvas.classList.add('dragging')
    highlight('')
    desired.angle = clamp(desired.angle - drag.dx * 0.0051, -0.095, 1.12)
    desired.pitch = clamp(desired.pitch + drag.dy * 0.0037, 0.16, 0.88)
    drag.dx = drag.dy = 0
    bounds()
    refresh()
  })
  canvas.addEventListener('pointerup', (event) => {
    if (drag?.id !== event.pointerId || drag.moved) return
    const id = pick(event.clientX, event.clientY)
    if (id) {
      useObject(id)
      highlight('')
    }
  })
  canvas.addEventListener('lostpointercapture', () => {
    drag = null
    canvas.classList.remove('dragging')
  })
  canvas.addEventListener('pointerleave', () => highlight(''))
  canvas.addEventListener(
    'wheel',
    (event) => {
      if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY) || width < 650) return
      event.preventDefault()
      zoom(clamp(-event.deltaY * 0.0018, -0.18, 0.18))
    },
    { passive: false },
  )
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && active && !lost) {
      select('')
      reset.focus()
    }
  })
  canvas.addEventListener('webglcontextlost', () => {
    lost = true
    cancelAnimationFrame(request)
    request = 0
    room.classList.remove('live')
    status.textContent = 'Still view'
    status.hidden = false
    lightsButton.hidden = toolBar.hidden = true
    viewer = null
    updateAction()
    intersectionObserver.disconnect()
    resizeObserver.disconnect()
  })

  const api = {
    focus(id) {
      const target = stations[id] || overview
      desired.angle = target.angle
      desired.pitch = target.pitch
      desired.zoom = target.zoom
      desired.focus.set(...target.focus)
      const distance = current.focus.distanceTo(desired.focus)
      rail = {
        start: performance.now(),
        duration: 720 + Math.min(235, distance * 59),
        angle: current.angle,
        pitch: current.pitch,
        zoom: current.zoom,
        focus: current.focus.clone(),
        retreat: Math.min(0.77, distance * 0.18) * Number(current.zoom > 1.6 && desired.zoom > 1.6),
      }
      highlight('')
      bounds()
      refresh()
    },
    actionText(id) {
      if (id === 'lamp') return desired.night ? 'Bring back daylight' : 'Switch to night'
      if (id === 'tower' || id === 'tower-power') return powered ? 'Power off the PC' : 'Start the PC'
      if (id === 'tower-glass') return caseOpen ? 'Close the glass panel' : 'Open the glass panel'
      return stations[id].action
    },
    act(id) {
      if (!id) return
      const now = performance.now()
      let message
      if (id === 'lamp') message = light()
      if (id === 'display') {
        if (!powered) powered = objects.power(now)
        message = objects.runStudy(now)
      }
      if (id === 'type') message = objects.switchPalette(now) + ' palette'
      if (id === 'sketchbook') message = objects.flipPage(now)
      if (id === 'tower' || id === 'tower-power') {
        powered = objects.power(now)
        message = powered ? 'The PC is on' : 'The PC is off'
      }
      if (id === 'tower-glass') {
        caseOpen = objects.toggleCase()
        message = caseOpen ? 'The glass panel is open' : 'The glass panel is closed'
      }
      if (id === 'next') message = objects.sendSignal(now)
      actionStatus.textContent = message
      updateAction()
      refresh()
    },
  }
  resize()
  // Render once before uncovering the canvas.
  draw(performance.now())
  room.classList.add('live')
  gesture.textContent = gesturePrompt
  status.hidden = true
  lightsButton.hidden = toolBar.hidden = false
  return api
}

openRoom()
  .then((liveRoom) => {
    if (!liveRoom) return
    viewer = liveRoom
    viewer.focus(active)
    updateAction()
  })
  .catch((error) => {
    console.warn('The 3D studio could not load.', error)
    status.textContent = 'Still view'
  })
