// The shared password that opens the site (src/lib/site-password.ts), and the pages that src/proxy.ts puts behind it.
// Node runs the TypeScript as it is: site-password.ts imports only from Node.

import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"

import { isLoggedIn, isOpen, isPassword, loginToken, returnPath } from "../src/lib/site-password.ts"

const read = (file) => fs.readFileSync(path.join(import.meta.dirname, "..", file), "utf8")
const SET = { NODE_ENV: "production", SITE_PASSWORD: "correct horse" }

test("only the exact password is accepted", () => {
  assert.ok(isPassword("correct horse", SET))
  for (const typed of ["", "correct", "Correct horse", "correct horse "]) assert.ok(!isPassword(typed, SET), `"${typed}" was accepted`)
})

test("only the current password's cookie is accepted, and it does not hold the password", () => {
  const token = loginToken(SET.SITE_PASSWORD)
  assert.ok(isLoggedIn(token, SET))
  assert.ok(!token.includes(SET.SITE_PASSWORD))
  for (const cookie of [undefined, "", "1", SET.SITE_PASSWORD, loginToken("old password")]) assert.ok(!isLoggedIn(cookie, SET))
})

test("a deployed site with no password stays locked", () => {
  for (const SITE_PASSWORD of [undefined, ""]) {
    const env = { NODE_ENV: "production", SITE_PASSWORD }
    assert.ok(!isOpen(env), "Open the site without a password only in next dev")
    assert.ok(!isPassword("", env))
    assert.ok(!isLoggedIn(loginToken(""), env))
  }
})

test("next dev is open until a password is set", () => {
  assert.ok(isOpen({ NODE_ENV: "development" }))
  assert.ok(!isOpen({ NODE_ENV: "development", SITE_PASSWORD: "x" }))
})

test("login returns to the page that was asked for, on this site only", () => {
  assert.equal(returnPath("/queues/q1?status=new"), "/queues/q1?status=new")
  for (const next of [undefined, ["/a", "/b"], "", "queues", "https://other.site", "//other.site/queues", "/\\other.site/queues", "/.//other.site", "/\t/other.site", "javascript:alert(1)", "/login", "/login?next=/login"])
    assert.equal(returnPath(next), "/", `${JSON.stringify(next)} must open the home page`)
})

test("the proxy runs on every page, and skips only the files that load without a login", () => {
  const source = read("src/proxy.ts").match(/matcher: \["([^"]+)"\]/)?.[1]
  assert.ok(source, "Keep proxy.ts's matcher as one string in an array, so this test can read it")
  const matcher = new RegExp(`^${source.replaceAll("\\\\", "\\")}$`)
  for (const page of ["/", "/login", "/queues", "/queues/q1/merchants/m1", "/merchants", "/brand/x", "/brand/titan-risk.svg/x", "/brand/titan-risk.svgx", "/_next/image", "/_next/staticx", "/favicon.ico/x"])
    assert.match(page, matcher, `${page} must go through the proxy`)
  const images = fs.readdirSync(path.join(import.meta.dirname, "../public/brand"))
    .filter((name) => !name.startsWith("."))
    .map((name) => `/brand/${name}`)
  for (const file of ["/_next/static/chunks/a.js", "/favicon.ico", ...images])
    assert.doesNotMatch(file, matcher, `${file} loads without a login: name it in full in proxy.ts's matcher`)
})
