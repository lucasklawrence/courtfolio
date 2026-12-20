import { render } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import { useCourtGame } from './useCourtGame'

function Entrance() {
  const { look, floor, player, playerAnchor, catAnchor } = useCourtGame(true, false)
  return (
    <div ref={floor} data-arriving={look.arriving}>
      <div ref={playerAnchor}>
        <div ref={player} />
      </div>
      <div ref={catAnchor} />
    </div>
  )
}

afterEach(() => vi.unstubAllGlobals())

it.each([false, true])('hydrates the requested entrance with reduced motion set to %s', matches => {
  vi.stubGlobal('matchMedia', () => ({
    matches,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    }
  )
  const container = document.createElement('div')
  container.innerHTML = renderToString(<Entrance />)
  render(<Entrance />, { container, hydrate: true })
  expect(container.firstElementChild).toHaveAttribute('data-arriving', String(!matches))
})
