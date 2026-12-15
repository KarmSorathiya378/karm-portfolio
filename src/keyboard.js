import { keystroke } from './sound.js'

const digits = '1234567890'
const symbols = '!@#$%^&*()'
const keys = [
  [...digits],
  [...'qwertyuiop'],
  [...'asdfghjkl'],
  ['Shift', ...'zxcvbnm', 'Backspace'],
  ['Clear', ',', ' ', '.', 'Enter'],
]
const names = { ' ': 'Space', Shift: 'Shift', Backspace: 'Delete', Enter: 'Enter', Clear: 'Clear' }
const glyphs = { Shift: '⇧', Backspace: '⌫', ' ': 'Space' }
export function initKeyboard(machine, pause) {
  const dialog = document.querySelector('#typing')
  const sound = document.querySelector('#key-noise')
  const transcript = document.querySelector('#transcript')
  const buttons = new Map()
  let typing = '',
    shifted = false,
    audible = !!window.AudioContext
  function launch() {
    pause()
    dialog.showModal()
    machine.type(typing)
    document.querySelector('#key-rows').focus({ preventScroll: true })
  }
  document.querySelector('#keycap').onclick = launch
  document.querySelector('[data-object="keys"]').onclick = launch
  document.querySelector('#exit-typing').onclick = () => dialog.close()
  dialog.onclose = () => {
    typing = transcript.textContent = ''
    machine.type(null)
    shift(false)
  }
  sound.hidden = !audible
  sound.onclick = () => {
    audible = !audible
    sound.setAttribute('aria-pressed', audible)
    sound.textContent = audible ? 'Key sounds on' : 'Key sounds off'
    if (audible) keystroke('a')
    board.focus({ preventScroll: true })
  }
  function shiftedKey(key) {
    return digits.includes(key)
      ? symbols[digits.indexOf(key)]
      : key === ','
        ? '?'
        : key === '.'
          ? '!'
          : key.toUpperCase()
  }
  function shift(value) {
    shifted = value
    buttons.get('Shift').setAttribute('aria-pressed', value)
    for (const [key, button] of buttons)
      if (key.length === 1 && key !== ' ') button.textContent = value ? shiftedKey(key) : key.toUpperCase()
  }
  function input(key, physical = false) {
    const base = symbols.includes(key)
      ? digits[symbols.indexOf(key)]
      : key === '?'
        ? ','
        : key.length === 1
          ? key.toLowerCase()
          : key
    const btn = buttons.get(base)
    if (btn) {
      clearTimeout(btn.timer)
      btn.classList.add('pressed')
      btn.timer = setTimeout(() => btn.classList.remove('pressed'), 108)
    }
    if (audible) {
      keystroke(key)
      setTimeout(
        () => {
          if (audible && dialog.open) keystroke(key, true)
        },
        58 + Math.random() * 25,
      )
    }
    if (key === 'Shift') return shift(!shifted)
    if (key === 'Clear') typing = ''
    else if (key === 'Backspace') typing = typing.slice(0, -1)
    else
      typing = (typing + (key === 'Enter' ? '\n' : shifted && !physical ? shiftedKey(key) : key)).slice(-512)
    if (shifted) shift(false)
    machine.type(typing)
    transcript.textContent = typing
  }
  const board = dialog.querySelector('#key-rows')
  board.tabIndex = -1
  for (const layout of keys) {
    const row = document.createElement('div')
    board.append(row)
    for (const key of layout) {
      const button = document.createElement('button')
      button.dataset.key = names[key] || key
      if (names[key]) button.setAttribute('aria-label', names[key])
      button.textContent = glyphs[key] || key
      button.onpointerdown = (e) => {
        if (e.button === 0) {
          e.preventDefault()
          board.focus({ preventScroll: true })
          input(key)
        }
      }
      button.onclick = (e) => {
        if (!e.detail) input(key)
      }
      buttons.set(key, button)
      row.append(button)
    }
  }
  shift(false)
  dialog.onkeydown = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return
    if (e.key === 'Shift') {
      if (!e.repeat) shift(true)
      return
    }
    if (e.target.matches('button:focus-visible') && (e.key === 'Enter' || e.key === ' ')) return
    if (e.key.length === 1 || ['Backspace', 'Enter', 'Delete'].includes(e.key)) {
      e.preventDefault()
      board.focus({ preventScroll: true })
      input(e.key === 'Delete' ? 'Clear' : e.key, true)
    }
  }
  dialog.onkeyup = (e) => {
    if (e.key === 'Shift') shift(false)
  }
}
