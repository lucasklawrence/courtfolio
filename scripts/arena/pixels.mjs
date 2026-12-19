import sharp from 'sharp'

// One grid cell is one source pixel. All strokes are aliased by design.
const colors = new Map()

/** Create a transparent drawing surface with a reproducible grain pattern. */
export function sheet(width, height) {
  const data = Buffer.alloc(width * height * 4)
  let seed = 77
  function random(limit) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return Math.floor((seed / 4294967296) * limit)
  }
  function rect(x, y, w, h, color) {
    if (!colors.has(color))
      colors.set(color, Buffer.from(color.length === 6 ? color + 'ff' : color, 'hex'))
    const ink = colors.get(color)
    const l = Math.max(0, Math.round(x)),
      r = Math.min(width, Math.round(x + w))
    if (r <= l) return
    for (let row = Math.max(0, Math.round(y)); row < Math.min(height, Math.round(y + h)); row++) {
      data.fill(ink, (row * width + l) * 4, (row * width + r) * 4)
    }
  }
  function dot(x, y, color) {
    rect(x, y, 1, 1, color)
  }
  function box(x, y, w, h, fill, outline = '160f24') {
    rect(x, y, w, h, outline)
    rect(x + 1, y + 1, w - 2, h - 2, fill)
  }
  function line(x, y, u, v, color, size = 1) {
    const n = Math.max(Math.abs(u - x), Math.abs(v - y), 1)
    for (let i = 0; i <= n; i++)
      rect(x + ((u - x) * i) / n, y + ((v - y) * i) / n, size, size, color)
  }
  function oval(x, y, rx, ry, color) {
    for (let j = -ry; j <= ry; j++) {
      const span = Math.round(rx * Math.sqrt(1 - (j * j) / (ry * ry)))
      rect(x - span, y + j, span * 2 + 1, 1, color)
    }
  }
  function save(name) {
    return sharp(data, { raw: { width, height, channels: 4 } })
      .png({ palette: true, colours: 256, dither: 0 })
      .toFile('public/sprites/arena/' + name + '.png')
  }
  return { width, height, random, dot, box, rect, line, oval, save }
}

/** A shared skyline at dusk. The gym and office overlook the same city. */
export function sunset(s, x, y, w, h, view = 0) {
  const { rect, oval, line, dot, random } = s
  const colors = [
    '564279',
    '694a89',
    '835193',
    'a0548c',
    'bd5884',
    'df6479',
    'f17a65',
    'fb9757',
    'ffaf64',
    'ffce76',
    'ffdb88',
  ]
  const scale = h / 45
  for (let i = 0; i < h; i++) rect(x, y + i, w, 1, colors[Math.min(10, Math.floor((i / h) * 15))])
  if (view === 0)
    oval(
      x + Math.round(w * 0.69),
      y + Math.round(h * 0.53),
      Math.round(h * 0.15),
      Math.round(h * 0.15),
      'fff2af'
    )
  for (let i = 0; i < Math.max(6, w / 18); i++) {
    const u = x + random(w - 12),
      v = y + 3 + random(Math.round(h * 0.4))
    const length = Math.min(x + w - u, 5 + random(28))
    rect(u, v, length, 1, 'ff9676')
    rect(u + 4, v - 1, Math.min(length - 4, 3 + random(8)), 1, 'ef7e89')
  }
  for (let j = 0; j < 2; j++) {
    const color = j ? '58365f' : '9d4e70'
    for (let i = 0; i < w; i++) {
      const rise = Math.round(
        h *
          (0.29 +
            0.07 * Math.sin(i * 0.064 + j * 31) +
            0.04 * Math.sin(i * 0.135) +
            0.03 * random(2) -
            j * 0.04)
      )
      rect(x + i, y + h - rise, 1, rise, color)
    }
  }
  for (let u = 0; u < w;) {
    const size = Math.min(w - u, Math.max(3, Math.round((4 + random(7)) * scale)))
    const rise = Math.max(2, Math.round((6 + random(11)) * scale))
    const v = y + h - rise
    const c = ['322443', '402a4e', '312743', '27213e'][random(4)]
    rect(x + u, v, size, rise, c)
    rect(x + u, v, 1, rise, '744066')
    if (size > 4 && random(3) === 0) rect(x + u + 2, v - 2, size - 3, 2, c)
    for (let row = v + 2; row < y + h - 1; row += 3) {
      for (let m = 2; m < size - 1; m += 3)
        if (random(4) === 0) dot(x + u + m, row, random(2) ? 'f9995a' : 'ffd188')
    }
    u += size
  }
  // The tiered crown, antenna and little lit windows give the downtown towers scale.
  const tower = x + Math.round(w * (view % 2 ? 0.63 : 0.41)),
    base = y + h
  if (view < 2)
    for (const [dx, rise, width] of [
      [-10, 22, 6],
      [0, 27, 7],
      [8, 20, 5],
    ]) {
      const top = base - Math.round(rise * scale)
      rect(tower + dx, top, width, base - top, '31223f')
      rect(tower + dx + 1, top - 2, width - 2, 2, '40244b')
      rect(tower + dx + 3, top - 5, 1, 5, '40244b')
      rect(tower + dx + width - 1, top, 1, base - top, '794565')
      for (let m = top + 2; m < base - 1; m += 3)
        rect(tower + dx + 1, m, random(3) + 1, 1, random(3) ? '61405f' : 'ffc276')
    }
  const palm = (u, v, len) => {
    const c = '211932'
    line(u - 2, base - 1, u, v, c, 2)
    for (const dir of [-1, 1]) {
      for (const [dy, reach] of [
        [-4, 0.7],
        [0, 1],
        [4, 0.73],
      ]) {
        for (let i = 0; i < len * reach; i++) {
          const off = Math.round(
            (dy * i) / len - 2.3 * Math.sin((Math.PI * i) / (len * reach)) + 2 * (i / len) ** 2
          )
          rect(u + i * dir, v + off, 1, Math.round((1 - i / len) * 2) + 1, c)
          if (i % 3 === 1) rect(u + i * dir, v + off + 2, 1, 2, c)
        }
      }
    }
    rect(u - 1, v - 4, 2, 6, c)
  }
  if (view !== 1)
    palm(
      x + Math.round(w * 0.19),
      y + Math.round(h * 0.3),
      Math.min(Math.floor(w * 0.15), Math.round(h * 0.27))
    )
  if (view !== 2)
    palm(
      x + Math.round(w * 0.85),
      y + Math.round(h * 0.4),
      Math.min(Math.floor(w * 0.14), Math.round(h * 0.22))
    )
}
