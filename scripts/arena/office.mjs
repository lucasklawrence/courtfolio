import { sheet, sunset } from './pixels.mjs'

const ink = '191329',
  night = '2b1b35',
  purple = '473058',
  cream = 'fff0b8',
  gold = 'ffcd58',
  light = 'ff9950',
  copper = 'c45938',
  oak = '8c3c34',
  cherry = '5b2932',
  wood = '392035',
  jade = '206365',
  teal = '40a082',
  mint = '80d4a2',
  deep = '173b4a'

// A repeating strip lets the room grow with text size.
{
  const { rect, random, save } = sheet(80, 96)
  rect(0, 0, 80, 96, '703443')
  for (let x = 0; x < 80; x += 16) {
    rect(x, 0, 1, 96, '512b40')
    rect(x + 1, 0, 1, 96, '9c4d44')
    for (let k = 0; k < 14; k++)
      rect(x + 2 + random(14), random(96), 1, 2 + random(11), k % 3 ? '753644' : '683143')
  }
  await save('paneling')
}

// A cutout of the gym's west windows with half-lowered blinds.
{
  const w = sheet(100, 84)
  const { rect, box, line, save } = w
  box(3, 4, 96, 77, wood)
  box(1, 1, 96, 78, copper)
  rect(2, 2, 94, 2, light)
  box(4, 4, 90, 70, night)
  sunset(w, 7, 8, 84, 63)
  for (const x of [30, 63]) {
    rect(x, 5, 3, 68, night)
    rect(x, 5, 1, 68, oak)
  }
  for (const y of [8, 13, 18]) {
    rect(3, y, 92, 3, wood)
    rect(3, y, 92, 1, 'c16b4b')
  }
  rect(85, 6, 1, 29, cream)
  rect(84, 34, 3, 4, night)
  rect(84, 35, 2, 2, gold)
  box(0, 73, 100, 6, oak)
  rect(1, 74, 98, 2, light)
  line(7, 76, 83, 76, copper)
  await save('window')
}

// The framed gold Lawrence jersey from the original Front Office.
{
  const { box, rect, line, save } = sheet(66, 84)
  box(4, 4, 62, 80, wood)
  box(0, 0, 63, 81, copper)
  rect(1, 1, 61, 2, light)
  rect(1, 3, 1, 76, light)
  box(3, 3, 57, 75, night)
  box(5, 5, 53, 71, purple, 'cf7943')
  rect(7, 7, 49, 67, night)
  const yellow = 'ffb521'
  for (let y = 0; y < 48; y++) {
    const edge = y < 6 ? 15 : y < 9 ? 14 : y < 11 ? 13 : y < 12 ? 12 : 11
    const neck = y < 2 ? 8 : y < 4 ? 6 : y < 5 ? 4 : 0
    for (let x = edge; x < 63 - edge; x++) {
      if (Math.abs(x - 31) < neck) continue
      const dist = Math.min(x - edge, 62 - edge - x)
      const trim =
        dist < 2 || y < 2 || y > 45 || (y < 7 && Math.abs(x - 31) < Math.max(6, neck + 2))
      rect(x, 14 + y, 1, 1, trim ? '663563' : dist < 4 || y > 42 ? 'e27521' : yellow)
    }
  }
  rect(15, 27, 2, 26, gold)
  rect(46, 28, 2, 27, 'e58024')
  const glyphs = {
    L: [4, 4, 4, 4, 7],
    A: [2, 5, 7, 5, 5],
    W: [17, 17, 21, 21, 10],
    R: [6, 5, 6, 5, 5],
    E: [7, 4, 6, 4, 7],
    N: [5, 7, 7, 5, 5],
    C: [7, 4, 4, 4, 7],
    3: [7, 1, 7, 1, 7],
    1: [2, 6, 2, 2, 7],
  }
  function title(word, x, y, scale, color) {
    for (const c of word) {
      const width = c === 'W' ? 5 : 3
      glyphs[c].forEach((row, i) => {
        for (let k = 0; k < width; k++)
          if (row & (1 << (width - 1 - k))) rect(x + k * scale, y + i * scale, scale, scale, color)
      })
      x += (width + 1) * scale
    }
  }
  title('LAWRENCE', 15, 26, 1, night)
  title('31', 22, 35, 3, cream)
  title('31', 21, 34, 3, '512659')
  box(20, 66, 23, 5, gold)
  line(24, 68, 38, 68, copper)
  await save('jersey')
}

