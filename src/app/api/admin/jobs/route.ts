import { NextRequest, NextResponse } from "next/server"

import { requireAdmin, jsonError } from "@/lib/admin/api-utils"
import { createAuditLog } from "@/lib/admin/audit"
import { sendJobStatusEmail } from "@/lib/admin/email"
import {
  AdminJobFilterSchema,
  AdminJobUpdateSchema,
  AdminJobBulkSchema,
} from "@/lib/admin/zod-schemas"
import prisma from "@/lib/prisma"

function slugify(title: string, company: string): string {
  return `${title}-${company}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 80)
}

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request, "jobs:read")
  if (auth instanceof NextResponse) return auth

  const params = Object.fromEntries(request.nextUrl.searchParams)
  const parsed = AdminJobFilterSchema.safeParse(params)
  if (!parsed.success) {
    return jsonError("Invalid query parameters", 400)
  }

  const {
    page,
    perPage,
    search,
    active,
    approved,
    company,
    dateFrom,
    dateTo,
    sort,
  } = parsed.data
  const skip = (page - 1) * perPage

  const where: Record<string, unknown> = {}

  if (search) {
    where.OR = [
      { title: { contains: search, mode: "insensitive" } },
      { company: { contains: search, mode: "insensitive" } },
    ]
  }
  if (active && active !== "all") where.active = active === "true"
  if (approved && approved !== "all") where.approved = approved === "true"
  if (company) where.company = { contains: company, mode: "insensitive" }
  if (dateFrom || dateTo) {
    where.createdAt = {
      ...(dateFrom ? { gte: new Date(dateFrom) } : {}),
      ...(dateTo ? { lte: new Date(dateTo) } : {}),
    }
  }

  const orderBy =
    sort === "company"
      ? { company: "asc" as const }
      : sort === "title"
        ? { title: "asc" as const }
        : { createdAt: "desc" as const }

  const [jobs, total] = await Promise.all([
    prisma.job.findMany({ where, orderBy, skip, take: perPage }),
    prisma.job.count({ where }),
  ])

  return NextResponse.json({
    jobs,
    pagination: {
      page,
      perPage,
      total,
      totalPages: Math.ceil(total / perPage),
    },
  })
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request, "jobs:write")
  if (auth instanceof NextResponse) return auth

  try {
    const body = await request.json()
    const parsed = AdminJobUpdateSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const data = parsed.data
    if (
      !data.title ||
      !data.company ||
      !data.location ||
      !data.description ||
      !data.applyUrl
    ) {
      return jsonError("Missing required fields for job creation", 400)
    }

    const slug = slugify(data.title, data.company)
    const job = await prisma.job.create({
      data: {
        title: data.title,
        company: data.company,
        companyLogo: data.companyLogo ?? null,
        location: data.location,
        type: data.type ?? "FULL_TIME",
        salary: data.salary ?? null,
        description: data.description,
        requirements: data.requirements ?? [],
        benefits: data.benefits ?? [],
        applyUrl: data.applyUrl,
        contactEmail: data.contactEmail ?? null,
        categories: data.categories ?? [],
        tags: data.tags ?? [],
        featured: data.featured ?? false,
        active: data.active ?? true,
        approved: data.approved ?? true,
        slug: `${slug}-${Date.now()}`,
        expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
      },
    })

    await createAuditLog({
      adminId: auth.session.id,
      action: "CREATE",
      entityType: "Job",
      entityId: job.id,
    })

    return NextResponse.json(job, { status: 201 })
  } catch (error) {
    console.error("Create job error:", error)
    return jsonError("Failed to create job", 500)
  }
}

export async function PUT(request: NextRequest) {
  const auth = await requireAdmin(request, "jobs:write")
  if (auth instanceof NextResponse) return auth

  try {
    const body = await request.json()
    const bulkParsed = AdminJobBulkSchema.safeParse(body)
    if (bulkParsed.success) {
      const { ids, action, rejectionReason } = bulkParsed.data
      let updateData: Record<string, unknown> = {}
      let deleted = false

      switch (action) {
        case "delete":
          await prisma.job.deleteMany({ where: { id: { in: ids } } })
          deleted = true
          break
        case "activate":
          updateData = { active: true }
          break
        case "deactivate":
          updateData = { active: false }
          break
        case "approve":
          updateData = { approved: true, active: true }
          break
        case "reject":
          updateData = { approved: false, active: false }
          break
      }

      if (!deleted) {
        await prisma.job.updateMany({
          where: { id: { in: ids } },
          data: updateData,
        })
      }

      if (action === "approve" || action === "reject") {
        const jobs = await prisma.job.findMany({
          where: { id: { in: ids }, contactEmail: { not: null } },
        })
        for (const job of jobs) {
          if (job.contactEmail) {
            await sendJobStatusEmail({
              to: job.contactEmail,
              jobTitle: job.title,
              company: job.company,
              approved: action === "approve",
              reason: rejectionReason,
            })
          }
        }
      }

      await createAuditLog({
        adminId: auth.session.id,
        action: `BULK_${action.toUpperCase()}`,
        entityType: "Job",
        details: { ids, rejectionReason },
      })

      return NextResponse.json({ success: true, count: ids.length })
    }

    const { id, ...updates } = body
    if (!id) return jsonError("Job id is required", 400)

    const parsed = AdminJobUpdateSchema.safeParse(updates)
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const existing = await prisma.job.findUnique({ where: { id } })
    if (!existing) return jsonError("Job not found", 404)

    const job = await prisma.job.update({ where: { id }, data: parsed.data })

    if (
      parsed.data.approved !== undefined &&
      parsed.data.approved !== existing.approved &&
      job.contactEmail
    ) {
      await sendJobStatusEmail({
        to: job.contactEmail,
        jobTitle: job.title,
        company: job.company,
        approved: job.approved,
        reason: parsed.data.rejectionReason,
      })
    }

    await createAuditLog({
      adminId: auth.session.id,
      action: "UPDATE",
      entityType: "Job",
      entityId: id,
      details: parsed.data,
    })

    return NextResponse.json(job)
  } catch (error) {
    console.error("Update job error:", error)
    return jsonError("Failed to update job", 500)
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAdmin(request, "jobs:write")
  if (auth instanceof NextResponse) return auth

  const id = request.nextUrl.searchParams.get("id")
  if (!id) return jsonError("Job id is required", 400)

  await prisma.job.delete({ where: { id } })

  await createAuditLog({
    adminId: auth.session.id,
    action: "DELETE",
    entityType: "Job",
    entityId: id,
  })

  return NextResponse.json({ success: true })
}
