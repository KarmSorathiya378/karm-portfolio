import { clamp, mix, smooth } from './pose.js'

// The Blender models share a seating plane at x = 0. Distances are millimeters
// projected by an orthographic camera looking into the jack from the left.
const projection = Math.sqrt(1 - 0.48 ** 2)
const grip = 27 * projection
const approach = 14.6
const turn = 166
const lastFrame = 8
const frameHeight = 12

export function initLead(sound, reduced) {
  const model = document.querySelector('.model')
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.id = 'lead'
  svg.setAttribute('aria-hidden', 'true')
  svg.innerHTML = `
    <defs>
      <image id="plug-lighting" href="/audio/plug.webp" x="-26" width="42" height="${(lastFrame + 1) * frameHeight}" />
      <clipPath id="plug-frame"><rect x="-26" y="-6" width="42" height="${frameHeight}"/></clipPath>
      <clipPath id="jack-bore"><path d="M-48-12H4V-3L0-2A.96 2 0 0 1 0 2L4 3V12H-48Z"/></clipPath>
      <radialGradient id="collar-shadow">
        <stop stop-color="#090611" stop-opacity=".86"/><stop offset="1" stop-color="#0e0a11" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="lens" fx=".35" fy=".22">
        <stop stop-color="white" stop-opacity=".95"/><stop offset=".44" stop-color="white" stop-opacity=".18"/>
        <stop offset="1" stop-color="black" stop-opacity=".36"/>
      </radialGradient>
    </defs>
    <g fill="none" stroke-linecap="round" id="lead-cable">
      <path id="wire"/>
      <use href="#wire" stroke="#100e14"/>
      <use href="#wire" stroke="#222128"/>
      <use href="#wire" stroke="#343239"/>
      <use href="#wire" stroke="#535056"/>
    </g>
    <g id="jack">
      <title>Toggle music</title>
      <image href="/audio/socket.webp" x="-4" y="-12" width="28" height="24"/>
      <ellipse id="contact-shadow" cx=".7" cy=".6" rx="3.4" ry="5.9" fill="url(#collar-shadow)"/>
      <g transform="translate(14.43 5.38) rotate(5)">
        <ellipse id="connection" rx="1" ry="1.11"/>
        <ellipse rx="1" ry="1.11" fill="url(#lens)"/>
      </g>
    </g>
    <g id="plug-shadow"><g id="mating-plane">
      <g id="shaft">
        <g clip-path="url(#plug-frame)">
          <use href="#plug-lighting"/>
          <use href="#plug-lighting"/>
        </g>
        <rect id="pin" x="-25" y="-8" width="38" height="16" rx="6" fill="transparent"><title>Toggle music</title></rect>
      </g>
    </g></g>`
  document.body.append(svg)
  const pin = svg.querySelector('#pin')
  const shaft = svg.querySelector('#shaft')
  const cast = svg.querySelector('#plug-shadow')
  const socket = svg.querySelector('#jack')
  const plane = svg.querySelector('#mating-plane')
  const shadow = svg.querySelector('#contact-shadow')
  const light = svg.querySelector('#connection')
  const [base, gloss] = shaft.querySelectorAll('use')
  const wire = svg.querySelector('#wire')
  const layers = svg.querySelectorAll('#lead-cable use')
  pin.onclick = socket.onclick = () => sound.click()

  let x,
    y,
    progress = 0,
    previous = '',
    size
  function anchor(u, v) {
    x = u
    y = v
  }

  function draw(position, spin, dt, load) {
    const distance = Math.min(Math.abs(position - 2), Math.abs(position - 4))
    const opacity =
      (1 - smooth((distance - 0.14) / 0.27)) *
      (1 - smooth((Math.abs(Math.sin(spin / 2)) - 0.05) / 0.25)) *
      (1 - load)
    if (!opacity || x == null) {
      if (previous) {
        svg.style.opacity = 0
        svg.classList.remove('active')
      }
      previous = ''
      progress = 0
      return
    }
    const on = sound.getAttribute('aria-pressed') === 'true'
    progress = reduced.matches ? Number(on) : clamp(progress + ((on ? 1 : -1) * dt) / 1170)
    const rect = model.getBoundingClientRect()
    const s = rect.width
    const ax = rect.x + x * s,
      ay = rect.y + y * s
    const w = innerWidth,
      h = innerHeight
    const state = [ax, ay, s, w, h, progress, opacity].join()
    if (state === previous) return
    previous = state
    svg.style.opacity = opacity
    svg.classList.toggle('active', opacity > 0.97 && !sound.hidden)

    const portrait = w < h
    const unit = portrait ? Math.min(2.8, w / 184, h / 318) : Math.min(4.6, w / 360, h / 234)
    const sx = w - 21.64 * unit
    const sy = h * (portrait ? 0.865 : 0.83)
    if (size !== unit) {
      size = unit
      layers.forEach((layer, i) => {
        layer.setAttribute('stroke-width', [2.23, 1.91, 1.27, 0.43][i] * unit)
        layer.setAttribute('y', -[0, 0.087, 0.25, 0.44][i] * unit)
      })
    }

    // Rotate clear of the case, line up the axis, then slide straight into
    // the bore. All three phases can reverse seamlessly, even mid-stroke.
    const arc = smooth(progress / 0.69)
    const lift = Math.sin(Math.PI * arc)
    const seat = smooth((progress - 0.706) / 0.26)
    const angle = turn * (1 - smooth((progress - 0.04) / 0.635))
    const theta = (angle * Math.PI) / 180
    const dx = Math.cos(theta),
      dy = Math.sin(theta)
    const bx =
      mix(ax - 0.192 * s, sx - (grip + approach) * unit, arc) - 0.04 * s * lift + approach * seat * unit
    const by =
      mix(Math.min(ay + 0.226 * s, sy - 5.85 * unit), sy, arc) -
      (portrait ? 0.065 * s : 0.064 * s + 0.014 * h) * lift
    const px = bx + grip * unit * dx,
      py = by + grip * unit * dy
    const mount = `translate(${sx} ${sy}) scale(${unit})`
    socket.setAttribute('transform', mount)
    plane.setAttribute('transform', mount)
    plane.setAttribute('clip-path', seat > 0 ? 'url(#jack-bore)' : 'none')
    shaft.setAttribute('transform', `translate(${(px - sx) / unit} ${(py - sy) / unit}) rotate(${angle})`)
    // The two neighboring light samples keep specular highlights in the
    // same studio as the TV while the plug rotates.
    const frame = (lastFrame * angle) / turn
    const index = Math.min(lastFrame - 1, Math.floor(frame))
    const frameY = -(index + 0.5) * frameHeight
    base.setAttribute('y', frameY)
    gloss.setAttribute('y', frameY - frameHeight)
    gloss.setAttribute('opacity', frame - index)
    shadow.setAttribute('opacity', seat ** 3)
    light.setAttribute('fill', seat > 0.92 ? '#57ffbb' : '#ff7331')
    cast.style.setProperty('--height', `${(1.72 + 1.84 * lift - 0.38 * seat) * unit}px`)
    cast.style.setProperty('--blur', `${(1.02 + 0.97 * lift) * unit}px`)

    // Match the tangent of the relief at both ends. A loose bend develops
    // under the TV as the plug approaches the socket.
    // When a disc centers the TV, the extra reach pulls out the loop.
    // Blend the control points so the cable never snaps between shapes.
    const width = bx - ax
    const drop = by - ay
    const stretch = smooth((width / s - 0.04) / 0.19)
    const bendX = mix(Math.min(ax + (0.115 - 0.036 * arc) * s, w - 0.042 * s), ax + width * 0.14, stretch)
    const bendY = mix(
      Math.max(ay + 0.074 * s, Math.min(ay + (0.137 - 0.015 * arc) * s, by - 0.089 * s)),
      ay + drop * 0.54,
      stretch,
    )
    const handle = mix(Math.min((bendY - ay) * 0.52, 0.068 * s), drop * 0.21, stretch)
    const tx = width * 0.09 * stretch
    const ty = mix(handle, drop * 0.145, stretch)
    const approachAngle = Math.min(Math.PI, theta + Math.PI / 2)
    const ux = Math.cos(approachAngle)
    const uy = Math.sin(approachAngle)
    // The last curve follows the two tangents, including when the plug points
    // straight down. Limit its rise to keep it below the TV feet.
    const normal = 0.068 - 0.025 * lift
    const axial = normal + 0.119 * smooth(1 - angle / 90) ** 3
    const span = s * Math.min(1, 0.069 / (dy * axial + uy * normal))
    const ex = mix(bx - span * (dx * axial + ux * normal), ax + width * 0.49, stretch)
    const ey = mix(by - span * (dy * axial + uy * normal), ay + drop * 0.88, stretch)
    const end = mix(axial * span * 0.55, width * 0.19, stretch)
    const reach = (0.085 - 0.028 * lift) * s
    const vx = mix(ux * reach, width * 0.148, stretch)
    const vy = mix(uy * reach, drop * 0.078, stretch)
    const elbow = mix((normal * span * 0.55) / reach, 1, stretch)
    wire.setAttribute(
      'd',
      `M${ax} ${ay}
      C${ax} ${ay + handle} ${bendX - tx} ${bendY - ty} ${bendX} ${bendY}
      S${ex - vx} ${ey - vy} ${ex} ${ey}
      C${ex + vx * elbow} ${ey + vy * elbow} ${bx - dx * end} ${by - dy * end} ${bx} ${by}`,
    )
  }
  return { anchor, draw }
}
