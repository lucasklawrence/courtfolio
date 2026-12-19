import styles from './ZoeSprite.module.css'

/** Zoë’s stationary, following, and interactive animations. */
export type ZoePose = 'sit' | 'run' | 'sleep' | 'pet' | 'stretch'

type ZoeSpriteProps = {
  /** Action to draw, sitting by default. */
  pose?: ZoePose
  /** Direction of travel or gaze, defaulting to right. */
  facing?: 'left' | 'right'
  /** Freeze all animation tracks at their current frame. */
  paused?: boolean
  /** Optional styles on the outer SVG. */
  className?: string
}

const colors = {
  '#': '#0c0b12', // outline
  x: '#21212e', // coat
  o: '#393949', // lit fur
  s: '#65647a',
  p: '#ed9391',
  w: '#fffae9',
  c: '#c3c6d2',
  y: '#d9fa54',
  g: '#8ac642',
  m: '#6debc4',
  b: '#ffbf47',
  r: '#ff516a',
}

// Compile each drawing once. Horizontal runs of the same ink share one SVG
// path so even the moving parts stay small at court scale.
function pixels(rows: string[]) {
  const paths = new Map<string, string>()
  rows.forEach((row, y) => {
    for (const match of row.matchAll(/([^.])\1*/g)) {
      const [run, ink] = match
      const x = match.index
      paths.set(ink, (paths.get(ink) ?? '') + `M${x} ${y}h${run.length}v1h-${run.length}Z`)
    }
  })
  return Array.from(paths, ([ink, d]) => (
    <path key={ink} fill={colors[ink as keyof typeof colors]} d={d} />
  ))
}

const ear = pixels(['.##...', '#so#..', '#opo#.', '#xppo#', '#xxxx#'])
const head = pixels([
  '....######....',
  '.###soooox###.',
  '#ooxxxxxxxxxx#',
  '#oxxxxxxxxxxx#',
  '#xxxxxxxxxxxx#',
  '#xxxxxxxxxxxx#',
  '#xxxxxxxxxxxx#',
  '.#xxxx#pp#xx#.',
  '..##xxwwww##..',
  '....##cww#....',
])
const eyes = pixels(['...wy#y..wy#y.', '...yy#y..yy#y.', '....gg....gg..'])
const squint = pixels(['....cc....cc..', '...c..c..c..c.'])
const asleep = pixels(['...c..c..c..c.', '....cc....cc..'])
const whiskers = pixels(['.ccc...........cc.', '....c.........c...', 'cc.............cc.'])
const sit = pixels([
  '........##########......',
  '.......#ooxwwwwwcx#.....',
  '......#ooxxcwwwwwx#.....',
  '.....#ooxxxxcwwwcx#.....',
  '.....#oxxxxcwwwwc#x#....',
  '....#ooxx#xcwwwc#xx#....',
  '....#oxxx#xxcwwc#xx#....',
  '....#xxxx#xxxcwx#xx#....',
  '....#xxxx#xxx#xx#x#.....',
  '.....#xx#cww#cww##......',
  '......##cwww#wwwc#......',
  '........#########.......',
])
const tag = pixels(['.bbbbb.', 'm.mm.b.', '.mm#mbb', 'm.mm...'])
const tail = pixels([
  '..###.....',
  '.#sox#....',
  '#oxx#.....',
  '#oxx#.....',
  '#xx#......',
  '#xx#......',
  '#oxx#.....',
  '.#oox####.',
  '..#xxxxx#.',
  '...#####..',
])
const curl = pixels([
  '.....#########..........',
  '...##soooxxxxx##........',
  '..#ooxxxxxxxxxxx#.......',
  '.#oxxxxxxxxxxxxxx#......',
  '.#oxxx###xxxxxxxx#......',
  '.#xxx#oox#xxxxxxx#......',
  '.#xxx#xxx#xxxxxxx#......',
  '..#xxx#xx#xxxxxxx#......',
  '...#ooooxxxx#cww#cww#...',
  '....#########www#www#...',
  '.............#######....',
])
const reach = pixels([
  '.....#####..............',
  '....#soooo##............',
  '...#oxxxxxxx##..........',
  '...#oxxxxxxxxx##........',
  '...#xxxxxxxxxxxx#.......',
  '...#xxxx##xxxxxxx#......',
  '....#xxx#.#xxxxxxx#.....',
  '....#xxx#..#xxxxxxx#....',
  '....#xx#....#xxxxxx#....',
  '....#xx#.....#xxxxxx##..',
  '...#cww#......#xx#cwww#.',
  '...####........########.',
])
const back = pixels([
  '.....#########..........',
  '....#sooooxxxx###.......',
  '...#oxxxxxxxxxxxx#......',
  '...#xxxxxxxxxxwwww#.....',
  '...#xxxxxxxxxxxwww#.....',
  '....#xxxxxxxxxxxc#......',
  '.....###########........',
])
const strides = [
  pixels([
    '....#xxxx#...#xxxx#.....',
    '...#xxxx#.....#xxxx###..',
    '..#xxx##.......##xxwww#.',
    '.#cww#...........#####..',
    '.####...................',
  ]),
  pixels([
    '....#xxxx#...#xxxx#.....',
    '.....#xxxx#..#xxx#......',
    '......#xx#..#xxx#.......',
    '.....#cww#.#www#........',
    '.....####..####.........',
  ]),
  pixels([
    '.....#xxx#...#xxx#......',
    '......#xxx#.#xxx#.......',
    '.......#xxx#xxx#........',
    '........#www#ww#........',
    '........#######.........',
  ]),
]
const heart = pixels(['.r.r.', 'rprrr', 'rrrrr', '.rrr.', '..r..'])

