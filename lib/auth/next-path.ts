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

/** A throwaway origin to resolve candidates against; never contacted. */
const PROBE_ORIGIN = 'http://next-path.invalid'

/**
 * Restrict a post-sign-in destination to a same-origin path.
 *
 * Prefix checks alone are not enough: the URL parser drops tabs and
 * newlines and reads `\` as `/`, so `/<tab>/evil.com` and `/\evil.com` both
 * resolve to another host. The candidate is therefore resolved the way the
 * redirect will resolve it, and kept only if it stays on this origin.
 *
 * @returns The path (with query and hash) when `raw` resolves to a path on
 *   this site, e.g. `/wrapped/2026?skin=court`; otherwise `/`.
 */
export function sanitizeNext(raw: string | null | undefined): string {
  if (!raw || !raw.startsWith('/')) return '/'
  let url: URL
  try {
    url = new URL(raw, PROBE_ORIGIN)
  } catch {
    return '/'
  }
  if (url.origin !== PROBE_ORIGIN) return '/'
  return `${url.pathname}${url.search}${url.hash}`
}
