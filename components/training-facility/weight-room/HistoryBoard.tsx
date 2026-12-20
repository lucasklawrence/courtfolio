import { HeatmapInspector } from '@/components/training-facility/shared/charts/HeatmapInspector'
import { exerciseLabel } from '@/lib/training-facility/exercise-labels'
import type { HeatmapWindow } from '@/lib/training-facility/heatmap-span'
import type { StrengthExerciseStats } from '@/lib/training-facility/weight-room-history'
import type { ExerciseGoal, StrengthSet } from '@/types/weight-room'
import styles from './History.module.css'
import { ScrollToEnd } from './ScrollToEnd'
import { StrengthHeatmap } from './StrengthHeatmap'
import { VariantBreakdown } from './VariantBreakdown'
import { WeeklyVolumeChart } from './WeeklyVolumeChart'

type Props = {
  goal: ExerciseGoal
  sets: readonly StrengthSet[]
  heatmap: HeatmapWindow
  stat?: StrengthExerciseStats
}

/** Keep the current score and selected day's details in view as the calendar scrolls. */
export function HistoryBoard({ goal, sets, heatmap, stat }: Props) {
  const name = exerciseLabel(goal)
  return (
    <article className={styles.board}>
      <header className={styles.score}>
        <div style={{ borderColor: goal.color }}>
          <h3>{name}</h3>
          <p>Goal {goal.daily_target.toLocaleString('en-US')} / day</p>
        </div>
        {stat && (
          <dl>
            <div>
              <dt>Reps this week</dt>
              <dd>{stat.thisWeekReps.toLocaleString('en-US')}</dd>
            </div>
            <div>
              <dt>Day streak</dt>
              <dd>{stat.currentStreak.toLocaleString('en-US')}</dd>
            </div>
          </dl>
        )}
      </header>

      {/* A full year overflows a phone too. Open each chart at the newest week
          so a first visit to a short training log doesn't start on empty cells. */}
      <HeatmapInspector label={`${name} heatmap`} className={styles.inspector}>
        <ScrollToEnd
          key={heatmap.dateFrom?.getTime() ?? 'year'}
          className={`${styles.chart} overflow-x-auto`}
          enabled
          label={`${name} heatmap, scrollable`}
        >
          <StrengthHeatmap sets={sets} goal={goal} {...heatmap} />
        </ScrollToEnd>
      </HeatmapInspector>

      <div className={styles.volume}>
        <h4>
          Weekly volume <span>Last 12 weeks</span>
        </h4>
        <ScrollToEnd
          className={`${styles.chart} overflow-x-auto`}
          enabled
          label={`${name} weekly volume, scrollable`}
        >
          <WeeklyVolumeChart sets={sets} goal={goal} height={176} />
        </ScrollToEnd>
      </div>
      <VariantBreakdown sets={sets} goal={goal} />
    </article>
  )
}
