import { clamp, mix, smooth } from './pose.js'

// The strain relief belongs to the 3D model. The socket belongs to the window.
// Join them in screen space so the cable stays attached through camera changes.
export function initLead(sound, reduced) {
  const model = document.querySelector('.model')
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.id = 'lead'
  svg.setAttribute('aria-hidden', 'true')
  svg.innerHTML = `
    <defs>
      <linearGradient id="rubber" x2="0" y2="1">
        <stop stop-color="#13121b"/><stop offset=".26" stop-color="#484446"/><stop offset=".48" stop-color="#211f25"/><stop offset="1" stop-color="#08080e"/>
      </linearGradient>
      <linearGradient id="brass" x2="0" y2="1">
        <stop stop-color="#632c0a"/><stop offset=".27" stop-color="#f7b545"/><stop offset=".4" stop-color="#fff4b4"/><stop offset=".76" stop-color="#9b5107"/><stop offset="1" stop-color="#5b300b"/>
      </linearGradient>
      <linearGradient id="alloy" x2="0" y2="1">
        <stop stop-color="#938b84"/><stop offset=".16" stop-color="#fffbe1"/><stop offset=".48" stop-color="#ded4c4"/><stop offset="1" stop-color="#77706b"/>
      </linearGradient>
      <linearGradient id="sleeve" x2="0" y2="1">
        <stop stop-color="#a3330a"/><stop offset=".28" stop-color="#ff9248"/><stop offset=".63" stop-color="#f85616"/><stop offset="1" stop-color="#932008"/>
      </linearGradient>
    </defs>
    <g fill="none" stroke="#15141b" stroke-linecap="round">
      <path id="wire"/>
      <use href="#wire" stroke="#37343a"/>
      <use href="#wire" stroke="#605d60"/>
    </g>
    <g id="pin"><title>Toggle music</title>
      <path d="M46-4H76L80-3L85-4L89-2V2L85 4L80 3L76 4H46Z" fill="url(#brass)" stroke="#552f11"/>
      <path d="M65-4V4M76-4V4" stroke="#10111a" stroke-width="2.8"/>
      <path d="M0-4L19-7V7L0 4Z" fill="url(#rubber)"/>
      <path d="M3-5V5M8-6V6M13-7V7" stroke="#0b0a11" stroke-width="2"/>
      <rect x="16" y="-9" width="34" height="18" rx="3" fill="url(#rubber)"/>
      <rect x="22" y="-9" width="16" height="18" fill="url(#sleeve)"/>
      <rect x="49" y="-8" width="4" height="16" rx="1" fill="url(#alloy)"/>
    </g>
    <g id="jack"><title>Toggle music</title>
      <rect x="7" y="-23" width="66" height="46" rx="10" fill="url(#rubber)" stroke="#14121b" stroke-width="1.5"/>
      <path d="M11-16Q12-20 19-20H68" fill="none" stroke="#fff" opacity=".28"/>
      <rect x="0" y="-14" width="14" height="28" rx="2" fill="url(#alloy)" stroke="#4d403c"/>
      <ellipse cy="0" rx="4" ry="14" fill="#a9a198" stroke="#413738"/>
      <ellipse rx="3" ry="9" fill="#110e19"/>
      <circle id="connection" cx="27" cy="0" r="3.6"/>
      <path d="M37-9V9M41-9V9M45-9V9" stroke="#12121a" stroke-width="1.7"/>
    </g>`
  document.body.append(svg)
  const pin = svg.querySelector('#pin')
  const socket = svg.querySelector('#jack')
  pin.onclick = socket.onclick = () => sound.click()
  const light = svg.querySelector('#connection')
  const wire = svg.querySelector('#wire')
  const [edge, glint] = svg.querySelectorAll('use')
  let x,
    y,
    progress = 0,
    previous = ''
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
    progress = reduced.matches ? Number(on) : clamp(progress + ((on ? 1 : -1) * dt) / 1080)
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
    const scale = Math.min(1.33, Math.max(0.64, s / 716))
    const sx = w - 46 * scale
    const sy = h * (w < h ? 0.865 : 0.817)
    // Lift, rotate, then seat axially. Running the same path backwards also
    // works if sound is toggled during insertion.
    const arc = smooth(progress / 0.72)
    const seat = smooth((progress - 0.72) / 0.28)
    const lift = Math.sin(Math.PI * arc)
    const theta = 2.92 * (1 - arc)
    const bx = mix(ax - 0.215 * s, sx - (97 - 45 * seat) * scale, arc) - 0.049 * s * lift
    const by = mix(Math.min(ay + 0.227 * s, h * 0.875), sy, arc) - 0.054 * s * lift
    const x1 = mix(Math.min(ax + 0.131 * s, w - 0.023 * s), Math.min(bx - 0.1 * s, ax + 0.064 * s), arc)
    const y1 = mix(ay + 0.145 * s, Math.min(sy - 0.062 * s, ay + 0.129 * s), arc) - lift * 0.031 * s
    const dx = -arc * 0.056 * s,
      dy = 0.048 * s
    const end = (0.119 + 0.059 * (1 - arc) - 0.108 * lift) * s
    wire.setAttribute(
      'd',
      `M${ax} ${ay} C${ax} ${ay + s * 0.096} ${x1 - dx} ${y1 - dy} ${x1} ${y1} S${bx - Math.cos(theta) * end} ${by - Math.sin(theta) * end} ${bx} ${by}`,
    )
    wire.setAttribute('stroke-width', 7.2 * scale)
    edge.setAttribute('stroke-width', 4.4 * scale)
    glint.setAttribute('stroke-width', 1.35 * scale)
    glint.setAttribute('y', -1.3 * scale)
    pin.setAttribute('transform', `translate(${bx} ${by}) rotate(${(theta * 180) / Math.PI}) scale(${scale})`)
    socket.setAttribute('transform', `translate(${sx} ${sy}) scale(${scale})`)
    light.setAttribute('fill', seat > 0.86 ? '#8effca' : '#ff7544')
  }
  return { anchor, draw }
}
