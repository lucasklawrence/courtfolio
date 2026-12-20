'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'

/** Retry a failed server read in place, preserving filters and the selected session. */
export function TrainingReadError({ message }: { message: string }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  return (
    <p
      role="alert"
      className="flex flex-wrap items-center gap-x-4 bg-black/40 px-4 py-2 text-sm text-amber-100"
    >
      {message}
      <button
        type="button"
        className="min-h-11 cursor-pointer font-bold underline underline-offset-4"
        disabled={pending}
        onClick={() => startTransition(() => router.refresh())}
      >
        {pending ? 'Retrying…' : 'Retry'}
      </button>
    </p>
  )
}
