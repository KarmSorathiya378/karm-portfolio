import { clamp, mix, smooth } from './pose.js'

const specimens = [
  { word: 'Form', weight: 770, tracking: -13, width: 1 },
  { word: 'Play', weight: 900, tracking: -22, width: 1.15 },
  { word: 'Shape', weight: 410, tracking: 3, width: 0.9 },
  { word: 'Type', weight: 655, tracking: -7, width: 0.91 },
]
const canvasFont = '"DM Sans", system-ui, sans-serif'

function drawWord(ctx, word, weight, tracking, width, offset, opacity) {
  ctx.save()
  ctx.globalAlpha = opacity
  ctx.translate(46, 316 + offset)
  ctx.scale(width, 1)
  ctx.font = Math.round(weight) + ' 213px ' + canvasFont
  let x = 0
  for (const ch of word) {
    ctx.fillText(ch, x, 0)
    x += ctx.measureText(ch).width + tracking
  }
  ctx.restore()
}

export function createTypeDisplay(surface, reduced) {
  const { ink, map, canvas } = surface
  const { width: w, height: h } = canvas
  let look = 0
  let prior = specimens[0]
  let selected = specimens[0]
  let sample = specimens[0]
  let swap = null
  let layers = [{ word: selected.word, offset: 0, opacity: 1 }]

  function paint(palette, now) {
    const amount = swap ? (reduced.matches ? 1 : smooth((now - swap.time) / 1140)) : 1
    sample = {
      weight: mix(prior.weight, selected.weight, amount),
      tracking: mix(prior.tracking, selected.tracking, amount),
      width: mix(prior.width, selected.width, amount),
    }
    if (amount === 1) swap = null
    const { screen: main, light: foreground, indicator: secondary } = palette
    ink.fillStyle = main
    ink.fillRect(0, 0, w, h)
    ink.fillStyle = '#ffffff0d'
    ink.fillRect(0, 0, w, 49)
    ink.strokeStyle = '#ccd8cf34'
    ink.beginPath()
    ink.moveTo(0, 49.5)
    ink.lineTo(w, 49.5)
    ink.stroke()
    ink.fillStyle = foreground
    ink.font = '600 17px monospace'
    ink.fillText('KARM / TYPOGRAPHY', 28, 30)
    ink.fillStyle = secondary
    ink.fillText('VARIABLE TYPE', w - 164, 30)

    ink.strokeStyle = '#cfdfd521'
    ink.lineWidth = 1
    ink.beginPath()
    for (let j = 0; j < 9; j++) {
      const x = 33 + j * 137
      ink.moveTo(x, 71)
      ink.lineTo(x, h - 76)
    }
    for (const y of [104, 178, 254, 341]) {
      ink.moveTo(33, y)
      ink.lineTo(w - 30, y)
    }
    ink.stroke()
    ink.fillStyle = secondary
    ink.font = '15px monospace'
    ink.fillText('SPECIMEN ' + String(look + 1).padStart(2, '0'), 34, 86)

    ink.save()
    ink.beginPath()
    ink.rect(33, 94, 691, 257)
    ink.clip()
    ink.fillStyle = foreground
    layers = swap
      ? [
          ...swap.from.map(({ word, offset, opacity }) => ({
            word,
            offset: offset - 42 * amount,
            opacity: opacity * (1 - amount),
          })),
          { word: selected.word, offset: 38 * (1 - amount), opacity: amount },
        ]
      : [{ word: selected.word, offset: 0, opacity: 1 }]
    for (const { word, offset, opacity } of layers)
      drawWord(ink, word, sample.weight, sample.tracking, sample.width, offset, opacity)
    ink.restore()

    const axes = [
      ['Weight', (sample.weight - 100) / 900, Math.round(sample.weight)],
      ['Tracking', (sample.tracking + 24) / 32, Math.round(sample.tracking)],
      ['Width', (sample.width - 0.77) / 0.43, Math.round(sample.width * 100) + '%'],
    ]
    ink.fillStyle = palette.warm
    ink.fillRect(728, 105, 3, 236)
    for (const [i, [label, value, number]] of axes.entries()) {
      const y = 165 + 52 * i
      ink.fillStyle = secondary
      ink.font = '500 19px ' + canvasFont
      ink.fillText(label, 751, y)
      ink.fillStyle = '#ffffff3c'
      ink.fillRect(859, y - 5, 146, 1)
      ink.fillStyle = palette.warm
      ink.beginPath()
      ink.arc(859 + clamp(value) * 146, y - 5, 4.2, 0, Math.PI * 2)
      ink.fill()
      ink.fillStyle = foreground
      ink.font = '15px monospace'
      ink.fillText(String(number), 1029, y)
    }
    ink.fillStyle = '#f0e2cc65'
    ink.fillRect(33, h - 67, w - 63, 1)
    ink.fillStyle = foreground
    ink.font = '16px monospace'
    ink.fillText('INTERFACE DESIGN / TYPE STUDIES', 33, h - 25)
    for (const [i, c] of [palette.warm, palette.cool, palette.paper, palette.light].entries()) {
      ink.fillStyle = c
      ink.fillRect(w - 171 + i * 35, h - 44, 23, 21)
    }
    map.needsUpdate = true
    return !!swap
  }

  function advance(now) {
    // Hold the currently displayed axes so a second press can interrupt the move.
    prior = { ...sample }
    const from = layers.filter(layer => layer.opacity > 0.01)
    look = (look + 1) % specimens.length
    selected = specimens[look]
    swap = { from, time: now }
    return selected.word
  }

  return { paint, advance }
}
