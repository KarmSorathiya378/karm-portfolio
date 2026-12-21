import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { drawSketch } from './art.js'
import { showDisc, showProcess, showSmile } from './monitor.js'
import { makeDesk } from './desk.js'

// Studio lighting is evaluated in camera space. Multiple soft boxes leave
// distinct highlights on the curved glass, the plastic and the metal fittings.
const vertexShader = `
  varying vec3 normalV;
  varying vec3 positionL;
  varying vec2 tex;
  void main() {
    normalV = normalMatrix * normal;
    positionL = position;
    tex = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
  }
`
const fragmentShader = `
  varying vec3 normalV;
  varying vec3 positionL;
  varying vec2 tex;
  uniform vec3 tint;
  uniform float gloss;
  uniform float opened;
  uniform float grain;
  uniform int surface;
  uniform sampler2D art;
  float softbox(vec3 r, vec3 center, float power) {
    return pow(max(0.,dot(normalize(center),r)),power);
  }
  void main() {
    vec3 n=normalize(normalV);
    vec3 p=positionL;
    vec3 r=reflect(vec3(0.,0.,-1.),n);
    float key=dot(n,normalize(vec3(-.53,.84,.76)));
    float fill=dot(n,normalize(vec3(.92,.26,.4)));
    float back=dot(n,normalize(vec3(.38,.72,-.55)));
    float fresnel=pow(1.-max(0.,n.z),3.);
    float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
    float diffuse=.61+.385*key+.117*max(0.,fill)+.203*max(0.,back);
    float bounce=1.-smoothstep(-.98,-.45,n.y);
    vec3 lighting=vec3(diffuse)+vec3(.25,.235,.202)*bounce;
    float reflection=softbox(r,vec3(-.9,.82,.6),9.)*.86
                    +softbox(r,vec3(.5,.6,-.26),15.)*.68
                    +softbox(r,vec3(.88,-.08,.28),38.)*.21;
    vec3 color=tint*lighting;
    color+=gloss*(reflection+.08*max(0.,n.y)+fresnel*.44);
    color+=fresnel*.12;
    if(surface==1){
      // Occlusion from the ear pads, case lip and feet.
      float edge=smoothstep(1.28,1.78,abs(p.x));
      float pad=length(vec2(p.y-.03,p.z-.12));
      color*=1.-.45*(1.-smoothstep(.49,1.,pad))*edge*(1.-opened);
      color*=1.-.06*(1.-smoothstep(.0,.09,abs(p.z)-.82));
      color*=.94+.06*smoothstep(-1.53,-1.,p.y);
    }
    if(surface==2){
      color=texture2D(art,tex).rgb;
      float shade=length((tex-.5)*vec2(1.,.95));
      color*=1.-smoothstep(.38,.75,shade)*.52;
      float strip=smoothstep(.53,.57,r.y)*(1.-smoothstep(.73,.92,r.y))*(1.-smoothstep(-.34,.28,r.x));
      float side=smoothstep(.61,.63,r.x)*(1.-smoothstep(.83,.98,r.x))*smoothstep(-.4,.65,r.y);
      float glass=reflection*.245+fresnel*.8+strip*.14+side*.085;
      float light=tex.y+.21*tex.x+.26*tex.x*tex.x;
      glass+=.103*smoothstep(.926,.934,light)*(1.-smoothstep(.95,1.29,light))*(1.-smoothstep(.0,.49,tex.x));
      glass+=.05*(1.-smoothstep(.01,.15,tex.x))*smoothstep(.37,.92,tex.y);
      color+=vec3(.91,.96,1.)*glass;
    }
    if(surface==3){
      float metal=.25+.35*smoothstep(-.22,.0,r.y)+.32*smoothstep(.15,.2,r.y)
                  -.56*smoothstep(.37,.46,r.y)+.54*smoothstep(.61,.85,r.y);
      color=tint*(metal+.34*reflection+.38*pow(max(0.,r.x),4.));
    }
    if(surface==4){
      vec4 printed=texture2D(art,tex);
      if(printed.a<.4) discard;
      color=printed.rgb*lighting;
    }
    if(surface==5){
      float reflectivity=.66+.28*sin(14.*p.x+2.*n.x+.9)+.12*sin(21.*p.x);
      color=tint*(reflectivity+.28*reflection+.31*fresnel)+.022*sin(4500.*p.y);
    }
    gl_FragColor=vec4(color+noise*grain,1.);
  }
`

