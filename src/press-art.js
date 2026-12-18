const width = 720
const height = 920

function sheet() {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

function randomSequence(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

function stock() {
  const paper = sheet()
  const ctx = paper.getContext('2d')
  const light = ctx.createLinearGradient(0, 0, width, height)
  light.addColorStop(0, '#fff4dd')
  light.addColorStop(1, '#f3e7cb')
  ctx.fillStyle = light
  ctx.fillRect(0, 0, width, height)
  const rand = randomSequence(12)
  ctx.fillStyle = '#7c6540'
  ctx.globalAlpha = 0.095
  for (let i = 0; i < 22000; i++) {
    ctx.fillRect(rand() * width, rand() * height, 0.45 + rand() * 2.6, 0.38 + rand() * 0.75)
  }
  ctx.fillStyle = '#fffdfa'
  ctx.globalAlpha = 0.35
  for (let i = 0; i < 9200; i++) {
    ctx.fillRect(rand() * width, rand() * height, 1.2, 1.05)
  }
  return paper
}

function letterpress(ctx, text, x, y, size, lineWidth) {
  ctx.save()
  ctx.translate(x, y)
  ctx.font = `900 ${size}px "DM Sans", system-ui, sans-serif`
  ctx.scale(lineWidth / ctx.measureText(text).width, 1)
  ctx.fillText(text, 0, 0)
  ctx.restore()
}

function rule(ctx, x1, y1, x2, y2) {
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x2, y2)
  ctx.stroke()
}

function caption(ctx, text, x, y) {
  ctx.font = 'bold 17px "Courier New", monospace'
  ctx.fillText(text, x, y)
}

function imprint(ctx, captionText) {
  ctx.fillStyle = '#000'
  ctx.strokeStyle = '#000'
  ctx.lineWidth = 1.1
  rule(ctx, 51, 78, 669, 78)
  rule(ctx, 51, 839, 669, 839)
  caption(ctx, 'KARM SORATHIYA', 51, 59)
  ctx.textAlign = 'right'
  caption(ctx, 'TWO-INK STUDIO', 669, 59)
  ctx.textAlign = 'left'
  caption(ctx, captionText, 51, 871)
  ctx.textAlign = 'right'
  caption(ctx, 'KS', 669, 871)
  ctx.textAlign = 'left'
}

function typeImpression(ctx) {
  imprint(ctx, 'EXPRESSIVE TYPE / PRINT STUDY')
  letterpress(ctx, 'MAKE', 44, 313, 264, 630)
  letterpress(ctx, 'IT', 47, 537, 270, 231)
  letterpress(ctx, 'ODD.', 37, 790, 329, 641)
}

function rosette(ctx) {
  ctx.strokeStyle = '#000'
  ctx.lineWidth = 3.25
  for (let i = 0; i < 34; i++) {
    const angle = i * Math.PI / 34
    ctx.beginPath()
    ctx.ellipse(429, 471, 225 - 0.25 * i, 82 + i * 0.65, angle - 0.39, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.lineWidth = 1.4
  ctx.beginPath()
  ctx.arc(429, 471, 245, 0, Math.PI * 2)
  ctx.stroke()
  rule(ctx, 428, 207, 428, 230)
  rule(ctx, 428, 711, 428, 739)
  rule(ctx, 171, 471, 191, 471)
  rule(ctx, 671, 471, 691, 471)
}

function systemsImpression(ctx) {
  imprint(ctx, 'INTERACTION DESIGN / HARDWARE')
  letterpress(ctx, 'LOOK', 45, 290, 255, 620)
  letterpress(ctx, 'INSIDE.', 47, 476, 212, 621)
  ctx.strokeStyle = '#000'
  ctx.lineWidth = 3
  ctx.strokeRect(52, 522, 615, 267)
  for (let i = 0; i < 8; i++) {
    const y = 556 + i * 27
    const end = 148 + (i % 4) * 32
    ctx.beginPath()
    ctx.moveTo(77, y)
    ctx.lineTo(end, y)
    ctx.lineTo(end + 25, y + 24)
    ctx.lineTo(300, y + 24)
    ctx.stroke()
    ctx.fillRect(74, y - 3, 7, 7)
  }
  ctx.strokeRect(303, 573, 157, 157)
  ctx.strokeRect(319, 589, 125, 125)
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(481 + i * 25, 557, 12, 192)
  }
  caption(ctx, 'PCB', 358, 660)
}

function circuit(ctx) {
  ctx.strokeStyle = '#000'
  ctx.lineJoin = 'round'
  ctx.lineWidth = 6
  ctx.save()
  ctx.translate(373, 629)
  ctx.rotate(-0.31)
  for (let i = 0; i < 13; i++) {
    const size = 43 + 11.5 * i
    ctx.strokeRect(-size, -size, size * 2, size * 2)
  }
  ctx.restore()
  for (let i = 0; i < 5; i++) {
    const x = 168 + 99 * i
    ctx.beginPath()
    ctx.arc(x, 403 - i * 42, 8, 0, Math.PI * 2)
    ctx.fill()
    rule(ctx, x, 419 - i * 42, x, 520 - i * 22)
  }
}

function peopleImpression(ctx) {
  imprint(ctx, 'COMMUNITY / AN IDEA IN PROGRESS')
  letterpress(ctx, 'FIND', 44, 297, 248, 631)
  letterpress(ctx, 'YOUR', 47, 523, 263, 625)
  letterpress(ctx, 'PEOPLE.', 45, 785, 249, 635)
}

function pathsOfPeople(ctx) {
  ctx.strokeStyle = '#000'
  ctx.lineWidth = 3.1
  const points = [[167, 241], [502, 269], [316, 471], [553, 566], [180, 647], [408, 710]]
  const edges = [[0, 1], [0, 2], [0, 4], [1, 2], [1, 3], [2, 3], [2, 4], [2, 5], [3, 5], [4, 5]]
  for (const [start, end] of edges) {
    const [x1, y1] = points[start]
    const [x2, y2] = points[end]
    for (let i = 0; i < 5; i++) {
      ctx.beginPath()
      ctx.moveTo(x1, y1)
      ctx.quadraticCurveTo((x1 + x2) / 2 + i * 21 - 42, (y1 + y2) / 2 - 62, x2, y2)
      ctx.stroke()
    }
  }
  for (const [x, y] of points) {
    ctx.beginPath()
    ctx.arc(x, y, 28, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(x, y, 10, 0, Math.PI * 2)
    ctx.fill()
  }
}

const artwork = {
  type: [typeImpression, rosette],
  systems: [systemsImpression, circuit],
  people: [peopleImpression, pathsOfPeople],
}

function prepareInk(surface, artwork, color, seed) {
  const ctx = surface.getContext('2d')
  ctx.clearRect(0, 0, width, height)
  ctx.fillStyle = '#000'
  artwork(ctx)
  ctx.globalCompositeOperation = 'source-in'
  ctx.fillStyle = color
  ctx.fillRect(0, 0, width, height)
  ctx.globalCompositeOperation = 'destination-out'
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)'
  const rand = randomSequence(seed)
  for (let i = 0; i < 22000; i++) {
    ctx.fillRect(rand() * width, rand() * height, 0.4 + 1.4 * rand(), 0.6 + rand())
  }
  ctx.globalCompositeOperation = 'source-over'
}

export function createPrint(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false })
  if (!ctx) return null

  const paper = stock()
  const baseInk = sheet()
  const topInk = sheet()
  const previous = sheet()

  function prepare(id, inks) {
    const [base, top] = artwork[id]
    prepareInk(baseInk, base, inks[0], 20)
    prepareInk(topInk, top, inks[1], 667)
  }

  function retain() {
    previous.getContext('2d').drawImage(canvas, 0, 0)
  }

  function draw(position, opacity) {
    ctx.drawImage(paper, 0, 0)
    ctx.globalCompositeOperation = 'multiply'
    ctx.globalAlpha = 0.96
    ctx.drawImage(baseInk, 0, 0)
    ctx.save()
    ctx.translate(width / 2 + position, height / 2 + position * 0.31)
    ctx.rotate(position * 0.00082)
    ctx.globalAlpha = 0.89
    ctx.drawImage(topInk, -width / 2, -height / 2)
    ctx.restore()
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = opacity
    if (opacity > 0) ctx.drawImage(previous, 0, 0)
    ctx.globalAlpha = 1
  }

  return { prepare, draw, retain }
}
