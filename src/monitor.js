import { projects } from './content.js'

const yellow = '#ffb338'
const cream = '#fff8de'
const mint = '#8efacf'

function text(ctx, str, size, x, y, color = cream) {
  ctx.font = 'bold ' + size + 'px monospace'
  ctx.fillStyle = color
  ctx.textAlign = 'center'
  ctx.fillText(str, x, y, 540)
}
function bar(ctx, x, y, w, h, color, r = 6) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
  ctx.fill()
}

export function showDisc(ctx, t, preview, play) {
  const index = play?.index ?? preview
  const selected = projects[index]
  ctx.shadowBlur = 8
  ctx.shadowColor = '#ff9b4055'
  if (!play) {
    if (selected) {
      text(ctx, 'DISC 0' + (index + 1), 35, 320, 127, selected.color)
      text(ctx, selected.title, 87, 320, 245)
      text(ctx, '▶  PLAY', 37, 320, 337, yellow)
    } else {
      for (const x of [233, 407]) bar(ctx, x - 18, 110, 36, 80, yellow, 18)
      ctx.strokeStyle = yellow
      ctx.lineWidth = 15
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.arc(320, 165, 82, 0.17 * Math.PI, 0.83 * Math.PI)
      ctx.stroke()
      text(ctx, 'INSERT DISC', 47, 320, 334, cream)
    }
    return
  }
  const progress = play.read
  const ready = progress >= 1
  const spin = play.feed === 1 ? t * 5 : t
  ctx.save()
  ctx.translate(320, 112)
  ctx.rotate(spin)
  ctx.lineWidth = 14
  ctx.strokeStyle = ready ? mint : selected.color
  ctx.beginPath()
  ctx.arc(0, 0, 39, 0.33, 6.13)
  ctx.stroke()
  ctx.restore()
  text(
    ctx,
    play.feed < 1 ? 'LOADING DISC' : ready ? 'NOW PLAYING' : 'DISC DETECTED',
    36,
    320,
    219,
    ready ? mint : yellow,
  )
  text(ctx, selected.title, 68, 320, 298)
  for (let i = 0; i < 19; i++) bar(ctx, 114 + i * 22, 337, 16, 23, i < progress * 19 ? mint : '#484357', 3)
  if (play.load) {
    ctx.globalAlpha = play.load
    ctx.fillStyle = '#141024'
    ctx.fillRect(0, 0, 640, 440)
    const image = play.image
    if (image?.width) {
      const fit = Math.min(480 / image.width, 334 / image.height)
      const w = fit * image.width,
        h = fit * image.height
      ctx.drawImage(image, (640 - w) / 2, (440 - h) / 2, w, h)
    }
    ctx.globalAlpha = 1
  }
}

export function showProcess(ctx, step) {
  if (step === 1) {
    ctx.fillStyle = '#0e121f'
    ctx.fillRect(0, 0, 640, 440)
    const lines = [
      [0, 123, 92, 61],
      [44, 98, 120],
      [44, 74, 48, 178],
      [88, 72, 109],
      [44, 120, 74],
      [0, 56],
    ]
    lines.forEach(([offset, ...parts], i) => {
      let x = 78 + offset
      parts.forEach((length, j) => {
        bar(ctx, x, 90 + i * 48, length, 22, [mint, '#d0afff', yellow][(i + j) % 3])
        x += length + 14
      })
    })
  } else {
    const sketch = step === 0
    const stroke = sketch ? '#b092fc' : '#ff7139'
    bar(ctx, 78, 69, 484, 299, stroke, 22)
    bar(ctx, 84, 75, 472, 287, sketch ? '#161323' : '#fdf2df', 17)
    bar(ctx, 84, 81, 472, 51, sketch ? '#403767' : '#ff7139', 10)
    for (let i = 0; i < 3; i++) bar(ctx, 109 + 28 * i, 99, 15, 15, cream, 8)
    for (let i = 0; i < 4; i++) bar(ctx, 109, 162 + i * 47, 98 - (i % 2) * 27, 13, stroke)
    for (let i = 0; i < 4; i++) {
      const x = 238 + (i % 2) * 146,
        y = 154 + Math.floor(i / 2) * 98
      bar(ctx, x, y, 130, 82, sketch ? stroke : '#2a224c')
      if (sketch) bar(ctx, x + 4, y + 4, 122, 74, '#171423')
      else text(ctx, '>_', 34, x + 42, y + 48, mint)
    }
  }
}