function finish(hex, gloss = 0.24, surface = 0, grain = 0.018, art = null) {
  const tint = new T.Color(hex).convertLinearToSRGB()
  const uniforms = { tint, gloss, surface, grain, art, opened: 0 }
  for (const name in uniforms) uniforms[name] = { value: uniforms[name] }
  return new T.ShaderMaterial({ uniforms, vertexShader, fragmentShader })
}

function group(parent, x = 0, y = 0, z = 0) {
  const obj = new T.Group()
  obj.position.set(x, y, z)
  parent.add(obj)
  return obj
}

function mesh(parent, geometry, material, x, y, z) {
  const m = new T.Mesh(geometry, material)
  m.position.set(x, y, z)
  parent.add(m)
  return m
}

function box(parent, mat, x, y, z, w, h, d, bevel = 0) {
  const geo = bevel
    ? new RoundedBoxGeometry(w, h, d, bevel > 0.11 ? 6 : 2, bevel)
    : new T.BoxGeometry(w, h, d)
  return mesh(parent, geo, mat, x, y, z)
}

function cylinder(parent, mat, x, y, z, r, h, axis = 'z') {
  const m = mesh(parent, new T.CylinderGeometry(r, r, h, 52), mat, x, y, z)
  if (axis === 'z') m.rotation.x = Math.PI / 2
  if (axis === 'x') m.rotation.z = Math.PI / 2
  return m
}

function ring(parent, mat, x, y, z, r, wire) {
  return mesh(parent, new T.TorusGeometry(r, wire, 14, 64), mat, x, y, z)
}

function tube(parent, mat, points, radius) {
  const line = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
  return mesh(parent, new T.TubeGeometry(line, 88, radius, 10, false), mat, 0, 0, 0)
}

function label(parent, text, color, x, y, z, w, h) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = color
  ctx.font = 'bold 96px monospace'
  ctx.textAlign = 'center'
  ctx.fillText(text, 256, 98, 500)
  const material = finish(0xffffff, 0.2, 4, 0, new T.CanvasTexture(canvas))
  return mesh(parent, new T.PlaneGeometry(w, h), material, x, y, z)
}

