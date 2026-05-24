import { NextRequest, NextResponse } from "next/server"
import { promises as fs } from "fs"
import path from "path"

import { requireAdmin, jsonError } from "@/lib/admin/api-utils"
import { createAuditLog } from "@/lib/admin/audit"
import {
  AdminBlogMetaSchema,
  AdminBlogContentSchema,
} from "@/lib/admin/zod-schemas"
import { allBlogs } from "@/app/blog/data"
import prisma from "@/lib/prisma"

const BLOG_DIR = path.join(process.cwd(), "src/app/blog")

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request, "blog:read")
  if (auth instanceof NextResponse) return auth

  const metaRecords = await prisma.blogPostMeta.findMany()
  const metaMap = new Map(metaRecords.map((m) => [m.slug, m]))

  const posts = allBlogs.map((post) => {
    const meta = metaMap.get(post.slug)
    return {
      ...post,
      published: meta?.published ?? true,
      coverImage: meta?.coverImage ?? post.image,
    }
  })

  const search = request.nextUrl.searchParams.get("search")?.toLowerCase()
  const filtered = search
    ? posts.filter(
        (p) =>
          p.title.toLowerCase().includes(search) ||
          p.slug.toLowerCase().includes(search)
      )
    : posts

  return NextResponse.json({ posts: filtered })
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request, "blog:write")
  if (auth instanceof NextResponse) return auth

  try {
    const body = await request.json()

    if (body.action === "toggle_publish") {
      const parsed = AdminBlogMetaSchema.safeParse(body)
      if (!parsed.success) return jsonError("Invalid data", 400)

      const meta = await prisma.blogPostMeta.upsert({
        where: { slug: parsed.data.slug },
        create: {
          slug: parsed.data.slug,
          published: parsed.data.published,
          coverImage: parsed.data.coverImage,
          updatedBy: auth.session.id,
        },
        update: {
          published: parsed.data.published,
          coverImage: parsed.data.coverImage,
          updatedBy: auth.session.id,
        },
      })

      await createAuditLog({
        adminId: auth.session.id,
        action: parsed.data.published ? "PUBLISH" : "UNPUBLISH",
        entityType: "BlogPost",
        entityId: parsed.data.slug,
      })

      return NextResponse.json(meta)
    }

    const parsed = AdminBlogContentSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const postDir = path.join(BLOG_DIR, parsed.data.slug)
    await fs.mkdir(postDir, { recursive: true })

    const mdxContent = `---
title: "${parsed.data.title}"
description: "${parsed.data.description}"
---

${parsed.data.content}
`
    await fs.writeFile(path.join(postDir, "page.mdx"), mdxContent, "utf-8")

    await prisma.blogPostMeta.upsert({
      where: { slug: parsed.data.slug },
      create: {
        slug: parsed.data.slug,
        published: parsed.data.published,
        updatedBy: auth.session.id,
      },
      update: {
        published: parsed.data.published,
        updatedBy: auth.session.id,
      },
    })

    await createAuditLog({
      adminId: auth.session.id,
      action: "CREATE",
      entityType: "BlogPost",
      entityId: parsed.data.slug,
    })

    return NextResponse.json({ slug: parsed.data.slug }, { status: 201 })
  } catch (error) {
    console.error("Blog POST error:", error)
    return jsonError("Failed to process blog action", 500)
  }
}

export async function PUT(request: NextRequest) {
  const auth = await requireAdmin(request, "blog:write")
  if (auth instanceof NextResponse) return auth

  try {
    const body = await request.json()
    const { slug, content } = body
    if (!slug || !content)
      return jsonError("Slug and content are required", 400)

    const mdxPath = path.join(BLOG_DIR, slug, "page.mdx")
    await fs.writeFile(mdxPath, content, "utf-8")

    await createAuditLog({
      adminId: auth.session.id,
      action: "UPDATE",
      entityType: "BlogPost",
      entityId: slug,
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Blog PUT error:", error)
    return jsonError("Failed to update blog post", 500)
  }
}
