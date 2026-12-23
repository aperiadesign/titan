// The login cookie that src/app/login/actions.ts sets and removes. The hooks resolve the "@/" alias, and put a plain
// Map in place of Next.js's cookies, which work only inside a request.

import { after, beforeEach, test } from "node:test"
import assert from "node:assert/strict"
import path from "node:path"
import { registerHooks } from "node:module"
import { pathToFileURL } from "node:url"

const SRC = path.join(import.meta.dirname, "../src")
const COOKIES = `data:text/javascript,export const cookies = async () => ({
  set: (name, value, options) => globalThis.testCookies.set(name, { value, options }),
  delete: (name) => globalThis.testCookies.delete(name),
})`.replaceAll("\n", " ")
registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "next/headers") return { url: COOKIES, shortCircuit: true }
    return next(specifier.startsWith("@/") ? pathToFileURL(path.join(SRC, `${specifier.slice(2)}.ts`)).href : specifier, context)
  },
})
const { login, logout } = await import("../src/app/login/actions.ts")
const { isLoggedIn, LOGIN_COOKIE } = await import("../src/lib/site-password.ts")

const before = process.env.SITE_PASSWORD
beforeEach(() => {
  globalThis.testCookies = new Map()
  process.env.SITE_PASSWORD = "pw"
})
after(() => (before === undefined ? delete process.env.SITE_PASSWORD : (process.env.SITE_PASSWORD = before)))

test("the correct password sets a cookie that opens the site and that no script can read", async () => {
  assert.equal(await login("pw"), true)
  const { value, options } = globalThis.testCookies.get(LOGIN_COOKIE)
  assert.ok(isLoggedIn(value, process.env))
  assert.equal(options.httpOnly, true)
  assert.equal(options.path, "/")
})

test("any other password sets no cookie", async () => {
  for (const typed of ["", "PW", undefined, { length: 2 }]) assert.equal(await login(typed), false)
  assert.equal(globalThis.testCookies.size, 0)
})

test("Log Out removes the login cookie", async () => {
  await login("pw")
  await logout()
  assert.equal(globalThis.testCookies.has(LOGIN_COOKIE), false)
})
