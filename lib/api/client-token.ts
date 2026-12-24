import { createHash, timingSafeEqual } from 'node:crypto'

import { NextResponse } from 'next/server'

import { ADMIN_WRITES_UNAVAILABLE } from '@/lib/auth/require-admin'
import { canPerformAdminWrites } from '@/lib/supabase/admin'

/**
 * Name of the server env var holding the bearer token for the personal-client
 * set routes (`/api/client/weight-room/sets`). Unset means those routes refuse
 * every request.
 */
export const CLIENT_TOKEN_ENV = 'WEIGHT_ROOM_CLIENT_TOKEN'

/**
 * Shortest token the routes will accept as configured. A value shorter than
 * this is treated as unset, so a placeholder left in the environment cannot
 * become a guessable credential.
 */
export const CLIENT_TOKEN_MIN_LENGTH = 32

/**
 * Result of {@link requireClientToken}: either the request may proceed, or
 * `response` is ready to return as it is.
 */
export type ClientTokenCheck = { ok: true } | { ok: false; response: NextResponse }

/** SHA-256 of a string, so two values of any length compare in constant time. */
function digest(value: string): Buffer {
  return createHash('sha256').update(value, 'utf8').digest()
}

/**
 * Authorise a request to the personal-client set routes by its
 * `Authorization: Bearer <token>` header.
 *
 * This is separate from the browser admin session on purpose: it reads no
 * cookie, and the token opens the set routes and nothing else.
 *
 * - **Default deny.** With {@link CLIENT_TOKEN_ENV} unset, blank or shorter
 *   than {@link CLIENT_TOKEN_MIN_LENGTH}, every request is refused with the
 *   same 401 a wrong token gets, so the answer does not reveal how the
 *   deployment is configured.
 * - **Constant time.** Both sides are hashed before `timingSafeEqual`, so
 *   neither the token's bytes nor its length can be recovered from timing.
 * - **Capability after auth.** A deployment without write credentials answers
 *   503, but only to a caller that already presented the right token.
 *
 * @param request The incoming request; only its `Authorization` header is read.
 */
export function requireClientToken(request: Request): ClientTokenCheck {
  const refused: ClientTokenCheck = {
    ok: false,
    response: NextResponse.json(
      { error: 'A valid bearer token is required.', code: 'unauthorized' },
      { status: 401, headers: { 'WWW-Authenticate': 'Bearer' } }
    ),
  }

  const expected = process.env[CLIENT_TOKEN_ENV]?.trim() ?? ''
  const header = request.headers.get('authorization') ?? ''
  const match = /^Bearer (.+)$/.exec(header)
  const presented = match ? match[1].trim() : ''

  // Compare even when nothing is configured, so the unset case takes the same
  // path and time as a wrong token.
  const configured = expected.length >= CLIENT_TOKEN_MIN_LENGTH
  const same = timingSafeEqual(digest(presented), digest(configured ? expected : '\u0000unset'))
  if (!configured || !same || presented === '') return refused

  if (!canPerformAdminWrites()) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: ADMIN_WRITES_UNAVAILABLE, code: 'unavailable' },
        { status: 503 }
      ),
    }
  }
  return { ok: true }
}
