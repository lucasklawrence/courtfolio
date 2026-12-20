import type { JSX } from 'react'

import {
  POOLED_LABEL,
  achievementUnit,
  describeAchievement,
  formatEarnedOn,
  sectionLabel,
  type AchievementGroup,
  type ResolvedAchievement,
  type AchievementBoard,
} from '@/lib/training-facility/achievements'

import styles from './TrophyRoom.module.css'

/** Props for {@link TrophyRoom}. */
export interface TrophyRoomProps {
  /**
   * The pre-resolved display model from
   * {@link import('@/lib/training-facility/achievements').buildAchievementBoard}.
   * Computed by the page (a Server Component) so the badge math never ships to
   * the browser — the wall is a static render of a pure function's output.
   */
  view: AchievementBoard
}

// Rows of the four-column medal atlas. Configured artwork takes priority.
const medals: Record<string, number> = {
  '💯': 0,
  '📅': 1,
  '🗓️': 1,
  '🌟': 2,
  '🎖️': 2,
  '🏅': 2,
  '🔥': 3,
  '☄️': 3,
  '👑': 4,
  '💪': 5,
  '🏋️': 5,
  '🦾': 5,
  '🔩': 5,
  '⚡': 6,
  '🏆': 7,
  '💎': 8,
  '🎯': 9,
  '⚖️': 10,
}
const defaults = { day: 6, week: 1, month: 2, streak: 3, lifetime: 4, set: 5 }

function Medal({ entry }: { entry: ResolvedAchievement }): JSX.Element {
  const { icon, scope } = entry.achievement
  const index = entry.earned ? (icon ? medals[icon] : defaults[scope]) : 11
  if (index === undefined)
    return (
      <span aria-hidden="true" className={styles.custom}>
        {icon}
      </span>
    )
  return (
    <span
      aria-hidden="true"
      className={styles.medal}
      style={{ backgroundPosition: `${((index % 4) * 100) / 3}% ${Math.floor(index / 4) * 50}%` }}
    />
  )
}

// A nearly complete target still has work left, even when a whole percent rounds up.
function progressText(pct: number): string {
  if (pct > 0 && pct < 1) return '<1%'
  if (pct > 99 && pct < 100) return '>99%'
  return `${Math.round(pct)}%`
}

