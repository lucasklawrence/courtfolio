import { sheet, sunset } from './pixels.mjs'

const ink = '100d20',
  black = '0b0919',
  steel = '444066',
  light = '7f7092',
  navy = '231d3b',
  amber = 'ff9e46',
  rim = 'cc5e37',
  bright = 'fff6c5',
  yellow = 'ffda61'

// The gallery is above the seating bowl. The skyline is a single panorama
// behind all the window mullions, so there is only one sun in the room.
async function gallery(width) {
  const s = sheet(width, 208)
  const { rect, line, dot, box, random, save } = s
  rect(0, 0, width, 208, ink)
  for (let y = 0; y < 98; y += 6)
    for (let x = -((y / 6) % 2) * 10; x < width; x += 20) {
      rect(x, y, 19, 5, ['30243f', '3b2847', '312340', '352645'][random(4)])
      rect(x, y, 19, 1, '483453')
    }
  // Roof struts receding into the eaves.
  for (let x = -64; x < width + 64; x += 64) {
    for (const side of [-1, 1]) {
      line(x, 5, x + side * 33, 75, black, 5)
      line(x + 2, 4, x + side * 33 + 2, 74, '453453', 2)
    }
  }
  for (const y of [29, 32, 63, 72]) {
    rect(0, y, width, 3, ink)
    rect(0, y, width, 1, steel)
  }
  sunset(s, 0, 77, width, 77)
  for (let x = 0; x <= width; x += 16) {
    rect(x, 77, 1, 80, navy)
    if (x % 64 === 0) {
      rect(x - 3, 70, 6, 91, ink)
      rect(x - 1, 70, 3, 91, '513253')
      rect(x - 1, 76, 1, 81, 'b35752')
      for (const y of [84, 143]) {
        box(x - 4, y, 8, 8, steel)
        rect(x - 2, y + 2, 1, 2, light)
        rect(x + 1, y + 2, 1, 2, ink)
      }
    }
  }
  for (const y of [93, 116, 152]) {
    rect(0, y, width, 2, navy)
    rect(0, y + 2, width, 1, 'ae575c')
  }
  // Brick piers, overhead lamps and their housings.
  for (let x = 0; x < width; x += 64) {
    const u = x + 32
    line(u, 0, u, 43, black, 2)
    for (let i = 0; i < 7; i++) rect(u - 5 - i, 38 + i, 11 + i * 2, 1, i < 3 ? ink : '534264')
    box(u - 14, 44, 29, 6, amber)
    rect(u - 12, 45, 25, 3, bright)
    for (let i = 0; i < 18; i++)
      rect(u - 12 - i / 2, 50 + i, 25 + i, 1, i < 8 ? '694054' : i < 16 ? '57354b' : '453045')
    // Clip the pool of light to the lintel below each lamp.
    if (x % 128 === 0) {
      for (let y = 3; y < 35; y += 4) dot(x + 6 + random(16), y, light)
    }
  }
  rect(0, 68, width, 7, ink)
  rect(0, 68, width, 1, '985064')
  rect(0, 72, width, 2, '463153')
  rect(0, 74, width, 1, 'd4704c')
  // Descending rows of empty seats and aisle lights.
  rect(0, 155, width, 53, black)
  for (const [i, tone] of ['643552', '503053', '412c4f', '302542', '261f3c', '211a32'].entries()) {
    const y = 157 + i * 9
    rect(0, y, width, 1, i < 2 ? 'b65257' : steel)
    for (let x = (i % 2) * 4 - 4; x < width; x += 8) {
      if ((x + 8) % 64 < 8) {
        rect(x, y + 3, 8, 2, i < 3 ? '8b414c' : '4e3555')
        rect(x + 1, y + 4, 2, 1, amber)
      } else {
        rect(x + 1, y + 2, 6, 6, tone)
        rect(x + 2, y + 1, 4, 1, tone)
        rect(x + 1, y + 2, 6, 1, i < 2 ? 'b24b56' : '583453')
        rect(x, y + 6, 8, 2, ink)
      }
    }
  }
  // Restoration of the tall steel piers above the windows.
  for (let x = 0; x <= width; x += 64) {
    rect(x - 3, 28, 6, 41, ink)
    rect(x, 28, 2, 39, steel)
    line(x - 2, 64, x - 22, 38, navy, 2)
    line(x + 1, 64, x + 21, 38, navy, 2)
  }
  await save(width === 512 ? 'rafters' : 'rafters-compact')
}

async function truss() {
  const { rect, line, box, dot, save } = sheet(128, 20)
  for (let x = 0; x < 128; x += 16) {
    const y = x % 32 === 0 ? 3 : 15
    line(x, y, x + 16, 18 - y, black, 3)
    line(x, y, x + 16, 18 - y, steel)
    rect(x, 2, 3, 15, ink)
    rect(x, 2, 1, 15, '645678')
  }
  for (const y of [0, 14]) {
    rect(0, y, 128, 6, black)
    rect(0, y + 1, 128, 3, steel)
    rect(0, y + 1, 128, 1, '8a7295')
    for (let x = 0; x < 128; x += 16) {
      box(x, y, 6, 6, navy)
      dot(x + 2, y + 2, light)
      dot(x + 3, y + 3, black)
    }
  }
  for (const x of [10, 74]) {
    box(x, 15, 24, 5, rim)
    rect(x + 2, 16, 20, 2, bright)
  }
  await save('truss')
}

