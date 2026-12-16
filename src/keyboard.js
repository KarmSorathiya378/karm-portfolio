import { keystroke, connectMeter } from './sound.js'
import { createAssistant } from './pip.js'
import { profile, projects } from './content.js'
import { animatePip } from './face.js'

const digits = '1234567890'
const symbols = '!@#$%^&*()'
const keys = [
  ['Esc', ...digits, 'Backspace'],
  [...'qwertyuiop', '?'],
  ['Shift', ...'asdfghjkl', 'Enter'],
  [...'zxcvbnm', ',', '.', '!'],
  ['Clear', '@', ' ', 'ArrowLeft', 'ArrowRight'],
]
const names = { ' ': 'Space', Backspace: 'Delete', ArrowLeft: 'Left', ArrowRight: 'Right' }
const glyphs = { Shift: '⇧', Backspace: '⌫', ArrowLeft: '←', ArrowRight: '→', ' ': 'K S', Enter: 'Enter ↵' }
export function initKeyboard(park, reduced, load) {
  const get = (s) => document.querySelector(s)
  const dialog = get('#typing'),
    board = get('#key-rows'),
    input = get('#question')
  const tray = get('#key-tray'),
    dial = get('#dial')
  const response = get('#response'),
    suggestions = get('#suggestions')
  const voice = new Audio()
  voice.preload = 'none'
  const buttons = new Map()
  const pip = animatePip(dialog, reduced)
  let shifted = false,
    audible = !!window.AudioContext,
    closing = false
  let agent,
    sequence = [],
    waitReply
  const engage = () => input.focus({ preventScroll: true })

  // Project the full keyboard out of its position on the desk and rewind
  // the same motion when leaving, even if the opening is interrupted.
  function paths() {
    const from = get('[data-object="keys"]').getBoundingClientRect()
    const to = tray.getBoundingClientRect()
    const x = from.x + from.width / 2 - to.x - to.width / 2,
      y = from.y + from.height / 2 - to.y - to.height / 2
    const angle = get('#about').classList.contains('active') ? -11 : 13
    const start =
      'translate(' +
      x +
      'px,' +
      y +
      'px) rotate(' +
      angle +
      'deg) scale(' +
      from.width / to.width +
      ') rotateX(52deg)'
    const opts = { duration: 780, fill: 'both', easing: 'cubic-bezier(.23,.77,.23,1)' }
    return [
      dialog.animate([{ opacity: 0 }, { opacity: 1, offset: 0.66 }, { opacity: 1 }], opts),
      tray.animate(
        [
          { transform: start },
          { transform: 'translateY(-1.2%) rotateX(0deg) scale(1.01)', offset: 0.8 },
          { transform: 'none' },
        ],
        opts,
      ),
      ...[get('#conversation'), get('.type-bar'), get('#type-help')].map((node) =>
        node.animate(
          [
            { opacity: 0, transform: 'translateY(20px)' },
            { opacity: 1, transform: 'none' },
          ],
          { ...opts, duration: 430, delay: 350 },
        ),
      ),
    ]
  }
  function launch() {
    if (dialog.open) return
    park()
    closing = false
    agent = createAssistant()
    show(agent.greeting)
    dialog.showModal()
    say(agent.greeting)
    engage()
    pip.start()
    if (!reduced.matches) sequence = paths()
  }
  function close(project) {
    if (closing) return
    closing = true
    clearTimeout(waitReply)
    voice.pause()
    silent()
    function finish() {
      pip.stop()
      dialog.close()
      sequence.forEach((a) => a.cancel())
      sequence = []
      input.value = ''
      shift(false)
      if (project != null) load(project)
    }
    if (reduced.matches || !sequence.length) return finish()
    for (const animation of sequence) {
      animation.playbackRate = -1.34
      animation.play()
    }
    sequence[1].finished.then(finish, finish)
  }
  get('#keycap').onclick = launch
  get('[data-object=keys]').onclick = launch
  get('#exit-typing').onclick = () => close()
  dialog.oncancel = (e) => {
    e.preventDefault()
    close()
  }
  dial.hidden = !audible
  dial.onclick = () => {
    audible = !audible
    dial.setAttribute('aria-pressed', audible)
    dial.title = audible ? 'Mute keyboard' : 'Unmute keyboard'
    if (audible) keystroke('a')
    engage()
  }
  const meter = get('.audio-meter')
  const bars = Array.from({ length: 14 }, () => meter.appendChild(document.createElement('i')))
  let analyzer, frame, levels
  function measure() {
    if (closing || reduced.matches || voice.paused) return
    analyzer?.getByteFrequencyData(levels)
    bars.forEach((bar, i) => {
      const strength = analyzer
        ? levels[1 + Math.round(i ** 1.55)] / 255
        : Math.abs(Math.sin(voice.currentTime * 11 + i * 0.81)) * 0.6
      bar.style.transform = 'scaleY(' + Math.max(0.075, strength) + ')'
    })
    frame = requestAnimationFrame(measure)
  }
  function silent() {
    cancelAnimationFrame(frame)
    pip.talk(0)
    bars.forEach((bar) => bar.style.removeProperty('transform'))
  }
  voice.onended = voice.onerror = silent
  voice.onplaying = () => {
    if (closing) return
    pip.talk((voice.duration || 12) * 1000)
    cancelAnimationFrame(frame)
    measure()
  }
  function say(reply) {
    silent()
    if (!reduced.matches && !analyzer) {
      analyzer = connectMeter(voice)
      if (analyzer) levels = new Uint8Array(analyzer.frequencyBinCount)
    }
    // Start playback during the initiating tap, including on mobile Safari.
    voice.src = '/voice/' + reply.clip + '.mp3'
    voice.play().catch((e) => {
      if (e.name !== 'AbortError') silent()
    })
  }
  function show(result) {
    response.textContent = result.text
    response.scrollTop = 0
    suggestions.replaceChildren()
    const links = {
      'Email Karm': 'mailto:' + profile.email,
      GitHub: profile.github,
      LinkedIn: get('#linkedin').href,
      Source: projects[result.project]?.source,
    }
    for (const choice of result.choices) {
      const option = document.createElement(links[choice] ? 'a' : 'button')
      option.textContent = choice
      if (links[choice]) {
        option.href = links[choice]
        option.target = '_blank'
        option.rel = 'noopener'
        option.append(get('#github svg').cloneNode(true))
      } else if (choice.startsWith('Load ')) {
        option.className = 'load'
        option.onclick = () => close(result.project)
      } else option.onclick = () => ask(choice)
      suggestions.append(option)
    }
  }
  function ask(question) {
    if (closing || !question.trim()) return
    clearTimeout(waitReply)
    input.value = ''
    engage()
    pip.hit()
    voice.pause()
    response.textContent = 'Thinking…'
    suggestions.replaceChildren()
    const answer = agent.answer(question.trim())
    say(answer)
    waitReply = setTimeout(
      () => {
        show(answer)
        if (!reduced.matches)
          response.animate(
            [
              { opacity: 0, transform: 'translateY(6px)' },
              { opacity: 1, transform: 'none' },
            ],
            { duration: 240 },
          )
      },
      reduced.matches ? 0 : 260,
    )
  }
  get('#ask').onsubmit = (e) => {
    e.preventDefault()
    ask(input.value)
  }
  function upper(key) {
    return digits.includes(key) ? symbols[digits.indexOf(key)] : key.toUpperCase()
  }
  function shift(value) {
    shifted = value
    buttons.get('Shift').setAttribute('aria-pressed', value)
    for (const [key, button] of buttons)
      if (digits.includes(key)) button.firstChild.textContent = value ? upper(key) : key
  }
  function strike(key) {
    const base = key.length === 1 ? key.toLowerCase() : key
    const button = buttons.get(base) || buttons.get(digits[symbols.indexOf(key)])
    if (button) {
      clearTimeout(button.timer)
      button.classList.add('pressed')
      button.timer = setTimeout(() => button.classList.remove('pressed'), 115)
      if (!reduced.matches) {
        const x = button.offsetLeft + button.offsetWidth / 2
        const y = button.offsetTop + button.offsetHeight / 2
        tray.style.setProperty('--strike', x + 'px')
        tray.style.setProperty('--strike-y', y + 'px')
        const origin = x / board.clientWidth
        const indicator = bars[Math.min(bars.length - 1, Math.floor(origin * bars.length))]
        indicator.animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(.12)' }], { duration: 370 })
        // Spread a short light pulse across nearby switch wells.
        for (const other of buttons.values()) {
          if (other === button) continue
          const distance =
            Math.hypot(
              other.offsetLeft + other.offsetWidth / 2 - x,
              other.offsetTop + other.offsetHeight / 2 - y,
            ) / board.clientWidth
          if (distance < 0.24)
            other.animate([{ filter: 'brightness(1.14)' }, { filter: 'none' }], {
              duration: 320,
              delay: distance * 680,
            })
        }
      }
    }
    pip.hit()
    if (!audible) return
    keystroke(key)
    setTimeout(
      () => {
        if (audible && dialog.open) keystroke(key, true)
      },
      62 + Math.random() * 27,
    )
  }
  function type(key) {
    if (closing) return
    strike(key)
    if (key === 'Esc') return close()
    engage()
    const a = input.selectionStart,
      b = input.selectionEnd
    if (key === 'Shift') return shift(!shifted)
    if (key === 'Enter') ask(input.value)
    else if (key === 'Clear') input.value = ''
    else if (key === 'Backspace') input.setRangeText('', a === b ? Math.max(0, a - 1) : a, b, 'end')
    else if (key.startsWith('Arrow')) {
      const i = key === 'ArrowLeft' ? Math.max(0, a - 1) : Math.min(input.value.length, b + 1)
      input.setSelectionRange(i, i)
    } else if (input.value.length - (b - a) < input.maxLength)
      input.setRangeText(shifted ? upper(key) : key, a, b, 'end')
    if (shifted) shift(false)
    if (input.selectionEnd === input.value.length) input.scrollLeft = input.scrollWidth
  }
  for (const layout of keys) {
    const row = document.createElement('div')
    board.append(row)
    for (const key of layout) {
      const button = document.createElement('button')
      const label = names[key] || key
      button.dataset.key = label
      button.setAttribute('aria-label', label)
      const legend = document.createElement('span')
      legend.textContent = glyphs[key] || key.toUpperCase()
      if (key === ' ') {
        legend.replaceChildren(get('.boot-icon .monogram').cloneNode())
      }
      button.append(legend)
      if (digits.includes(key)) button.dataset.alt = upper(key)
      button.onpointerdown = (e) => {
        if (e.button === 0) {
          e.preventDefault()
          type(key)
        }
      }
      button.onclick = (e) => {
        if (!e.detail) type(key)
      }
      buttons.set(key, button)
      row.append(button)
    }
  }
  shift(false)
  dialog.onkeydown = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing || closing) return
    if (e.key === 'Shift') {
      shift(true)
      return
    }
    if (e.target !== input && e.target.matches('a,button') && [' ', 'Enter'].includes(e.key)) return
    if (e.key === 'Delete') {
      e.preventDefault()
      type('Clear')
      return
    }
    if (e.key.length === 1 || ['Backspace', 'Enter', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
      if (e.target !== input) {
        e.preventDefault()
        type(e.key)
      } else strike(e.key)
    }
  }
  dialog.onkeyup = (e) => {
    if (e.key === 'Shift') shift(false)
  }
}
