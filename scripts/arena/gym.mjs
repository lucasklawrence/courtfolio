import { sheet, sunset } from './pixels.mjs'

async function wall(width) {
  const s = sheet(width, 64)
  const { rect, line, dot, box, save, random } = s
  const night = '161227',
    wood = '553043'
  rect(0, 0, width, 64, night)
  // Top-lit brickwork behind the rafters.
  for (let y = 4; y < 51; y += 5) {
    for (let x = -(y % 2) * 7; x < width; x += 14) {
      rect(x, y, 13, 4, ['41283e', '452d44', '4c2f46', '533248'][random(4)])
      rect(x, y, 13, 1, '65394d')
    }
  }
  const panels = width > 350 ? 4 : 2
  const pane = Math.floor(width / (panels + 1))
  for (let j = 0; j < panels; j++) {
    const x = Math.round(width / 2 + pane * (j - (panels - 1) / 2) - pane * 0.43)
    const w = Math.round(pane * 0.86)
    box(x - 3, 8, w + 6, 37, '745067')
    sunset(s, x, 10, w, 31, panels === 2 ? j : [2, 0, 1, 3][j])
    for (let q = 0; q <= 4; q++) {
      const px = x + Math.round((q * w) / 4) - 1
      rect(px, 9, 2, 34, '221728')
      rect(px + 2, 10, 1, 31, '8f5158')
    }
    rect(x - 1, 17, w + 1, 2, '362138')
    rect(x - 1, 18, w + 1, 1, night)
    rect(x - 3, 41, w + 6, 3, '25192b')
    rect(x - 3, 41, w + 6, 1, 'be6759')
  }
  // Protective pads, painted stripe and maple skirting.
  rect(0, 44, width, 20, '171524')
  for (let x = 0; x < width; x += 16) {
    rect(x + 1, 45, 15, 15, '323553')
    rect(x + 1, 45, 1, 14, '515372')
    rect(x + 1, 45, 15, 1, '6f6683')
    rect(x + 2, 47, 14, 2, 'c6543f')
    rect(x + 2, 49, 14, 1, 'ffb856')
    rect(x + 2, 58, 14, 2, '27223e')
    dot(x + 3, 56, '71618a')
  }
  rect(0, 61, width, 2, '8b4140')
  rect(0, 62, width, 1, 'b56043')
  for (let i = 0; i < width; i += 32) {
    rect(i, 2, 32, 4, wood)
    line(i, 1, i + 10, 10, night, 2)
    line(i + 10, 10, i + 22, 0, night, 2)
    line(i + 19, 0, i + 31, 10, night, 2)
  }
  rect(0, 0, width, 3, night)
  rect(0, 7, width, 2, night)
  rect(0, 9, width, 1, '96505a')
  for (let i = 0; i <= 2; i++) {
    const x = Math.round((i * width) / 2)
    box(x - 5, 5, 10, 57, '38324b')
    rect(x - 3, 6, 2, 54, '695274')
    rect(x + 2, 5, 1, 54, '915262')
    rect(x - 5, 42, 10, 2, '181426')
    rect(x - 5, 43, 10, 1, '944755')
  }
  for (const fraction of [0.08, 0.327, 0.673, 0.92]) {
    const x = Math.round(width * fraction)
    rect(x - 7, 2, 1, 7, night)
    rect(x + 7, 2, 1, 7, night)
    box(x - 12, 7, 25, 5, 'bd5744')
    rect(x - 10, 9, 21, 2, 'ffe083')
    rect(x - 9, 9, 19, 1, 'fff6c1')
  }
  await save(width > 350 ? 'wall' : 'wall-compact')
}