async function catwalk() {
  const { rect, line, box, dot, save } = sheet(128, 48)
  for (let x = 0; x < 128; x += 32) {
    rect(x, 3, 4, 30, ink)
    rect(x + 1, 3, 1, 29, '985667')
    rect(x + 1, 5, 1, 8, 'd2765c')
    box(x - 1, 24, 6, 7, steel)
    dot(x + 2, 26, light)
    line(x + 3, 47, x + 12, 38, steel, 2)
    line(x + 16, 38, x + 25, 47, steel, 2)
  }
  for (const y of [3, 17]) {
    rect(0, y, 128, 3, black)
    rect(0, y, 128, 1, y === 3 ? amber : '805472')
  }
  rect(0, 30, 128, 18, ink)
  rect(0, 30, 128, 1, 'aa6070')
  rect(0, 31, 128, 4, '704259')
  for (let x = 0; x < 128; x += 5) line(x + 1, 31, x - 2, 34, '341f3d')
  rect(0, 35, 128, 2, 'e68b48')
  rect(0, 37, 128, 1, black)
  for (let x = 0; x < 128; x += 32) {
    box(x, 38, 31, 7, '302a47')
    rect(x + 2, 39, 28, 1, steel)
    for (const dx of [3, 27]) dot(x + dx, 41, light)
  }
  rect(0, 45, 128, 1, steel)
  for (const x of [7, 71]) {
    for (let i = 0; i < 4; i++) line(x + i * 5, 43, x + 3 + i * 5, 39, 'e4943d', 2)
  }
  await save('catwalk')
}

async function pennants() {
  const { rect, box, line, dot, save } = sheet(64 * 5, 104)
  // Each cloth has a dark hem, two lines of braid and stepped woven folds.
  const palettes = [
    ['991f39', 'c8313d', '7c1c36', 'e94641'],
    ['273b76', '31579d', '20295c', '4275b4'],
    ['156061', '1b7d73', '104351', '28937d'],
    ['573482', '7b4d9d', '3c275b', '9867b0'],
    ['ffb530', 'ffcf4e', 'd77827', 'ffe570'],
  ]
  for (let i = 0; i < 5; i++) {
    const x = i * 64,
      [base, mid, dark, lit] = palettes[i]
    const trim = i === 4 ? '7a2c2d' : yellow
    const edge = i === 4 ? 'ad4223' : 'cc7629'
    for (const u of [10, 51]) {
      rect(x + u, 0, 4, 12, ink)
      rect(x + u + 1, 0, 1, 12, amber)
      for (const y of [2, 6]) rect(x + u, y, 4, 1, light)
      box(x + u - 2, 8, 7, 6, edge)
    }
    for (let u = 4; u < 60; u++) {
      const d = Math.min(u - 4, 59 - u)
      const h = 72 + Math.floor(d * 0.59)
      rect(x + u + 1, 14, 1, h + 2, '0d0b1ae0')
      rect(x + u, 13, 1, h, ink)
      if (d === 0) continue
      rect(x + u, 14, 1, h - 2, d <= 2 ? edge : d === 3 ? trim : d <= 5 ? dark : base)
      if (d > 5) {
        rect(x + u, 15, 1, h - 6, u > 12 && u < 49 ? mid : base)
        if ([10, 11, 50, 51].includes(u)) rect(x + u, 16, 1, h - 8, dark)
        if ([13, 47].includes(u)) rect(x + u, 16, 1, h - 9, lit)
      }
      rect(x + u, 13 + h - 4, 1, 2, trim)
      rect(x + u, 13 + h - 2, 1, 1, edge)
    }
    rect(x + 8, 14, 48, 2, dark)
    rect(x + 7, 17, 50, 1, trim)
    box(x + 1, 10, 62, 5, edge)
    rect(x + 3, 11, 58, 1, bright)
    for (const u of [1, 58]) {
      box(x + u, 9, 5, 7, amber)
      dot(x + u + 1, 10, bright)
    }
    for (const u of [10, 50]) {
      rect(x + u, 20, 3, 1, trim)
      rect(x + u + 1, 19, 1, 3, trim)
    }
    for (const y of [34, 60]) {
      rect(x + 13, y, 38, 1, dark)
      rect(x + 13, y + 1, 38, 1, lit)
    }
    for (const u of [19, 31, 43]) {
      const y = u === 31 ? 87 : 83
      line(x + u - 2, y, x + u + 2, y, trim)
      line(x + u, y - 2, x + u, y + 2, trim)
      dot(x + u, y, bright)
    }
  }
  await save('pennants')
}

await Promise.all([gallery(512), gallery(256), truss(), catwalk(), pennants()])
