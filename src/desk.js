import * as T from 'three'

// All props use the same studio lighting as the computer. Each moving object
// has its own pivot and an anchor that can be projected into screen space.
export function makeDesk(
  root,
  { finish, group, mesh, cylinder, box, ring, promptMark, tube, label, batchPart },
) {
  const desk = group(root, 0, -1.61, 0)
  const slab = group(desk)
  const cream = finish(0xfff4d8, 0.17)
  const ivory = finish(0xfffceb, 0.21)
  const sand = finish(0xcdab83, 0.19)
  const indigo = finish(0x292447, 0.18)
  const ink = finish(0x19152d, 0.1)
  const violet = finish(0x7561fb, 0.27)
  const lilac = finish(0xada1ff, 0.24)
  const mango = finish(0xffbd18, 0.27)
  const tangelo = finish(0xff570f, 0.37)
  const espresso = finish(0x321911, 0.11)
  const blush = finish(0xff879f, 0.28)
  const pool = finish(0x37dfc6, 0.23)
  const jade = finish(0x11836d, 0.24)
  const mint = finish(0x34c990, 0.26)
  const pear = finish(0x8bda65, 0.21)
  function oval(parent, mat, x, y, z, w, h, d) {
    const geo = new T.SphereGeometry(1, 22, 14)
    geo.scale(w, h, d)
    return mesh(parent, geo, mat, x, y, z)
  }
  function lathe(parent, mat, path) {
    return mesh(
      parent,
      new T.LatheGeometry(
        path.map((pair) => new T.Vector2(...pair)),
        64,
      ),
      mat,
      0,
      0,
      0,
    )
  }

  // Ambient occlusion on the rounded key tray and objects resting on it.
  const texture = document.createElement('canvas')
  texture.width = 1024
  texture.height = 768
  const c = texture.getContext('2d')
  c.fillStyle = '#fff4dc'
  c.fillRect(0, 0, 1024, 768)
  c.scale(1024 / 7.74, 768 / 5.58)
  c.translate(3.87, 1.87)
  for (const [x, z, w, d, shade] of [
    [0, 0.2, 2.9, 1.8, 0.71],
    [0, 1, 2.45, 1.08, 0.46],
    [0, 2.52, 2.84, 1.14, 0.53],
    [2.72, 2.32, 1.1, 1.22, 0.6],
    [-2.78, 1.54, 1.16, 1.43, 0.65],
    [2.84, -0.38, 1.21, 1.4, 0.62],
    [-2.68, -0.81, 1.46, 1.3, 0.5],
  ]) {
    c.save()
    c.translate(x, z)
    c.scale(w, d)
    const grad = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    grad.addColorStop(0, 'rgba(45,16,25,' + shade + ')')
    grad.addColorStop(0.56, 'rgba(96,48,53,' + shade * 0.4 + ')')
    grad.addColorStop(1, 'rgba(80,36,48,0)')
    c.fillStyle = grad
    c.fillRect(-1, -1, 2, 2)
    c.restore()
  }
  // Stacked layers and inset front panel on the miniature workstation.
  box(slab, indigo, 0, -0.48, 0.92, 7.58, 0.46, 5.44, 0.22)
  box(slab, tangelo, 0, -0.328, 0.92, 7.68, 0.19, 5.5, 0.087)
  box(slab, cream, 0, -0.164, 0.92, 7.74, 0.33, 5.58, 0.154)
  const mat = finish(0xffffff, 0, 4, 0.025, new T.CanvasTexture(texture))
  const geo = new T.PlaneGeometry(7.43, 5.27)
  const uvs = geo.attributes.uv
  for (let i = 0; i < uvs.count; i++)
    uvs.setXY(i, 0.5 + (uvs.getX(i) - 0.5) * 0.96, 0.5 + (uvs.getY(i) - 0.5) * 0.945)
  mesh(slab, geo, mat, 0, 0.003, 0.92).rotation.x = -Math.PI / 2
  for (const x of [-3.08, 3.08])
    for (const z of [-0.97, 2.83]) cylinder(slab, ink, x, -0.72, z, 0.32, 0.19, 'y')
  for (let i = 0; i < 6; i++) box(slab, ink, 2.05 + i * 0.155, -0.51, 3.639, 0.086, 0.17, 0.026, 0.013)
  for (let i = 0; i < 3; i++)
    cylinder(slab, [pool, mango, tangelo][i], -3.05 + i * 0.184, -0.494, 3.645, 0.05, 0.04)
  label(slab, 'K S   /   0 1', '#fff6dc', 0, -0.497, 3.65, 1.07, 0.21)
  for (let i = 0; i < 11; i++) box(slab, ink, 3.789, -0.49, 0.1 + i * 0.19, 0.025, 0.193, 0.093, 0.012)
  // A wired, stepped four-row keyboard with recessed plinth and individual keycaps.
  const keys = group(slab, -0.16, 0, 2.47)
  keys.rotation.y = -0.045
  box(keys, indigo, 0, 0.125, 0, 3.98, 0.242, 1.51, 0.115)
  box(keys, lilac, 0, 0.224, 0, 3.93, 0.151, 1.46, 0.075)
  box(keys, ink, 0, 0.303, 0, 3.76, 0.035, 1.31, 0.017)
  const legends = document.createElement('canvas')
  legends.width = 1200
  legends.height = 400
  const pen = legends.getContext('2d')
  pen.font = 'bold 51px monospace'
  pen.textAlign = 'center'
  pen.fillStyle = '#342750'
  for (let row = 0; row < 4; row++) {
    const grid = [
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5],
      [1.75, 1, 1, 1, 1, 1, 1, 1, 1, 2.25],
      [1, 1, 1, 5, 1, 1, 1, 1],
    ][row]
    let x = -1.843
    grid.forEach((units, i) => {
      const width = units * 0.307
      const z = (row - 1.5) * 0.312
      const y = 0.388 + (3 - row) * 0.025
      const shade =
        (!i && !row) || units === 2.25
          ? tangelo
          : units === 5
            ? mango
            : i === 0 || i === grid.length - 1
              ? lilac
              : row === 3
                ? pool
                : ivory
      box(keys, shade, x + width / 2, y, z, width - 0.028, 0.198, 0.279, 0.045)
      const legend = ['>QWERTYUIOP←', '↑ASDFGHJKL↵', '↑ZXCVBNM.↵', '⌘◇◁ ▷←↓→'][row][i]
      pen.fillText(legend, 600 + ((x + width * 0.5) * 100) / 0.307, 64 + row * 100)
      x += width
    })
  }
  const decal = finish(0xffffff, 0.16, 4, 0, new T.CanvasTexture(legends))
  for (let row = 0; row < 4; row++) {
    const plane = new T.PlaneGeometry(3.684, 0.312)
    const uv = plane.attributes.uv
    for (let v = 0; v < uv.count; v++) uv.setY(v, (uv.getY(v) + 3 - row) / 4)
    mesh(keys, plane, decal, 0, 0.49 + (3 - row) * 0.025, (row - 1.5) * 0.312).rotation.x = -Math.PI / 2
  }
  tube(
    slab,
    ink,
    [
      [1.48, 0.25, 1.8],
      [1.72, 0.23, 1.51],
      [1.94, 0.13, 1.3],
      [2.41, 0.1, 0.95],
      [2.46, 0.16, 0.53],
      [2.14, 0.7, 0.1],
    ],
    0.043,
  )

  // The plant's leaves are deformed spheres with a tapered tip and a fold.
  const pot = group(desk, -2.87, 0.007, 1.54)
  lathe(pot, violet, [
    [0, 0],
    [0.38, 0],
    [0.45, 0.05],
    [0.549, 0.76],
    [0.54, 0.83],
    [0.46, 0.84],
    [0.44, 0.715],
  ])
  cylinder(pot, espresso, 0, 0.76, 0, 0.483, 0.07, 'y')
  ring(pot, lilac, 0, 0.787, 0, 0.51, 0.063).rotation.x = Math.PI / 2
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    const line = oval(pot, ivory, Math.sin(a) * 0.493, 0.412, Math.cos(a) * 0.493, 0.067, 0.246, 0.02)
    line.rotation.order = 'YXZ'
    line.rotation.y = a
    line.rotation.x = 0.13
  }
  const sprout = group(pot, 0, 0.77, 0)
  for (let i = 0; i < 17; i++) {
    const len = i < 9 ? 0.98 : i < 14 ? 1.16 : 1.53
    const ball = new T.SphereGeometry(1, 20, 12)
    const p = ball.attributes.position
    for (let j = 0; j < p.count; j++) {
      const v = (p.getY(j) + 1) * 0.5
      p.setXYZ(
        j,
        p.getX(j) * (0.34 - 0.18 * v),
        len * v,
        0.09 * p.getZ(j) + 0.32 * v * v + 0.07 * Math.abs(p.getX(j)),
      )
    }
    ball.computeVertexNormals()
    const leaf = mesh(sprout, ball, [jade, mint, pear, mint][i % 4], 0, 0, 0)
    leaf.rotation.order = 'YXZ'
    leaf.rotation.y = i * 2.4
    leaf.rotation.x = i < 9 ? 0.85 : i < 14 ? 0.35 : -0.035
  }
  // A tiny daisy above the leaves.
  tube(
    sprout,
    jade,
    [
      [0, 0, 0],
      [0.1, 0.78, 0],
      [-0.2, 1.47, 0.07],
      [-0.21, 1.8, 0.12],
    ],
    0.031,
  )
  const flower = group(sprout, -0.21, 1.8, 0.12)
  flower.rotation.set(-0.36, 0.29, -0.23)
  for (let i = 0; i < 8; i++) {
    const petal = group(flower)
    petal.rotation.z = (i * Math.PI) / 4
    oval(petal, ivory, 0, 0.194, 0, 0.083, 0.163, 0.069)
  }
  oval(flower, mango, 0, 0, 0.068, 0.135, 0.135, 0.078)

  // Two books and a bundle of sharpened pencils on the far side.
  for (let i = 0; i < 2; i++) {
    const book = group(slab, 2.875, 0.155 + i * 0.31, -0.44)
    book.rotation.y = i ? 0.14 : -0.09
    for (const side of [-1, 1]) box(book, [tangelo, violet][i], 0, side * 0.123, 0, 1.33, 0.06, 1.89, 0.027)
    box(book, cream, 0, 0, 0, 1.28, 0.209, 1.82, 0.029)
    box(book, [tangelo, violet][i], 0.653, 0, 0, 0.08, 0.297, 1.875, 0.039)
    for (const z of [-0.659, 0.659]) box(book, ivory, 0.695, 0, z, 0.009, 0.28, 0.05)
  }
  const tin = group(slab, 2.91, 0.62, -0.56)
  lathe(tin, mango, [
    [0, 0],
    [0.33, 0],
    [0.386, 0.043],
    [0.386, 0.946],
    [0.34, 0.945],
    [0.34, 0.1],
  ])
  ring(tin, cream, 0, 0.94, 0, 0.366, 0.03).rotation.x = Math.PI / 2
  cylinder(tin, indigo, 0, 0.86, 0, 0.343, 0.045, 'y')
  for (let j = 0; j < 5; j++) {
    const a = 1.257 * j
    const pencil = group(tin, Math.cos(a) * 0.211, 0.87, Math.sin(a) * 0.211)
    pencil.rotation.z = -0.29 * Math.cos(a)
    pencil.rotation.x = 0.34 * Math.sin(a)
    const length = 0.67 + (j % 3) * 0.195
    const color = [tangelo, violet, pool, blush, indigo][j]
    mesh(pencil, new T.CylinderGeometry(0.074, 0.074, length, 6), color, 0, length / 2, 0)
    mesh(pencil, new T.CylinderGeometry(0.022, 0.076, 0.208, 6), sand, 0, length + 0.104, 0)
    mesh(pencil, new T.ConeGeometry(0.023, 0.077, 6), ink, 0, length + 0.245, 0)
  }

  // The mug rotates about its bottom rim. The far edge lifts as it tips.
  const pivot = group(desk, 2.78, 0.01, 2.844)
  const mug = group(pivot, 0, 0, -0.51)
  lathe(mug, tangelo, [
    [0, 0],
    [0.37, 0],
    [0.457, 0.023],
    [0.516, 0.097],
    [0.542, 0.223],
    [0.542, 1.138],
    [0.53, 1.16],
    [0.489, 1.17],
    [0.48, 0.27],
    [0, 0.24],
  ])
  ring(mug, ivory, 0, 1.156, 0, 0.511, 0.037).rotation.x = Math.PI / 2
  cylinder(mug, espresso, 0, 1.083, 0, 0.484, 0.037, 'y')
  ring(mug, sand, 0, 1.103, 0, 0.437, 0.01).rotation.x = Math.PI / 2
  ring(mug, tangelo, 0.556, 0.641, 0, 0.354, 0.083)
  const print = group(mug, 0.192, 0.597, 0.493)
  print.rotation.y = 0.371
  promptMark(print, ivory, 0, 0, 0.018, 0.241)
  for (const part of [slab, pivot, sprout]) batchPart(part)
  return {
    desk,
    anchors: {
      mug: group(desk, 2.84, 0.687, 2.334),
      plant: group(pot, -0.07, 1.39, 0),
      keys: group(keys, 0, 0.36, 0),
      sound: group(root, 2.14, 0.22, 0.1),
    },
    animate({ pour, focus, sway, t }) {
      pivot.rotation.x = pour * 1.765 - (focus === 'mug' ? 0.14 : 0)
      pivot.rotation.z = -pour * 0.42 + (focus === 'mug' ? 0.085 : 0)
      pivot.position.y = 0.01 + Math.sin(pour * Math.PI) * 0.7
      sprout.rotation.z = 0.055 * Math.sin(t * 2.4) * sway + (focus === 'plant' ? 0.14 : 0)
    },
  }
}
