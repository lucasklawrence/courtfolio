import { memo } from 'react'
import styles from './Court.module.css'

/** A single painted half, reflected at the far baseline. */
function Half() {
  return (
    <>
      <path fill="#9e3623" fillOpacity=".54" d="M38 340h320v280H38z" stroke="none" />
      <path d="M38 340h320v280H38M38 93H174C610 145 610 815 174 867H38" />
      <path d="M358 340a140 140 0 0 1 0 280" />
      <path d="M358 620a140 140 0 0 1 0-280" strokeDasharray="26 19" />
      <path
        d="M133 412a68 68 0 0 1 0 136M149 323v17m54-17v17m54-17v17m54-17v17M149 620v17m54-17v17m54-17v17m54-17v17"
        strokeWidth="6"
      />
      <g strokeWidth="6" stroke="#391815">
        <path d="M2 455h53v50H2" fill="#252231" />
        <path d="M48 401h18v158H48z" fill="#ffe7bc" />
        <path d="M66 470h20v20H66z" fill="#f66222" />
        <circle cx="108" cy="480" r="31" fill="#3e1f1c" fillOpacity=".55" />
        <circle cx="108" cy="480" r="26" stroke="#ff8836" />
        <path d="M90 462l36 36m-36 0 36-36m-42 18h48m-24-24v48" stroke="#fff0c8" strokeWidth="3" />
      </g>
    </>
  )
}

/** Two hoops and a parquet floor. The backdrop turns in portrait, the controls stay upright. */
export const Hardwood = memo(function Hardwood() {
  return (
    <svg
      className={styles.wood}
      aria-hidden="true"
      viewBox="0 0 1600 960"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id="cv-board" x2="0" y2="1">
          <stop stopColor="#ffdd86" stopOpacity=".07" />
          <stop offset="1" stopColor="#501507" stopOpacity=".075" />
        </linearGradient>
        <radialGradient id="cv-light" r=".68">
          <stop stopColor="#ffbb61" stopOpacity=".32" />
          <stop offset=".58" stopColor="#ef902e" stopOpacity=".08" />
          <stop offset="1" stopColor="#330e17" stopOpacity=".45" />
        </radialGradient>
        <pattern id="cv-planks" width="540" height="240" patternUnits="userSpaceOnUse">
          {Array.from({ length: 10 }, (_, i) => (
            <g key={i} transform={`translate(0 ${24 * i})`}>
              <rect
                width="540"
                height="24"
                fill={
                  ['#a9552b', '#b86635', '#ba6732', '#b05a2c', '#b56131', '#b65d2b', '#b16334'][
                    (i * 3) % 7
                  ]
                }
              />
              <rect
                x={(i * 83) % 325}
                y="0"
                width="201"
                height="24"
                fill={i % 2 ? '#fff2ab' : '#502316'}
                opacity=".055"
              />
              <rect width="540" height="24" fill="url(#cv-board)" />
              <path
                d={`M0 0h540M${(i * 83) % 325} 0v24m201-24v24`}
                stroke="#5f2a19"
                opacity=".34"
                strokeWidth="1.5"
              />
              <path
                d={`M${(i * 111) % 400} 7h120m-67 7h20m-24 3h81`}
                stroke="#ffe297"
                opacity=".11"
                strokeWidth="2"
              />
            </g>
          ))}
        </pattern>
      </defs>
      <rect width="1600" height="960" fill="#542314" />
      <rect x="10" y="10" width="1580" height="940" fill="url(#cv-planks)" />
      <path
        d="M10 10h1580v940H10z M38 38v884h1524V38z"
        fill="#691d13"
        opacity=".8"
        fillRule="evenodd"
      />
      <g stroke="#ffe9bc" fill="none" strokeWidth="8" strokeLinejoin="round">
        <rect x="38" y="38" width="1524" height="884" />
        <path d="M800 38v884M715 38v20m170-20v20M715 922v-20m170 20v-20" />
        <Half />
        <g transform="translate(1600 0) scale(-1 1)">
          <Half />
        </g>
      </g>
      <rect width="1600" height="960" fill="url(#cv-light)" />
      <rect x="4" y="4" width="1592" height="952" fill="none" stroke="#140e14" strokeWidth="9" />
    </svg>
  )
})
