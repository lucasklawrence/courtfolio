/**
 * Where to send someone after sign-in, kept to this site.
 *
 * Shared by the login action (which remembers the page a visitor was sent
 * from) and the magic-link callback (which redirects there), so an attacker
 * cannot craft a sign-in that lands on an external URL.
 */

/** Cookie the login action sets to carry `next` through the magic-link round trip. */
export const AUTH_NEXT_COOKIE = 'cv-auth-next'

/** How long, in seconds, a remembered `next` stays valid: about a magic link's life. */
export const AUTH_NEXT_MAX_AGE_S = 60 * 60

/**
 * Restrict a post-sign-in destination to a same-origin path.
 *
 * @returns `raw` when it is a path on this site (`/wrapped/2026?skin=court`),
 *   otherwise `/`. Rejects schemes, protocol-relative `//host` and `/\host`
 *   forms, and anything that does not start with `/`.
 */
export function sanitizeNext(raw: string | null | undefined): string {
  if (!raw) return '/'
  if (!raw.startsWith('/')) return '/'
  // `//evil.com` and `/\evil.com` are both read by browsers as another host.
  if (raw.startsWith('//') || raw.startsWith('/\\')) return '/'
  return raw
}
