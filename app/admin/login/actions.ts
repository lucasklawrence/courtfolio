'use server'

import { cookies, headers } from 'next/headers'

import { AUTH_NEXT_COOKIE, AUTH_NEXT_MAX_AGE_S, sanitizeNext } from '@/lib/auth/next-path'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { emitEvent } from '@/lib/telemetry/client'
import { scheduleFlush } from '@/lib/telemetry/with-telemetry'

/** Discriminated result of {@link sendMagicLink}. */
export type SendMagicLinkResult = { ok: true } | { ok: false; error: string }

/**
 * Server action: send a Supabase Auth OTP magic link to `email`.
 *
 * The link's `emailRedirectTo` points at this site's `/auth/callback`
 * route on the same origin so the user lands back here after clicking.
 * Whether the email is on the admin allowlist is enforced at the
 * route-handler layer ({@link requireAdmin}); a non-admin can sign in
 * but every `/api/admin/*` call will return 403.
 *
 * Every code path returns the declared {@link SendMagicLinkResult}
 * shape — thrown errors from the Supabase client, env-var validation,
 * or origin-resolution are caught and surfaced as `{ ok: false }` so
 * the caller's UI never sees a server-action exception.
 *
 * When `next` is given, it is remembered in the `cv-auth-next` cookie
 * so `/auth/callback` can send the visitor back to the page that asked
 * them to sign in. A cookie rather than a query string on
 * `emailRedirectTo`, which would have to match Supabase's redirect
 * allowlist exactly.
 *
 * @param email Email entered into the login form.
 * @param next Same-site path to return to after sign-in; anything else
 *   is ignored (see {@link sanitizeNext}).
 * @returns `{ ok: true }` on success, `{ ok: false, error }` on a
 *   Supabase error (e.g. malformed email, rate-limited) or any
 *   thrown exception during the request.
 */
export async function sendMagicLink(email: string, next?: string): Promise<SendMagicLinkResult> {
  const startedAt = performance.now()
  const result = await sendMagicLinkImpl(email, next)
  // One telemetry event per action invocation (#220). Only the outcome and
  // duration are emitted — never the email or the error message, both of
  // which can carry the user's address (PII rule).
  emitEvent('action send_magic_link', {
    status: result.ok ? 'ok' : 'error',
    durationMs: Math.round(performance.now() - startedAt),
  })
  scheduleFlush()
  return result
}

/** Untimed body of {@link sendMagicLink}; see its JSDoc for the contract. */
async function sendMagicLinkImpl(email: string, next?: string): Promise<SendMagicLinkResult> {
  const trimmed = email.trim()
  if (!trimmed) {
    return { ok: false, error: 'Enter an email.' }
  }
  try {
    const supabase = await createServerSupabaseClient()
    const origin = await getRequestOrigin()
    const { error } = await supabase.auth.signInWithOtp({
      email: trimmed,
      options: {
        emailRedirectTo: `${origin}/auth/callback`,
      },
    })
    if (error) {
      return { ok: false, error: error.message }
    }
    // Remember where to return to, or forget a stale destination from an
    // earlier sign-in attempt so it can't hijack this one.
    const destination = sanitizeNext(next)
    const jar = await cookies()
    if (destination === '/') {
      jar.delete(AUTH_NEXT_COOKIE)
    } else {
      jar.set(AUTH_NEXT_COOKIE, destination, {
        httpOnly: true,
        sameSite: 'lax',
        secure: origin.startsWith('https://'),
        path: '/',
        maxAge: AUTH_NEXT_MAX_AGE_S,
      })
    }
    return { ok: true }
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to send magic link right now.',
    }
  }
}

/**
 * Resolve the request's origin from headers. Vercel always sets
 * `x-forwarded-proto`; local dev (regardless of whether the host
 * resolves as `localhost`, `127.0.0.1`, or another loopback variant
 * the e2e harness might use) never does. Default to `http` when the
 * header is absent so dev redirects don't try TLS.
 *
 * @throws Error when the `host` header is missing — this should never
 *   happen on a real request and indicates a misconfigured proxy.
 */
async function getRequestOrigin(): Promise<string> {
  const h = await headers()
  const host = h.get('host')
  const proto = h.get('x-forwarded-proto') ?? 'http'
  if (!host) {
    throw new Error('Cannot determine request origin (missing host header).')
  }
  return `${proto}://${host}`
}
