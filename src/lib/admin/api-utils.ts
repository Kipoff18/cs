import { NextRequest, NextResponse } from "next/server"

import { getSessionFromRequest } from "@/lib/admin/auth"
import { hasPermission } from "@/lib/admin/permissions"
import { getRateLimitKey, checkRateLimit } from "@/lib/admin/rate-limit"
import type { AdminSession, Permission } from "@/lib/admin/types"

export function jsonError(message: string, status: number): NextResponse {
  return NextResponse.json({ error: message }, { status })
}

export async function requireAdmin(
  request: NextRequest,
  permission?: Permission
): Promise<{ session: AdminSession } | NextResponse> {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"

  const rateKey = getRateLimitKey(ip, request.nextUrl.pathname)
  const rateCheck = checkRateLimit(rateKey)
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: "Too many requests" },
      {
        status: 429,
        headers: { "Retry-After": String(rateCheck.retryAfter ?? 60) },
      }
    )
  }

  const session = await getSessionFromRequest(request)
  if (!session) {
    return jsonError("Unauthorized", 401)
  }

  if (permission && !hasPermission(session.role, permission)) {
    return jsonError("Forbidden", 403)
  }

  return { session }
}

export function getClientIp(request: NextRequest): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  )
}
