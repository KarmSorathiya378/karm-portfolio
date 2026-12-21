import { projects } from './content.js'
import { mix, smooth } from './pose.js'

const yellow = '#ffb338'
const cream = '#fff8de'
const mint = '#8efacf'

export function showSmile(ctx, blink, x, y, tuning = 0) {
  ctx.save()
  ctx.translate(x * (1 - tuning), y * (1 - tuning))
  ctx.shadowColor = '#ffab43'
  ctx.shadowBlur = mix(13, 18, tuning)
  ctx.fillStyle = '#ffb03a'
  const lid = blink * (1 - smooth(tuning * 1.35))
  if (lid > 0) {
    ctx.beginPath()
    for (const center of [213, 427]) {
      const height = 114 * lid
      ctx.roundRect(center - 25, 167 - height / 2, 50, height, Math.min(20, height / 2))
    }
    ctx.fill()
  }
  const angle = 0.163 * Math.PI
  ctx.strokeStyle = '#ffb03a'
  ctx.lineCap = 'round'
  ctx.lineWidth = mix(22, 5, tuning)
  ctx.beginPath()
  for (let i = 0; i <= 30; i++) {
    const a = mix(Math.PI - angle, angle, i / 30)
    ctx.lineTo(
      mix(320 + 102 * Math.cos(a), 18 + 604 * i / 30, tuning),
      mix(210 + 102 * Math.sin(a), 261, tuning),
    )
  }
  ctx.stroke()
  ctx.restore()
}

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
      text(ctx, 'INSERT DISC', 37, 320, 337, yellow)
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
  const ready = play.stage >= 2
  const color = selected.color
  const glow = ctx.createRadialGradient(320, 124, 4, 320, 122, 346)
  glow.addColorStop(0, color + '4d')
  glow.addColorStop(1, '#080b17')
  ctx.shadowBlur = 0
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, 640, 440)
  ctx.fillStyle = '#ffffff21'
  for (let i = 44; i < 610; i += 17) for (let j = 44; j < 390; j += 17) ctx.fillRect(i, j, 2, 2)
  ctx.save()
  ctx.translate(320, 117)
  ctx.rotate(ready ? 0 : t * 4)
  ctx.drawImage(play.canvas, -64, -64, 128, 128)
  ctx.lineWidth = 4
  ctx.strokeStyle = color
  ctx.beginPath()
  ctx.arc(0, 0, 78, -1.57, ready ? 4.71 : 1.74)
  ctx.stroke()
  ctx.restore()
  ctx.font = 'bold 65px "DM Sans",sans-serif'
  ctx.textAlign = 'center'
  ctx.fillStyle = cream
  ctx.fillText(selected.title, 320, 266, 520)
  if (ready) {
    text(ctx, 'DISC 0' + (index + 1) + '   /   READY', 33, 320, 350, mint)
  } else {
    const pct = play.feed < 1 ? 0.18 * play.flight + 0.12 * play.feed : 0.3 + 0.7 * play.read
    bar(ctx, 100, 308, 440, 12, '#ffffff42')
    bar(ctx, 100, 308, Math.max(8, pct * 440), 12, color)
    text(
      ctx,
      (play.feed < 1 ? 'INSERTING' : 'READING') + '  /  ' + Math.floor(pct * 100) + '%',
      29,
      320,
      375,
      mint,
    )
  }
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
