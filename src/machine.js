import { initLead } from './lead.js'
import { showDisc } from './monitor.js'
import { chime } from './sound.js'
import { clamp, mix, pose, screenEntry, smileProgress, smooth } from './pose.js'

const compact = matchMedia('(max-aspect-ratio:9/10), (max-width:740px) and (orientation:portrait)')
const tau = Math.PI * 2

// Glass bounds measured against the four pre-rendered approach poses.
const posterScreens = [
  [0.367, 0.313, 0.25, 0.173, 0.047],
  [0.365, 0.317, 0.257, 0.178, 0.039],
  [0.358, 0.330, 0.280, 0.194, 0.009],
  [0.287, 0.346, 0.422, 0.294, 0],
]

function posterOutline(rect, profile) {
  const [left, top, width, height, slant] = profile
  const rim = []
  for (let corner = 0; corner < 4; corner++) {
    for (let step = 0; step <= 5; step++) {
      const angle = (corner + step / 5) * Math.PI / 2
      const x = (corner === 0 || corner === 3 ? 0.89 : 0.11) + 0.11 * Math.cos(angle)
      const y = (corner < 2 ? 0.85 : 0.15) + 0.15 * Math.sin(angle)
      rim.push({
        x: rect.left + rect.width * (left + width * x),
        y: rect.top + rect.height * (top + height * y + slant * x),
      })
    }
  }
  return rim
}

