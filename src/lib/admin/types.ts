export type AdminRole = "SUPER_ADMIN" | "MODERATOR" | "ANALYST"

export interface AdminSession {
  id: string
  email: string
  name: string
  role: AdminRole
}

export const ROLE_PERMISSIONS = {
  SUPER_ADMIN: [
    "jobs:read",
    "jobs:write",
    "comments:read",
    "comments:write",
    "tools:read",
    "tools:write",
    "analytics:read",
    "users:read",
    "users:write",
    "blog:read",
    "blog:write",
  ],
  MODERATOR: [
    "jobs:read",
    "jobs:write",
    "comments:read",
    "comments:write",
    "tools:read",
    "tools:write",
    "blog:read",
    "blog:write",
  ],
  ANALYST: ["analytics:read", "jobs:read", "comments:read", "tools:read"],
} as const

export type Permission = (typeof ROLE_PERMISSIONS)[AdminRole][number]
