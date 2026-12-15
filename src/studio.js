import { profile } from './content.js'
import { chime } from './sound.js'

// Positions within the static render while the live room loads.
const anchors = { window: [20, 34.6], screen: [68.6, 38.7], cat: [60.2, 72.5], records: [23.3, 53.5] }

export function initStudio(reduced) {
  const host = document.querySelector('#model')
  const personal = document.querySelector('#personal')
  const reset = document.querySelector('#reset-room')
  const hint = document.querySelector('#room-instruction')
  const spots = {}
  let loaded = false
  let drawRoom
  let focused
  let sketch = 0

  function showStill() {
    host.style.backgroundImage = 'url(/art/room-' + sketch + '.webp)'
    const scale = Math.min(host.clientWidth / 1050, host.clientHeight / 970)
    for (const [key, [x, y]] of Object.entries(anchors)) {
      spots[key].style.left = host.clientWidth / 2 + (x - 50) * 10.5 * scale + 'px'
      spots[key].style.top = host.clientHeight / 2 + (y - 50) * 9.7 * scale + 'px'
    }
  }

  function focus(item) {
    if (item === 'screen') {
      sketch = (sketch + 1) % 3
      if (!drawRoom) showStill()
    } else if (item === focused) {
      item = null
    }
    focused = item
    const data = profile.objects[item] || profile.about
    personal.querySelector('h3').textContent = data.title
    personal.querySelector('p').textContent = data.description
    hint.hidden = !!item
    reset.hidden = !item
    if (!reduced.matches && loaded) personal.animate([
      {opacity: 0, transform: 'translateY(12px)'}, {opacity: 1, transform: 'none'},
    ], {duration: 340, easing: 'ease-out'})
    for (const [name, button] of Object.entries(spots)) {
      button.setAttribute('aria-pressed', name === item)
    }
  }

  Object.keys(profile.objects).forEach((item, i) => {
    const button = document.createElement('button')
    button.className = 'spot'
    button.setAttribute('aria-label', profile.objects[item].title)
    button.onclick = () => {
      chime(i + 1)
      focus(item)
    }
    spots[item] = button
    document.querySelector('.spots').append(button)
  })
  reset.onclick = () => focus(null)
  focus(null)

  async function load() {
    if (loaded) return
    loaded = true
    showStill()
    if (reduced.matches) return
    try {
      const { createRoom } = await import('./room.js')
      drawRoom = await createRoom(host, spots, reduced)
      if (!drawRoom) return
      host.querySelector('canvas').addEventListener('webglcontextlost', () => {
        drawRoom = null
        host.replaceChildren()
        showStill()
      })
    } catch {
      showStill()
    }
  }

  function draw(time, mouse, changed) {
    if (drawRoom) {
      drawRoom(time, mouse, sketch, changed)
      host.style.backgroundImage = 'none'
    } else if (changed) {
      showStill()
    }
  }
  return { load, draw }
}
