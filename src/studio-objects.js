import * as T from 'three'
import { clamp, mix, smooth } from './pose.js'
import { createTypeDisplay } from './studio-display.js'

const palettes = [
  {
    name: 'Sage and copper', paper: '#ece5d4', ink: '#293b31', warm: '#e79575', cool: '#a0b09a',
    screen: '#1d2826', light: '#f7eee0', indicator: '#bfd0af',
  },
  {
    name: 'Ink and apricot', paper: '#e9dce8', ink: '#382841', warm: '#eaac88', cool: '#9d96c9',
    screen: '#272235', light: '#f0e1ed', indicator: '#d5c4ea',
  },
  {
    name: 'Blue and amber', paper: '#dce5e5', ink: '#283950', warm: '#e8b35d', cool: '#81a5c2',
    screen: '#213042', light: '#edf1df', indicator: '#c1d9ec',
  },
]

function paper(width, height) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.flipY = false
  map.anisotropy = 4
  return { canvas, map, ink: canvas.getContext('2d') }
}

function swatches({ ink, map }, palette) {
  ink.fillStyle = palette.paper
  ink.fillRect(0, 0, 480, 624)
  ink.fillStyle = palette.ink
  ink.font = '600 22px monospace'
  ink.fillText('KARM / COLOR STUDY', 28, 51)
  ink.font = '800 230px "DM Sans", sans-serif'
  ink.fillText('Aa', 19, 337)
  for (const [i, color] of [palette.warm, palette.cool, palette.ink, palette.light].entries()) {
    ink.fillStyle = color
    ink.fillRect(31 + i * 107, 385, 98, 122)
  }
  ink.fillStyle = palette.ink
  ink.font = '600 17px monospace'
  ink.fillText(palette.name.toUpperCase(), 28, 565)
  map.needsUpdate = true
}

function alternateSpread({ ink, map }) {
  ink.fillStyle = '#eee3cb'
  ink.fillRect(0, 0, 680, 455)
  ink.fillStyle = '#c9b89c'
  ink.fillRect(334, 0, 12, 455)
  ink.fillStyle = '#2d3540'
  ink.font = '700 29px Caveat, cursive'
  ink.fillText('Start with the action', 29, 57)
  ink.fillText('Try it another way', 369, 57)
  ink.lineWidth = 2
  for (const [i, x] of [37, 374].entries()) {
    ink.strokeStyle = '#42435a'
    ink.beginPath()
    ink.roundRect(x, 101, 260, 245, 12)
    ink.stroke()
    ink.fillStyle = '#858394'
    for (let j = 0; j < 3; j++) ink.fillRect(x + 29, 139 + j * 23, 156 - j * 19, 3)
    const buttonY = i === 0 ? 284 : 223
    ink.fillStyle = i === 0 ? '#e2d5b9' : '#e57c54'
    ink.beginPath()
    ink.roundRect(x + 27, buttonY, 120, 28, 8)
    ink.fill()
    ink.fillStyle = '#2d3540'
    ink.font = '15px monospace'
    ink.fillText('OPEN', x + 59, buttonY + 20)
  }
  ink.strokeStyle = '#c45232'
  ink.beginPath()
  ink.moveTo(581, 268)
  ink.quadraticCurveTo(563, 258, 531, 237)
  ink.lineTo(543, 237)
  ink.moveTo(531, 237)
  ink.lineTo(540, 250)
  ink.stroke()
  ink.font = '700 24px Caveat, cursive'
  ink.fillText('right where you need it', 446, 296)
  map.needsUpdate = true
}

