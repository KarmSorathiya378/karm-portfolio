import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { clamp, mix, smooth } from './pose.js'

function material(color, roughness, metalness = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness })
}

function surface(width, height) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return [canvas, canvas.getContext('2d')]
}

function texture(canvas) {
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  return map
}

function makeBoardTexture() {
  const [canvas, ctx] = surface(1104, 748)
  const board = ctx.createLinearGradient(0, 0, 1104, 748)
  board.addColorStop(0, '#1d584e')
  board.addColorStop(1, '#0b352e')
  ctx.fillStyle = board
  ctx.fillRect(0, 0, 1104, 748)
  ctx.strokeStyle = '#96c4a74c'
  ctx.lineWidth = 1
  for (let x = 25; x < 1104; x += 19)
    for (let y = 25; y < 748; y += 19) {
      ctx.beginPath()
      ctx.arc(x, y, 0.8, 0, Math.PI * 2)
      ctx.stroke()
    }
  ctx.strokeStyle = '#aa8248'
  ctx.lineWidth = 1.3
  ctx.strokeRect(29, 30, 1046, 688)
  for (let i = 0; i < 24; i++) {
    const x = 91 + i * 28
    const y = 102 + i % 11 * 32
    const path = [
      [x, 66 + (i % 3) * 17], [x, y],
      [x + 19, y + 19], [x + 38 + 4 * (i % 8), y + 19],
      [x + 61 + 4 * (i % 8), y + 42], [x + 61 + 4 * (i % 8), 657],
    ]
    ctx.strokeStyle = i % 3 ? '#699d777d' : '#c49b61bd'
    ctx.lineWidth = i % 4 ? 1.5 : 2.6
    ctx.beginPath()
    for (const point of path) ctx.lineTo(...point)
    ctx.stroke()
    for (const [px, py] of [path[0], path.at(-1)]) {
      ctx.fillStyle = '#c4a46e'
      ctx.beginPath()
      ctx.arc(px, py, 3.3, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#11362f'
      ctx.beginPath()
      ctx.arc(px, py, 1.45, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.fillStyle = '#b8d0ad'
  ctx.font = 'bold 20px monospace'
  ctx.fillText('KS / CIRCUIT LAB', 69, 696)
  return texture(canvas)
}

function makeDialTexture() {
  const [canvas, ctx] = surface(720, 720)
  const face = ctx.createRadialGradient(360, 360, 12, 360, 360, 360)
  face.addColorStop(0, '#253634')
  face.addColorStop(1, '#121e20')
  ctx.fillStyle = face
  ctx.fillRect(0, 0, 720, 720)
  ctx.translate(360, 360)
  for (const radius of [214, 223, 247, 310, 331]) {
    ctx.strokeStyle = radius === 247 ? '#d4a465' : '#d2e3c754'
    ctx.lineWidth = radius === 247 ? 2.5 : 1.1
    ctx.beginPath()
    ctx.arc(0, 0, radius, 0, Math.PI * 2)
    ctx.stroke()
  }
  for (let i = 0; i < 72; i++) {
    ctx.rotate(Math.PI / 36)
    ctx.fillStyle = i % 6 ? '#bccee6aa' : '#f6c489'
    ctx.fillRect(-1, -326, i % 6 ? 1.2 : 3, i % 6 ? 8 : 21)
  }
  ctx.fillStyle = '#fff1c5'
  ctx.font = '700 25px monospace'
  ctx.textAlign = 'center'
  ctx.fillText('SIGNAL', 0, -267)
  return texture(canvas)
}

function makePlaqueTexture() {
  const [canvas, ctx] = surface(640, 150)
  ctx.fillStyle = '#e6ceb0'
  ctx.fillRect(0, 0, 640, 150)
  ctx.fillStyle = '#302e27'
  ctx.font = '700 50px "DM Sans", Arial, sans-serif'
  ctx.fillText('KARM SORATHIYA', 24, 66)
  ctx.fillStyle = '#68442e'
  ctx.font = '700 22px monospace'
  ctx.fillText('INTERFACE STUDY', 25, 115)
  return texture(canvas)
}

const clock = Math.PI * 2

export function createMechanism() {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', {
    antialias: true,
    alpha: false,
    powerPreference: 'low-power',
    preserveDrawingBuffer: true,
  })
  if (!context) return null

  const renderer = new THREE.WebGLRenderer({ canvas, context })
  const details = context.getExtension('WEBGL_debug_renderer_info')
  const software = details && /swiftshader|llvmpipe|softpipe/i.test(
    context.getParameter(details.UNMASKED_RENDERER_WEBGL),
  )
  const maxSize = software ? 850 : 1290
  renderer.setPixelRatio(1)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.15
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = software ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#f4f2ee')
  const environment = new RoomEnvironment()
  const pmrem = new THREE.PMREMGenerator(renderer)
  const maps = pmrem.fromScene(environment, 0.048, 0.1, 100, { size: 64 })
  scene.environment = maps.texture
  scene.environmentIntensity = 0.68
  environment.dispose()
  pmrem.dispose()

  const light = new THREE.DirectionalLight(0xffead0, 2.65)
  light.position.set(-3.5, 8, 4.2)
  light.castShadow = true
  const shadowSize = software ? 512 : 1024
  light.shadow.mapSize.set(shadowSize, shadowSize)
  Object.assign(light.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.25, far: 23 })
  light.shadow.normalBias = 0.017
  scene.add(light, new THREE.HemisphereLight(0xe7f2ff, 0x5a3a2a, 1.4))
  const bounce = new THREE.DirectionalLight(0xa9dbdb, 1.04)
  bounce.position.set(5, 5, -6)
  scene.add(bounce)

  const camera = new THREE.PerspectiveCamera(33, 1, 0.1, 100)
  const root = new THREE.Group()
  scene.add(root)
  const geometries = new Map()

  function mesh(parent, geometry, metal, x, y, z) {
    const item = new THREE.Mesh(geometry, metal)
    item.position.set(x, y, z)
    item.receiveShadow = true
    item.castShadow = !metal.transparent
    parent.add(item)
    return item
  }

  function shape(key, make) {
    if (!geometries.has(key)) geometries.set(key, make())
    return geometries.get(key)
  }

  function box(parent, metal, x, y, z, w, h, d, radius = 0.06) {
    const key = ['box', w, h, d, radius].join(',')
    const geometry = shape(key, () => new RoundedBoxGeometry(w, h, d, 2, Math.min(radius, h * 0.48, w * 0.48, d * 0.48)))
    return mesh(parent, geometry, metal, x, y, z)
  }

  function cylinder(parent, metal, x, y, z, radius, height, divisions = 64) {
    const geometry = shape(['cylinder', radius, height, divisions].join(','), () =>
      new THREE.CylinderGeometry(radius, radius, height, divisions))
    return mesh(parent, geometry, metal, x, y, z)
  }

  function ring(parent, metal, x, y, z, radius, wire) {
    const geometry = shape(['ring', radius, wire].join(','), () => new THREE.TorusGeometry(radius, wire, 10, 84))
    const model = mesh(parent, geometry, metal, x, y, z)
    model.rotation.x = Math.PI / 2
    return model
  }

  const offWhite = material(0xe9d9b9, 0.29, 0.11)
  const alloy = material(0x9e9b91, 0.27, 0.71)
  const black = material(0x242d2c, 0.47, 0.19)
  const rubber = material(0x26322f, 0.72)
  const amber = material(0xdc6332, 0.32, 0.18)
  const gold = material(0xd3a663, 0.27, 0.64)
  const mirror = material(0xc1bba9, 0.16, 0.79)
  const slate = material(0x375650, 0.37, 0.25)
  const lit = new THREE.MeshStandardMaterial({
    color: 0xffd8a2, emissive: 0xff9b47, emissiveIntensity: 1.4, roughness: 0.24, metalness: 0.08,
  })
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xf1be89, transparent: true, opacity: 0.22, roughness: 0.11,
    clearcoat: 1, clearcoatRoughness: 0.15, metalness: 0.13, depthWrite: false,
  })
  const smoke = new THREE.MeshPhysicalMaterial({
    color: 0xa7c5af, transparent: true, opacity: 0.3, roughness: 0.16,
    clearcoat: 1, metalness: 0.13, depthWrite: false, side: THREE.DoubleSide,
  })

  const floor = mesh(scene, new THREE.PlaneGeometry(250, 250), material(0xeaddca, 0.87), 0, -0.12, 0)
  floor.rotation.x = -Math.PI / 2
  floor.castShadow = false
  for (const x of [-2.67, 2.67]) for (const z of [-1.53, 1.53]) {
    cylinder(root, rubber, x, 0.04, z, 0.29, 0.23)
    cylinder(root, alloy, x, 0.16, z, 0.29, 0.08)
  }
  box(root, black, 0, 0.29, 0, 6.34, 0.38, 4.25, 0.19)
  box(root, offWhite, 0, 0.52, 0, 6.39, 0.23, 4.29, 0.11)
  box(root, alloy, 0, 0.675, 0, 6.2, 0.111, 4.1, 0.052)
  box(root, black, 0, 0.745, 0, 6.02, 0.07, 3.89, 0.035)
  box(root, amber, 0, 0.404, 2.129, 5.32, 0.069, 0.038, 0.014)
  for (const x of [-2.78, 2.78]) {
    for (let i = 0; i < 8; i++) box(root, alloy, x, 0.314, -1.4 + 0.321 * i, 0.64, 0.055, 0.14, 0.021)
  }

  const plaque = mesh(root, new THREE.PlaneGeometry(1.93, 0.43),
    new THREE.MeshStandardMaterial({ map: makePlaqueTexture(), roughness: 0.64 }),
    -1.74, 0.798, 1.53)
  plaque.rotation.x = -Math.PI / 2

  const board = new THREE.Group()
  root.add(board)
  box(board, slate, 0.41, 0.079, 0, 5.56, 0.145, 3.84, 0.059)
  const traces = mesh(board, new THREE.PlaneGeometry(5.49, 3.74),
    new THREE.MeshStandardMaterial({ map: makeBoardTexture(), roughness: 0.69, metalness: 0.29 }),
    0.392, 0.155, 0)
  traces.rotation.x = -Math.PI / 2
  for (const x of [-2.06, 2.94]) for (const z of [-1.62, 1.62]) {
    cylinder(board, gold, x, 0.17, z, 0.11, 0.025, 28)
    cylinder(board, mirror, x, 0.188, z, 0.056, 0.012, 28)
    box(board, black, x, 0.197, z, 0.071, 0.01, 0.012, 0.003)
  }

  for (let i = 0; i < 8; i++) {
    const x = 1.64 + (i % 4) * 0.27
    const z = i < 4 ? -1.49 : -1.01
    cylinder(board, alloy, x, 0.318, z, 0.101, 0.29, 24)
    cylinder(board, slate, x, 0.47, z, 0.094, 0.017, 24)
    box(board, mirror, x, 0.486, z, 0.1, 0.009, 0.011, 0.003)
  }
  box(board, black, 2.002, 0.242, 0.21, 1.04, 0.165, 0.99, 0.06)
  box(board, alloy, 2.002, 0.357, 0.21, 0.87, 0.111, 0.86, 0.038)
  for (let i = 0; i < 9; i++) {
    const x = 1.66 + i * 0.085
    box(board, mirror, x, 0.476, 0.21, 0.038, 0.17, 0.79, 0.013)
    for (const z of [-0.345, 0.76]) box(board, gold, x, 0.167, z, 0.041, 0.032, 0.126, 0.009)
  }
  for (let i = 0; i < 7; i++) {
    const x = 0.78 + i * 0.28
    box(board, i % 3 ? black : amber, x, 0.215, 1.31, 0.179, 0.082, 0.115, 0.026)
    for (const z of [1.231, 1.389]) box(board, gold, x, 0.171, z, 0.117, 0.026, 0.055, 0.006)
  }

  const drum = new THREE.Group()
  const centerX = -0.63
  drum.position.set(centerX, 0, 0.045)
  root.add(drum)
  cylinder(drum, black, 0, 0.13, 0, 1.92, 0.26)
  cylinder(drum, alloy, 0, 0.305, 0, 1.87, 0.11)
  cylinder(drum, amber, 0, 0.377, 0, 1.78, 0.091)
  cylinder(drum, black, 0, 0.47, 0, 1.69, 0.11)
  ring(drum, gold, 0, 0.533, 0, 1.674, 0.026)

  const dial = new THREE.Group()
  dial.position.y = 0.53
  drum.add(dial)
  const face = mesh(dial, new THREE.CircleGeometry(1.57, 96),
    new THREE.MeshStandardMaterial({ map: makeDialTexture(), roughness: 0.5, metalness: 0.17 }), 0, 0.017, 0)
  face.rotation.x = -Math.PI / 2
  for (let i = 0; i < 60; i++) {
    const a = i * clock / 60
    const edge = box(drum, i % 5 ? alloy : gold, 1.826 * Math.cos(a), 0.305, 1.826 * Math.sin(a), 0.064, 0.079, 0.059, 0.015)
    edge.rotation.y = -a
  }
  cylinder(dial, slate, 0, 0.16, 0, 0.81, 0.27)
  cylinder(dial, mirror, 0, 0.31, 0, 0.752, 0.081)
  ring(dial, gold, 0, 0.377, 0, 0.685, 0.053)
  cylinder(dial, black, 0, 0.388, 0, 0.596, 0.111)
  ring(dial, lit, 0, 0.454, 0, 0.541, 0.022)
  const lens = mesh(dial, new THREE.SphereGeometry(0.541, 64, 28), glass, 0, 0.423, 0)
  lens.scale.y = 0.32
  lens.renderOrder = 2
  const filament = mesh(dial, new THREE.SphereGeometry(0.206, 36, 20), lit, 0, 0.423, 0)
  filament.scale.y = 0.42
  for (let i = 0; i < 3; i++) {
    const a = clock * i / 3
    const handle = box(dial, i === 1 ? amber : offWhite, 1.14 * Math.cos(a), 0.121, 1.14 * Math.sin(a), 0.48, 0.17, 0.21, 0.078)
    handle.rotation.y = -a
  }

  const lid = new THREE.Group()
  root.add(lid)
  const window = mesh(lid, new THREE.BoxGeometry(5.95, 0.113, 3.83), smoke, 0, 0, 0)
  window.renderOrder = 4
  for (const z of [-1.956, 1.956]) box(lid, offWhite, 0, 0.028, z, 6.17, 0.166, 0.147, 0.06)
  for (const x of [-3.016, 3.016]) box(lid, offWhite, x, 0.028, 0, 0.147, 0.166, 3.86, 0.06)
  for (const x of [-2.834, 2.834]) for (const z of [-1.817, 1.817])
    cylinder(lid, mirror, x, 0.123, z, 0.087, 0.045, 28)
  box(lid, amber, 1.76, 0.054, 1.976, 1.1, 0.126, 0.107, 0.04)

  const signal = mesh(root, new THREE.SphereGeometry(0.13, 24, 16), lit, 0, 0, 0)
  const signalLight = new THREE.PointLight(0xffa14c, 1.4, 2, 2)
  root.add(signalLight)
  const groove = [
    new THREE.Vector3(2.65, 0.22, 1.13), new THREE.Vector3(2.36, 0.25, 0.79),
    new THREE.Vector3(1.9, 0.25, 0.79), new THREE.Vector3(1.53, 0.23, 0.44),
    new THREE.Vector3(1.27, 0.23, -0.29), new THREE.Vector3(0.96, 0.22, -0.65),
    new THREE.Vector3(0.48, 0.24, -0.59), new THREE.Vector3(0.08, 0.27, -0.41),
    new THREE.Vector3(-0.64, 0.34, 0.045),
  ]
  const route = new THREE.CatmullRomCurve3(groove)
  mesh(board, new THREE.TubeGeometry(route, 44, 0.022, 10), gold, 0, 0, 0)

  let lastWidth = 0, lastHeight = 0, lastPosition, lastInspect
  const at = new THREE.Vector3()
  const core = new THREE.Vector3()
  function draw(w, h, position, inspect = 0) {
    if (context.isContextLost()) return null
    const scale = Math.min(1, maxSize / Math.max(w, h))
    const width = Math.max(1, Math.round(w * scale))
    const height = Math.max(1, Math.round(h * scale))
    if (width !== lastWidth || height !== lastHeight) {
      renderer.setSize(width, height, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      lastWidth = width
      lastHeight = height
    } else if (position === lastPosition && inspect === lastInspect) return canvas
    lastPosition = position
    lastInspect = inspect
    const reveal = smooth((position - 0.075) / 0.61)
    const align = smooth((position - 0.69) / 0.31)
    board.position.set(0.46 * reveal, 0.78 + 0.68 * reveal, -0.1 * reveal)
    drum.position.set(centerX - 0.51 * reveal, 0.79 + 1.14 * reveal, 0.041 + 0.36 * reveal)
    dial.rotation.y = -0.23 - 3.4 * position + inspect
    lid.position.set(-0.67 * reveal, 1.8 + 1.32 * reveal, -0.45 - 0.53 * reveal)
    lid.rotation.set(-0.065 + 0.16 * reveal, 0.094 + 0.28 * reveal, 0.18 * reveal)
    route.getPointAt(clamp(position * 1.11), at)
    signal.position.copy(at).add(board.position)
    signal.position.y += 0.16
    core.set(drum.position.x, drum.position.y + 1.01, drum.position.z)
    signal.position.lerp(core, align)
    signalLight.position.copy(signal.position)
    lit.emissiveIntensity = 1.18 + 1.2 * smooth(position + 0.04)
    const portrait = h > w
    const angle = 0.48 - 0.67 * position + 0.15 * inspect
    const radius = 12.6 * Math.max(1, (portrait ? 1.1 : 1) / (w / h))
    const lift = portrait ? (radius - 12.6) * 0.42 : 0
    camera.position.set(Math.sin(angle) * radius, 6.8 + lift + reveal * 1.72, Math.cos(angle) * radius)
    camera.lookAt(0.02, 1.05 + 0.88 * reveal, 0)
    renderer.render(scene, camera)
    return canvas
  }
  return { draw }
}
