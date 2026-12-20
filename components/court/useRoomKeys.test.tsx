import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { expect, it } from 'vitest'
import { useRoomKeys } from './useRoomKeys'

function Room() {
  const [index, setIndex] = useState(0)
  const step = (delta: number) => setIndex(i => (i + delta + 3) % 3)
  const selectedRef = useRoomKeys(step, step)
  return (
    <main id="main">
      <div data-room="test">
        <header>
          <a href="#main">Home Court</a>
        </header>
        {['One', 'Two', 'Three'].map((name, i) => (
          <button
            key={name}
            ref={i === index ? selectedRef : undefined}
            type="button"
            aria-pressed={i === index}
            onClick={() => setIndex(i)}
          >
            {name}
          </button>
        ))}
        <button type="button" onClick={() => step(1)}>
          Next item
        </button>
        <dialog open>
          <button type="button">Close</button>
        </dialog>
        <footer>
          <a href="#projects">Binder</a>
        </footer>
      </div>
    </main>
  )
}

it('leaves links outside the scene, dialogs and modified keys alone', () => {
  render(<Room />)
  for (const target of [...screen.getAllByRole('link'), screen.getByText('Close')]) {
    target.focus()
    expect(fireEvent.keyDown(target, { key: 'ArrowRight' })).toBe(true)
    expect(fireEvent.keyDown(target, { key: 's' })).toBe(true)
  }
  expect(fireEvent.keyDown(document.body, { key: 'ArrowRight', altKey: true })).toBe(true)
  expect(screen.getByText('One')).toHaveAttribute('aria-pressed', 'true')
})

it('moves item focus by keyboard but keeps repeated caption controls in place', () => {
  render(<Room />)
  fireEvent.keyDown(document.body, { key: 'ArrowRight' })
  const two = screen.getByText('Two')
  expect(two).toHaveAttribute('aria-pressed', 'true')
  two.focus()
  fireEvent.keyDown(two, { key: 's' })
  expect(screen.getByText('Three')).toHaveFocus()
  const next = screen.getByRole('button', { name: 'Next item' })
  next.focus()
  fireEvent.keyDown(next, { key: 'd' })
  expect(screen.getByText('One')).toHaveAttribute('aria-pressed', 'true')
  expect(next).toHaveFocus()
})