function board({ ink, map }, time) {
  ink.fillStyle = '#241d32'
  ink.fillRect(0, 0, 450, 590)
  ink.font = '600 24px monospace'
  ink.fillStyle = '#ffe1bd'
  ink.fillText('MEET • SHARE • CONNECT', 23, 42)
  const nodes = [
    [96, 183],
    [286, 134],
    [346, 309],
    [185, 389],
    [87, 335],
    [225, 252],
  ]
  const edges = [
    [0, 1],
    [0, 4],
    [0, 5],
    [1, 2],
    [1, 5],
    [2, 3],
    [2, 5],
    [3, 4],
    [3, 5],
  ]
  edges.forEach(([a, b], i) => {
    const [x, y] = nodes[a]
    const [xx, yy] = nodes[b]
    ink.strokeStyle = '#887b9e'
    ink.lineWidth = 2
    ink.beginPath()
    ink.moveTo(x, y)
    ink.lineTo(xx, yy)
    ink.stroke()
    const t = clamp(time * 1.6 - i * 0.065)
    ink.fillStyle = '#ffc98d'
    ink.beginPath()
    ink.arc(mix(x, xx, t), mix(y, yy, t), 4 + 5 * Math.sin(Math.PI * t), 0, Math.PI * 2)
    ink.fill()
  })
  nodes.forEach(([x, y], i) => {
    ink.fillStyle = i % 2 ? '#ffa571' : '#b1e0c8'
    ink.beginPath()
    ink.arc(x, y, i === 5 ? 17 : 10, 0, Math.PI * 2)
    ink.fill()
  })
  ink.font = '600 18px monospace'
  ink.fillStyle = '#e2cce1'
  ink.fillText('A SKETCH FOR THE NEXT PROJECT', 23, 534)
  map.needsUpdate = true
}

