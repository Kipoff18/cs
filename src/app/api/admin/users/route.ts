import { NextRequest, NextResponse } from "next/server"

import { requireAdmin, jsonError } from "@/lib/admin/api-utils"
import { hashPassword } from "@/lib/admin/auth"
import { createAuditLog } from "@/lib/admin/audit"
import { canManageUsers } from "@/lib/admin/permissions"
import { AdminUserCreateSchema } from "@/lib/admin/zod-schemas"
import prisma from "@/lib/prisma"

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request, "users:read")
  if (auth instanceof NextResponse) return auth

  if (!canManageUsers(auth.session.role)) {
    return jsonError("Forbidden", 403)
  }

  const users = await prisma.adminUser.findMany({
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      createdAt: true,
      lastLoginAt: true,
    },
    orderBy: { createdAt: "desc" },
  })

  return NextResponse.json({ users })
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request, "users:write")
  if (auth instanceof NextResponse) return auth

  if (!canManageUsers(auth.session.role)) {
    return jsonError("Forbidden", 403)
  }

  try {
    const body = await request.json()
    const parsed = AdminUserCreateSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const existing = await prisma.adminUser.findUnique({
      where: { email: parsed.data.email },
    })
    if (existing) return jsonError("Email already exists", 409)

    const passwordHash = await hashPassword(parsed.data.password)
    const user = await prisma.adminUser.create({
      data: {
        email: parsed.data.email,
        name: parsed.data.name,
        role: parsed.data.role,
        passwordHash,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
      },
    })

    await createAuditLog({
      adminId: auth.session.id,
      action: "CREATE",
      entityType: "AdminUser",
      entityId: user.id,
    })

    return NextResponse.json(user, { status: 201 })
  } catch (error) {
    console.error("Create admin user error:", error)
    return jsonError("Failed to create admin user", 500)
  }
}
