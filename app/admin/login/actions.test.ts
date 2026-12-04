import { beforeEach, describe, expect, it, vi } from 'vitest'

import { sendMagicLink } from './actions'

/**
 * The login action's `next` handling: it remembers a same-site destination in
 * the `cv-auth-next` cookie for `/auth/callback`, forgets a stale one, and
 * leaves the cookie alone when the magic link could not be sent.
 */

const signInWithOtp = vi.fn()
const jar = { set: vi.fn(), delete: vi.fn() }

vi.mock('next/headers', () => ({
  headers: async () => new Headers({ host: 'localhost:3000' }),
  cookies: async () => jar,
}))

vi.mock('@/lib/supabase/server', () => ({
  createServerSupabaseClient: async () => ({ auth: { signInWithOtp } }),
}))

vi.mock('@/lib/telemetry/client', () => ({ emitEvent: vi.fn(), flush: vi.fn() }))
vi.mock('@/lib/telemetry/with-telemetry', () => ({ scheduleFlush: vi.fn() }))

beforeEach(() => {
  signInWithOtp.mockReset()
  jar.set.mockReset()
  jar.delete.mockReset()
})

describe('sendMagicLink', () => {
  it('remembers a same-site next in the cookie', async () => {
    signInWithOtp.mockResolvedValueOnce({ error: null })

    expect(await sendMagicLink('me@example.com', '/wrapped/2026')).toEqual({ ok: true })

    expect(jar.set).toHaveBeenCalledWith(
      'cv-auth-next',
      '/wrapped/2026',
      expect.objectContaining({ httpOnly: true, sameSite: 'lax', path: '/', secure: false })
    )
    expect(signInWithOtp).toHaveBeenCalledWith({
      email: 'me@example.com',
      options: { emailRedirectTo: 'http://localhost:3000/auth/callback' },
    })
  })

  it.each([[undefined], ['https://evil.example'], ['/\t/evil.example']])(
    'forgets any stale destination when next is %j',
    async next => {
      signInWithOtp.mockResolvedValueOnce({ error: null })

      await sendMagicLink('me@example.com', next)

      expect(jar.set).not.toHaveBeenCalled()
      expect(jar.delete).toHaveBeenCalledWith('cv-auth-next')
    }
  )

  it('leaves the cookie alone when the link was not sent', async () => {
    signInWithOtp.mockResolvedValueOnce({ error: { message: 'rate limited' } })

    expect(await sendMagicLink('me@example.com', '/wrapped/2026')).toEqual({
      ok: false,
      error: 'rate limited',
    })
    expect(jar.set).not.toHaveBeenCalled()
    expect(jar.delete).not.toHaveBeenCalled()
  })
})
