import { NextRequest, NextResponse } from "next/server"

import { requireAdmin, jsonError } from "@/lib/admin/api-utils"
import { createAuditLog } from "@/lib/admin/audit"
import {
  AdminCommentFilterSchema,
  AdminCommentDeleteSchema,
  AdminBlockUserSchema,
  AdminCommentReportSchema,
  AdminReportResolveSchema,
} from "@/lib/admin/zod-schemas"
import prisma from "@/lib/prisma"

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request, "comments:read")
  if (auth instanceof NextResponse) return auth

  const params = Object.fromEntries(request.nextUrl.searchParams)
  const parsed = AdminCommentFilterSchema.safeParse(params)
  if (!parsed.success) {
    return jsonError("Invalid query parameters", 400)
  }

  const { page, perPage, postSlug, sort } = parsed.data
  const skip = (page - 1) * perPage
  const where = postSlug ? { postSlug } : {}

  const [comments, total, pendingReports] = await Promise.all([
    prisma.comment.findMany({
      where,
      include: { user: true, reports: { where: { status: "PENDING" } } },
      orderBy: { createdAt: sort === "oldest" ? "asc" : "desc" },
      skip,
      take: perPage,
    }),
    prisma.comment.count({ where }),
    prisma.commentReport.count({ where: { status: "PENDING" } }),
  ])

  return NextResponse.json({
    comments,
    pendingReports,
    pagination: {
      page,
      perPage,
      total,
      totalPages: Math.ceil(total / perPage),
    },
  })
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAdmin(request, "comments:write")
  if (auth instanceof NextResponse) return auth

  try {
    const body = await request.json().catch(() => ({}))
    const parsed = AdminCommentDeleteSchema.safeParse(body)
    if (!parsed.success) {
      return jsonError("Reason is required", 400)
    }

    const id =
      request.nextUrl.searchParams.get("id") ||
      (body as { id?: string | number }).id
    if (!id) return jsonError("Comment id is required", 400)

    const commentId = parseInt(String(id), 10)
    if (isNaN(commentId)) return jsonError("Invalid comment id", 400)

    await prisma.comment.delete({ where: { id: commentId } })

    await createAuditLog({
      adminId: auth.session.id,
      action: "DELETE",
      entityType: "Comment",
      entityId: String(commentId),
      details: { reason: parsed.data.reason },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Delete comment error:", error)
    return jsonError("Failed to delete comment", 500)
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request, "comments:write")
  if (auth instanceof NextResponse) return auth

  try {
    const body = await request.json()
    const action = body.action as string

    if (action === "block_user") {
      const parsed = AdminBlockUserSchema.safeParse(body)
      if (!parsed.success) return jsonError("Invalid block user data", 400)

      await prisma.blockedUser.upsert({
        where: { userId: parsed.data.userId },
        create: {
          userId: parsed.data.userId,
          reason: parsed.data.reason,
          blockedBy: auth.session.id,
        },
        update: {
          reason: parsed.data.reason,
          blockedBy: auth.session.id,
        },
      })

      await createAuditLog({
        adminId: auth.session.id,
        action: "BLOCK_USER",
        entityType: "BlogUser",
        entityId: parsed.data.userId,
        details: { reason: parsed.data.reason },
      })

      return NextResponse.json({ success: true })
    }

    if (action === "report") {
      const parsed = AdminCommentReportSchema.safeParse(body)
      if (!parsed.success) return jsonError("Invalid report data", 400)

      const report = await prisma.commentReport.create({
        data: {
          commentId: parsed.data.commentId,
          reason: parsed.data.reason,
          reporterId: auth.session.id,
        },
      })

      return NextResponse.json(report, { status: 201 })
    }

    if (action === "resolve_report") {
      const parsed = AdminReportResolveSchema.safeParse(body)
      if (!parsed.success) return jsonError("Invalid resolve data", 400)

      const reportId = body.reportId as string
      if (!reportId) return jsonError("Report id is required", 400)

      const report = await prisma.commentReport.update({
        where: { id: reportId },
        data: {
          status: parsed.data.status,
          resolution: parsed.data.resolution,
          resolvedBy: auth.session.id,
          resolvedAt: new Date(),
        },
      })

      if (parsed.data.status === "RESOLVED" && body.deleteComment) {
        await prisma.comment.delete({ where: { id: report.commentId } })
      }

      await createAuditLog({
        adminId: auth.session.id,
        action: "RESOLVE_REPORT",
        entityType: "CommentReport",
        entityId: reportId,
        details: parsed.data,
      })

      return NextResponse.json(report)
    }

    return jsonError("Unknown action", 400)
  } catch (error) {
    console.error("Comment action error:", error)
    return jsonError("Failed to process action", 500)
  }
}
