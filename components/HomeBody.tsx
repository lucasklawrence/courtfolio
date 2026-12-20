'use client'

import { useEffect, useState, type KeyboardEvent } from 'react'
import { useRouter } from 'next/navigation'
import { ArcadeWord } from './court/ArcadeWord'
import { LogoSvg } from './common/LogoSvg'
import { Hardwood } from './court/Hardwood'
import { arcade } from './court/type'
import type { Report, Station } from './court/courtMap'
import { useCourtAim } from './court/useCourtAim'
import { CROSSOVERS } from './court/crossovers'
import { movementKey } from './court/movement'
import { useCourtGame } from './court/useCourtGame'
import { FreeRoamPlayer } from './court/FreeRoamPlayer'
import { TourBubble } from './court/TourBubble'
import { CourtPad } from './court/CourtControls'
import { CourtPanel, type Panel } from './court/CourtPanel'
import type { LucasPose } from './court/LucasSprite'
import styles from './court/Court.module.css'

/** Home court. All navigation works either by walking up or by selecting the landmark directly. */
export function HomeBody({
  entering = false,
  replay,
}: {
  /** Return to the title screen without leaving this document. */
  replay: () => void
  /** Run in from the tunnel on a first visit. */ entering?: boolean
}) {
  const router = useRouter()
  const [panel, setPanel] = useState<Panel | null>(null)
  const [tour, setTour] = useState<number | null>(null)
  const [quiet, setQuiet] = useState(false)
  const game = useCourtGame(entering, quiet)
  const { floor, commands, look, layout } = game
  const { stations, inset } = layout
  const stop = tour === null ? null : stations[tour]

  useEffect(() => {
    if (panel) return
    // WebKit restores the dialog trigger as the top layer closes. Focus the
    // floor afterwards so the next movement key works immediately.
    const id = requestAnimationFrame(() => floor.current?.focus({ preventScroll: true }))
    return () => cancelAnimationFrame(id)
  }, [floor, panel])

  function resume() {
    setPanel(null)
    floor.current?.focus({ preventScroll: true })
  }

  function show(next: Panel) {
    if (!stop) commands.current?.stop()
    setPanel(next)
  }

  function activate(station: Station) {
    if (station.destination.startsWith('/')) router.push(station.destination)
    else show(station.destination as Report)
  }

  function perform(pose: LucasPose) {
    setTour(null)
    resume()
    commands.current?.perform(pose)
  }

  const { pointerHandlers, reticle } = useCourtAim({
    enabled: !game.away && !stop && !panel && !look.arriving,
    onPoint(point, end) {
      setTour(null)
      resume()
      if (end !== undefined && !game.away) commands.current?.shoot(end)
      else commands.current?.walkTo(point)
    },
    onShoot(end) {
      resume()
      commands.current?.shoot(end)
    },
  })
  const loose = game.away && game.away !== 'air' ? game.away : null
  const shotLabel = loose ? 'Get ball' : game.away ? 'In play' : 'Shoot'
  function retrieve() {
    setTour(null)
    resume()
    commands.current?.retrieve()
  }

  function visit(index: number | null) {
    resume()
    if (index === null || index >= stations.length) {
      commands.current?.stop()
      setTour(null)
      return
    }
    setTour(index)
  }

  function interact() {
    if (stop) return activate(stop)
    if (look.nearby) activate(look.nearby)
    else perform('pet')
  }

  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    if (
      e.target !== e.currentTarget ||
      e.ctrlKey ||
      e.altKey ||
      e.metaKey ||
      e.nativeEvent.isComposing
    )
      return
    const key = e.key.toLowerCase()
    if (key === 'shift') commands.current?.sprint(true)
    const action =
      key === 'e' || key === 'j'
        ? 'shoot'
        : key === 'c'
          ? 'crossover'
          : key === 'v'
            ? 'spin'
            : CROSSOVERS.find(move => move.key === key)?.pose
    if (tour === null && action) {
      e.preventDefault()
      if (!e.repeat) perform(action)
      return
    }
    const direction = movementKey(e.key)
    if (direction) {
      e.preventDefault()
      if (!e.repeat) {
        setTour(null)
        commands.current?.hold(e.key.toLowerCase(), direction)
      }
    } else if (['Escape', 'Enter', ' '].includes(e.key)) {
      e.preventDefault()
      if (e.repeat) return
      if (e.key === 'Escape') {
        commands.current?.skip()
        setTour(null)
        if (!look.arriving && tour === null) document.getElementById('court-menu')?.focus()
      } else if (tour !== null) visit(tour + 1)
      else if (e.key === 'Enter') interact()
      else perform('spin')
    }
  }

  return (
    <section className={`${arcade.variable} ${styles.arena}`} aria-label="Court Vision">
      <header className={styles.bar}>
        <h1>
          <svg
            width="32"
            height="32"
            viewBox="0 0 16 16"
            fill="none"
            shapeRendering="crispEdges"
            aria-hidden="true"
          >
            <path
              fill="#ff842a"
              d="M5 0h6v1h2v1h1v1h1v2h1v6h-1v2h-1v1h-1v1h-2v1H5v-1H3v-1H2v-1H1v-2H0V5h1V3h1V2h1V1h2z"
            />
            <path
              fill="#bb4419"
              d="M3 14h6v-1h2v-1h1v-1h1V9h1V4h1v1h1v6h-1v2h-1v1h-1v1h-2v1H5v-1H3z"
            />
            <path
              stroke="#23151b"
              strokeWidth="1"
              d="M.5 7.5h15M7.5 0v16M2 2h1v2h1v2h1v4H4v2H3v2H2m12-12h-1v2h-1v2h-1v4h1v2h1v2h1"
            />
          </svg>
          <span>
            Court <b>Vision</b>
          </span>
        </h1>
        <span className={styles.byline}>
          Lucas Lawrence <span>Software Engineer</span>
        </span>
        <div className={styles.actions}>
          <button onClick={() => visit(tour === null ? 0 : null)}>
            {stop ? 'End tour' : 'Tour'}
          </button>
          <button onClick={() => show('moves')}>Moves</button>
          <button id="court-menu" onClick={() => show('menu')} aria-haspopup="dialog">
            <span aria-hidden="true">☰</span> Menu
          </button>
        </div>
      </header>

      <div className={styles.viewport}>
        <div
          className={styles.floor}
          ref={floor}
          role="group"
          tabIndex={0}
          aria-label="Playable basketball court"
          aria-describedby="court-help"
          data-arriving={look.arriving}
          data-touring={!!stop}
          data-upright={inset > 0}
          onKeyDown={onKey}
          onKeyUp={e => {
            if (e.key === 'Shift') commands.current?.sprint(false)
            commands.current?.release(e.key.toLowerCase())
          }}
          onBlur={e => {
            if (!stop && e.target === e.currentTarget) commands.current?.stop()
          }}
          {...pointerHandlers}
        >
          <Hardwood inset={inset} />
          {stations.map(station => (
            <button
              key={station.id}
              id={station.id}
              data-art={station.icon}
              data-sideline={station.sideline}
              type="button"
              aria-label={
                station.destination === '/training-facility'
                  ? 'Enter the Training Facility'
                  : station.label
              }
              className={station.icon === 'logo' ? styles.logo : styles.station}
              style={{ left: station.x * 100 + '%', top: station.y * 100 + '%' }}
              data-near={(stop ?? look.nearby) === station}
              onClick={() => activate(station)}
            >
              {station.icon === 'logo' ? (
                <>
                  <LogoSvg ringOnly />
                  <span className={styles.markName}>
                    <ArcadeWord word="LUCAS" />
                    <ArcadeWord word="LAWRENCE" />
                  </span>
                </>
              ) : (
                <span
                  aria-hidden="true"
                  className={styles.icon}
                  style={{
                    backgroundPosition: `${((station.icon % 4) / 3) * 100}% ${Math.floor(station.icon / 4) * 100}%`,
                  }}
                />
              )}
              <span className={styles.sign}>{station.label}</span>
            </button>
          ))}
          <FreeRoamPlayer game={game} paused={!!panel || quiet} />
          {reticle}
          {loose && !stop && (
            <button
              type="button"
              className={styles.pickup}
              aria-label="Pick up basketball"
              style={{ left: loose.x * 100 + '%', top: loose.y * 100 + '%' }}
              onClick={retrieve}
            >
              <span aria-hidden="true" />
            </button>
          )}
          {stop && tour !== null && (
            <TourBubble station={stop} game={game} quiet={quiet} onNext={() => visit(tour + 1)} />
          )}
        </div>
      </div>

      <p className="sr-only" id="court-help">
        Move with WASD or arrows. Hold Shift to sprint. Reverse direction to cycle through
        crossovers. Press Z for a front crossover, X for between the legs or B for behind the back.
        Press V to spin. Click to walk. Hold the mouse to aim and release to shoot, press E, or tap
        a hoop. Walk over the loose ball, tap it or press E to retrieve it. Enter opens a nearby
        stop or pets Zoë.
      </p>
      <span className="sr-only" role="status" aria-atomic="true">
        {stop && tour !== null
          ? `${tour + 1}/${stations.length} · ${stop.label}. ${stop.intro}`
          : ''}
      </span>
      <output className="sr-only" aria-label="Score">
        {game.score} PTS
      </output>
      <footer className={styles.dock} data-playing={!stop}>
        {stop && tour !== null ? (
          <div className={styles.tour}>
            <div>
              <strong>
                {tour + 1}/{stations.length} · {stop.label}
              </strong>
            </div>
            <button onClick={() => visit(null)}>Skip</button>
            <button onClick={interact}>Open</button>
            <button className={styles.primary} onClick={() => visit(tour + 1)}>
              {tour === stations.length - 1 ? 'Finish' : 'Next →'}
            </button>
          </div>
        ) : (
          <>
            <CourtPad game={game} />
            <div className={styles.desktopHelp}>
              <span>
                <kbd>WASD</kbd> <kbd>←↑↓→</kbd> Move
              </span>
              <span>
                {game.score ? (
                  game.score + ' PTS'
                ) : (
                  <span>
                    Click to walk<small>Hold to aim</small>
                  </span>
                )}
              </span>
              <button
                disabled={!!game.away}
                onMouseDown={e => e.preventDefault()}
                onClick={() => perform('spin')}
              >
                <kbd>V</kbd> Spin
              </button>
              <button
                disabled={!!game.away}
                onMouseDown={e => e.preventDefault()}
                onClick={() => perform('crossover')}
              >
                <kbd>Z</kbd> Crossover
              </button>
              <button
                disabled={game.away === 'air'}
                onMouseDown={e => e.preventDefault()}
                onClick={loose ? retrieve : () => perform('shoot')}
              >
                <kbd>E</kbd> {shotLabel}
              </button>
            </div>
            <div className={styles.touchHelp}>
              <button
                disabled={!!game.away}
                onMouseDown={e => e.preventDefault()}
                onClick={() => perform('spin')}
              >
                Spin
              </button>
              <button
                disabled={!!game.away}
                onMouseDown={e => e.preventDefault()}
                onClick={() => perform('crossover')}
              >
                Crossover
              </button>
              <button
                onMouseDown={e => e.preventDefault()}
                aria-label={shotLabel}
                disabled={game.away === 'air'}
                onClick={loose ? retrieve : () => perform('shoot')}
              >
                {shotLabel} {game.score > 0 && <b>· {game.score} PTS</b>}
              </button>
            </div>
            <div aria-live="polite" className={styles.action}>
              <button className={styles.primary} onClick={interact}>
                <kbd>Enter</kbd> {look.nearby ? 'Open ' + look.nearby.label : 'Pet Zoë'}
              </button>
            </div>
          </>
        )}
      </footer>
      {panel && (
        <CourtPanel
          panel={panel}
          ball={loose ? 'loose' : game.away ? 'air' : 'held'}
          score={game.score}
          resetScore={game.resetScore}
          replay={replay}
          quiet={quiet}
          close={resume}
          perform={perform}
          profile={() => show('profile')}
          tour={() => visit(0)}
          toggleQuiet={() => setQuiet(value => !value)}
        />
      )}
    </section>
  )
}
