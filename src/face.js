// Pip is a dot matrix tube. Each lamp samples the animated face silhouette.
export function animatePip(dialog, reduced) {
  const canvas = dialog.querySelector('#pip')
  const c = canvas.getContext('2d')
  let tx = 0,
    ty = 0,
    x = 0,
    y = 0,
    frame,
    last = 0,
    lastKey = -1000,
    talking = 0
  dialog.addEventListener('pointermove', (e) => {
    tx = (e.clientX / innerWidth - 0.5) * 5
    ty = (e.clientY / innerHeight - 0.5) * 3
  })
  function draw(ms) {
    if (!dialog.open) return
    if (!reduced.matches) frame = requestAnimationFrame(draw)
    if (ms - last < 33 && !reduced.matches) return
    last = ms
    const t = reduced.matches ? 0 : ms / 1000
    const hit = reduced.matches ? 0 : Math.max(0, 1 - (ms - lastKey) / 320)
    const blink = Math.abs((t % 4.3) - 3.95) < 0.1
    const chatter = ms < talking ? 1.2 + Math.sin(t * 22) : 0
    x += (tx - x) * 0.24
    y += (ty - y) * 0.24
    c.clearRect(0, 0, 416, 320)
    const glow = c.createRadialGradient(208, 156, 12, 208, 156, 200)
    glow.addColorStop(0, '#ff63283f')
    glow.addColorStop(1, '#ff632800')
    c.fillStyle = glow
    c.fillRect(0, 0, 416, 320)
    for (let row = -19; row <= 19; row++)
      for (let column = -25; column <= 25; column++) {
        const u = column - x * 0.33
        const v = row - Math.sin(t * 2.6) * 0.85 + hit * 2
        const head = (Math.abs(u) / 17.4) ** 3.5 + (Math.abs(v) / 12.6) ** 3.5 <= 1
        const eye = (Math.abs(u - x) - 6.75) ** 2 / 2.9 + ((v - y + 2.6) / (blink ? 0.66 : 3.66)) ** 2 < 1
        const mouth = Math.abs(u - x) < 4.9 && Math.abs(v - y - 6 + (u - x) ** 2 * 0.115) < 0.93 + chatter
        const ear = Math.abs(u) > 18 && Math.abs(u) < 21 && Math.abs(v) < 4 + hit * 2
        const signal = Math.abs(v) < 0.64 + Math.abs(Math.sin(t * 3 + u * 1.5)) * (1 + hit * 7 + chatter * 3)
        c.fillStyle = head
          ? eye || mouth
            ? '#311a20'
            : v < -9
              ? '#ffd58f'
              : v > 9
                ? '#ff652d'
                : '#ff964f'
          : ear
            ? '#ffebbf'
            : signal && Math.abs(u) > 21
              ? '#78e6cc'
              : '#393342'
        c.beginPath()
        c.arc(208 + column * 8, 160 + row * 8, head || ear ? 3.46 : signal ? 2.85 : 1.65, 0, Math.PI * 2)
        c.fill()
      }
  }
  return {
    start() {
      draw(performance.now())
    },
    stop() {
      cancelAnimationFrame(frame)
    },
    hit() {
      lastKey = performance.now()
    },
    talk(duration) {
      talking = performance.now() + duration
    },
  }
}
