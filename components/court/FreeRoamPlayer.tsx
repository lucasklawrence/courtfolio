'use client'

import { LucasSprite } from './LucasSprite'
import { ZoeSprite } from './ZoeSprite'
import type { useCourtGame } from './useCourtGame'
import styles from './Court.module.css'

type Props = {
  game: ReturnType<typeof useCourtGame>
  paused: boolean
}

/** Feet, shadows and labels share each character's transform and never intercept clicks. */
export function FreeRoamPlayer({ game, paused }: Props) {
  const { playerAnchor, catAnchor, player, look, marker, reduced, shadow, ball, made } = game
  return (
    <div className={styles.actors} aria-hidden="true">
      <div ref={shadow} className={styles.ballShadow} hidden />
      {marker && (
        <div
          data-testid="walk-target"
          className={styles.mark}
          style={{ left: marker.x * 100 + '%', top: marker.y * 100 + '%' }}
        />
      )}
      <div ref={playerAnchor} className={styles.anchor} data-testid="lucas">
        <div className={styles.player} ref={player}>
          {!look.arriving && <span className={styles.tag}>P1</span>}
          <LucasSprite
            pose={look.pose}
            facing={look.facing}
            paused={reduced || (paused && look.pose === 'idle')}
          />
        </div>
      </div>
      <div ref={catAnchor} className={styles.anchor} data-testid="zoe">
        <div className={styles.cat}>
          <ZoeSprite
            pose={look.catPose}
            facing={look.catFacing}
            paused={reduced || (paused && look.catPose === 'sit')}
          />
        </div>
      </div>
      <div ref={ball} className={styles.ball} data-testid="shot-ball" hidden />
      {made && (
        <span
          data-testid="made-shot"
          className={styles.made}
          style={{ left: made.hoop.x * 100 + '%', top: made.hoop.y * 100 + '%' }}
        >
          +{made.points}
        </span>
      )}
    </div>
  )
}
