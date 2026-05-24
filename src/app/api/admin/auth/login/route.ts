import { NextRequest, NextResponse } from "next/server"

import {
  authenticateAdmin,
  createSessionToken,
  setSessionCookie,
} from "@/lib/admin/auth"
import { createAuditLog } from "@/lib/admin/audit"
import { checkRateLimit, getRateLimitKey } from "@/lib/admin/rate-limit"
import { AdminLoginSchema } from "@/lib/admin/zod-schemas"
import { getClientIp } from "@/lib/admin/api-utils"

export async function POST(request: NextRequest) {
  const ip = getClientIp(request)
  const rateKey = getRateLimitKey(ip, "/api/admin/auth/login")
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

  try {
    const body = await request.json()
    const parsed = AdminLoginSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid credentials format",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      )
    }

    const session = await authenticateAdmin(
      parsed.data.email,
      parsed.data.password
    )
    if (!session) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      )
    }

    const token = await createSessionToken(session)
    await setSessionCookie(token)

    await createAuditLog({
      adminId: session.id,
      action: "LOGIN",
      entityType: "AdminUser",
      entityId: session.id,
    })

    return NextResponse.json({
      user: {
        id: session.id,
        email: session.email,
        name: session.name,
        role: session.role,
      },
    })
  } catch (error) {
    console.error("Admin login error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
