'use client'

import { useCallback, useEffect, useId, useMemo, useRef, useState, type JSX } from 'react'

import type { CardioSession, HrZone } from '@/types/cardio'
import { aggregateHrZoneSeconds } from '@/lib/training-facility/cardio-shared'
import { HrZoneBars } from './HrZoneBars'

/** Initial render width for the expansion panel before `ResizeObserver` fires. */
const DEFAULT_PANEL_WIDTH = 560

/** Floor on the panel's measured width — keeps the chart readable on narrow viewports. */
const MIN_PANEL_WIDTH = 280

/** Vertical room reserved for the expanded zone-bars chart. */
const PANEL_HEIGHT = 200

/**
 * State + toggle returned by {@link useSessionRowExpansion}. Exactly one row
 * may be open at a time across the parent table — opening a new key replaces
 * any previously expanded key.
 */
export interface SessionRowExpansionState {
  /** Composite key of the currently expanded row, or `null` if none. */
  readonly expandedKey: string | null
  /**
   * Toggle expansion for the given key. Re-applying the same key collapses
   * the row; a different key replaces the open row in a single render.
   */
  toggle: (key: string) => void
  /**
   * DOM id for the open {@link ExpandedHrZoneRow}, so its
   * {@link RowExpansionButton} can point `aria-controls` at it. One id is
   * enough because only one row is ever open.
   */
  readonly panelId: string
}

/**
 * Single-row expansion controller for the cardio session-log tables. Holds
 * one composite key (or `null`) so opening row B implicitly closes row A —
 * the table never renders two expansion panels at once.
 */
export function useSessionRowExpansion(): SessionRowExpansionState {
  const [expandedKey, setExpandedKey] = useState<string | null>(null)
  const panelId = useId()
  const toggle = useCallback((key: string) => {
    setExpandedKey(prev => (prev === key ? null : key))
  }, [])
  return { expandedKey, toggle, panelId }
}

/**
 * True iff the session has at least one logged second across Z1–Z5. Sessions
 * that come back from `cardio.json` without `hr_seconds_in_zone` (Apple Watch
 * off) or with all zones at zero return `false` — those rows skip the
 * expansion affordance entirely so the user can't open an empty chart.
 */
export function hasZoneData(hrSecondsInZone?: Record<HrZone, number>): boolean {
  if (!hrSecondsInZone) return false
  return (Object.values(hrSecondsInZone) as number[]).some(v => (v ?? 0) > 0)
}

/**
 * Props returned by {@link getRowExpansionProps} — designed to spread directly
 * onto a `<tr>`. They carry no role or tab stop: the row stays a table row, and
 * its {@link RowExpansionButton} is the control for keyboards and screen readers.
 */
export interface RowExpansionProps {
  /**
   * Toggles the row, so a mouse can click anywhere on it. `undefined` when the
   * row has no expansion. A control inside the row must stop its click from
   * reaching this, as {@link RowExpansionButton} and `SessionDate` do.
   */
  onClick: (() => void) | undefined
  /** Set while the row is open, for styling. `undefined` otherwise. */
  'data-expanded': true | undefined
  /** Final className — extends `baseClassName` with focus / hover states when expandable. */
  className: string
}

/**
 * Build the mouse + styling props for a session-log row. Keeps the four
 * cardio session-log tables (overview / stair / treadmill / track) in sync.
 * Render a {@link RowExpansionButton} in one of the row's cells alongside it;
 * these props alone give no keyboard access.
 *
 * @param key composite row key — pass the same string the parent uses for React's `key`.
 * @param state value returned by {@link useSessionRowExpansion}.
 * @param hasZoneData whether the session has any zone-time logged.
 *   `false` returns inert props.
 * @param baseClassName the row's existing class string — preserved as-is and
 *   suffixed with focus / hover utilities only when the row is expandable.
 */
export function getRowExpansionProps(
  key: string,
  state: SessionRowExpansionState,
  hasZoneData: boolean,
  baseClassName: string
): RowExpansionProps {
  if (!hasZoneData) {
    return { onClick: undefined, 'data-expanded': undefined, className: baseClassName }
  }
  return {
    onClick: () => state.toggle(key),
    'data-expanded': state.expandedKey === key || undefined,
    className: `${baseClassName} cursor-pointer transition-colors hover:bg-white/10 focus-within:bg-white/10 data-expanded:bg-white/10`,
  }
}

