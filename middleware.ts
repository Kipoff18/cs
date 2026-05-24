import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server"
import { NextResponse } from "next/server"

import { COOKIE_NAME, verifySessionToken } from "@/lib/admin/auth"

const isProtectedRoute = createRouteMatcher([
  "/dashboard(.*)",
  "/api/protected(.*)",
])

const isAdminPanelRoute = createRouteMatcher(["/admin", "/admin/((?!login).*)"])

const isAdminApiRoute = createRouteMatcher(["/api/admin/((?!auth/login).*)"])

export default clerkMiddleware(async (auth, req) => {
  if (isProtectedRoute(req)) {
    auth.protect()
  }

  const isLoginPage = req.nextUrl.pathname === "/admin/login"
  const isAdminLoginApi = req.nextUrl.pathname === "/api/admin/auth/login"

  if (isAdminPanelRoute(req) && !isLoginPage) {
    const token = req.cookies.get(COOKIE_NAME)?.value
    const session = token ? await verifySessionToken(token) : null
    if (!session) {
      return NextResponse.redirect(new URL("/admin/login", req.url))
    }
  }

  if (isAdminApiRoute(req) && !isAdminLoginApi) {
    const token = req.cookies.get(COOKIE_NAME)?.value
    const session = token ? await verifySessionToken(token) : null
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
  }

  if (isLoginPage) {
    const token = req.cookies.get(COOKIE_NAME)?.value
    const session = token ? await verifySessionToken(token) : null
    if (session) {
      return NextResponse.redirect(new URL("/admin", req.url))
    }
  }

  return NextResponse.next()
})

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
}
