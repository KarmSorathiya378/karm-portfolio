import { chime } from './sound.js'
import { clamp, mix, pose, smooth } from './pose.js'

const compact = matchMedia('(max-aspect-ratio:9/10), (max-width:740px) and (orientation:portrait)')
const tau = Math.PI * 2

export function initMachine(reduced, travel, spill, transmit) {
  const machine = document.querySelector('#machine')
  const canvas = document.querySelector('#computer')
  const poster = document.querySelector('#poster')
  const turn = document.querySelector('#turn')
  const objects = document.querySelector('.objects')

  const sound = document.querySelector('#sound')
  const parts = Object.fromEntries(
    [...document.querySelectorAll('.prop')].map((button) => [button.dataset.object, button]),
  )
  let focus = ''
  function anchor(name, x, y) {
    const control = parts[name]
    if (!control) return
    control.style.left = x * 100 + '%'
    control.style.top = y * 100 + '%'
    if (name === 'mug') {
      objects.style.setProperty('--cup-x', x * 100 + '%')
      objects.style.setProperty('--cup-y', y * 100 + '%')
    }
  }
  function defaultAnchors() {
    const about = current === 3
    anchor('sound', about ? 0.646 : 0.715, about ? 0.367 : 0.434)
    anchor('mug', about ? 0.796 : 0.697, about ? 0.52 : 0.63)
    anchor('plant', about ? 0.255 : 0.235, about ? 0.52 : 0.42)
    anchor('keys', about ? 0.55 : 0.41, about ? 0.602 : 0.59)
  }
  function propLabel(name, label) {
    parts[name].setAttribute('aria-label', label)
    parts[name].firstElementChild.textContent = label
  }
  function labelMusic() {
    propLabel('sound', sound.getAttribute('aria-pressed') === 'true' ? 'Pause music' : 'Play music')
  }
  new MutationObserver(labelMusic).observe(sound, { attributes: true, attributeFilter: ['aria-pressed'] })
  for (const [name, button] of Object.entries(parts)) {
    button.addEventListener('pointerenter', () => {
      focus = name
      changed = true
    })
    button.addEventListener('pointerleave', () => {
      focus = ''
      changed = true
    })
  }
  parts.sound.onclick = () => sound.click()
  parts.plant.onclick = () => (current === 3 ? chooseSketch(2) : travel(3))
  parts.keys.onclick = () => (current === 3 ? chooseSketch(sketch === 1 ? 0 : 1) : travel(1))
  parts.mug.onclick = () => spill(parts.mug)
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
    transmit()
    send.querySelector('span').textContent = 'Signal received!'
    if (!reduced.matches) {
      send.animate([{ transform: 'scale(.92)' }, { transform: 'scale(1.04)' }, { transform: 'scale(1)' }], {
        duration: 400,
      })
    }
    timeout = setTimeout(() => {
      sent = false
      changed = true
      send.querySelector('span').textContent = 'Send again'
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
    if (current === 0) {
      travel(1)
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
    if (dragging.moved) spinGoal = Math.round(spinGoal / tau) * tau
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
    if (!reduced.matches)
      for (let i = 1; i < 5; i++) {
        preload('pour' + i)
        preload('spill' + i)
      }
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
      focus = ''
      if (current === 0 || current === 3) {
        propLabel('plant', current === 3 ? 'Play Bloom' : 'My sketches')
        propLabel('keys', current === 3 ? 'Orbit / Waves' : 'Look inside')
      }
    }
    state.frame = Math.round(p * 8)
    Object.assign(state, pose(p))
    const offset = Math.min(0.215, 420 / innerWidth)
    const progress = p < 1 ? smooth((p - 0.025) / 0.85) : blend
    const stageX = [0.5 + offset, 0.5 - offset, 0.5 + offset, 0.5 - offset, 0.5 + offset]
    const stageY = [0.695, 0.704, 0.663, 0.674, 0.67]
    const dive = state.dive
    const x = compact.matches ? 0.5 : mix(mix(stageX[left], stageX[left + 1], progress), 0.5, dive)
    const y = mix(compact.matches ? mix(stageY[left], stageY[left + 1], blend) : 0.5, 0.5, dive)
    const zoom =
      1 + Math.pow(dive, 3) * (compact.matches ? 3.5 : 4.1) + Math.sin(Math.abs(p - nearest) * Math.PI) * 0.06
    machine.style.transform =
      'translate3d(calc(' +
      x * innerWidth +
      'px - 50%),calc(' +
      y * innerHeight +
      'px - 50%),0) scale(' +
      zoom +
      ')'
    const desk = (current === 0 || current === 3) && Math.abs(p - current) < 0.14
    objects.hidden = !desk
    turn.classList.toggle('disk', current === 2)
    turn.classList.toggle('screen', desk)
    const action = [
      'Go inside the computer',
      'Send a signal',
      'Open Marshell',
      'Next sketch',
      'Spin the computer',
    ][current]
    turn.setAttribute('aria-label', action)
    turn.setAttribute('aria-description', current === 2 ? 'Show project details' : 'Drag sideways to rotate')
    shadow.style.opacity = 0.59 - 0.34 * state.apart
    shadow.style.visibility = current === 2 || dive > 0.06 ? 'hidden' : 'visible'
    shadow.classList.toggle('on-desk', desk)
    if (!render) defaultAnchors()
  }

  function tip(value) {
    state.pour = value
    changed = true
  }

  function update(t, dt, dirty) {
    const target = Number(current === 2 && inside && !reduced.matches)
    const floating = hover > 0.001 || target > 0
    const moving = Math.abs(state.spin - spinGoal) > 0.001
    const playing = current === 3 || sent || floating || (current === 0 && !!focus)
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
    if (current === 0 || current === 3) {
      const angle = Math.abs(Math.sin(state.spin / 2))
      objects.style.visibility = angle > 0.14 || state.dive > 0.035 ? 'hidden' : 'visible'
    }
    if (render) {
      const tracking = (1 - state.dive) * (state.furniture > 0.5 ? 0.72 : 1)
      render({
        ...state,
        t,
        hover,
        focus: reduced.matches ? '' : focus,
        sway: reduced.matches ? 0 : 1,
        anchor,
        yaw: state.yaw + x * 0.0027 * tracking,
        pitch: state.pitch + y * 0.003 * tracking,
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
      const tipFrame = Math.round((state.pour || 0) * 4)
      const file = tipFrame
        ? (current === 3 ? 'spill' : 'pour') + tipFrame
        : transition?.naturalWidth
          ? frame
          : i
            ? 'spin' + i
            : ['hello', state.mode, 'disk', 'sketch' + sketch, 'mail'][current]
      const path = '/bot/' + file + '.webp'
      if (poster.getAttribute('src') !== path) poster.src = path
    }
  }
  return { arrange, update, tip }
}
