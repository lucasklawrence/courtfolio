import { useId } from 'react'

// Seven-by-nine lettering with a one-unit gutter. Keep the stepped corners and
// counters in the outlines so the title can scale without an extra web font.
const glyphs: Record<string, string> = {
  L: 'M0 0h2v7h5v2H0Z',
  U: 'M0 0h2v7h3V0h2v8H6v1H1V8H0Z',
  C: 'M1 0h5v1h1v2H5V2H2v5h3V6h2v2H6v1H1V8H0V1h1Z',
  A: 'M1 0h5v1h1v8H5V6H2v3H0V1h1ZM2 2v2h3V2Z',
  S: 'M1 0h6v2H2v1h4v1h1v4H6v1H0V7h5V5H1V4H0V1h1Z',
  W: 'M0 0h2v6h1V3h1v3h1V0h2v8H6v1H4V8H3v1H1V8H0Z',
  R: 'M0 0h6v1h1v4H6v1H5v1h1v1h1v1H4V8H3V6H2v3H0ZM2 2v2h3V2Z',
  E: 'M0 0h7v2H2v1h4v2H2v2h5v2H0Z',
  N: 'M0 0h2v2h1v1h1v1h1V0h2v9H5V7H4V6H3V5H2v4H0Z',
}

/** Original pixel lettering shared by the tunnel title and the center-court medallion. */
export function ArcadeWord({
  word,
  className,
}: {
  /** Which part of the player's name to render. */
  word: 'LUCAS' | 'LAWRENCE'
  /** Layout-specific width and positioning. */
  className?: string
}) {
  const id = useId()
  const first = word === 'LUCAS'
  return (
    <svg aria-hidden="true" className={className} viewBox={`0 0 ${word.length * 8 - 1} 9`}>
      <defs>
        <g id={id} fillRule="evenodd">
          {[...word].map((letter, index) => (
            <path key={index} transform={`translate(${index * 8})`} d={glyphs[letter]} />
          ))}
        </g>
        <linearGradient id={`${id}-ink`} x2="0" y2="1">
          <stop stopColor={first ? '#fff' : '#ffe69d'} />
          <stop offset=".16" stopColor={first ? '#fff7df' : '#ffbd50'} />
          <stop offset=".55" stopColor={first ? '#fff2cd' : '#ffa128'} />
          <stop offset=".55" stopColor={first ? '#ffe2ab' : '#ff8116'} />
          <stop offset="1" stopColor={first ? '#ffcf83' : '#fa5f0a'} />
        </linearGradient>
      </defs>
      <use href={`#${id}`} y="1" stroke="#160b0a" strokeWidth="1.55" />
      <use href={`#${id}`} stroke="#160b0a" strokeWidth="1.55" />
      <use href={`#${id}`} y=".85" fill={first ? '#a35125' : '#a32909'} />
      <use href={`#${id}`} fill={`url(#${id}-ink)`} />
    </svg>
  )
}
