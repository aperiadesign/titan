"use server"

import { cookies } from "next/headers"

import { isPassword, LOGIN_COOKIE, LOGIN_DAYS, loginToken } from "@/lib/site-password"

/** Sets the login cookie when the password is correct, and returns whether it is. */
export async function login(password: string) {
  if (typeof password !== "string" || !isPassword(password, process.env)) return false
  const store = await cookies()
  store.set(LOGIN_COOKIE, loginToken(password), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: LOGIN_DAYS * 24 * 60 * 60,
  })
  return true
}

/** Ends the login in this browser. */
export async function logout() {
  const store = await cookies()
  store.delete(LOGIN_COOKIE)
}
