// Four columns by three rows. Rebuild with node scripts/arena/medals.mjs.
import { sheet } from './pixels.mjs'

const { rect, oval, line, save } = sheet(36 * 4, 40 * 3)
const ink = '171128',
  light = 'fffeea',
  gold = 'ffcb50',
  shade = 'ae4f2b',
  cream = 'fff1a4'
const red = ['7a243f', 'db3842', 'ff8474'],
  blue = ['1e3474', '2978d4', '61d7ff'],
  green = ['12494f', '23937f', '65edc6'],
  purple = ['502563', 'a24b94', 'f391d9']

// Gold edging, a striped woven ribbon, then the recessed enamel face.
function medal(index, ribbon, draw) {
  const x = (index % 4) * 36 + 18,
    y = Math.floor(index / 4) * 40 + 24
  const [deep, mid, bright] = ribbon
  const locked = index === 11
  const rim = locked ? '8393af' : gold
  const shadow = locked ? '424c72' : shade
  const hi = locked ? 'cbd6e5' : cream
  for (const sign of [-1, 1]) {
    for (let j = 0; j < 14; j++) {
      const u = x + sign * (9 - Math.floor(j / 2))
      rect(u - 5, y - 23 + j, 11, 1, ink)
      if (j === 0) continue
      rect(u - 4, y - 23 + j, 9, 1, deep)
      rect(u - 4, y - 23 + j, 7, 1, mid)
      rect(u - 2, y - 23 + j, 2, 1, bright)
      rect(u + 2, y - 23 + j, 1, 1, hi)
    }
  }
  for (const [radius, dy, color] of [
    [15, 0, ink],
    [14, 0, shadow],
    [13, -1, rim],
    [12, -1, hi],
    [11, 0, shadow],
    [10, 0, ink],
    [9, 0, deep],
  ]) {
    oval(x, y + dy, radius, radius, color)
  }
  if (!locked) {
    rect(x - 11, y - 10, 7, 1, light)
    rect(x - 8, y - 13, 1, 7, light)
    rect(x + 8, y + 8, 4, 1, light)
    rect(x + 10, y + 6, 1, 5, light)
  }
  draw(x, y)
}

