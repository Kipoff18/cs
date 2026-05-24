import { NextRequest, NextResponse } from "next/server"

import { requireAdmin } from "@/lib/admin/api-utils"
import prisma from "@/lib/prisma"

function getDateRange(days: number) {
  const end = new Date()
  const start = new Date()
  start.setDate(start.getDate() - days)
  return { start, end }
}

function groupByDate<T extends { createdAt: Date }>(
  items: T[],
  days: number
): { date: string; count: number }[] {
  const buckets = new Map<string, number>()
  const { start } = getDateRange(days)

  for (let i = 0; i < days; i++) {
    const d = new Date(start)
    d.setDate(d.getDate() + i)
    buckets.set(d.toISOString().slice(0, 10), 0)
  }

  for (const item of items) {
    const key = item.createdAt.toISOString().slice(0, 10)
    if (buckets.has(key)) {
      buckets.set(key, (buckets.get(key) ?? 0) + 1)
    }
  }

  return Array.from(buckets.entries()).map(([date, count]) => ({ date, count }))
}

function toCsv(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return ""
  const headers = Object.keys(rows[0])
  const lines = [
    headers.join(","),
    ...rows.map((row) =>
      headers.map((h) => JSON.stringify(row[h] ?? "")).join(",")
    ),
  ]
  return lines.join("\n")
}

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request, "analytics:read")
  if (auth instanceof NextResponse) return auth

  const days = parseInt(request.nextUrl.searchParams.get("days") || "30", 10)
  const format = request.nextUrl.searchParams.get("format")
  const { start } = getDateRange(days)

  const [
    totalJobs,
    activeJobs,
    pendingJobs,
    totalComments,
    totalTools,
    totalPosts,
    pendingReports,
    postViews,
    recentComments,
    recentJobs,
    topTools,
    topPosts,
    recentAuditLogs,
  ] = await Promise.all([
    prisma.job.count(),
    prisma.job.count({ where: { active: true, approved: true } }),
    prisma.job.count({ where: { approved: false } }),
    prisma.comment.count(),
    prisma.tool.count(),
    prisma.post.count(),
    prisma.commentReport.count({ where: { status: "PENDING" } }),
    prisma.post.findMany({
      orderBy: { views: "desc" },
      take: 10,
      select: { slug: true, views: true },
    }),
    prisma.comment.findMany({
      where: { createdAt: { gte: start } },
      select: { createdAt: true },
    }),
    prisma.job.findMany({
      where: { createdAt: { gte: start } },
      select: { createdAt: true },
    }),
    prisma.tool.findMany({
      orderBy: { stars: "desc" },
      take: 10,
      select: { id: true, name: true, stars: true, forks: true },
    }),
    prisma.post.findMany({
      orderBy: { views: "desc" },
      take: 10,
      select: { slug: true, views: true },
    }),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 20,
      include: { admin: { select: { name: true, email: true } } },
    }),
  ])

  const analytics = {
    summary: {
      totalJobs,
      activeJobs,
      pendingJobs,
      totalComments,
      totalTools,
      totalPosts,
      pendingReports,
      totalViews: postViews.reduce((sum, p) => sum + p.views, 0),
    },
    charts: {
      commentsOverTime: groupByDate(recentComments, days),
      jobsOverTime: groupByDate(recentJobs, days),
      postViewsOverTime: postViews.map((p) => ({
        slug: p.slug,
        views: p.views,
      })),
    },
    topTools,
    topPosts,
    recentAuditLogs,
  }

  if (format === "csv") {
    const csv = toCsv(topPosts.map((p) => ({ slug: p.slug, views: p.views })))
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="analytics-${days}d.csv"`,
      },
    })
  }

  return NextResponse.json(analytics)
}
