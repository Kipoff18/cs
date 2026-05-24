import type { Prisma } from "@prisma/client"

import prisma from "@/lib/prisma"

interface AuditParams {
  adminId: string
  action: string
  entityType: string
  entityId?: string
  details?: Prisma.InputJsonValue
}

export async function createAuditLog(params: AuditParams): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        adminId: params.adminId,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId,
        details: params.details,
      },
    })
  } catch (error) {
    console.error("Failed to create audit log:", error)
  }
}
