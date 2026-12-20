import type { ReactNode } from 'react'
import { arcade } from '@/components/court/type'

/** Load the display face once for the hallway and its server and client views. */
export default function TrainingLayout({
  children,
}: {
  /** The active Training Facility page. */
  children: ReactNode
}) {
  return <div className={arcade.variable}>{children}</div>
}
