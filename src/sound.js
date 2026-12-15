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
  env.gain.exponentialRampToValueAtTime(.0001, start + duration)
  osc.connect(env).connect(master)
  osc.start(start)
  osc.stop(start + duration)
}

function playBar() {
  const notes = chords[chord]
  notes.forEach((hz, i) => note(hz, i * .18, .055, 1.75, 10))
  ;[2, 3, 1, 2].forEach((key, i) => {
    note(notes[key] * 2, i * 1.45, .038, .04, 4)
  })
  chord = (chord + 1) % chords.length
}

export function chime(step = 0) {
  if (!enabled) return
  const pitch = [440, 554.37, 659.25, 739.99, 880][step % 5]
  note(pitch, 0, .058, .022, 1.65)
  note(pitch * 1.5, .078, .017, .018, 1.35)
}

function setVolume() {
  const volume = enabled && !document.hidden ? .72 : 0
  master.gain.setTargetAtTime(volume, context.currentTime, .09)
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
