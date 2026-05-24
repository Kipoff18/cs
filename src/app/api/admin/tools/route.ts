import { NextRequest, NextResponse } from "next/server"

import { requireAdmin, jsonError } from "@/lib/admin/api-utils"
import { createAuditLog } from "@/lib/admin/audit"
import { fetchGitHubRepoStats } from "@/lib/admin/github"
import { AdminToolSchema, AdminCategorySchema } from "@/lib/admin/zod-schemas"
import prisma from "@/lib/prisma"

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request, "tools:read")
  if (auth instanceof NextResponse) return auth

  const search = request.nextUrl.searchParams.get("search") || ""
  const page = parseInt(request.nextUrl.searchParams.get("page") || "1", 10)
  const perPage = 20
  const skip = (page - 1) * perPage

  const where = search
    ? {
        OR: [
          { name: { contains: search, mode: "insensitive" as const } },
          { description: { contains: search, mode: "insensitive" as const } },
        ],
      }
    : {}

  const [tools, total, categories] = await Promise.all([
    prisma.tool.findMany({
      where,
      orderBy: { name: "asc" },
      skip,
      take: perPage,
    }),
    prisma.tool.count({ where }),
    prisma.categories.findMany({ orderBy: { name: "asc" } }),
  ])

  return NextResponse.json({
    tools,
    categories,
    pagination: {
      page,
      perPage,
      total,
      totalPages: Math.ceil(total / perPage),
    },
  })
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request, "tools:write")
  if (auth instanceof NextResponse) return auth

  try {
    const body = await request.json()

    if (body.action === "sync_github") {
      const toolId = body.id as string
      if (!toolId) return jsonError("Tool id is required", 400)

      const tool = await prisma.tool.findUnique({ where: { id: toolId } })
      if (!tool) return jsonError("Tool not found", 404)

      const stats = await fetchGitHubRepoStats(tool.githubUrl)
      if (!stats) return jsonError("Failed to fetch GitHub data", 502)

      const updated = await prisma.tool.update({
        where: { id: toolId },
        data: {
          stars: stats.stars,
          forks: stats.forks,
          lastUpdated: stats.lastUpdated,
        },
      })

      await createAuditLog({
        adminId: auth.session.id,
        action: "SYNC_GITHUB",
        entityType: "Tool",
        entityId: toolId,
      })

      return NextResponse.json(updated)
    }

    if (body.action === "sync_all") {
      const tools = await prisma.tool.findMany({
        select: { id: true, githubUrl: true },
      })
      let synced = 0
      for (const tool of tools) {
        const stats = await fetchGitHubRepoStats(tool.githubUrl)
        if (stats) {
          await prisma.tool.update({
            where: { id: tool.id },
            data: {
              stars: stats.stars,
              forks: stats.forks,
              lastUpdated: stats.lastUpdated,
            },
          })
          synced++
        }
      }

      await createAuditLog({
        adminId: auth.session.id,
        action: "SYNC_ALL_GITHUB",
        entityType: "Tool",
        details: { synced, total: tools.length },
      })

      return NextResponse.json({ synced, total: tools.length })
    }

    if (body.action === "create_category") {
      const parsed = AdminCategorySchema.safeParse(body)
      if (!parsed.success) return jsonError("Invalid category data", 400)

      const category = await prisma.categories.create({ data: parsed.data })
      return NextResponse.json(category, { status: 201 })
    }

    const parsed = AdminToolSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const tool = await prisma.tool.create({
      data: {
        ...parsed.data,
        websiteUrl: parsed.data.websiteUrl ?? null,
        documentation: parsed.data.documentation ?? null,
        lastUpdated: new Date(),
      },
    })

    await createAuditLog({
      adminId: auth.session.id,
      action: "CREATE",
      entityType: "Tool",
      entityId: tool.id,
    })

    return NextResponse.json(tool, { status: 201 })
  } catch (error) {
    console.error("Tool POST error:", error)
    return jsonError("Failed to process request", 500)
  }
}

export async function PUT(request: NextRequest) {
  const auth = await requireAdmin(request, "tools:write")
  if (auth instanceof NextResponse) return auth

  try {
    const body = await request.json()
    const { id, ...data } = body
    if (!id) return jsonError("Tool id is required", 400)

    const parsed = AdminToolSchema.partial().safeParse(data)
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const tool = await prisma.tool.update({
      where: { id },
      data: parsed.data,
    })

    await createAuditLog({
      adminId: auth.session.id,
      action: "UPDATE",
      entityType: "Tool",
      entityId: id,
    })

    return NextResponse.json(tool)
  } catch (error) {
    console.error("Tool PUT error:", error)
    return jsonError("Failed to update tool", 500)
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAdmin(request, "tools:write")
  if (auth instanceof NextResponse) return auth

  const id = request.nextUrl.searchParams.get("id")
  if (!id) return jsonError("Tool id is required", 400)

  await prisma.tool.delete({ where: { id } })

  await createAuditLog({
    adminId: auth.session.id,
    action: "DELETE",
    entityType: "Tool",
    entityId: id,
  })

  return NextResponse.json({ success: true })
}
