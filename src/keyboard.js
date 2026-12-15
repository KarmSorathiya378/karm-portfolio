import { keystroke } from './sound.js'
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
    dial = get('#dial'),
    speak = get('#speak')
  const response = get('#response'),
    suggestions = get('#suggestions')
  const voice = new Audio()
  voice.preload = 'none'
  const buttons = new Map()
  const pip = animatePip(dialog, reduced)
  let shifted = false,
    audible = !!window.AudioContext,
    spoken = false,
    closing = false
  let agent,
    sequence = [],
    waitReply,
    reply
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
    if (spoken) say()
    engage()
    pip.start()
    if (!reduced.matches) sequence = paths()
  }
  function close(project) {
    if (closing) return
    closing = true
    clearTimeout(waitReply)
    voice.pause()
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
  voice.onended = () => pip.talk(0)
  voice.onplaying = () => pip.talk((voice.duration || 12) * 1000)
  function say() {
    if (!spoken) return
    voice.src = '/voice/' + reply.clip + '.mp3'
    voice.play().catch((e) => {
      if (e.name === 'AbortError') return
      spoken = false
      speak.setAttribute('aria-pressed', false)
      speak.querySelector('span').textContent = 'Retry voice'
    })
  }
  speak.onclick = () => {
    spoken = !spoken
    speak.setAttribute('aria-pressed', spoken)
    speak.querySelector('span').textContent = spoken ? 'Voice on' : 'Read aloud'
    if (spoken) say()
    else {
      voice.pause()
      pip.talk(0)
    }
    engage()
  }
  function show(result) {
    reply = result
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
        pip.talk(1250)
        say()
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
        tray.style.setProperty('--strike', button.offsetLeft + button.offsetWidth / 2 + 'px')
        for (const near of [button.previousElementSibling, button.nextElementSibling])
          near?.animate([{ filter: 'brightness(1.3)' }, { filter: 'none' }], { duration: 450 })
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
