import type { AdminRole, Permission } from "@/lib/admin/types"
import { ROLE_PERMISSIONS } from "@/lib/admin/types"

export function hasPermission(
  role: AdminRole,
  permission: Permission
): boolean {
  return (ROLE_PERMISSIONS[role] as readonly string[]).includes(permission)
}

export function canAccessAnalytics(role: AdminRole): boolean {
  return hasPermission(role, "analytics:read")
}

export function canManageUsers(role: AdminRole): boolean {
  return role === "SUPER_ADMIN"
}
