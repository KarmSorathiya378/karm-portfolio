let context
let master
let loop
let chord = 0
let enabled = false
const chords = [
  [146.83, 220, 277.18, 329.63],
  [123.47, 185, 220, 293.66],
  [98, 146.83, 220, 246.94],
  [110, 164.81, 220, 277.18],
]

function note(hz, offset, volume, attack, duration) {
  const start = context.currentTime + offset
  const osc = context.createOscillator()
  const env = context.createGain()
  osc.frequency.value = hz
  env.gain.setValueAtTime(0, start)
  env.gain.linearRampToValueAtTime(volume, start + attack)
  env.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  osc.connect(env).connect(master)
  osc.start(start)
  osc.stop(start + duration)
}

function playBar() {
  const notes = chords[chord]
  notes.forEach((hz, i) => note(hz, i * 0.18, 0.055, 1.75, 10))
  ;[2, 3, 1, 2].forEach((key, i) => {
    note(notes[key] * 2, i * 1.45, 0.038, 0.04, 4)
  })
  chord = (chord + 1) % chords.length
}

export function chime(step = 0) {
  if (!enabled) return
  const pitch = [440, 554.37, 659.25, 739.99, 880][step % 5]
  note(pitch, 0, 0.058, 0.022, 1.65)
  note(pitch * 1.5, 0.078, 0.017, 0.018, 1.35)
}

function setVolume() {
  const volume = enabled && !document.hidden ? 0.72 : 0
  master.gain.setTargetAtTime(volume, context.currentTime, 0.09)
}

export function initAudio(button) {
  if (!window.AudioContext) {
    button.hidden = true
    return
  }
  button.addEventListener('click', async () => {
    if (!context) {
      context = new AudioContext()
      master = context.createGain()
      master.gain.value = 0
      master.connect(context.destination)
      document.addEventListener('visibilitychange', setVolume)
    }
    await context.resume()
    enabled = !enabled
    button.setAttribute('aria-pressed', enabled)
    document.getElementById('sound-state').textContent = enabled ? 'on' : 'off'
    setVolume()
    if (enabled) {
      playBar()
      loop = setInterval(playBar, 5800)
    } else {
      clearInterval(loop)
    }
  })
}

// Low, filtered sweeps share the soundtrack's gain and mute control.
export function whoosh(kind) {
  if (!enabled) return
  const t = context.currentTime
  const duration = kind === 'enter' ? 1.15 : 0.8
  const length = Math.floor(context.sampleRate * duration)
  const buffer = context.createBuffer(1, length, context.sampleRate)
  const samples = buffer.getChannelData(0)
  for (let i = 0; i < length; i++) samples[i] = Math.random() * 2 - 1
  const noise = context.createBufferSource()
  noise.buffer = buffer
  const filter = context.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(170, t)
  filter.frequency.exponentialRampToValueAtTime(kind === 'enter' ? 2600 : 1200, t + duration * 0.34)
  filter.frequency.exponentialRampToValueAtTime(140, t + duration)
  const envelope = context.createGain()
  envelope.gain.setValueAtTime(0, t)
  envelope.gain.linearRampToValueAtTime(0.158, t + duration * 0.35)
  envelope.gain.linearRampToValueAtTime(0, t + duration)
  noise.connect(filter).connect(envelope).connect(master)
  noise.start()
  if (kind === 'spill') for (let i = 0; i < 6; i++) note(239 + i * 61, 0.14 + 0.055 * i, 0.062, 0.01, 0.36)
  else if (kind === 'drive') {
    note(145, 0.02, 0.065, 0.01, 0.14)
    note(220, 0.12, 0.047, 0.01, 0.21)
  }
}
