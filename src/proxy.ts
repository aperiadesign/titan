import { NextResponse, type NextRequest } from "next/server"

import { isLoggedIn, isOpen, LOGIN_COOKIE, LOGIN_PATH } from "@/lib/site-password"

/** Sends each visitor who is not logged in to Login, before any page renders. */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  if (pathname === LOGIN_PATH || isOpen(process.env)) return NextResponse.next()
  if (isLoggedIn(request.cookies.get(LOGIN_COOKIE)?.value, process.env)) {
    // The browser keeps no copy of the page, so Back does not show it after Log Out.
    return NextResponse.next({ headers: { "Cache-Control": "private, no-store" } })
  }

  const login = new URL(LOGIN_PATH, request.url)
  if (pathname !== "/") login.searchParams.set("next", `${pathname}${search}`)
  return NextResponse.redirect(login)
}

export const config = {
  // These files load without a login: the scripts and styles that Login needs, the tab's icon, and the brand images,
  // which Next.js's image optimizer requests with no cookie. Name each image in full, never by its folder.
  matcher: ["/((?!_next/static/|brand/titan-risk\\.svg$|brand/visionweb-logo\\.png$|favicon\\.ico$).*)"],
}
