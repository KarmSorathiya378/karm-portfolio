import { chime } from './sound.js'

const compact = matchMedia('(max-aspect-ratio:9/10), (max-width:740px) and (orientation:portrait)')
const clamp = (n) => Math.min(1, Math.max(0, n))
const tau = Math.PI * 2
const mix = (a, b, t) => a + (b - a) * t

export function initMachine(reduced) {
  const machine = document.querySelector('#machine')
  const canvas = document.querySelector('#computer')
  const poster = document.querySelector('#poster')
  const turn = document.querySelector('#turn')
  const hint = document.querySelector('.hint')
  const shadow = document.querySelector('.shadow')
  const send = document.querySelector('#send')
  const buttons = [...document.querySelectorAll('#sketches button')]
  const state = { spin: 0, mode: 'face', blink: 1, x: 0, y: 0 }
  let render
  let current = 0
  let sketch = 0
  let hover = 0
  let inside = false
  let dragging
  let spinGoal = 0
  let pointerX = 0
  let pointerY = 0
  let lastTime = -1
  let changed = true
  let showed = false
  let sent = false
  let timeout
  let actionStart = 0

  function chooseSketch(index) {
    sketch = index
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', index === i))
    chime(index)
    changed = true
  }
  buttons.forEach((button, i) => (button.onclick = () => chooseSketch(i)))

  send.onclick = () => {
    clearTimeout(timeout)
    sent = true
    changed = true
    actionStart = performance.now()
    chime(2)
    send.querySelector('span').textContent = 'Click received!'
    if (!reduced.matches) {
      send.animate([{ transform: 'scale(.92)' }, { transform: 'scale(1.04)' }, { transform: 'scale(1)' }], {
        duration: 400,
      })
    }
    timeout = setTimeout(() => {
      sent = false
      changed = true
      send.querySelector('span').textContent = 'Try again'
    }, 2050)
  }

  function spin() {
    if (current === 2) {
      document.querySelector('#open-project').click()
      return
    }
    if (current === 3) {
      chooseSketch((sketch + 1) % buttons.length)
      return
    }
    if (current === 1) {
      send.click()
      return
    }
    chime(3)
    spinGoal = reduced.matches ? spinGoal + tau / 8 : (Math.floor((spinGoal + 0.2) / tau) + 1) * tau
    if (!reduced.matches && spinGoal - state.spin < Math.PI * 0.8) spinGoal += tau
    changed = true
  }
  window.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'mouse' && !reduced.matches) {
      pointerX = (event.clientX / innerWidth) * 2 - 1
      pointerY = (event.clientY / innerHeight) * 2 - 1
    }
    if (!dragging || event.pointerId !== dragging.id) return
    const travel = event.clientX - dragging.x
    if (Math.abs(travel) > 4) dragging.moved = true
    spinGoal = dragging.start + (travel * 7) / machine.clientWidth
    changed = true
  })
  document.addEventListener('pointerleave', () => (pointerX = pointerY = 0))
  turn.onpointerenter = () => {
    inside = true
    if (current === 2) chime(1)
  }
  turn.onpointerleave = () => (inside = false)
  turn.onpointerdown = (event) => {
    if (event.button !== 0 || !event.isPrimary || current === 2) return
    turn.setPointerCapture(event.pointerId)
    dragging = { id: event.pointerId, x: event.clientX, start: state.spin, moved: false }
  }
  function release(event) {
    if (!dragging || dragging.id !== event.pointerId) return
    if (dragging.moved && !reduced.matches) spinGoal = Math.round(spinGoal / tau) * tau
    else if (!dragging.moved && event.type === 'pointerup') spin()
    dragging = null
  }
  turn.onpointerup = turn.onpointercancel = release
  turn.onclick = (event) => {
    if (!event.detail || current === 2) spin()
  }

  // The same camera poses are available as lightweight frames if WebGL is unavailable.
  const frames = new Map()
  function loadAngles() {
    if (frames.size || navigator.connection?.saveData) return
    function preload(file) {
      const frame = new Image()
      frame.fetchPriority = 'low'
      frame.src = '/bot/' + file + '.webp'
      frames.set(file, frame)
    }
    for (const pose of ['story', 'done', 'sketch0', 'sketch1', 'sketch2', 'mail']) preload(pose)
    if (!reduced.matches) for (let i = 1; i < 32; i++) if (i % 8) preload('turn' + i)
    for (let i = 1; i < 16; i++) preload('spin' + i)
  }
  async function load() {
    try {
      if (!canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' })) {
        loadAngles()
        return
      }
      const { createComputer } = await import('./computer.js')
      render = createComputer(canvas)
      if (!render) loadAngles()
      changed = true
    } catch {
      render = null
      loadAngles()
    }
  }
  load()
  canvas.addEventListener('webglcontextlost', () => {
    render = null
    poster.hidden = false
    showed = false
    loadAngles()
    changed = true
  })
  function arrange(p, nearest, blend, left) {
    if (nearest !== current) {
      spinGoal = Math.round(spinGoal / tau) * tau
      current = nearest
    }
    state.frame = Math.round(p * 8)
    const cross = Math.sin(Math.abs(p - nearest) * Math.PI)
    const distance = Math.abs(p - 2)
    state.eject = clamp((0.68 - distance) / 0.61)
    const apart = clamp(p <= 1 ? p : 1 - (p - 1) * 3.13)
    const open = apart * apart * (3 - 2 * apart)
    const largeScreen = innerWidth > 1900
    const offset = largeScreen ? Math.min(0.22, 440 / innerWidth) : 0.22
    const stageX = [0.5 + offset, 0.5 - offset, 0.5 + offset, 0.5 - offset, 0.5 + offset]
    const stageY = [0.685, 0.704, 0.667, 0.698, 0.67]
    const x = compact.matches ? 0.5 : mix(stageX[left], stageX[left + 1], blend)
    const y = compact.matches ? mix(stageY[left], stageY[left + 1], blend) : 0.5
    const zoom = 1 + cross * 0.09
    machine.style.transform =
      'translate3d(calc(' +
      x * innerWidth +
      'px - 50%),calc(' +
      y * innerHeight +
      'px - 50%),0) scale(' +
      zoom +
      ')'
    turn.classList.toggle('disk', current === 2)
    const action =
      current === 2
        ? 'Open Marshell'
        : current === 1
          ? 'Try the button'
          : current === 3
            ? 'Next sketch'
            : 'Spin the computer'
    turn.setAttribute('aria-label', action)
    turn.title = current > 0 && current < 4 ? action : 'Drag to rotate or click to spin'
    hint.style.opacity = clamp(1 - p * 5)
    shadow.style.opacity = 0.62 - 0.4 * open
    shadow.style.visibility = current === 2 ? 'hidden' : 'visible'
    state.apart = open
    state.yaw = mix([-0.58, 0.85, 0, 0.46, -0.58][left], [0.85, 0, 0.46, -0.58][left], blend)
    state.pitch = mix([0.22, 0.29, 0, 0.15, 0.22][left], [0.29, 0, 0.15, 0.22][left], blend)
    state.roll = mix([-0.095, -0.07, 0, 0.06, -0.095][left], [-0.07, 0, 0.06, -0.095][left], blend)
  }

  function update(t, dt, dirty) {
    const target = Number(current === 2 && inside && !reduced.matches)
    const floating = hover > 0.001 || target > 0
    const moving = Math.abs(state.spin - spinGoal) > 0.001
    const playing = current === 3 || sent || floating
    const blink = reduced.matches ? 1 : Math.max(0.08, clamp(Math.abs((t % 4.9) - 4.2) * 9))
    const x = Math.round(pointerX * 34)
    const y = Math.round(pointerY * 22)
    if (
      !dirty &&
      !changed &&
      !moving &&
      blink === state.blink &&
      x === state.x &&
      y === state.y &&
      (!playing || reduced.matches)
    )
      return
    if (!dirty && !changed && !reduced.matches && t - lastTime < 0.028) return
    const step = Math.max(dt, Math.min(100, 1000 * (t - lastTime)))
    lastTime = t
    changed = false
    hover = reduced.matches ? 0 : hover + (target - hover) * (1 - Math.exp(-step / 155))
    state.x = x
    state.y = y
    state.blink = blink
    if (!moving || reduced.matches) state.spin = spinGoal
    else state.spin += (spinGoal - state.spin) * (1 - Math.exp(-step / (dragging ? 36 : 235)))
    const elapsed = (performance.now() - actionStart) / 1000
    const pulse = sent && !reduced.matches ? Math.sin(Math.min(1, elapsed * 1.8) * Math.PI) : 0
    state.mode = ['face', sent ? 'done' : 'story', 'work', sketch, 'mail'][current]
    if (render) {
      render({
        ...state,
        t,
        hover,
        yaw: state.yaw + x * 0.0027,
        pitch: state.pitch + y * 0.003,
        apart: state.apart * (1 - 0.24 * pulse),
      })
      if (!showed) {
        poster.hidden = true
        showed = true
      }
    } else {
      const i = ((Math.round((state.spin * 16) / tau) % 16) + 16) % 16
      const frame = 'turn' + state.frame
      const transition = frames.get(frame)
      const file = transition?.naturalWidth
        ? frame
        : i
          ? 'spin' + i
          : ['hello', state.mode, 'disk', 'sketch' + sketch, 'mail'][current]
      const path = '/bot/' + file + '.webp'
      if (poster.getAttribute('src') !== path) poster.src = path
    }
  }
  return { arrange, update }
}
