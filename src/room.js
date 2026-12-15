import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { drawSketch } from './art.js'

const tau = Math.PI * 2
const ink = 0x191933
const wood = 0xa9502a
const maple = 0xf6aa69
const linen = 0xffeaba
const teal = 0x14848c
const clay = 0xf46a38
const palette = [clay, teal, 0xcf4753, 0xfab632, 0xad83bc, 0x22446d, linen]

export async function createRoom(host, spots, reduced) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', {alpha: true, antialias: true, powerPreference: 'low-power'})
  if (!context) return null
  const renderer = new T.WebGLRenderer({canvas, context, alpha: true, antialias: true})
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-4, 4, 4, -4, .1, 50)
  const loader = new T.TextureLoader()
  const sunset = await loader.loadAsync('/art/dusk.webp')
  sunset.colorSpace = T.SRGBColorSpace
  const screen = document.createElement('canvas')
  screen.width = 384
  screen.height = 216
  const drawing = new T.CanvasTexture(screen)
  drawing.colorSpace = T.SRGBColorSpace
  const light = color => new T.MeshBasicMaterial({color})
  const materials = new Map()
  function mesh(geometry, finish, x, y, z) {
    if (!finish.isMaterial && !materials.has(finish)) {
      materials.set(finish, new T.MeshStandardMaterial({color: finish, roughness: .86}))
    }
    const obj = new T.Mesh(geometry, finish.isMaterial ? finish : materials.get(finish))
    obj.position.set(x, y, z)
    scene.add(obj)
    return obj
  }
  function box(x, y, z, w, h, d, color, bevel = .016) {
    const shape = bevel ? new RoundedBoxGeometry(w, h, d, 2, bevel) : new T.BoxGeometry(w, h, d)
    return mesh(shape, color, x, y, z)
  }
  function tube(x, y, z, top, bottom, h, color) {
    return mesh(new T.CylinderGeometry(top, bottom, h, 36), color, x, y, z)
  }
  const sphere = new T.SphereGeometry(1, 20, 14)
  function ellipsoid(x, y, z, w, h, d, color) {
    const obj = mesh(sphere, color, x, y, z)
    obj.scale.set(w, h, d)
    return obj
  }
  function cord(points, r, color) {
    const line = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)))
    return mesh(new T.TubeGeometry(line, 24, r, 8), color, 0, 0, 0)
  }
  function point(x, y, z, color, strength, range) {
    const lamp = new T.PointLight(color, strength, range, 1.6)
    lamp.position.set(x, y, z)
    scene.add(lamp)
  }

  // A feathered contact shadow under each piece of furniture.
  const shadowMap = document.createElement('canvas')
  shadowMap.width = shadowMap.height = 96
  const ctx = shadowMap.getContext('2d')
  const shade = ctx.createRadialGradient(48, 48, 0, 48, 48, 48)
  shade.addColorStop(0, '#0a0021ed')
  shade.addColorStop(.57, '#18002b75')
  shade.addColorStop(1, '#1a012a00')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, 96, 96)
  const shadow = new T.MeshBasicMaterial({map: new T.CanvasTexture(shadowMap), transparent: true, depthWrite: false})
  function ground(x, y, z, w, d) {
    mesh(new T.PlaneGeometry(w, d), shadow, x, y, z).rotation.x = -Math.PI / 2
  }

  scene.add(new T.HemisphereLight(0xffedfb, 0xb29add, 1.17))
  const key = new T.DirectionalLight(0xffebdc, 1.04)
  key.position.set(4, 9, 3)
  scene.add(key)
  point(-2.24, 2.3, .5, 0xff9471, 3.1, 5.4)
  point(1.87, 2.05, -1.27, 0xff993e, 4, 4.9)
  point(0, 1.79, -1.47, 0x4fa5ff, .8, 2.9)

  // Planks, walls and cutaway edging.
  box(0, -.18, 0, 6.35, .4, 5.16, 0x39213c, .09)
  for (let i = 0; i < 12; i++) {
    box(.025, .04, -2.17 + i * .411, 6.2, .1, .41, [0xc4794e,0xe2935f,0xce7749][i % 3])
  }
  box(-3.05, 2.12, 0, .17, 4.25, 5.1, 0x484885)
  box(0, 2.12, -2.45, 6.25, 4.25, .18, 0x373e75)
  for (const y of [.19, 4.25]) {
    box(-3.03, y, 0, .23, .16, 5.15, ink)
    box(0, y, -2.44, 6.31, .16, .22, ink)
  }
  box(-3.025, 2.14, 2.48, .23, 4.25, .18, ink)
  box(3.05, 2.14, -2.43, .19, 4.25, .23, ink)

  // Picture window with the same sunset as the train scene.
  box(-2.92, 2.59, .33, .15, 2.5, 3.45, wood)
  mesh(new T.PlaneGeometry(3.21, 2.29), new T.MeshBasicMaterial({map: sunset}), -2.832, 2.59, .33).rotation.y = Math.PI / 2
  box(-2.75, 1.37, .33, .48, .12, 3.64, maple)
  box(-2.81, 3.1, .33, .08, .055, 3.25, ink)
  for (const z of [-.33, .98]) box(-2.81, 2.58, z, .08, 2.42, .065, ink)
  for (let i = 0; i < 5; i++) {
    box(-2.72, 2.68, -1.36 + i * .095, .14 + .08 * (i % 2), 2.49, .12, 0xffb071, .05)
  }

  function plant(x, y, z, s) {
    tube(x,y + s * .21,z,s * .27,s * .19,s * .42,clay)
    tube(x,y + s * .4,z,s * .285,s * .285,s * .085,0xffb270)
    tube(x,y + s * .455,z,s * .24,s * .24,.012,wood)
    for (let i = 0; i < 12; i++) {
      const angle = i * 2.4
      const radius = (.1 + i * .024) * s
      const leaf = ellipsoid(x + Math.sin(angle) * radius, y + (.94 - i * .032) * s, z + Math.cos(angle) * radius,
        .136 * s, .412 * s, .059 * s, [0x21645a, 0x61a355, 0x1f8d78][i % 3])
      leaf.rotation.order = 'YXZ'
      leaf.rotation.y = angle
      leaf.rotation.x = .16 + i * .12
    }
  }
  plant(2.46, .09, -.65, 1.42)
  ground(2.42,.093,-.65,1.35,1.24)
  plant(-2.58, 1.43, 1.58, .55)
  plant(-2.62, 1.43, 1.18, .36)

  // Shelf, books, wall prints and a sagging string of lamps.
  box(.24, 3.08, -2.07, 3.62, .12, .5, maple)
  for (let i = 0; i < 7; i++) {
    const h = .44 + .066 * ((i * 7) % 5)
    box(-1.35 + i * .141, 3.14 + h / 2, -2.07, .139, h, .31, palette[i])
    box(-1.35 + i * .141, 3.25, -1.91, .112, .023, .01, linen, 0)
  }
  plant(1.63, 3.13, -2.03, .75)
  box(.49, 3.5, -2.15, .86, .72, .09, ink)
  box(.49, 3.5, -2.09, .76, .62, .04, linen)
  tube(.49, 3.51, -2.059, .22, .22, .024, clay).rotation.x = Math.PI / 2
  for (let i = 0; i < 3; i++) {
    box(-2.15 + i * .09, 2.61 - i * .56, -2.32, .5, .5, .026, linen).rotation.z = .1 * (i - 1)
    box(-2.15 + i * .09, 2.65 - i * .56, -2.29, .41, .33, .03, palette[i])
  }
  const bulbs = []
  const lit = light(0xffed90)
  for (let i = 0; i <= 18; i++) {
    const x = -2.8 + i * .32
    const y = 4.19 - .32 * Math.abs(Math.sin(i / 9 * Math.PI))
    bulbs.push([x, y, -1.73])
    ellipsoid(x, y - .04, -1.73, .043, .067, .043, lit)
  }
  cord(bulbs,.013,ink)

  // Desk, display, keyboard, lamp and a little coffee cup.
  ground(.1, .094,-1.4,5.38,2)
  box(.06, 1.13, -1.59, 4.1, .16, 1.42, maple, .045)
  for (const x of [-1.79, 1.9]) box(x,.59,-1.65,.16,1.1,1.14,wood)
  box(1.41,.63,-1.69,.91,.9,1.04,wood)
  for (let i = 0; i < 3; i++) {
    box(1.4,.35 + i * .303,-1.14,.91,.28,.08,maple)
    box(1.4,.35 + i * .303,-1.08,.27,.04,.055,ink)
  }
  box(-.12,1.25,-1.88,.82,.08,.39,ink)
  box(-.12,1.55,-1.91,.13,.59,.16,ink)
  box(-.12,2.09,-1.83,2.04,1.18,.13,ink,.06)
  mesh(new T.PlaneGeometry(1.92,1.08), new T.MeshBasicMaterial({map: drawing}), -.12,2.09,-1.758)
  box(-.06,1.23,-1.22,2.22,.035,.55,0x32385c)
  box(-.25,1.283,-1.23,1.27,.065,.4,0xd4bda7)
  for (let i = 0; i < 12; i++) {
    for (let j = 0; j < 4; j++) box(-.8 + .1 * i,1.328,-1.37 + j * .097,.088,.037,.077, i === 0 || i === 11 ? clay : linen,0)
  }
  ellipsoid(.73,1.29,-1.18,.11,.07,.16,linen)
  tube(1.67,1.26,-1.73,.26,.28,.08,ink)
  tube(1.67,1.59,-1.73,.032,.032,.67,ink)
  tube(1.67,2.03,-1.73,.22,.36,.38,light(0xffc86b))
  ellipsoid(1.67,1.85,-1.73,.28,.045,.28,light(0xfff8bf))
  tube(-1.43,1.36,-1.37,.145,.124,.29,teal)
  tube(-1.43,1.51,-1.37,.12,.12,.012,wood)
  mesh(new T.TorusGeometry(.084,.025,10,22),teal,-1.58,1.39,-1.37)

  // Upholstered swivel chair.
  ground(-.22, .099, -.03, 1.75, 1.54)
  tube(-.22,.48,-.09,.085,.085,.69,ink)
  for (let i = 0; i < 5; i++) {
    const a = tau * i / 5
    box(-.22 + .31 * Math.sin(a),.22,-.09 + .31 * Math.cos(a),.1,.09,.69,ink).rotation.y = a
    ellipsoid(-.22 + .58 * Math.sin(a),.166,-.09 + .58 * Math.cos(a),.075,.075,.075,ink)
  }
  box(-.22, .84,-.09,1.13,.26,1.06,teal,.12)
  box(-.22,1.34,.39,1.14,1.04,.23,teal,.114).rotation.x = .12
  box(-.22,1.36,.523,.13,.74,.06,ink).rotation.x = .12

  // Turntable, record sleeves and speakers below the window.
  box(-2.41,.2,.84,.92,.19,2.55,wood)
  box(-2.41,.95,.84,.94,.14,2.59,maple)
  for (const z of [-.38, .48, 2.04]) box(-2.4,.56,z,.87,.69,.1,wood)
  for (let i = 0; i < 14; i++) box(-2.38,.583,.6 + i * .098,.65,.58,.086,palette[i % 7],.01)
  box(-2.37,1.086,1.26,.79,.142,1.09,ink)
  tube(-2.35,1.18,1.35,.332,.332,.04,0x19122c)
  tube(-2.35,1.21,1.35,.105,.105,.03,clay)
  box(-2.32,1.236,.97,.51,.034,.05,linen).rotation.y = -.41
  box(-2.43,1.32,.16,.47,.57,.46,ink)
  for (const y of [1.45,1.22]) tube(-2.19,y,.16,.094,.094,.025,maple).rotation.z = Math.PI / 2

  // Striped rug and a sleepy ginger cat.
  for (let i = 0; i < 5; i++) {
    const radius = 1.26 - i * .075
    const rug = tube(1.12,.108 + .008 * i,1.21,radius,radius,.035,[0xdd593d,linen,0xdf563c,linen,0xe27751][i])
    rug.scale.z = .78
  }
  ground(1.15,.165,1.25,1.83,1.29)
  const ginger = 0xffa143
  const fur = 0xffedcc
  const body = ellipsoid(1.24,.411,1.16,.61,.315,.411,ginger)
  ellipsoid(.81,.32,1.54,.195,.104,.22,fur)
  ellipsoid(1.11,.32,1.54,.18,.11,.18,fur)
  ellipsoid(.874,.507,1.385,.348,.296,.32,ginger)
  ellipsoid(.879,.439,1.603,.253,.162,.127,fur)
  for (const x of [.67,1.07]) {
    mesh(new T.ConeGeometry(.153,.333,5),ginger,x,.754,1.376).rotation.z = x < .8 ? .19 : -.19
    cord([[x + .04,.533,1.65],[x + .08,.514,1.68],[x + .115,.531,1.661]],.013,ink)
  }
  ellipsoid(.87,.462,1.738,.043,.03,.02,0x712b2a)
  cord([[1.67,.44,1.12],[1.82,.346,1.44],[1.67,.305,1.74],[1.3,.289,1.76]],.097,ginger)
  ellipsoid(1.32,.291,1.76,.17,.103,.105,fur)
  for (let i = 0; i < 3; i++) {
    const x = 1.24 + .14 * i
    cord([[x,.7 - i * .027,1.23],[x + .022,.73 - i * .024,1.13],[x,.712 - i * .026,1.04]],.035,0xba4e25)
  }

  const anchors = {
    screen: new T.Vector3(.78,2.46,-1.68),
    window: new T.Vector3(-2.71,2.76,.61),
    records: new T.Vector3(-1.98,1.52,1.17),
    cat: new T.Vector3(1.92,.97,1.22),
  }
  let width, height, lastTime = -1, sketchTime = -1, lastSketch = -1
  function resize() {
    width = host.clientWidth
    height = host.clientHeight
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8, 1050 / width))
    renderer.setSize(width, height, false)
    const extent = Math.max(4.3, 3.96 * width / height)
    camera.left = -extent
    camera.right = extent
    camera.top = extent * height / width
    camera.bottom = -camera.top
    camera.updateProjectionMatrix()
  }
  host.append(renderer.domElement)
  function draw(t, mouse, sketch, changed) {
    if (!changed && sketch === lastSketch && (reduced.matches || t - lastTime < .033)) return
    if (width !== host.clientWidth || height !== host.clientHeight) resize()
    if (sketch !== lastSketch || changed || t - sketchTime > .09) {
      drawSketch(screen, sketch, t)
      drawing.needsUpdate = true
      sketchTime = t
      lastSketch = sketch
    }
    lastTime = t
    body.scale.y = .315 + Math.sin(t * 2) * .012
    camera.position.set(7 + mouse.x * 1.25, 8 + mouse.y * .8, 10 - mouse.x * .9)
    camera.lookAt(0,1.92,0)
    renderer.render(scene, camera)
    for (const [id, anchor] of Object.entries(anchors)) {
      const point = anchor.clone().project(camera)
      spots[id].style.left = Math.round((point.x + 1) * width / 2) + 'px'
      spots[id].style.top = Math.round((1 - point.y) * height / 2) + 'px'
    }
  }
  return draw
}