// One 384 × 100 stage. Seat seams and the desk edge are Zoë's paw anchors.
{
  const { rect, line, oval, box, dot, random, save } = sheet(384, 100)
  // Wainscoting, picture rail and baseboard.
  rect(0, 16, 384, 42, wood)
  for (let x = 0; x < 384; x += 24) {
    box(x, 18, 24, 38, cherry, night)
    box(x + 3, 22, 18, 30, wood, oak)
    rect(x + 5, 24, 15, 27, '54283a')
  }
  for (const y of [13, 54]) {
    rect(0, y, 384, 6, ink)
    rect(0, y + 1, 384, 3, oak)
    rect(0, y + 1, 384, 1, copper)
  }
  for (let y = 60; y < 100; y += 8) {
    rect(0, y, 384, 8, '683444')
    rect(0, y, 384, 1, wood)
    rect(0, y + 1, 384, 1, '915043')
    for (let x = random(62); x < 384; x += 62) rect(x, y + 1, 1, 7, wood)
    for (let i = 0; i < 38; i++)
      rect(random(384), y + 2 + random(5), random(14), 1, i % 3 ? '763943' : '572b3a')
  }
  // Rug with a stitched border.
  box(78, 69, 228, 30, '49233e')
  box(81, 71, 222, 26, '983238', 'dd703c')
  box(84, 73, 216, 22, '742b3d', 'e59c49')
  for (let x = 86; x < 300; x += 4) rect(x, 96, 2, 1, 'ef944a')
  for (const x of [15, 331]) oval(x + 15, 76, 24, 5, wood)
  // A snake plant in a terracotta pot.
  for (const [x, y] of [
    [1, 21],
    [16, 3],
    [29, 14],
    [33, 26],
    [10, 18],
    [24, 7],
    [16, 26],
  ]) {
    line(17, 51, x, y, ink, 3)
    line(17, 50, x + 1, y + 2, jade, 2)
    line(18, 48, x + 2, y + 3, teal)
    line(18, 44, x + 2, y + 4, mint)
  }
  box(7, 49, 25, 23, oak)
  rect(10, 51, 17, 18, copper)
  rect(10, 52, 3, 14, light)
  box(5, 46, 29, 6, copper)
  rect(6, 47, 27, 1, light)
  // League trophy and a shelf of game tapes.
  box(342, 35, 43, 41, cherry)
  for (let y = 40; y < 70; y += 15) {
    rect(345, y, 39, 13, ink)
    for (let x = 346; x < 382; x += 5) {
      const h = 7 + random(6)
      rect(x, y + 13 - h, 4, h, [oak, purple, deep, '48668b', 'bc6741'][random(5)])
      rect(x + 1, y + 15 - h, 2, 2, cream)
    }
  }
  box(340, 34, 44, 4, oak)
  rect(341, 35, 43, 1, light)
  for (const x of [349, 361]) box(x, 12, 9, 9, cherry, gold)
  box(353, 10, 13, 12, 'df7023')
  rect(354, 11, 10, 8, gold)
  rect(356, 11, 2, 6, cream)
  rect(352, 9, 15, 2, light)
  rect(356, 20, 7, 3, gold)
  rect(358, 23, 3, 5, light)
  rect(355, 26, 9, 2, gold)
  box(351, 28, 17, 6, night)
  rect(355, 30, 9, 2, light)
  // A pair of worn, stitched vinyl visitors' chairs.
  for (const x of [62, 322]) {
    oval(x, 90, 34, 5, wood)
    for (const dx of [-24, 20]) {
      box(x + dx, 59, 5, 32, ink)
      rect(x + dx + 1, 68, 1, 21, '79829b')
      box(x + dx - 1, 89, 7, 3, night)
    }
    box(x - 25, 18, 50, 38, deep)
    box(x - 23, 16, 46, 38, jade)
    rect(x - 21, 17, 42, 2, teal)
    for (const dx of [-18, -11, 10, 17]) rect(x + dx, 22, 1, 26, deep)
    for (const dx of [-14, 13]) rect(x + dx, 23, 1, 22, '337f72')
    for (const dx of [-25, 23]) box(x + dx, 51, 4, 13, deep)
    box(x - 29, 58, 58, 14, deep)
    rect(x - 27, 59, 54, 7, jade)
    rect(x - 27, 60, 54, 2, teal)
    rect(x - 27, 66, 54, 1, mint)
    for (const dx of [-31, 25]) {
      box(x + dx, 51, 6, 17, night)
      box(x + dx - 2, 50, 10, 5, oak)
      rect(x + dx - 1, 51, 8, 1, light)
    }
  }
  // A padded swivel chair peeks over the desk.
  box(164, 8, 56, 42, ink)
  box(167, 5, 50, 40, deep)
  rect(169, 7, 46, 30, jade)
  rect(169, 8, 46, 2, teal)
  for (const x of [174, 184, 199, 209]) rect(x, 12, 1, 22, deep)
  // Maple desk, drawer pulls, edge highlights, desk blotter.
  oval(192, 89, 105, 6, wood)
  box(97, 44, 190, 47, wood)
  box(100, 48, 184, 38, oak)
  box(136, 50, 112, 33, cherry)
  box(140, 53, 104, 27, '7d3435', copper)
  for (const x of [102, 251]) {
    for (const y of [49, 61, 73]) {
      box(x, y, 31, 12, cherry)
      rect(x + 1, y + 1, 29, 8, oak)
      rect(x + 1, y + 1, 29, 1, copper)
      box(x + 10, y + 3, 11, 4, 'e49242')
    }
  }
  box(90, 34, 204, 14, oak)
  rect(91, 35, 202, 7, 'e48a48')
  for (let i = 0; i < 50; i++) rect(92 + random(190), 36 + random(5), 3 + random(10), 1, 'd57542')
  rect(91, 42, 202, 1, gold)
  rect(91, 44, 202, 1, copper)
  box(152, 36, 80, 6, jade)
  rect(154, 37, 76, 1, teal)
  // Brass banker's lamp and a stack of folders.
  box(105, 36, 23, 4, gold)
  rect(109, 34, 15, 2, oak)
  rect(114, 16, 5, 18, ink)
  rect(115, 17, 3, 17, light)
  rect(116, 19, 1, 14, gold)
  box(102, 13, 29, 7, deep)
  box(104, 10, 25, 9, jade)
  rect(106, 11, 21, 2, teal)
  rect(102, 17, 29, 2, deep)
  rect(103, 19, 27, 2, gold)
  rect(105, 20, 22, 1, cream)
  rect(126, 21, 1, 6, light)
  rect(125, 27, 3, 2, gold)
  for (let i = 0; i < 3; i++) {
    const x = 128 + (i % 2) * 3,
      y = 37 - i * 3
    box(x, y, 19, 4, [purple, deep, oak][i])
    rect(x + 3, y + 1, 13, 2, cream)
  }
  // Coffee, pencils and a push-button red phone.
  box(243, 30, 6, 7, oak, cream)
  box(235, 28, 10, 12, cream)
  rect(236, 29, 8, 2, oak)
  rect(236, 32, 2, 6, 'e6bb81')
  box(253, 29, 23, 11, 'c43435')
  rect(255, 30, 19, 2, 'fc6950')
  box(251, 24, 27, 6, oak)
  rect(253, 25, 23, 2, 'fa5941')
  for (let x = 261; x < 270; x += 3) for (let y = 33; y < 38; y += 2) rect(x, y, 2, 1, cream)
  for (let x = 281; x < 288; x += 3)
    line(x, 30, x - 3 + random(7), 16 + random(7), x % 2 ? gold : 'f0553c', 2)
  box(279, 28, 10, 11, deep)
  rect(281, 29, 3, 8, jade)
  dot(262, 26, cream)
  await save('furniture')
}
