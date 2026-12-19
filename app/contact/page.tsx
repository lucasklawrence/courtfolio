'use client'

import Link from 'next/link'
import { useRef, useState } from 'react'
import { NextStopNav } from '@/components/common/NextStopNav'
import { OfficeZoe } from '@/components/contact/OfficeZoe'
import { arcade } from '@/components/court/type'
import { useGameMotion } from '@/components/court/useGameMotion'
import styles from '@/components/contact/Office.module.css'

/** Contact links stay on the wall, separate from Zoë's playable furniture layer. */
export default function ContactPage() {
  const report = useRef<HTMLDialogElement>(null)
  const opener = useRef<HTMLButtonElement>(null)
  const [reading, setReading] = useState(false)
  const [paused, setPaused] = useState(false)
  const reduced = useGameMotion()

  return (
    <section className={`${arcade.variable} ${styles.office}`}>
      <header className={styles.header}>
        <Link href="/">‹ Home Court</Link>
        <h1>Front Office</h1>
        <button
          type="button"
          aria-label={paused ? 'Resume Zoë’s walk' : 'Pause Zoë’s walk'}
          onClick={() => setPaused(!paused)}
        >
          {paused ? '▶ Resume' : 'Ⅱ Pause'}
        </button>
      </header>
      <div className={styles.room}>
        <div className={styles.wall}>
          <div
            className={styles.window}
            role="img"
            aria-label="The Los Angeles skyline at sunset"
          />
          <div
            className={styles.jersey}
            role="img"
            aria-label="A framed gold Lawrence jersey, number 31"
          />
          <section className={styles.board} aria-labelledby="inquiry">
            <h2 id="inquiry">Scouting Inquiry</h2>
            <p>Talk shop or set up a pickup game with Lucas.</p>
            <ul>
              <li>
                <a href="mailto:lucasklawrence@gmail.com">lucasklawrence@gmail.com</a>
              </li>
              <li>
                <a
                  href="https://linkedin.com/in/lucasklawrence"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  LinkedIn · /in/lucasklawrence
                </a>
              </li>
              <li>
                <a href="/resume" target="_blank" rel="noopener">
                  View Full Resume (PDF)
                </a>
              </li>
            </ul>
            <button
              type="button"
              ref={opener}
              aria-haspopup="dialog"
              onClick={() => {
                report.current?.showModal()
                setReading(true)
              }}
            >
              Scouting Report
            </button>
          </section>
        </div>
        <div className={styles.stage}>
          <div className={styles.plate}>Lucas Lawrence</div>
          <OfficeZoe paused={paused || reading} reduced={reduced} />
        </div>
      </div>
      <footer className={styles.footer}>
        <NextStopNav current="contact" />
      </footer>
      <dialog
        ref={report}
        className={styles.report}
        aria-labelledby="report-title"
        onClose={() => {
          setReading(false)
          opener.current?.focus({ preventScroll: true })
        }}
      >
        <form method="dialog">
          <h2 id="report-title">Scouting Report</h2>
          <button aria-label="Close scouting report">×</button>
        </form>
        <h3>Lucas Lawrence · Full-stack playmaker</h3>
        <p>
          I work across React and Java, read legacy systems, and help my teammates see how the
          pieces fit.
        </p>
        <h3>Season highlights</h3>
        <ul>
          <li>Architected a cloud-native network management system.</li>
          <li>Led a secure microservice migration.</li>
        </ul>
        <h3>Shot range</h3>
        <ul>
          <li>React and Next.js from deep</li>
          <li>Spring Boot in the lane</li>
          <li>Kafka and gRPC from midrange</li>
          <li>SVG and D3 for creative finishes</li>
        </ul>
        <h3>Free agent notes</h3>
        <p>
          I like clean systems, tools that are fun to use, and teams building creative projects at
          scale.
        </p>
      </dialog>
    </section>
  )
}