export function createStudioObjects(scene, model, reduced, lowPower) {
  const materials = new Map()
  const fans = []
  model.traverse((node) => {
    if (node.name.startsWith('Fan_')) fans.push(node)
    if (!node.isMesh) return
    for (const mat of Array.isArray(node.material) ? node.material : [node.material])
      materials.set(mat.name, mat)
  })
  const screen = materials.get('Monitor image')
  const print = materials.get('Printed color study')
  const notebook = materials.get('Notebook pages')
  const network = materials.get('Printed network sketch')
  const leds = ['Amber LED', 'PC indicator']
    .map(name => materials.get(name))
    .filter(Boolean)
    .map(mat => ({ mat, color: mat.color.clone() }))
  const sideGlass = model.getObjectByName('SideGlass')
  const powerKey = model.getObjectByName('CasePower')
  const powerPosition = powerKey?.position.clone()
  sideGlass?.traverse(node => {
    if (node.isMesh) node.castShadow = false
  })
  const caseLight = new T.PointLight(0xffe3bb, 1.9, 1.07, 2)
  caseLight.position.set(2.39, 2.13, -1.55)
  scene.add(caseLight)
  const printMap = print?.map
  const notebookMap = notebook?.map
  const screenColor = screen?.color.clone()
  const black = new T.Color('#141219')

  const display = paper(1152, 468)
  const displayType = createTypeDisplay(display, reduced)
  const poster = paper(480, 624)
  const sketch = paper(680, 455)
  const turningSpread = paper(680, 455)
  const leafSurface = paper(340, 455)
  leafSurface.map.flipY = true
  const boardSurface = paper(450, 590)
  const leaf = new T.Mesh(
    new T.PlaneGeometry(0.335, 0.44, 24, 2),
    new T.MeshStandardMaterial({ map: leafSurface.map, side: T.DoubleSide, roughness: 0.9 }),
  )
  leaf.position.set(-1.76, 1.171, -0.862)
  leaf.geometry.translate(0.1675, 0, 0)
  leaf.geometry.rotateX(-Math.PI / 2)
  const vertices = leaf.geometry.attributes.position
  const base = vertices.array.slice()
  leaf.visible = false
  scene.add(leaf)

  let palette = 0
  let pageIndex = 0
  let powered = true
  let brightness = 1
  let changingType = false
  let caseOpen = false
  let doorAngle = 0
  let powerPress = -1
  let flipTime = -1
  let leafSide = 1
  let boardTime = -1

  function useScreen(map) {
    if (!screen) return
    screen.map = screen.emissiveMap = map
  }
  function switchPalette(now) {
    palette = (palette + 1) % palettes.length
    swatches(poster, palettes[palette])
    if (print) print.map = palette ? poster.map : printMap
    useScreen(display.map)
    changingType = displayType.paint(palettes[palette], now)
    return palettes[palette].name
  }
  function runStudy(now) {
    const word = displayType.advance(now)
    useScreen(display.map)
    changingType = displayType.paint(palettes[palette], now)
    return word + ' on the monitor'
  }
  function toggleCase() {
    caseOpen = !caseOpen
    return caseOpen
  }
  function flipPage(now) {
    if (flipTime >= 0 && !reduced.matches) return 'Turning the page'
    const before = pageIndex ? sketch.canvas : notebookMap?.image
    leafSide = pageIndex ? -1 : 1
    const pageX = leafSide > 0 ? 340 : 0
    pageIndex = 1 - pageIndex
    alternateSpread(sketch)
    const after = pageIndex ? sketch.canvas : notebookMap?.image
    if (before && after && !reduced.matches) {
      const { ink } = leafSurface
      ink.save()
      if (leafSide < 0) {
        ink.translate(340, 0)
        ink.scale(-1, 1)
      }
      ink.drawImage(before, (before.width * pageX) / 680, 0, before.width / 2, before.height, 0, 0, 340, 455)
      ink.restore()
      leafSurface.map.needsUpdate = true
      turningSpread.ink.drawImage(before, 0, 0, 680, 455)
      turningSpread.ink.drawImage(
        after,
        (after.width * pageX) / 680,
        0,
        after.width / 2,
        after.height,
        pageX,
        0,
        340,
        455,
      )
      turningSpread.map.needsUpdate = true
      if (notebook) notebook.map = turningSpread.map
    } else if (notebook) {
      notebook.map = pageIndex ? sketch.map : notebookMap
    }
    flipTime = now
    leaf.visible = !!before && !!after && !reduced.matches
    return pageIndex ? 'Second sketchbook spread' : 'First sketchbook spread'
  }
  function power(now) {
    powerPress = now
    powered = !powered
    return powered
  }
  function sendSignal(now) {
    boardTime = now
    if (network) network.map = boardSurface.map
    board(boardSurface, reduced.matches ? 1 : 0.01)
    return 'Connections travel across the project sketch'
  }

  function animate(now, dt, active) {
    const still = reduced.matches
    brightness = mix(brightness, Number(powered), still ? 1 : 1 - Math.exp(-dt / 188))
    caseLight.intensity = 1.9 * brightness
    if (screen && screenColor) {
      screen.color.lerpColors(black, screenColor, brightness)
      screen.emissiveIntensity = 0.58 * brightness
    }
    for (const { mat, color } of leds) {
      mat.color.lerpColors(black, color, brightness)
      mat.emissiveIntensity = (mat.name === 'PC indicator' ? 2.25 : 2.02) * brightness
    }
    const angle = caseOpen ? 1.25 : 0
    doorAngle = mix(doorAngle, angle, still ? 1 : 1 - Math.exp(-dt / 172))
    if (sideGlass) sideGlass.rotation.y = doorAngle
    if (powerKey && powerPress >= 0) {
      const t = still ? 1 : clamp((now - powerPress) / 280)
      powerKey.position.z = powerPosition.z - Math.sin(t * Math.PI) * 0.015
      if (t >= 1) powerPress = -1
    }
    const spinning = active === 'tower' && brightness > 0.016 && !still && !lowPower
    if (spinning)
      fans.forEach((fan, i) => {
        fan.rotation.z += dt * (0.007 + 0.0006 * i) * brightness
      })

    if (changingType) changingType = displayType.paint(palettes[palette], now)
    if (flipTime >= 0) {
      const t = clamp((now - flipTime) / 805)
      const angle = Math.PI * smooth(t)
      if (t >= 1 || still) {
        leaf.visible = false
        if (notebook) notebook.map = pageIndex ? sketch.map : notebookMap
        flipTime = -1
      } else {
        for (let i = 0; i < vertices.count; i++) {
          const x = base[i * 3]
          const curl = angle - (0.53 * Math.sin(angle) * x) / 0.335
          vertices.setXYZ(i, leafSide * x * Math.cos(curl), x * Math.sin(curl) + 0.003, base[i * 3 + 2])
        }
        vertices.needsUpdate = true
        leaf.geometry.computeVertexNormals()
      }
    }
    if (boardTime >= 0) {
      const t = clamp((now - boardTime) / 1650)
      if (!still) board(boardSurface, t)
      if (t >= 1 || still) boardTime = -1
    }
    return (
      spinning ||
      Math.abs(Number(powered) - brightness) > 0.004 ||
      changingType ||
      Math.abs(doorAngle - angle) > 0.003 ||
      powerPress >= 0 ||
      flipTime >= 0 ||
      boardTime >= 0
    )
  }

  return {
    animate,
    runStudy,
    switchPalette,
    flipPage,
    power,
    sendSignal,
    toggleCase,
    controls: [
      { id: 'tower-power', mesh: powerKey },
      { id: 'tower-glass', mesh: sideGlass },
    ].filter(({ mesh }) => mesh),
  }
}
