'use client'

import { RoomCompanion } from '@/components/court/RoomCompanion'
import { BackToCourtButton } from '@/components/common/BackToCourtButton'
import { NextStopNav } from '@/components/common/NextStopNav'
import { SectionContainer } from '@/components/common/SectionContainer'
import React from 'react'
import { ProjectGallery } from '@/components/project-binder/ProjectGallery'

/**
 * Renders the Project Binder page of the portfolio site.
 *
 * This page displays a trading card–style grid of featured projects inside a themed binder layout.
 * It includes a background texture, binder ring styling, and top overlays for navigation and labeling.
 *
 * @returns {JSX.Element} The rendered ProjectPage component
 */
export default function ProjectPage() {
  return (
    <div className="bg-[url('/textures/binder-leather.png')] bg-center bg-cover bg-no-repeat min-h-screen flex flex-col relative">
      <h1 className="sr-only">Project Binder — Lucas Lawrence</h1>
      {/* Header Controls */}
      <SectionContainer className="pt-4 pb-2 z-10 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs bg-black/30 text-white px-3 py-1 font-mono rounded-tr-md">
          Page 1
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <NextStopNav current="projects" />
          <BackToCourtButton />
        </div>
      </SectionContainer>

      {/* Page content — wrapped by the root layout's <main id="main"> landmark. */}
      <div className="flex-grow w-full">
        <SectionContainer className="pt-2 pb-1 flex items-end justify-between gap-2">
          <div
            data-testid="projects-title"
            className="text-yellow-200 uppercase tracking-wide text-sm font-mono"
          >
            Lucas Lawrence // Tech Stack Binder
          </div>
          <RoomCompanion
            facing="left"
            className="w-12 sm:w-[72px] border-b-2 border-amber-300/60"
          />
        </SectionContainer>

        <SectionContainer className="pb-2">
          <div className="flex gap-3 text-yellow-200 text-xs font-mono uppercase tracking-widest">
            <button className="underline underline-offset-2">All</button>
          </div>
        </SectionContainer>

        <ProjectGallery />
      </div>
    </div>
  )
}
