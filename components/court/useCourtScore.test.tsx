import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useCourtScore } from './useCourtScore'

const key = 'courtfolio:court-score'

afterEach(() => {
  vi.restoreAllMocks()
  window.localStorage.clear()
})

describe('court score', () => {
  it('renders zero on the server without reading or overwriting a saved score', () => {
    window.localStorage.setItem(key, '12')
    const get = vi.spyOn(Storage.prototype, 'getItem')
    function Score() {
      return <span>{useCourtScore().score}</span>
    }
    expect(renderToString(<Score />)).toBe('<span>0</span>')
    expect(get).not.toHaveBeenCalled()
    const { result } = renderHook(useCourtScore)
    expect(result.current.score).toBe(12)
  })

  it('counts each basket once across batched calls, strict mode renders and room visits', () => {
    const set = vi.spyOn(Storage.prototype, 'setItem')
    const { result, rerender, unmount } = renderHook(useCourtScore, { wrapper: StrictMode })
    const { addPoints, resetScore } = result.current
    expect(result.current.score).toBe(0)
    act(() => {
      addPoints(3)
      addPoints(2)
    })
    rerender()
    expect(result.current.score).toBe(5)
    expect(result.current.addPoints).toBe(addPoints)
    expect(result.current.resetScore).toBe(resetScore)
    unmount()
    const next = renderHook(useCourtScore)
    expect(next.result.current.score).toBe(5)
    expect(window.localStorage.getItem(key)).toBe('5')
    expect(set).toHaveBeenCalledTimes(2)
  })

  it('resets the total for all mounted views without clearing the tunnel preference', () => {
    window.localStorage.setItem('hasSeenIntro', 'true')
    const first = renderHook(useCourtScore)
    const second = renderHook(useCourtScore)
    act(() => first.result.current.addPoints(3))
    expect(second.result.current.score).toBe(3)
    act(() => second.result.current.resetScore())
    expect(first.result.current.score).toBe(0)
    expect(window.localStorage.getItem(key)).toBeNull()
    expect(window.localStorage.getItem('hasSeenIntro')).toBe('true')
  })

  it('reads another tab’s total before adding the next basket', () => {
    const { result } = renderHook(useCourtScore)
    act(() => {
      window.localStorage.setItem(key, '7')
      window.dispatchEvent(new StorageEvent('storage', { key, newValue: '7' }))
    })
    expect(result.current.score).toBe(7)
    act(() => result.current.addPoints(2))
    expect(result.current.score).toBe(9)
  })

  it.each(['-3', '1.5', '0x10', 'NaN', '9007199254740992'])(
    'recovers from invalid saved points %s',
    raw => {
      window.localStorage.setItem(key, raw)
      const { result } = renderHook(useCourtScore)
      expect(result.current.score).toBe(0)
      act(() => result.current.addPoints(2))
      expect(window.localStorage.getItem(key)).toBe('2')
    }
  )

  it('preserves the latest saved total when storage becomes unavailable mid-game', () => {
    window.localStorage.setItem(key, '12')
    const { result } = renderHook(useCourtScore)
    expect(result.current.score).toBe(12)
    const denied = vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('Storage blocked', 'SecurityError')
    })
    act(() => result.current.addPoints(2))
    expect(result.current.score).toBe(14)
    denied.mockRestore()
    act(() => result.current.addPoints(3))
    expect(window.localStorage.getItem(key)).toBe('17')
  })

  it('keeps the tab playable while storage is unavailable and saves again after recovery', () => {
    const denied = vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('Storage blocked', 'SecurityError')
    })
    const { result, unmount } = renderHook(useCourtScore)
    act(() => result.current.resetScore())
    act(() => result.current.addPoints(3))
    expect(result.current.score).toBe(3)
    unmount()
    const next = renderHook(useCourtScore)
    expect(next.result.current.score).toBe(3)
    denied.mockRestore()
    act(() => next.result.current.addPoints(2))
    expect(window.localStorage.getItem(key)).toBe('5')
  })

  it('uses the new in-memory total when storage is full and resets the stale value', () => {
    window.localStorage.setItem(key, '8')
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Storage full', 'QuotaExceededError')
    })
    const { result } = renderHook(useCourtScore)
    act(() => result.current.addPoints(3))
    expect(result.current.score).toBe(11)
    act(() => result.current.resetScore())
    expect(result.current.score).toBe(0)
    expect(window.localStorage.getItem(key)).toBeNull()
  })
})
