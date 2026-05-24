import { NextResponse } from "next/server"

import { clearSessionCookie, getSessionFromCookies } from "@/lib/admin/auth"
import { createAuditLog } from "@/lib/admin/audit"

export async function POST() {
  const session = await getSessionFromCookies()
  if (session) {
    await createAuditLog({
      adminId: session.id,
      action: "LOGOUT",
      entityType: "AdminUser",
      entityId: session.id,
    })
  }
  await clearSessionCookie()
  return NextResponse.json({ success: true })
}