// A continuous rounded-rectangle profile, with UVs across the curved face.
const panelEdge = 4 * 28
function panel(parent, mat, x, y, z, w, h, r, depth) {
  const positions = [],
    uv = [],
    indices = [],
    normals = []
  const divisions = panelEdge / 4
  const around = panelEdge
  const rows = 12
  for (let j = 0; j <= rows; j++) {
    const s = Math.max(0.0001, j / rows)
    for (let i = 0; i < around; i++) {
      const angle = ((Math.floor(i / divisions) + (i % divisions) / (divisions - 1)) * Math.PI) / 2
      const corner = Math.floor(i / divisions)
      const px = ((corner === 1 || corner === 2 ? -1 : 1) * (w * 0.5 - r) + Math.cos(angle) * r) * s
      const py = ((corner >= 2 ? -1 : 1) * (h * 0.5 - r) + Math.sin(angle) * r) * s
      const a = (px / w) * 2,
        b = (py / h) * 2
      positions.push(px, py, depth * (1 - 0.52 * (a * a + b * b)))
      uv.push(0.5 + px / w, 0.5 + py / h)
      normals.push((depth * 2.08 * a) / w, (depth * 2.08 * b) / h, 1)
      if (j > 0) {
        const v = around * j + i,
          next = around * j + ((i + 1) % around)
        indices.push(v - around, v, next, next, next - around, v - around)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  return mesh(parent, geo, mat, x, y, z)
}

const shell = finish(0xeae5d7, 0.175, 1, 0.03)
const vanilla = finish(0xfffaea, 0.22)
const lip = finish(0xb2ab99, 0.14)
const recess = finish(0x665f52, 0.12)
const rubber = finish(0x232223, 0.128, 0, 0.045)
const black = finish(0x101011, 0.1)
const orange = finish(0xff5d12, 0.25, 0, 0.027)
const bright = finish(0xff7020, 0.25)
const umber = finish(0xa63408, 0.18)
const chrome = finish(0xfffaff, 0.35, 3)
const copper = finish(0xe9ae46, 0.36, 3)
const graphite = finish(0x343334, 0.36)
const led = finish(0xffb82a, 0.35)

function promptMark(parent, mat, x, y, z, radius) {
  for (const side of [-1, 1])
    box(
      parent,
      mat,
      x - radius * 0.48,
      y + side * radius * 0.34,
      z,
      radius * 1.07,
      radius * 0.3,
      0.018,
      0.008,
    ).rotation.z = -side * 0.78
  box(parent, mat, x + radius * 0.58, y - radius * 0.62, z, radius * 0.9, radius * 0.29, 0.018, 0.008)
}

function makeCase(root, texture) {
  const face = group(root)
  const rear = group(root)
  box(rear, shell, 0, 0, -0.34, 3.38, 2.99, 1.62, 0.29)
  box(rear, recess, 0, 0, 0.46, 3.28, 2.9, 0.09, 0.04)
  box(face, shell, 0, 0, 0.824, 3.46, 3.06, 0.72, 0.24)
  // Deep inset around the CRT glass.
  const display = group(face, 0, 0.235, 1.181)
  panel(display, lip, 0, 0, 0.005, 3.106, 2.171, 0.358, 0.015)
  panel(display, recess, 0, 0, 0.017, 3.015, 2.101, 0.351, 0.025)
  panel(display, black, 0, 0, 0.038, 2.949, 2.06, 0.339, 0.052)
  box(display, black, 0, 0, 0.046, 2.813, 1.941, 0.145, 0.072)
  const screen = finish(0xffffff, 0, 2, 0.012, texture)
  const glass = panel(display, screen, 0, 0, 0.061, 2.822, 1.945, 0.307, 0.28)
  const outline = []
  const vertices = glass.geometry.attributes.position
  // Save the oval glass rim in face coordinates before merging the static meshes.
  for (let i = vertices.count - panelEdge; i < vertices.count; i += 3) {
    outline.push(new T.Vector3().fromBufferAttribute(vertices, i).add(glass.position).add(display.position))
  }

  // Power key, shallow vents, status light and disk drive.
  box(face, recess, -1.222, -1.067, 1.181, 0.391, 0.285, 0.055, 0.027)
  const power = group(face)
  box(power, orange, -1.222, -1.058, 1.223, 0.328, 0.229, 0.108, 0.047)
  ring(power, umber, -1.222, -1.058, 1.279, 0.057, 0.009)
  box(power, orange, -1.222, -1.003, 1.284, 0.051, 0.045, 0.009)
  box(power, umber, -1.222, -1.015, 1.294, 0.018, 0.079, 0.012)
  for (let i = 0; i < 6; i++) {
    box(face, recess, -0.859 + 0.079 * i, -1.058, 1.181, 0.04, 0.212, 0.021, 0.01)
    box(face, black, -0.859 + 0.079 * i, -1.066, 1.192, 0.022, 0.18, 0.004)
  }
  cylinder(face, black, -0.162, -1.047, 1.188, 0.051, 0.017)
  const light = cylinder(face, led, -0.162, -1.047, 1.2, 0.036, 0.014)
  box(face, lip, 0.832, -1.019, 1.181, 1.278, 0.134, 0.035, 0.015)
  box(face, black, 0.824, -1.006, 1.201, 1.232, 0.079, 0.016, 0.007)
  box(face, recess, 1.275, -1.183, 1.188, 0.31, 0.086, 0.023, 0.011)
  box(face, vanilla, 1.275, -1.173, 1.211, 0.267, 0.063, 0.039, 0.015)
  label(face, 'KS–01', '#49483f', 0.432, -1.183, 1.19, 0.406, 0.118)
  // Color registration bars, drive activity lamp and flush slotted fasteners.
  const teal = finish(0x47c6b5, 0.28)
  const violet = finish(0x7b65cc, 0.32)
  ;[teal, violet, orange, led].forEach((mat, i) => {
    box(face, mat, 0.729 + i * 0.072, -1.183, 1.188, 0.054, 0.088, 0.012, 0.005).rotation.z = -0.24
  })
  ring(face, lip, -0.162, -1.047, 1.197, 0.064, 0.009)
  box(face, recess, 0.01, -1.042, 1.187, 0.077, 0.155, 0.031, 0.015)
  box(face, teal, 0.01, -1.04, 1.203, 0.043, 0.11, 0.018, 0.009)
  for (const side of [-1, 1]) {
    for (const y of [-1.256, 1.28]) {
      const x = side * 1.51
      cylinder(face, lip, x, y, 1.177, 0.046, 0.029)
      cylinder(face, vanilla, x, y, 1.192, 0.033, 0.008)
      box(face, recess, x, y, 1.199, 0.05, 0.008, 0.006).rotation.z = side * 0.66
    }
    for (let i = 0; i < 9; i++) {
      box(rear, recess, side * 1.69, -0.97, -0.83 + i * 0.124, 0.014, 0.313, 0.056, 0.006)
      box(rear, black, side * 1.698, -0.98, -0.83 + i * 0.124, 0.007, 0.26, 0.04)
    }
    for (const z of [-0.72, 0.83])
      box(z > 0 ? face : rear, rubber, side * 1.12, -1.536, z, 0.53, 0.129, 0.54, 0.052)
  }
  for (let i = 0; i < 14; i++) {
    box(rear, recess, -1.04 + i * 0.16, 1.494, -0.636, 0.072, 0.011, 0.442)
  }
  for (let i = 0; i < 13; i++) box(rear, black, -1.2 + 0.2 * i, 0.866, -1.153, 0.095, 0.57, 0.014)
  for (const x of [-1.28, 1.28]) {
    for (const y of [-1.11, 1.11]) {
      cylinder(rear, rubber, x, y, -1.15, 0.068, 0.022)
      box(rear, lip, x, y, -1.164, 0.084, 0.012, 0.006).rotation.z = 0.6
    }
  }
  const badge = group(rear, 0, -0.19, -1.18)
  badge.rotation.y = Math.PI
  box(badge, lip, 0, 0, 0, 1.51, 0.895, 0.08, 0.032)
  box(badge, black, 0, 0, 0.04, 1.44, 0.83, 0.034, 0.016)
  promptMark(badge, orange, -0.415, 0, 0.066, 0.21)
  label(badge, 'KARM', '#fff4df', 0.211, 0.087, 0.061, 0.67, 0.24)
  label(badge, 'STUDIO', '#fff4df', 0.211, -0.133, 0.061, 0.67, 0.164)
  for (let i = 0; i < 4; i++) box(rear, rubber, -0.57 + i * 0.38, -1, -1.152, 0.26, 0.11, 0.02)
  return { face, rear, power, light, outline }
}

function makeBoard(root) {
  const pcb = group(root, 0, 0, 0.32)
  const green = finish(0x126d5b, 0.26)
  const trace = finish(0x6fc69c, 0.26)
  const contacts = finish(0xffc476, 0.29)
  box(pcb, green, 0, 0, 0, 3.18, 2.81, 0.09, 0.04)
  for (let i = 0; i < 12; i++) {
    const offset = (i - 5.5) * 0.08
    for (const side of [-1, 1]) {
      const x = side * (0.68 + i * 0.059)
      box(pcb, trace, x * 0.5, offset, 0.05, Math.abs(x), 0.014, 0.013)
      box(pcb, trace, x, (offset + 1.23 * side) / 2, 0.05, 0.014, Math.abs(1.23 * side - offset), 0.013)
      cylinder(pcb, contacts, x, 1.23 * side, 0.06, 0.032, 0.01)
      box(pcb, contacts, 0.538 * side, offset, 0.089, 0.143, 0.042, 0.035)
      box(pcb, contacts, offset, 0.538 * side, 0.089, 0.042, 0.143, 0.035)
    }
  }
  box(pcb, black, 0, 0, 0.106, 1.05, 1.05, 0.132, 0.04)
  promptMark(pcb, orange, 0, 0, 0.178, 0.314)
  for (let i = 0; i < 5; i++) {
    box(pcb, graphite, -1.248 + i * 0.241, -0.957, 0.12, 0.175, 0.421, 0.15, 0.018)
    cylinder(pcb, black, 1.323 - i * 0.203, 0.89, 0.128, 0.088, 0.189)
    cylinder(pcb, chrome, 1.323 - i * 0.203, 0.89, 0.23, 0.079, 0.019)
  }
  return pcb
}

function makeHeadphones(root) {
  const band = group(root, 0, 0.04, 0.072)
  // Concentric flexible bands joined by a telescoping metal yoke.
  const path = [
    [-2.022, 0.64, 0],
    [-2, 1.315, 0],
    [-1.61, 1.981, 0],
    [-0.89, 2.34, 0],
    [0, 2.44, 0],
    [0.89, 2.34, 0],
    [1.61, 1.981, 0],
    [2, 1.315, 0],
    [2.022, 0.64, 0],
  ]
  for (const z of [-0.194, 0.194])
    tube(
      band,
      chrome,
      path.map(([x, y]) => [x, y, z]),
      0.036,
    )
  function strap(mat, points, width, depth) {
    const curve = new T.CatmullRomCurve3(points.map(([x, y]) => new T.Vector3(x, y, 0)))
    const geo = new T.TubeGeometry(curve, 80, 1, 32, false)
    const attr = geo.attributes.position
    for (let i = 0; i <= 80; i++) {
      const center = curve.getPointAt(i / 80)
      for (let j = 0; j <= 32; j++) {
        const k = i * 33 + j
        const z = attr.getZ(k)
        const scale = width / Math.pow(Math.pow(1 - z * z, 2) + Math.pow(z, 4), 0.25)
        attr.setXYZ(
          k,
          center.x + (attr.getX(k) - center.x) * scale,
          center.y + (attr.getY(k) - center.y) * scale,
          (z * scale * depth) / width,
        )
      }
    }
    geo.computeVertexNormals()
    mesh(band, geo, mat, 0, 0, 0)
  }
  const inset = path.slice(1, -1)
  strap(
    rubber,
    inset.map(([x, y]) => [x * 0.95, y - 0.113]),
    0.125,
    0.26,
  )
  strap(orange, inset, 0.093, 0.303)
  for (const side of [-1, 1]) {
    const hinge = group(band, side * 1.994, 1.325, 0)
    hinge.rotation.z = side * -0.212
    box(hinge, orange, 0, 0, 0, 0.232, 0.33, 0.618, 0.077)
    box(hinge, rubber, 0, -0.126, 0, 0.237, 0.065, 0.612, 0.03)
    const cup = group(band, side * 1.7, 0, 0)
    cup.rotation.y = (side * Math.PI) / 2
    cylinder(cup, black, 0, 0, 0.07, 0.64, 0.17)
    ring(cup, rubber, 0, 0, 0.16, 0.579, 0.176)
    cylinder(cup, rubber, 0, 0, 0.26, 0.701, 0.137)
    cylinder(cup, umber, 0, 0, 0.331, 0.675, 0.04)
    cylinder(cup, orange, 0, 0, 0.459, 0.689, 0.197)
    ring(cup, orange, 0, 0, 0.535, 0.591, 0.099)
    cylinder(cup, orange, 0, 0, 0.583, 0.598, 0.101)
    ring(cup, umber, 0, 0, 0.636, 0.463, 0.013)
    cylinder(cup, bright, 0, 0, 0.653, 0.438, 0.054)
    ring(cup, orange, 0, 0, 0.677, 0.407, 0.025)
    promptMark(cup, umber, 0, 0, 0.693, 0.214)
    box(cup, rubber, 0, 0.837, 0.379, 0.516, 0.29, 0.153, 0.048)
    box(cup, orange, 0, 0.883, 0.414, 0.488, 0.256, 0.15, 0.05)
    label(cup, side === 1 ? 'R' : 'L', '#2a1d19', 0, 0.87, 0.496, 0.14, 0.13)
    for (const x of [-0.6, 0.6]) cylinder(cup, chrome, x, 0, 0.626, 0.044, 0.028)
  }

  // A slack cable with moulded strain relief and a two-ring stereo plug.
  const cord = group(band, 2.14, -0.622, 0)
  cylinder(cord, black, 0, -0.091, 0, 0.094, 0.26, 'y')
  cylinder(cord, rubber, 0, -0.253, 0, 0.066, 0.132, 'y')
  const tail = group(cord)
  band.userData.tail = tail
  tube(
    tail,
    rubber,
    [
      [0, -0.26, 0],
      [0.16, -0.63, 0.08],
      [0.69, -0.83, 0.21],
      [0.99, -1.23, 0.38],
      [0.773, -1.66, 0.52],
      [0.06, -1.716, 0.66],
      [-0.57, -1.6, 0.94],
      [-1.01, -1.67, 1.13],
      [-1.34, -1.78, 1.27],
    ],
    0.037,
  )
  const plug = group(tail, -1.34, -1.78, 1.27)
  plug.rotation.order = 'YXZ'
  plug.rotation.y = -1.22
  plug.rotation.x = 0.23
  for (let j = 0; j < 4; j++) cylinder(plug, rubber, 0, 0, 0.02 + j * 0.04, 0.052 + j * 0.006, 0.03)
  cylinder(plug, black, 0, 0, 0.323, 0.091, 0.365)
  cylinder(plug, orange, 0, 0, 0.282, 0.095, 0.152)
  cylinder(plug, chrome, 0, 0, 0.506, 0.088, 0.036)
  cylinder(plug, copper, 0, 0, 0.7, 0.048, 0.375)
  for (const z of [0.664, 0.79]) cylinder(plug, black, 0, 0, z, 0.049, 0.022)
  band.userData.cord = cord
  return band
}

function makeDisplay() {
  const display = document.createElement('canvas')
  display.width = 640
  display.height = 440
  const ctx = display.getContext('2d')
  const texture = new T.CanvasTexture(display)
  texture.generateMipmaps = false
  texture.minFilter = T.LinearFilter
  let last
  function draw(t, mode, blink, x, y, preview, play, step, brightness, tuning) {
    const frame =
      brightness !== 1
        ? mode + ':' + brightness
        : mode === 'face'
          ? [mode, blink, x, y, tuning].join()
          : mode + Math.floor(t * 14)
    if (last === frame && mode !== 'work' && mode !== 'story') return
    last = frame
    ctx.fillStyle = '#151615'
    ctx.fillRect(0, 0, 640, 440)
    ctx.save()
    if (typeof mode === 'number') {
      drawSketch(display, mode, t)
    } else {
      ctx.shadowColor = '#ffab43'
      ctx.shadowBlur = 13
      ctx.fillStyle = '#ffb03a'
      if (mode === 'mail') {
        ctx.strokeStyle = '#ffb03a'
        ctx.lineWidth = 15
        ctx.lineJoin = 'round'
        ctx.strokeRect(179, 134, 282, 177)
        ctx.beginPath()
        ctx.moveTo(179, 134)
        ctx.lineTo(320, 246)
        ctx.lineTo(461, 134)
        ctx.stroke()
      } else if (mode === 'work') {
        showDisc(ctx, t, preview, play)
      } else if (mode === 'story') {
        showProcess(ctx, step)
      } else {
        showSmile(ctx, blink, x, y, tuning)
      }
    }
    ctx.restore()
    ctx.fillStyle = 'rgba(0,0,0,.155)'
    for (let y = 0; y < 440; y += 4) ctx.fillRect(0, y, 640, 1.4)
    if (brightness < 1) {
      const halfHeight = brightness ** 2 * 220
      ctx.fillStyle = '#0a090f'
      ctx.fillRect(0, 0, 640, 220 - halfHeight)
      ctx.fillRect(0, 220 + halfHeight, 640, 220 - halfHeight)
      if (brightness > 0) {
        const width = 620 * Math.min(1, brightness * 4)
        ctx.fillStyle = 'rgba(255,243,196,' + (1 - brightness) + ')'
        ctx.fillRect(320 - width / 2, 218, width, 4)
      }
    }
    texture.needsUpdate = true
  }
  return { texture, draw }
}

// Extend the camera frustum during the throw so the selected disc can
// start at its exact DOM coordinates and travel all the way into the drive.
function makeDisc(scene, root, camera) {
  const print = new T.CanvasTexture(document.createElement('canvas'))
  print.colorSpace = T.SRGBColorSpace
  const disc = group(scene)
  const surface = new T.MeshBasicMaterial({
    map: print,
    side: T.DoubleSide,
    transparent: true,
    alphaTest: 0.4,
  })
  mesh(disc, new T.PlaneGeometry(1, 1), surface, 0, 0, 0)
  ring(disc, chrome, 0, 0, 0, 0.496, 0.009)
  const slotRotation = new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, 0, 0))
  const flat = new T.Quaternion()
  return (play, rect) => {
    disc.visible = !!play && play.feed < 1
    if (!disc.visible) return
    const { canvas, flight, feed, origin } = play
    if (print.image !== canvas) {
      print.image = canvas
      print.needsUpdate = true
    }
    const distance = camera.position.z - 3
    const span = 2 * distance * Math.tan(T.MathUtils.degToRad(camera.fov / 2))
    const unit = span / rect.width
    const start = new T.Vector3(
      (origin.x - rect.x - rect.width / 2) * unit,
      (rect.y + rect.height / 2 - origin.y) * unit,
      3,
    )
    const end = root.localToWorld(new T.Vector3(0.824, -1.006, 1.82 - 1.25 * feed))
    const arc = Math.sin(flight * Math.PI)
    disc.position.copy(start).lerp(end, flight)
    disc.position.y += arc * 1.05
    disc.position.z += arc * 1.42
    disc.quaternion.copy(flat).slerp(root.quaternion.clone().multiply(slotRotation), flight * flight)
    disc.rotateZ(-flight * 2 * Math.PI)
    disc.scale.setScalar(T.MathUtils.lerp(origin.size * unit, 1.136, flight) + arc * 0.3)
  }
}

// Join the traces, keys and vents by material within each rigid part.
// The curved glass and plastic shell keep their own local coordinates.
function batchPart(part) {
  const batches = new Map()
  part.traverse((child) => {
    if (!child.isMesh || ![0, 3].includes(child.material.uniforms.surface.value)) return
    if (!batches.has(child.material)) batches.set(child.material, [])
    batches.get(child.material).push(child)
  })
  part.updateWorldMatrix(true, true)
  const inverse = part.matrixWorld.clone().invert()
  for (const [mat, children] of batches) {
    if (children.length < 2) continue
    const shapes = children.map((child) => {
      const geometry = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry
      geometry.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, child.matrixWorld))
      child.removeFromParent()
      return geometry
    })
    mesh(part, mergeGeometries(shapes), mat, 0, 0, 0)
  }
}