function Progress({ label, pct }: { label: string; pct: number }): JSX.Element {
  return (
    <div
      className={styles.meter}
      role="progressbar"
      aria-valuenow={pct}
      aria-valuetext={progressText(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <div style={{ width: `${pct}%` }} />
    </div>
  )
}

function owner(entry: ResolvedAchievement): string {
  return entry.displayName ?? entry.achievement.exercise ?? POOLED_LABEL
}

/** Server-rendered award case with shortcuts to each movement and its best results. */
export function TrophyRoom({ view }: TrophyRoomProps): JSX.Element {
  const { groups, earnedCount, totalCount, recent, nextUp } = view

  if (!totalCount)
    return (
      <p className={styles.empty} data-testid="trophy-room-empty">
        <span className={styles.medal} aria-hidden="true" />
        No achievements configured yet. Add a tier in Settings to start hanging banners.
      </p>
    )

  return (
    <div className={styles.room} data-testid="trophy-room">
      <section
        data-testid="trophy-tally"
        aria-label="Overall achievement progress"
        className={styles.tally}
      >
        <p>
          <span>{earnedCount}</span> <span>of {totalCount} raised</span>
        </p>
        <Progress label="Banners raised" pct={(earnedCount / totalCount) * 100} />
        <a href="#all-banners">All banners ↓</a>
      </section>

      {recent.length > 0 && (
        <section aria-label="Recently raised banners">
          <h2>Recently raised</h2>
          <ul className={styles.shelf}>
            {recent.map(entry => (
              <li key={entry.achievement.id}>
                <a href={`#tier-${entry.achievement.id}`}>
                  <Medal entry={entry} />
                  <span className={styles.movement}>{owner(entry)}</span>
                  <strong>
                    {entry.timesEarned > 1
                      ? `${entry.achievement.label} ×${entry.timesEarned.toLocaleString('en-US')}`
                      : entry.achievement.label}
                  </strong>
                  <span>{formatEarnedOn(entry.lastEarnedOn, entry.achievement.scope)}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {nextUp.length > 0 && (
        <section aria-label="Achievements in progress" className={styles.chase}>
          <h2>Next targets</h2>
          <ul className={styles.grid}>
            {nextUp.map(entry => (
              <li key={entry.achievement.id}>
                <a
                  href={`#tier-${entry.achievement.id}`}
                  data-testid={`trophy-chase-${entry.achievement.id}`}
                >
                  <strong>{entry.achievement.label}</strong>
                  <span>
                    {owner(entry)} · {describeAchievement(entry.achievement)}
                  </span>
                  <Remaining entry={entry} />
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section
        aria-label="Full achievement ladder"
        id="all-banners"
        tabIndex={-1}
        className={styles.wall}
      >
        <h2>All banners</h2>
        {groups.length > 1 && (
          <nav aria-label="Jump to movement">
            {groups.map((group, i) => (
              <a key={group.exercise ?? '*'} href={`#movement-${i}`}>
                {group.label}
              </a>
            ))}
          </nav>
        )}
        {groups.map((group, i) => (
          <GroupCard key={group.exercise ?? '*'} group={group} id={`movement-${i}`} />
        ))}
      </section>
    </div>
  )
}

/** One exercise's (or the pooled ladder's) tiers, split into scope subsections. */
function GroupCard({ group, id }: { group: AchievementGroup; id: string }): JSX.Element {
  // Preserve the ordering the resolver already applied rather than re-sorting:
  // `achievements` arrives ordered by scope, then measure, then threshold, so
  // walking it in order yields subsections in the same intended sequence.
  //
  // Keyed by scope *and* measure — "100 reps in a day" and "10,000 lb in a day"
  // are different ladders and must not share a heading.
  const sections = new Map<string, { heading: string; entries: ResolvedAchievement[] }>()
  for (const entry of group.achievements) {
    const { scope } = entry.achievement
    const measure = entry.achievement.measure ?? 'reps'
    const key = `${scope}|${measure}`
    const bucket = sections.get(key)
    if (bucket) bucket.entries.push(entry)
    else sections.set(key, { heading: sectionLabel(scope, measure), entries: [entry] })
  }

  return (
    <article
      id={id}
      tabIndex={-1}
      data-testid={`trophy-group-${group.exercise ?? 'pooled'}`}
      className={styles.group}
    >
      <header style={{ borderLeftColor: group.color ?? undefined }}>
        <h3>{group.label}</h3>
        <span>
          {group.earnedCount} / {group.achievements.length} raised
        </span>
        {group.loadMultiplier > 1 && (
          <p>×{group.loadMultiplier} implements · weights below are the total</p>
        )}
      </header>
      {[...sections.entries()].map(([key, section]) => (
        <section key={key} aria-label={`${group.label} — ${section.heading}`}>
          <h4>{section.heading}</h4>
          <ul className={styles.grid}>
            {section.entries.map(entry => (
              <li key={entry.achievement.id}>
                <BadgeTile entry={entry} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </article>
  )
}

function Remaining({ entry }: { entry: ResolvedAchievement }): JSX.Element {
  const { achievement, progress, best, remaining } = entry
  const pct = progress * 100
  const unit = achievementUnit(achievement)
  return (
    <div className={styles.remaining}>
      <span>{progressText(pct)}</span>
      <Progress label={`Progress toward ${achievement.label}`} pct={pct} />
      <p>
        best {best.toLocaleString('en-US')} · {remaining.toLocaleString('en-US')}{' '}
        {remaining === 1 ? unit.replace(/s$/, '') : unit} to go
      </p>
    </div>
  )
}

function BadgeTile({ entry }: { entry: ResolvedAchievement }): JSX.Element {
  const { achievement, earned, timesEarned } = entry
  const lastOn = formatEarnedOn(entry.lastEarnedOn, achievement.scope)
  const firstOn = formatEarnedOn(entry.firstEarnedOn, achievement.scope)
  const isRepeat = timesEarned > 1
  return (
    <div
      id={`tier-${achievement.id}`}
      tabIndex={-1}
      data-testid={`trophy-badge-${achievement.id}`}
      data-earned={earned}
      style={{ borderLeftColor: achievement.color ?? undefined }}
      className={styles.badge}
    >
      <div className={styles.label}>
        <Medal entry={entry} />
        <div>
          <strong>{achievement.label}</strong>
          <p>{describeAchievement(achievement)}</p>
        </div>
      </div>
      {earned ? (
        <div className={styles.earned}>
          <span>{lastOn ? `${isRepeat ? 'Last' : 'Raised'} ${lastOn}` : 'Raised'}</span>
          {isRepeat && (
            <b title={`Earned ${timesEarned.toLocaleString('en-US')} times`}>
              ×{timesEarned.toLocaleString('en-US')}
            </b>
          )}
          {isRepeat && firstOn && <p>first {firstOn}</p>}
        </div>
      ) : (
        <Remaining entry={entry} />
      )}
    </div>
  )
}
