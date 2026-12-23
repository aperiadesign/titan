// What src/proxy.ts does with a request: a visitor who is not logged in goes to Login, and only the current password's
// cookie opens a page. The hook resolves the "@/" alias and Next.js's "next/server", which Node does not resolve alone.

import { afterEach, test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import { registerHooks } from "node:module"
import { pathToFileURL } from "node:url"

const ROOT = path.join(import.meta.dirname, "..")
registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith("@/")) return next(pathToFileURL(path.join(ROOT, "src", `${specifier.slice(2)}.ts`)).href, context)
    return next(specifier === "next/server" ? "next/server.js" : specifier, context)
  },
})
const { NextRequest } = await import("next/server.js")
const { proxy } = await import("../src/proxy.ts")
const { LOGIN_COOKIE, loginToken } = await import("../src/lib/site-password.ts")

const { NODE_ENV, SITE_PASSWORD } = process.env
const setOrDelete = (name, value) => (value === undefined ? delete process.env[name] : (process.env[name] = value))
afterEach(() => {
  setOrDelete("NODE_ENV", NODE_ENV)
  setOrDelete("SITE_PASSWORD", SITE_PASSWORD)
})

function respond(address, { env = "production", password, cookie } = {}) {
  setOrDelete("NODE_ENV", env)
  setOrDelete("SITE_PASSWORD", password)
  const headers = cookie ? { cookie: `${LOGIN_COOKIE}=${cookie}` } : {}
  return proxy(new NextRequest(`http://localhost${address}`, { headers }))
}

/** Where the proxy sends a request, or null when it lets the request through. */
function sentTo(address, options) {
  const location = respond(address, options).headers.get("location")
  return location && location.replace("http://localhost", "")
}

test("a visitor who is not logged in goes to Login, which knows the page to return to", () => {
  assert.equal(sentTo("/", { password: "pw" }), "/login")
  assert.equal(sentTo("/queues/q1?status=new", { password: "pw" }), "/login?next=%2Fqueues%2Fq1%3Fstatus%3Dnew")
  assert.equal(sentTo("/queues", { password: "pw", cookie: loginToken("old") }), "/login?next=%2Fqueues")
  assert.equal(sentTo("/queues"), "/login?next=%2Fqueues", "A deployed site with no password must stay locked")
})

test("Login, a logged-in visitor and next dev with no password go through", () => {
  assert.equal(sentTo("/login", { password: "pw" }), null)
  assert.equal(sentTo("/queues", { password: "pw", cookie: loginToken("pw") }), null)
  assert.equal(sentTo("/queues", { env: "development" }), null)
})

test("the browser keeps no copy of a page behind the login, so Back does not show it after Log Out", () => {
  const response = respond("/queues", { password: "pw", cookie: loginToken("pw") })
  assert.match(response.headers.get("cache-control") ?? "", /no-store/)
})

// The proxy skips /_next/static/, so an unknown address there gets the app's 404 with no login. A catch-all page or a
// not-found page that shows the sidebar would give that visitor the app's shell and the scripts with its data.
test("the 404 for an unknown address shows nothing from the app", () => {
  const routes = fs.readdirSync(path.join(ROOT, "src/app"), { recursive: true }).map(String)
  const catchAll = routes.filter((route) => /^(\([^/]+\)\/)*\[\[?\.\.\./.test(route))
  assert.deepEqual(catchAll, [], "Remove the top-level catch-all page: it opens the app's shell at /_next/static/x with no login")
  assert.ok(!routes.includes("not-found.tsx") && !routes.includes("global-not-found.tsx"),
    "Keep Next.js's own 404 for unknown addresses: a custom one shows at /_next/static/x with no login")
})
