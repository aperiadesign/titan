import { createHash, createHmac, timingSafeEqual } from "node:crypto"

/** The one shared password that opens the site. It comes from an environment variable, never from the code. */

export const LOGIN_PATH = "/login"
export const LOGIN_COOKIE = "titan_login"
export const LOGIN_DAYS = 30

export type Environment = Record<string, string | undefined>

/** The site is open only in `next dev` with no password set. A deployed site with no password stays locked. */
export const isOpen = (env: Environment) => !env.SITE_PASSWORD && env.NODE_ENV === "development"

/** The login cookie's value. A new password gives a new value, so each earlier login ends. */
export const loginToken = (password: string) => createHmac("sha256", password).update("titan-risk-login").digest("hex")

const digest = (value: string) => createHash("sha256").update(value).digest()

/** Compares in constant time, so the response time does not show how much of a guess is correct. */
const isSame = (a: string, b: string) => timingSafeEqual(digest(a), digest(b))

export const isPassword = (typed: string, env: Environment) => !!env.SITE_PASSWORD && isSame(typed, env.SITE_PASSWORD)

export const isLoggedIn = (cookie: string | undefined, env: Environment) =>
  !!env.SITE_PASSWORD && !!cookie && isSame(cookie, loginToken(env.SITE_PASSWORD))

const ORIGIN = "http://site.invalid"

/** The page to open after login. The address bar supplies it, so an address on another site becomes the home page. */
export function returnPath(next: unknown) {
  if (typeof next !== "string" || !next.startsWith("/") || !URL.canParse(next, ORIGIN)) return "/"
  const url = new URL(next, ORIGIN)
  // "/.//other.site" resolves to the path "//other.site", which a browser reads as another site.
  if (url.origin !== ORIGIN || url.pathname.startsWith("//") || url.pathname === LOGIN_PATH) return "/"
  return `${url.pathname}${url.search}`
}