medal(0, red, (x, y) => {
  rect(x - 7, y - 3, 2, 6, light)
  rect(x - 8, y - 2, 1, 1, light)
  for (const i of [-4, 2]) {
    rect(x + i, y - 3, 5, 6, light)
    rect(x + i + 2, y - 2, 1, 4, red[0])
  }
  line(x - 5, y + 5, x + 6, y + 4, gold)
})
medal(1, green, (x, y) => {
  rect(x - 6, y - 5, 13, 12, light)
  rect(x - 6, y - 5, 13, 3, red[1])
  for (const i of [-4, 3]) rect(x + i, y - 7, 2, 3, cream)
  for (const i of [-4, 0, 4])
    for (const j of [-1, 3]) rect(x + i - 1, y + j, 2, 2, i === 4 ? red[1] : green[0])
})
medal(2, blue, (x, y) => {
  for (const [i, w] of [1, 1, 2, 2, 3, 8, 7, 6, 5, 4, 5, 5, 5, 3].entries()) {
    rect(x - w, y - 7 + i, w * 2 + 1, 1, gold)
    if (i < 10) rect(x - w, y - 7 + i, w + 1, 1, cream)
  }
  for (let i = 0; i < 3; i++) rect(x - 1 - i, y + 4 + i, i * 2 + 3, 1, blue[0])
})
medal(3, red, (x, y) => {
  for (const [j, w] of [1, 2, 2, 3, 3, 4, 5, 5, 6, 6, 6, 5, 5, 4, 3].entries()) {
    rect(x - w, y + j - 7, w * 2 + 1, 1, 'ff762a')
  }
  line(x - 5, y - 3, x - 4, y + 3, 'ff762a', 2)
  line(x + 5, y - 3, x + 3, y + 3, 'ff762a', 2)
  oval(x, y + 3, 4, 4, gold)
  line(x - 1, y - 3, x - 1, y + 4, gold, 3)
  oval(x, y + 5, 2, 2, cream)
})
medal(4, purple, (x, y) => {
  for (const i of [-6, 0, 6]) {
    const tip = i === 0 ? y - 7 : y - 4
    line(x + i - 1, tip, x + Math.round(i * 0.6) - 1, y + 1, gold, 3)
    rect(x + i - 1, tip, 2, 2, light)
  }
  rect(x - 5, y, 11, 4, gold)
  rect(x - 5, y + 5, 11, 1, cream)
  rect(x - 1, y + 1, 3, 2, red[1])
})
medal(5, blue, (x, y) => {
  rect(x - 8, y - 1, 17, 3, gold)
  rect(x - 8, y - 1, 17, 1, light)
  for (const sign of [-1, 1]) {
    for (const [i, h] of [
      [4, 6],
      [7, 4],
    ]) {
      rect(x + sign * i - 1, y - h, 3, h * 2, gold)
      rect(x + sign * i - 1, y - h, 2, 3, cream)
    }
  }
})
medal(6, red, (x, y) => {
  for (let i = 0; i < 8; i++) {
    rect(x - 1 - Math.floor(i * 0.6), y - 7 + i, 6, 1, cream)
    rect(x + Math.floor(-i * 0.6), y + i, 6 - Math.floor(i * 0.6), 1, gold)
  }
})
medal(7, purple, (x, y) => {
  for (const d of [-1, 1]) {
    oval(x + d * 5, y - 3, 3, 3, gold)
    oval(x + d * 5, y - 3, 1, 1, purple[0])
  }
  rect(x - 1, y, 3, 6, gold)
  rect(x - 4, y + 5, 9, 2, cream)
  oval(x, y - 3, 4, 5, gold)
  rect(x - 5, y - 7, 11, 2, cream)
  rect(x - 3, y - 5, 2, 4, light)
})
medal(8, blue, (x, y) => {
  for (let i = 0; i < 14; i++) {
    const w = i < 5 ? 4 + i : 13 - i
    rect(x - w, y - 6 + i, w * 2 + 1, 1, blue[2])
    rect(x - Math.round(w / 2), y - 6 + i, Math.round(w / 2) + 1, 1, light)
    rect(x + 1, y - 6 + i, Math.floor(w / 2), 1, blue[1])
  }
  rect(x - 7, y - 2, 15, 1, light)
})
medal(9, green, (x, y) => {
  for (const r of [7, 5, 3, 1]) oval(x, y, r, r, r === 7 || r === 3 ? red[1] : light)
  line(x, y - 1, x + 6, y - 7, gold, 2)
  rect(x + 5, y - 7, 3, 3, cream)
})
medal(10, green, (x, y) => {
  for (const d of [-1, 1]) {
    const u = x + d * 5
    line(u - 3, y + 2, u, y - 3, cream)
    line(u + 3, y + 2, u, y - 3, cream)
    rect(u - 3, y + 2, 7, 2, gold)
    rect(u - 2, y + 4, 5, 1, gold)
  }
  rect(x - 1, y - 7, 3, 13, gold)
  rect(x - 6, y - 5, 13, 2, cream)
  rect(x - 4, y + 5, 9, 2, cream)
})
medal(11, ['303651', '535e86', '8193ae'], (x, y) => {
  rect(x - 4, y - 6, 9, 6, 'cbd6e5')
  rect(x - 2, y - 4, 5, 4, '303651')
  rect(x - 6, y - 1, 13, 8, '8393af')
  rect(x - 6, y - 1, 13, 2, 'cbd6e5')
  rect(x - 1, y + 1, 3, 3, ink)
  rect(x, y + 4, 1, 2, ink)
})
await save('medals')