export function createComputer(canvas) {
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' })
  if (!context) return null
  const renderer = new T.WebGLRenderer({ canvas, context, antialias: true, alpha: true })
  const camera = new T.PerspectiveCamera(34, 1, 0.1, 45)
  camera.position.z = 12
  const scene = new T.Scene()
  const display = makeDisplay()
  const root = group(scene)
  root.rotation.order = 'ZXY'
  const { face, rear, power, light, outline } = makeCase(root, display.texture)
  const board = makeBoard(root)
  const phones = makeHeadphones(root)
  const disc = makeDisc(scene, root, camera)
  const cord = phones.userData.cord
  const tail = phones.userData.tail
  cord.remove(tail)
  phones.remove(cord)
  face.remove(power, light)
  for (const part of [face, rear, board, phones, cord, tail, power]) batchPart(part)
  face.add(power, light)
  phones.add(cord)
  cord.add(tail)
  const studio = makeDesk(root, {
    finish,
    group,
    mesh,
    cylinder,
    box,
    ring,
    promptMark,
    tube,
    label,
    batchPart,
  })
  const anchorPoint = new T.Vector3()
  let overscan = 0
  let previousWidth = 0
  function draw({
    t = 0,
    yaw = -0.58,
    pitch = 0.22,
    roll = -0.095,
    spin = 0,
    apart = 0,
    play,
    preview = -1,
    step = 0,
    furniture = 0,
    pour = 0,
    focus = '',
    sway = 0,
    anchor,
    dive = 0,
    mode = 'face',
    brightness = 1,
    depressed = 0,
    blink = 1,
    x = 0,
    y = 0,
    tuning = 0,
    opening = false,
  }) {
    const rect = canvas.parentElement.getBoundingClientRect()
    const portrait = innerHeight > innerWidth
    const extent = play && play.feed < 1 ? (portrait ? -1 : 1) : 0
    const width = Math.min(Math.round(canvas.parentElement.offsetWidth * Math.min(2, devicePixelRatio)), 1350)
    if (width !== previousWidth || extent !== overscan) {
      // Keep vertical scale and the original optical center unchanged.
      const factor = extent === 1 ? 3 : 1
      const vertical = extent === -1 ? 3 : 1
      const size = Math.min(width, Math.round(2850 / Math.max(factor, vertical)))
      camera.setViewOffset(1, 1, (1 - factor) / 2, (1 - vertical) / 2, factor, vertical)
      renderer.setSize(size * factor, size * vertical, false)
      canvas.style.left = (1 - factor) * 50 + '%'
      canvas.style.height = vertical * 100 + '%'
      canvas.style.top = (1 - vertical) * 50 + '%'
      canvas.style.width = factor * 100 + '%'
      previousWidth = width
      overscan = extent
    }
    display.draw(t, mode, blink, x, y, preview, play, step, brightness, tuning)
    root.rotation.set(pitch, yaw + spin, roll, 'ZXY')
    root.position.set(0.005, 0.29 - 1.17 * apart, 0)
    camera.position.z = 12.5 + 4.12 * apart
    const lift = T.MathUtils.smootherstep(furniture, 0, 1)
    studio.desk.visible = furniture > 0
    if (studio.desk.visible) {
      studio.desk.position.y = -1.61 - 8.6 * (1 - lift)
      studio.animate({ pour, focus, sway, t })
    }
    cord.visible = furniture < 0.1
    tail.visible = mode !== 'work' && mode !== 'mail'
    camera.position.z += 5.72 * lift
    // Center the desk on its midpoint as it turns around the computer.
    root.position.x -= 0.92 * Math.sin(yaw + spin) * lift
    root.position.y += 0.68 * lift - 0.49 * dive
    shell.uniforms.opened.value = apart
    face.position.z = apart * 1.9
    rear.position.z = -apart * 1.75
    board.visible = apart > 0.012
    phones.position.y = 0.04 + apart * 2.77
    phones.rotation.x = apart * -0.13
    power.position.z = -depressed * 0.062
    light.visible = brightness > 0.15
    disc(play, rect)
    renderer.render(scene, camera)
    if (anchor && cord.visible && !tail.visible) {
      // Project the end of the strain relief back out of the disc's overscan.
      anchorPoint.set(0, -0.286, 0)
      cord.localToWorld(anchorPoint).project(camera)
      anchor(
        'cable',
        0.5 + anchorPoint.x * (extent === 1 ? 1.5 : 0.5),
        0.5 - anchorPoint.y * (extent === -1 ? 1.5 : 0.5),
      )
    }
    if (anchor && (!play || play.stage === 2)) {
      anchorPoint.set(-1.222, -1.058, 1.284)
      face.localToWorld(anchorPoint).project(camera)
      anchor('power', (anchorPoint.x + 1) / 2, (1 - anchorPoint.y) / 2)
    }
    if (anchor && studio.desk.visible) {
      for (const [name, point] of Object.entries(studio.anchors)) {
        point.getWorldPosition(anchorPoint).project(camera)
        anchor(name, (anchorPoint.x + 1) / 2, (1 - anchorPoint.y) / 2)
      }
    }
    if (opening) {
      return outline.map((point) => {
        face.localToWorld(anchorPoint.copy(point)).project(camera)
        return {
          x: rect.left + rect.width * (1 + anchorPoint.x) / 2,
          y: rect.top + rect.height * (1 - anchorPoint.y) / 2,
        }
      })
    }
  }
  return draw
}