/** Props for {@link RowExpansionButton}. */
export interface RowExpansionButtonProps {
  /** The same composite key passed to {@link getRowExpansionProps}. */
  rowKey: string
  /** Value returned by {@link useSessionRowExpansion}. */
  state: SessionRowExpansionState
  /** Which session this opens, e.g. its date. Completes "Heart-rate zones for …". */
  sessionLabel: string
}

/**
 * The control that opens a session's {@link ExpandedHrZoneRow}. Render it in the
 * row's last cell, only for rows where {@link hasZoneData} is true.
 */
export function RowExpansionButton({
  rowKey,
  state,
  sessionLabel,
}: RowExpansionButtonProps): JSX.Element {
  const isExpanded = state.expandedKey === rowKey
  return (
    <button
      type="button"
      className="size-11 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
      aria-label={`Heart-rate zones for ${sessionLabel}`}
      aria-expanded={isExpanded}
      // The panel only exists while it's open, so don't point at a missing id.
      aria-controls={isExpanded ? state.panelId : undefined}
      onClick={event => {
        // The row toggles on click too; without this the two cancel out.
        event.stopPropagation()
        state.toggle(rowKey)
      }}
    >
      {isExpanded ? '▾' : '▸'}
    </button>
  )
}

/** Props for {@link ExpandedHrZoneRow}. */
export interface ExpandedHrZoneRowProps {
  /** DOM id the row's {@link RowExpansionButton} refers to: the state's `panelId`. */
  id?: string
  /** Session whose zone breakdown is rendered in the expansion panel. */
  session: CardioSession
  /** Number of columns in the parent table — used as the cell's `colSpan`. */
  colSpan: number
  /**
   * Optional font family forwarded to {@link HrZoneBars}. Cardio surfaces use
   * `'Patrick Hand', system-ui, sans-serif`; omit to inherit.
   */
  fontFamily?: string
}

/**
 * Expanded `<tr>` rendered immediately below a clicked row. Hosts a single
 * `<HrZoneBars>` instance keyed to the session's `hr_seconds_in_zone` so the
 * five-zone breakdown reads at full chart fidelity instead of the inline
 * sparkline strip from {@link SessionZoneStrip}.
 *
 * Width tracks the cell via `ResizeObserver` (mirroring the per-card sizing
 * pattern used by `AllCardioOverview` / `StairDetailView` / etc.); SSR or
 * environments without `ResizeObserver` fall back to the initial width.
 *
 * Mount-fade: opacity transitions from 0 → 100 over 150ms after the panel
 * mounts so it doesn't hard-pop into existence. Collapse is unanimated —
 * the row simply unmounts when `expandedKey` no longer matches.
 */
export function ExpandedHrZoneRow({
  id,
  session,
  colSpan,
  fontFamily,
}: ExpandedHrZoneRowProps): JSX.Element {
  const sizerRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(DEFAULT_PANEL_WIDTH)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional post-hydration mount flag (defers client-only measurement to avoid an SSR mismatch)
    setMounted(true)
  }, [])

  useEffect(() => {
    const node = sizerRef.current
    if (!node || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(entries => {
      for (const entry of entries) {
        const next = Math.max(MIN_PANEL_WIDTH, Math.floor(entry.contentRect.width))
        setWidth(prev => (prev === next ? prev : next))
      }
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const buckets = useMemo(() => aggregateHrZoneSeconds([session]), [session])

  return (
    <tr id={id} data-testid="session-row-expansion">
      <td colSpan={colSpan} className="rounded-md bg-white/5 px-4 py-4">
        <div
          ref={sizerRef}
          className={`transition-opacity duration-150 ease-out ${
            mounted ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <HrZoneBars
            buckets={buckets}
            width={width}
            height={PANEL_HEIGHT}
            fontFamily={fontFamily}
          />
        </div>
      </td>
    </tr>
  )
}
