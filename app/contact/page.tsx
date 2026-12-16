'use client'

import { RoomCompanion } from '@/components/court/RoomCompanion'
import { BackToCourtButton } from '@/components/common/BackToCourtButton'
import { NextStopNav } from '@/components/common/NextStopNav'
import { FrontOfficeSvg } from '@/components/contact/FrontOfficeSvg'
import { FrontOfficeZone } from '@/components/contact/FrontOfficeZone'
import { LosAngelesPictureSvg } from '@/components/contact/LosAngelesPictureSvg'
import { LucasJerseySvg } from '@/components/contact/LucasJerseySvg'
import { ZoneContact } from '@/components/contact/ZoneContact'
import { SvgLayoutContainer } from '@/components/common/SvgLayoutContainer'
import React from 'react'

/**
 * Renders the Contact page, themed as a Front Office in the basketball portfolio.
 *
 * This SVG-based layout uses the `FrontOfficeSvg` background and interactive zones to
 * showcase contact info, location imagery, and a downloadable resume.
 *
 * Features:
 * - `ZoneContact` form embedded in a stylized court zone
 * - Clickable jersey and location images via `FrontOfficeZone`
 * - Resume link in a `foreignObject`
 * - Back to Court navigation button
 *
 * @returns {JSX.Element} The rendered ContactPage component
 */
export default function ContactPage() {
  return (
    <SvgLayoutContainer phoneTitle="Front Office">
      <h1 className="sr-only max-md:portrait:hidden">Front Office — Contact Lucas Lawrence</h1>
      <FrontOfficeSvg
        zoneContent={{
          zoe: (
            <FrontOfficeZone x={246} y={596} width={138} height={138}>
              <RoomCompanion className="w-full" />
            </FrontOfficeZone>
          ),
          whiteboard: (
            <FrontOfficeZone x={450} y={100} width={650} height={300}>
              <div className="h-full max-md:portrait:hidden">
                <ZoneContact />
              </div>
            </FrontOfficeZone>
          ),
          'next-stop-nav': (
            <FrontOfficeZone x={20} y={950} width={1516} height={80}>
              <div className="flex h-full items-center justify-end gap-3 pr-2">
                <NextStopNav current="contact" />
                <BackToCourtButton />
              </div>
            </FrontOfficeZone>
          ),
          resume: (
            <FrontOfficeZone x={550} y={620} width={350} height={100}>
              <div className="w-full h-full flex flex-col justify-center items-center">
                <a
                  href="/resume"
                  target="_blank"
                  className="touch-target text-sm max-md:portrait:text-[24px] max-md:portrait:min-h-[88px] max-md:portrait:max-w-[210px] max-md:portrait:text-center max-md:portrait:leading-tight max-md:portrait:inline-flex max-md:portrait:items-center text-black font-semibold underline hover:text-blue-700"
                  style={{
                    fontFamily: 'serif',
                    backgroundColor: 'transparent',
                  }}
                >
                  View Full Resume (PDF)
                </a>
              </div>
            </FrontOfficeZone>
          ),
          'sign-here': (
            <FrontOfficeZone x={645} y={735} width={350} height={40}>
              <div
                className="w-full h-full flex flex-col justify-end items-start"
                style={{
                  fontFamily: '"Patrick Hand", cursive',
                  fontSize: '14px',
                  color: '#333',
                }}
              >
                <span>x </span>
                <div
                  style={{
                    width: '160px',
                    borderBottom: '1px solid #444',
                    marginTop: '2px',
                  }}
                />
              </div>
            </FrontOfficeZone>
          ),
          'right-frame': (
            <FrontOfficeZone x={1210} y={110} width={150} height={250}>
              <LucasJerseySvg />
            </FrontOfficeZone>
          ),
          'left-frame': (
            <FrontOfficeZone x={169} y={128} width={173} height={180}>
              <LosAngelesPictureSvg />
            </FrontOfficeZone>
          ),
        }}
      />
      {/* Keep the phone contact card on the board, but size its text and links in CSS pixels. */}
      <section className="absolute top-[9%] left-1/2 hidden h-[30%] w-[min(42%,100vw-24px)] -translate-x-1/2 flex-col items-center justify-center text-center text-stone-900 max-md:portrait:flex">
        <h2 className="text-xl font-extrabold text-orange-900">Scouting Inquiry</h2>
        <p className="text-sm">Get in touch with Lucas Lawrence</p>
        <a
          className="touch-target font-semibold text-blue-900 underline"
          href="mailto:lucasklawrence@gmail.com"
        >
          lucasklawrence@gmail.com
        </a>
        <a
          className="touch-target font-semibold text-blue-900 underline"
          href="https://linkedin.com/in/lucasklawrence"
          target="_blank"
          rel="noopener noreferrer"
        >
          LinkedIn · /in/lucasklawrence
        </a>
      </section>
    </SvgLayoutContainer>
  )
}