/** A 24-pixel tuxedo cat anchored at the bottom of a square supplied by the scene. */
export function ZoeSprite({
  pose = 'sit',
  facing = 'right',
  paused = false,
  className,
}: ZoeSpriteProps) {
  const running = pose === 'run'
  const sleeping = pose === 'sleep'
  const stretching = pose === 'stretch'
  const happy = pose === 'pet'
  const low = sleeping || stretching
  const headX = low || running ? 9 : 6
  const headY = low ? 9 : running ? 4 : 1
  return (
    <svg
      viewBox="0 0 24 24"
      width="100%"
      height="100%"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={`${styles.sprite} ${className ?? ''}`}
      data-pose={pose}
      data-facing={facing}
      data-paused={paused}
    >
      <g transform={facing === 'left' ? 'translate(24 0) scale(-1 1)' : undefined}>
        <g className={running ? styles.gallop : undefined}>
          <g transform={`translate(0 ${running ? 6 : stretching ? 7 : 14})`}>
            <g className={styles.tail}>{tail}</g>
          </g>
          {running ? (
            <>
              <g transform="translate(0 12)">{back}</g>
              <g transform="translate(0 17)">
                {strides.map((frame, i) => (
                  <g key={i} className={styles.stride}>
                    {frame}
                  </g>
                ))}
              </g>
            </>
          ) : (
            <g transform={sleeping ? 'translate(0 13)' : 'translate(0 12)'}>
              {sleeping ? curl : stretching ? reach : sit}
            </g>
          )}
          {!low && <g transform={running ? 'translate(13 15)' : 'translate(11 13)'}>{tag}</g>}
          <g transform={`translate(${headX} ${headY})`}>
            <g className={styles.head}>
              <g className={styles.ear}>{ear}</g>
              <g transform="translate(14 0) scale(-1 1)">{ear}</g>
              <g transform="translate(0 3)">{head}</g>
              <g transform="translate(0 7)">
                {sleeping ? (
                  asleep
                ) : happy || stretching ? (
                  squint
                ) : (
                  <>
                    <g className={styles.open}>{eyes}</g>
                    <g className={styles.closed}>{asleep}</g>
                  </>
                )}
              </g>
              <g transform="translate(-2 9)">{whiskers}</g>
            </g>
          </g>
        </g>
        {happy && <g className={styles.heart}>{heart}</g>}
      </g>
    </svg>
  )
}