export function initMachine(reduced, travel, spill, choose) {
  const machine = document.querySelector('#machine')
  const canvas = document.querySelector('#computer')
  const poster = document.querySelector('#poster')
  const turn = document.querySelector('#turn')
  const objects = document.querySelector('.objects')

  const sound = document.querySelector('#sound')
  const lead = initLead(sound, reduced)
  const parts = Object.fromEntries(
    [...document.querySelectorAll('.prop')].map((button) => [button.dataset.object, button]),
  )
  const power = document.querySelector('#power')
  let awake = true
  let switched = -Infinity,
    lastBrightness = 1
  function setPower(next) {
    awake = next
    changed = true
    switched = performance.now()
    power.setAttribute('aria-label', awake ? 'Turn TV off' : 'Turn TV on')
    power.classList.toggle('asleep', !awake)
    power.title = power.getAttribute('aria-label')
  }
  power.onclick = () => {
    setPower(!awake)
    chime(awake ? 3 : 0)
  }
  let focus = ''
  function anchor(name, x, y) {
    if (name === 'cable') return lead.anchor(x, y)
    const control = name === 'power' ? power : parts[name]
    if (!control) return
    control.style.left = x * 100 + '%'
    control.style.top = y * 100 + '%'
    if (name === 'mug') {
      objects.style.setProperty('--cup-x', x * 100 + '%')
      objects.style.setProperty('--cup-y', y * 100 + '%')
    }
  }
  function defaultAnchors() {
    if (current === 2) lead.anchor(0.782265, 0.57606)
    if (current === 4) lead.anchor(0.733764, 0.640557)
    const powerXY = [[0.3817, 0.5162], null, [0.32255, 0.61198], [0.40985, 0.5639], [0.25881, 0.58776]][
      current
    ]
    if (powerXY) anchor('power', ...powerXY)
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
  parts.mug.onclick = () => spill(parts.mug)
  const shadow = document.querySelector('.shadow')
  const timeline = document.querySelector('#timeline')
  const phases = [...timeline.querySelectorAll('button')]
  const fallback = document.querySelector('#fallback-screen')
  const flight = document.createElement('canvas')
  flight.id = 'flight'
  flight.width = flight.height = 512
  flight.hidden = true
  document.body.append(flight)
  let play = null
  let preview = -1
  let step = 0
  let phase = 0
  let position = 0
  let opening = false
  let glass = null
  let posterFrame = 0
  function setStep(i) {
    step = i
    phases.forEach((button, n) => button.setAttribute('aria-pressed', i === n))
    timeline.style.setProperty('--step', i)
    chime(i)
    changed = true
  }
  phases.forEach((btn, i) => (btn.onclick = () => setStep(i)))
  function playback(next) {
    if (next && !awake) setPower(true)
    play = next
    changed = true
    if (!play) {
      preview = -1
      flight.hidden = true
    }
  }
  function previewDisc(next) {
    if (next !== preview && next !== -1) chime(next + 1)
    preview = next
    changed = true
  }

  const buttons = [...document.querySelectorAll('#sketches button')]
  const state = { spin: 0, mode: 'face', blink: 1, x: 0, y: 0 }
  let render
  let current = 0
  let sketch = 0
  let dragging
  let spinGoal = 0
  let pointerX = 0
  let pointerY = 0
  let lastTime = -1
  let changed = true
  let showed = false
  function chooseSketch(index) {
    sketch = index
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', index === i))
    chime(index)
    changed = true
  }
  buttons.forEach((button, i) => (button.onclick = () => chooseSketch(i)))

  function spin() {
    if (current === 2) {
      choose(preview)
      return
    }
    if (current === 3) {
      chooseSketch((sketch + 1) % buttons.length)
      return
    }
    if (current === 1) {
      setStep((step + 1) % 3)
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
    for (const pose of ['phase0', 'phase1', 'phase2', 'player', 'sketch0', 'sketch1', 'sketch2', 'mail'])
      preload(pose)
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
  const ready = load()
  canvas.addEventListener('webglcontextlost', () => {
    render = null
    poster.hidden = false
    showed = false
    loadAngles()
    changed = true
  })
  function arrange(p, nearest, blend, left, entering = false) {
    position = p
    opening = entering
    if (!opening) glass = null
    if (nearest !== current) {
      spinGoal = Math.round(spinGoal / tau) * tau
      if (!awake) setPower(true)
      current = nearest
      if (current !== 2) preview = -1
      focus = ''
      if (current === 0 || current === 3) {
        propLabel('plant', current === 3 ? 'Play Bloom' : 'My sketches')
      }
    }
    state.frame = Math.round(p * 8)
    Object.assign(state, pose(p))
    const offset = Math.min(0.215, 420 / innerWidth)
    const progress = p < 1 ? smooth((p - 0.025) / 0.85) : blend
    const stageX = [0.5 + offset, 0.5 - offset, 0.5 + offset, 0.5 - offset, 0.5 + offset]
    const stageY = [0.695, 0.705, 0.696, 0.674, 0.682]
    const dive = state.dive
    let x = compact.matches ? 0.5 : mix(mix(stageX[left], stageX[left + 1], progress), 0.5, dive)
    let y = mix(compact.matches ? mix(stageY[left], stageY[left + 1], blend) : 0.5, 0.5, dive)
    let zoom =
      1 + Math.pow(dive, 3) * (compact.matches ? 3.5 : 4.1) + Math.sin(Math.abs(p - nearest) * Math.PI) * 0.06
    if (opening) {
      const settle = smooth((p - 0.275) / (screenEntry - 0.275))
      const size = machine.offsetWidth
      if (!render) {
        const front = Math.min(3, state.frame)
        posterFrame = frames.get('turn' + front)?.naturalWidth ? front : 0
      }
      const [left, top, width, height, slant] = posterScreens[render ? 3 : posterFrame]
      const cover = Math.max(innerWidth / (size * width), innerHeight / (size * height)) * 1.15
      zoom = mix(zoom, Math.max(zoom, cover), settle)
      if (!render) {
        x += (0.5 - left - width / 2) * size * zoom / innerWidth * settle
        y += (0.5 - top - (height + slant) / 2) * size * zoom / innerHeight * settle
      }
    }
    if (play) {
      document.documentElement.style.setProperty('--tv-size', machine.offsetWidth * 1.14 + 'px')
      x = mix(x, 0.5, play.center)
      y = mix(y, 0.5, play.center)
      zoom = 1 + 0.14 * play.center
    }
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
    power.hidden = !!play || current === 1 || Math.abs(p - nearest) > 0.065
    turn.classList.toggle('player', current === 2)
    turn.classList.toggle('screen', desk)
    const action = [
      'Go inside the computer',
      'Next step in the design process',
      'Insert selected disc',
      'Next sketch',
      'Spin the computer',
    ][current]
    turn.setAttribute('aria-label', action)
    turn.setAttribute('aria-description', current === 2 ? 'Show project details' : 'Drag sideways to rotate')
    shadow.style.opacity = 0.59 - 0.34 * state.apart
    shadow.style.visibility = play || dive > 0.06 ? 'hidden' : 'visible'
    shadow.classList.toggle('on-desk', desk)
    if (!render) defaultAnchors()
  }

  function tip(value) {
    state.pour = value
    changed = true
  }

  function update(t, dt, dirty) {
    updateModel(t, dt, dirty)
    lead.draw(position, state.spin, dt, play?.load || 0)
  }
  function updateModel(t, dt, dirty) {
    const since = performance.now() - switched
    const press = reduced.matches ? 1 : clamp(since / 335)
    const brightness = awake ? smooth(press) : 1 - smooth(press)
    if (press < 1 || lastBrightness !== brightness) changed = true
    lastBrightness = brightness
    power.style.visibility = Math.abs(Math.sin(state.spin / 2)) > 0.15 ? 'hidden' : ''
    if (play?.stage === 2 && !dirty && !changed) return
    const turning = Math.abs(step - phase) > 0.002
    if (!turning || reduced.matches) phase = step
    else phase += (step - phase) * (1 - Math.exp(-dt / 206))
    const moving = Math.abs(state.spin - spinGoal) > 0.001
    const playing = (current === 3 && awake) || turning || play || (current === 0 && !!focus)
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
    const interval = Math.max(dt, Math.min(100, 1000 * (t - lastTime)))
    lastTime = t
    changed = false
    state.x = x
    state.y = y
    state.blink = blink
    if (!moving || reduced.matches) state.spin = spinGoal
    else state.spin += (spinGoal - state.spin) * (1 - Math.exp(-interval / (dragging ? 36 : 235)))
    state.mode = ['face', 'story', 'work', sketch, 'mail'][current]
    if (current === 0 || current === 3) {
      const angle = Math.abs(Math.sin(state.spin / 2))
      objects.style.visibility = angle > 0.14 || state.dive > 0.035 ? 'hidden' : 'visible'
    }
    if (render) {
      const tracking = (1 - state.dive) * (state.furniture > 0.5 ? 0.72 : 1)
      const expose =
        1 -
        (1 - Math.min(1, Math.abs(position - 1) * 2.2)) * (1 - Math.max(0, 1 - Math.abs(phase - 1))) * 0.78
      const outline = render({
        ...state,
        t,
        brightness,
        depressed: play?.press ?? Math.sin(Math.PI * clamp(press * 2)),
        play,
        preview,
        step,
        focus: reduced.matches ? '' : focus,
        sway: reduced.matches ? 0 : 1,
        anchor,
        yaw: mix(state.yaw * expose + x * 0.0027 * tracking, 0, play?.center || 0),
        pitch: mix(
          state.pitch * expose + y * 0.003 * tracking,
          0.34 * (1 - (play?.read || 0)),
          play?.center || 0,
        ),
        roll: state.roll * (1 - (play?.center || 0)),
        apart: state.apart * expose,
        opening,
        tuning: opening ? smileProgress(position) : 0,
      })
      glass = outline ? { outline, still: false } : null
      if (!showed) {
        poster.hidden = true
        // A direct link to Work can paint the fallback before WebGL is ready.
        fallback.hidden = true
        flight.hidden = true
        showed = true
      }
    } else {
      const i = ((Math.round((state.spin * 16) / tau) % 16) + 16) % 16
      const frame = 'turn' + state.frame
      const transition = frames.get(frame)
      const tipFrame = Math.round((state.pour || 0) * 4)
      const approach = posterFrame ? 'turn' + posterFrame : 'hello'
      const file =
        opening
          ? approach
          : !awake && !power.hidden
            ? 'off' + current
            : tipFrame
              ? (current === 3 ? 'spill' : 'pour') + tipFrame
              : transition?.naturalWidth
                ? frame
                : i
                  ? 'spin' + i
                  : ['hello', 'phase' + step, 'player', 'sketch' + sketch, 'mail'][current]
      const path = '/bot/' + file + '.webp'
      if (poster.getAttribute('src') !== path) poster.src = path
      glass = opening
        ? { outline: posterOutline(poster.getBoundingClientRect(), posterScreens[posterFrame]), still: true }
        : null
      fallback.hidden = file !== 'player'
      if (!fallback.hidden) {
        const ctx = fallback.getContext('2d')
        ctx.fillStyle = '#141415'
        ctx.fillRect(0, 0, 640, 440)
        showDisc(ctx, t, preview, play)
        if (play) {
          const { feed, flight: f, origin } = play
          flight.hidden = feed >= 1
          if (!flight.hidden) {
            const r = machine.getBoundingClientRect()
            const size = mix(origin.size, 0.17 * r.width, f)
            const x = mix(origin.x, r.x + 0.62 * r.width, f)
            const y =
              mix(origin.y, r.y + (0.633 - 0.03 * feed) * r.height, f) -
              Math.sin(f * Math.PI) * r.width * 0.08
            flight.getContext('2d').drawImage(play.canvas, 0, 0, 512, 512)
            flight.style.width = size + 'px'
            flight.style.transform =
              'translate(' +
              x +
              'px,' +
              y +
              'px) translate(-50%,-50%) rotateX(' +
              f * 75 +
              'deg) rotate(' +
              f * 360 +
              'deg)'
            flight.style.clipPath = 'inset(' + feed * 100 + '% 0 0)'
          }
        }
      }
    }
  }
  return { arrange, update, tip, ready, playback, preview: previewDisc, glass: () => glass }
}
