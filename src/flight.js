const clamp = value => Math.max(0, Math.min(1, value))
function smooth(value) {
  const t = clamp(value)
  return t * t * (3 - 2 * t)
}

const layers = [...document.querySelectorAll('.land')]
const plane = document.querySelector('#plane')
const trail = plane.querySelector('.trail')
const glider = plane.querySelector('.airplane')
const air = document.querySelector('#air')
const ctx = air.getContext('2d')
const lights = Array.from({length: 145}, () => ({
  x: Math.random(), y: Math.random(), speed: .4 + Math.random() * .6, phase: Math.random() * 6.28,
}))
const narrow = matchMedia('(max-aspect-ratio: 4/5), (max-width: 700px) and (orientation: portrait)')
let width, height, ratio

export function resizeFlight() {
  ratio = Math.min(devicePixelRatio, 1.6)
  width = air.clientWidth
  height = air.clientHeight
  air.width = Math.round(width * ratio)
  air.height = Math.round(height * ratio)
  ctx.scale(ratio, ratio)
}

function updatePlane(progress, t, x, y, still) {
  if (progress > 1.88) {
    plane.style.opacity = '0'
    return
  }
  const crossing = smooth(progress)
  const exit = smooth(progress - 1)
  const arc = Math.sin(crossing * Math.PI)
  const startX = narrow.matches ? .727 : .55
  const startY = narrow.matches ? .162 : .267
  const endX = narrow.matches ? .63 : .28
  const endY = narrow.matches ? .605 : .315
  const flightX = startX + (endX - startX) * crossing + arc * .13 + exit * .63
  const flightY = startY + (endY - startY) * crossing + arc * .25 - exit * .53
  const scale = 1 - .42 * crossing - .43 * exit + arc * .48
  plane.style.opacity = 1 - smooth(exit * 1.2)
  plane.style.transform = 'translate3d(' + (width * flightX + x * 10) + 'px,' + (height * flightY + y * 7) + 'px,0) scale(' + scale + ')'
  const tilt = arc * 44 - exit * 21
  const bank = 180 * smooth((crossing - .16) * 2.2) * (1 - smooth(exit * 3))
  glider.style.transform = 'translateY(' + Math.sin(t * 1.25) * 6 + 'px) rotateY(' + bank + 'deg) rotate(' + (tilt + 3 * Math.cos(t * 1.25)) + 'deg)'
  trail.style.opacity = .82 * (1 - smooth(progress * 4))
  if (!still && progress < .24) trail.style.strokeDashoffset = -t * 9
}

function atmosphere(p, t) {
  ctx.clearRect(0, 0, width, height)
  const count = p < .9 ? 38 : lights.length
  for (let i = 0; i < count; i++) {
    const dot = lights[i]
    const orbit = t * dot.speed + dot.phase
    const flicker = Math.sin(orbit * 1.8) * .5 + .5
    const firefly = i < 24 && p > .55 && (p < 1.7 || p > 3.3)
    let x = width * dot.x + Math.sin(orbit) * 6
    let y = dot.y * height
    if (p < .9) {
      // Wind-blown seeds on the hillside, and glints of reflected light.
      if (i < 18) {
        x = (width * (1 + dot.x) - t * 29 * dot.speed % width) % width
        y = (.67 + dot.y * .33) * height + Math.sin(orbit) * 7
      } else {
        if (narrow.matches) continue
        x = width * (.22 + dot.x * .41)
        y = height * (.755 + dot.y * .066)
      }
    } else if (firefly) {
      y = (.74 + dot.y * .26) * height + Math.sin(orbit) * 15
    }
    ctx.globalAlpha = (firefly ? 1 : .72) * flicker
    const size = (.5 + dot.speed) * (firefly ? 1.4 : 1)
    if (firefly) {
      const glow = ctx.createRadialGradient(x, y, 0, x, y, 12)
      glow.addColorStop(0, '#ffd74ab3')
      glow.addColorStop(1, '#ffd74a00')
      ctx.fillStyle = glow
      ctx.fillRect(x - 12, y - 12, 24, 24)
    }
    ctx.fillStyle = firefly ? '#ffe681' : '#fff'
    ctx.beginPath()
    ctx.ellipse(x, y, size, size * (p < .9 ? .45 : 1), p < .9 && i < 18 ? -.6 : 0, 0, Math.PI * 2)
    ctx.fill()
  }
}

export function fly(p, t, mouse, still) {
  const { x, y } = mouse
  const fade = step => smooth((p - step - .1) / .8)
  const opacity = [1, fade(0), fade(1), fade(3)]
  layers[2].style.setProperty('--clouds', .63 * (1 - fade(2)))
  const shifts = [p, p - 1, 0, p - 4]
  layers.forEach((layer, i) => {
    const visible = opacity[i] > 0 && opacity[i+1] !== 1
    layer.style.visibility = visible ? 'visible' : 'hidden'
    if (!visible) return
    layer.style.opacity = opacity[i]
    const dy = still ? 0 : shifts[i]
    const zoom = still ? 1 : 1.025 + Math.abs(dy) * .16 + Math.sin(t * .24) * .004
    layer.style.transform = 'translate3d(' + (-x * 5) + 'px,' + (-y * 3 - dy * 6 * height / 100) + 'px,0) scale(' + zoom + ')'
  })
  updatePlane(p, t, x, y, still)
  atmosphere(p, t)
}
