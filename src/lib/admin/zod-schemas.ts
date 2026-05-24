import { z } from "zod"

export const AdminLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
})

export const AdminUserCreateSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1).max(100),
  password: z.string().min(8),
  role: z.enum(["SUPER_ADMIN", "MODERATOR", "ANALYST"]),
})

export const AdminJobFilterSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  perPage: z.coerce.number().int().positive().max(100).default(20),
  search: z.string().optional(),
  active: z.enum(["true", "false", "all"]).optional(),
  approved: z.enum(["true", "false", "all"]).optional(),
  company: z.string().optional(),
  dateFrom: z.string().datetime().optional(),
  dateTo: z.string().datetime().optional(),
  sort: z.enum(["recent", "company", "title"]).default("recent"),
})

export const AdminJobUpdateSchema = z.object({
  title: z.string().min(1).max(100).optional(),
  company: z.string().min(1).max(50).optional(),
  companyLogo: z.string().url().optional().nullable(),
  location: z.string().min(1).max(50).optional(),
  type: z
    .enum(["FULL_TIME", "PART_TIME", "CONTRACT", "FREELANCE", "INTERNSHIP"])
    .optional(),
  salary: z.string().max(50).optional().nullable(),
  description: z.string().min(50).max(5000).optional(),
  requirements: z.array(z.string()).optional(),
  benefits: z.array(z.string()).optional(),
  applyUrl: z.string().url().optional(),
  contactEmail: z.string().email().optional().nullable(),
  categories: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
  featured: z.boolean().optional(),
  active: z.boolean().optional(),
  approved: z.boolean().optional(),
  rejectionReason: z.string().optional(),
})

export const AdminJobBulkSchema = z.object({
  ids: z.array(z.string()).min(1),
  action: z.enum(["delete", "activate", "deactivate", "approve", "reject"]),
  rejectionReason: z.string().optional(),
})

export const AdminCommentFilterSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  perPage: z.coerce.number().int().positive().max(100).default(20),
  postSlug: z.string().optional(),
  sort: z.enum(["recent", "oldest"]).default("recent"),
})

export const AdminCommentDeleteSchema = z.object({
  reason: z.string().min(1).max(500),
})

export const AdminBlockUserSchema = z.object({
  userId: z.string().min(1),
  reason: z.string().min(1).max(500),
})

export const AdminCommentReportSchema = z.object({
  commentId: z.number().int().positive(),
  reason: z.string().min(1).max(500),
})

export const AdminReportResolveSchema = z.object({
  status: z.enum(["RESOLVED", "DISMISSED"]),
  resolution: z.string().optional(),
})

export const AdminToolSchema = z.object({
  name: z.string().min(1).max(100),
  headline: z.string().min(1).max(200),
  description: z.string().min(10),
  categories: z.array(z.string()).min(1),
  tags: z.array(z.string()),
  stars: z.number().int().nonnegative(),
  forks: z.number().int().nonnegative(),
  logo: z.string().url(),
  githubUrl: z.string().url(),
  websiteUrl: z.string().url().optional().nullable(),
  documentation: z.string().url().optional().nullable(),
  features: z.array(z.string()),
})

export const AdminCategorySchema = z.object({
  name: z.string().min(1).max(50),
  count: z.number().int().nonnegative().default(0),
})

export const AdminBlogMetaSchema = z.object({
  slug: z.string().min(1),
  published: z.boolean(),
  coverImage: z.string().optional().nullable(),
})

export const AdminBlogContentSchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(1),
  excerpt: z.string().min(1),
  description: z.string().min(1),
  content: z.string().min(1),
  author: z.string().min(1),
  category: z.string().min(1),
  published: z.boolean().default(false),
})
