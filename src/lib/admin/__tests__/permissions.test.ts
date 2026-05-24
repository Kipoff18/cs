import { describe, expect, it } from "vitest"

import {
  hasPermission,
  canManageUsers,
  canAccessAnalytics,
} from "@/lib/admin/permissions"

describe("admin permissions", () => {
  it("grants SUPER_ADMIN full access", () => {
    expect(hasPermission("SUPER_ADMIN", "jobs:write")).toBe(true)
    expect(hasPermission("SUPER_ADMIN", "users:write")).toBe(true)
    expect(canManageUsers("SUPER_ADMIN")).toBe(true)
  })

  it("restricts MODERATOR from user management", () => {
    expect(hasPermission("MODERATOR", "jobs:write")).toBe(true)
    expect(hasPermission("MODERATOR", "users:write")).toBe(false)
    expect(canManageUsers("MODERATOR")).toBe(false)
  })

  it("limits ANALYST to read-only analytics", () => {
    expect(canAccessAnalytics("ANALYST")).toBe(true)
    expect(hasPermission("ANALYST", "analytics:read")).toBe(true)
    expect(hasPermission("ANALYST", "jobs:write")).toBe(false)
    expect(hasPermission("ANALYST", "comments:write")).toBe(false)
  })
})
