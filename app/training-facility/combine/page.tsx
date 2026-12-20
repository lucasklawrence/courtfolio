import { Suspense, type JSX } from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { TrainingPage } from '@/components/training-facility/TrainingPage'
import {
  isTrainingPreviewOffline,
  TrainingPreviewNotice,
} from '@/app/training-facility/_preview/reads'
import { CombineDataIsland } from '@/components/training-facility/combine/CombineDataIsland'
import { JumpTrackerSection } from '@/components/training-facility/combine/JumpTrackerSection'
import { CombineScene } from '@/components/training-facility/scenes/CombineScene'
import { isTrainingFacilityEnabled } from '@/lib/feature-flags'

/** The benchmark room and its jump trackers share the facility's feature gate. */
export default async function TrainingFacilityCombinePage(): Promise<JSX.Element> {
  if (!isTrainingFacilityEnabled()) notFound()
  const sampleOnly = await isTrainingPreviewOffline()
  return (
    <TrainingPage
      art="combine"
      title="The Combine"
      navigation={<Link href="/training-facility">← Training Facility</Link>}
    >
      <TrainingPreviewNotice />
      <div className="mt-4 aspect-video w-full">
        <CombineScene />
      </div>
      <div className="mt-6 grid min-w-0 grid-cols-1 gap-10">
        <Suspense fallback={null}>
          <CombineDataIsland sampleOnly={sampleOnly} />
        </Suspense>
        <Suspense fallback={null}>
          <JumpTrackerSection sampleOnly={sampleOnly} />
        </Suspense>
      </div>
    </TrainingPage>
  )
}