async function court() {
  const { rect, dot, random, save, oval } = sheet(480, 224)
  // Plank seams and three separate pools of window light.
  const shades = [
    ['7c3830', '8a3f33', '914131', '9f4834'],
    ['a94d32', 'b75734', 'be6038', 'c5693e'],
    ['c46638', 'cc703b', 'd3773c', 'e28748'],
    ['d77d40', 'e08a47', 'e9924b', 'eb9754'],
  ]
  for (let y = 0; y < 224; y += 7) {
    for (let x = -random(74); x < 480;) {
      const w = 36 + random(52)
      const grade = random(4)
      for (let u = x; u < x + w; u++) {
        const edge = Math.min(1, Math.min(u, 480 - u) / 70)
        const shade = Math.min(1, Math.min(y / 38, (230 - y) / 38))
        const beam = (u + y * 0.47 + 5) % 120
        const light = beam > 96 || beam < 10 ? 0.3 : 0
        const tone = Math.max(
          0,
          Math.min(
            3,
            Math.round(0.42 + edge + 0.98 * shade + light - (0.5 * Math.abs(u - 240)) / 240)
          )
        )
        rect(u, y, 1, 7, shades[tone][grade])
        if (beam > 10 && beam < 92 && y < 70) rect(u, y, 1, 7, shades[tone][Math.min(3, grade + 1)])
        if (random(20) < 8) dot(u, y, shades[Math.max(0, tone - 1)][Math.min(3, grade + 1)])
      }
      rect(x, y, 1, 7, 'a74f33')
      rect(x + random(10) + 1, y + 2, random(w / 3) + 4, 1, shades[2][Math.min(3, grade + 1)])
      rect(x + random(9) + 12, y + 5, random(10) + 1, 1, 'bf6135')
      x += w
    }
  }
  const sideline = 'ffe3a9',
    key = '9f4630',
    dark = '22203c'
  for (const y of [0, 216]) {
    rect(0, y, 480, 8, dark)
    rect(0, y + 2, 480, 2, 'db582f')
    rect(0, y + 5, 480, 1, 'ffb743')
  }
  rect(239, 8, 2, 208, sideline)
  rect(10, 15, 460, 2, sideline)
  rect(10, 207, 460, 2, sideline)
  for (const dir of [1, -1]) {
    function bar(x, y, w, h, c) {
      rect(dir === 1 ? x : 480 - x - w, y, w, h, c)
    }
    function curve(cx, cy, rx, ry, start, end, dashed = false) {
      for (let deg = start; deg <= end; deg += 0.3) {
        if (dashed && Math.floor(deg / 14) % 2) continue
        const rad = (deg * Math.PI) / 180
        bar(
          cx + Math.round(Math.cos(rad) * rx) - 1,
          cy + Math.round(Math.sin(rad) * ry) - 1,
          2,
          2,
          sideline
        )
      }
    }
    bar(0, 8, 8, 208, dark)
    bar(3, 8, 2, 208, 'db582f')
    bar(10, 15, 2, 194, sideline)
    bar(12, 78, 90, 68, key)
    for (let i = 0; i < 68; i += 7) bar(12, 78 + i, 90, 1, '8f3b31')
    bar(12, 77, 91, 2, sideline)
    bar(12, 145, 91, 2, sideline)
    bar(101, 78, 2, 68, sideline)
    for (const u of [33, 48, 63, 78, 92]) {
      bar(u, 74, 2, 4, sideline)
      bar(u, 146, 2, 4, sideline)
    }
    bar(11, 27, 25, 2, sideline)
    bar(11, 195, 25, 2, sideline)
    curve(36, 112, 112, 84, -90, 90)
    curve(102, 112, 32, 34, -90, 90)
    curve(102, 112, 32, 34, 90, 270, true)
    curve(32, 112, 16, 17, -90, 90)
    curve(240, 112, 39, 39, -90, 90)
    // Lateral supports, glass backboards, nets and double rims.
    for (let i = 0; i < 11; i++) {
      bar(1 + i, 104 + i * 0.45, 12, 16, '713137')
    }
    bar(0, 107, 16, 9, '241930')
    bar(0, 108, 16, 4, '695a75')
    bar(13, 91, 8, 42, '171328')
    bar(14, 93, 6, 38, '756480')
    bar(15, 93, 3, 37, 'ffdc9b')
    bar(16, 96, 3, 32, 'fff3cc')
    bar(19, 109, 5, 6, dark)
    for (let row = -6; row <= 6; row++) {
      const rx = Math.round(Math.sqrt(36 - row * row))
      bar(27 - rx, 112 + row, rx * 2 + 1, 1, 'ffb15b')
      if (Math.abs(row) < 5) {
        bar(28 - rx, 112 + row, rx * 2 - 2, 1, '642835')
        for (let dx = -rx + 1; dx < rx; dx++)
          if ((row + dx) % 4 === 0 || (row - dx) % 4 === 0) bar(27 + dx, 112 + row, 1, 1, 'ffe1b6')
      }
    }
    bar(25, 105, 5, 1, '421a27')
    bar(25, 119, 5, 1, '421a27')
  }
  oval(240, 112, 3, 3, sideline)
  await save('floor')
}

await Promise.all([wall(512), wall(256), court()])
