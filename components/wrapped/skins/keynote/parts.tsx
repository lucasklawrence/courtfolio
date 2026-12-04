'use client'

import type { JSX, ReactNode } from 'react'

import { Reveal } from './Reveal'
import { fitFontSize } from './theme'

/** Props for {@link HugeNumber}. */
export interface HugeNumberProps {
  /** The number, already formatted ("1,204", "$920", "−3.2"). */
  text: string
  /** Largest size, as a CSS length. Defaults to `16rem`. */
  max?: string
  /** Seconds before the reveal starts. Defaults to 0. */
  delay?: number
}

/**
 * The slide's one idea: a number as wide as the stage allows, on one line,
 * scaled to fit whatever its length. Fades and grows into place.
 */
export function HugeNumber({ text, max = '16rem', delay = 0 }: HugeNumberProps): JSX.Element {
  return (
    <Reveal delay={delay} scale={0.9} duration={1.4} className="w-full">
      <p
        className="whitespace-nowrap text-center font-semibold leading-[0.9] tracking-[-0.045em] tabular-nums"
        style={{ fontSize: fitFontSize(text, { max, height: '30svh' }) }}
      >
        {text}
      </p>
    </Reveal>
  )
}

/** Props for {@link Headline}. */
export interface HeadlineProps {
  /** The heading text. */
  children: ReactNode
  /** Seconds before the reveal starts. Defaults to 0. */
  delay?: number
}

/** A slide heading: large, tight and quiet, above a list or chart. */
export function Headline({ children, delay = 0 }: HeadlineProps): JSX.Element {
  return (
    <Reveal delay={delay} scale={0.97}>
      <h2 className="line-clamp-2 text-center text-3xl font-semibold tracking-[-0.03em] text-white sm:text-5xl">
        {children}
      </h2>
    </Reveal>
  )
}

/** Props for {@link ContextLine}. */
export interface ContextLineProps {
  /** The line, usually what a number counts. */
  children: ReactNode
  /** Seconds before the reveal starts. Defaults to 0.6, after the number lands. */
  delay?: number
}

/** The one line of context under a huge number. */
export function ContextLine({ children, delay = 0.6 }: ContextLineProps): JSX.Element {
  return (
    <Reveal delay={delay} scale={1} y={8} className="mt-5 w-full sm:mt-7">
      <p className="mx-auto line-clamp-2 max-w-xl text-balance text-center text-xl font-medium tracking-[-0.015em] text-neutral-200 sm:text-3xl">
        {children}
      </p>
    </Reveal>
  )
}

/** Props for {@link Footnote}. */
export interface FootnoteProps {
  /** The note. */
  children: ReactNode
  /** Seconds before the reveal starts. Defaults to 1.1, last of all. */
  delay?: number
}

/** A small grey note at the foot of a slide: a date range, a caveat. */
export function Footnote({ children, delay = 1.1 }: FootnoteProps): JSX.Element {
  return (
    <Reveal delay={delay} scale={1} className="mt-4 w-full">
      <p className="mx-auto line-clamp-2 max-w-md text-center text-sm text-neutral-500 sm:text-base">
        {children}
      </p>
    </Reveal>
  )
}
