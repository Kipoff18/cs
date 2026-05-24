"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  BarChart3,
  Briefcase,
  FileText,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Users,
  Wrench,
} from "lucide-react"
import { toast } from "sonner"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import type { AdminRole } from "@/lib/admin/types"

const navItems = [
  {
    href: "/admin",
    label: "Dashboard",
    icon: LayoutDashboard,
    roles: ["SUPER_ADMIN", "MODERATOR", "ANALYST"],
  },
  {
    href: "/admin/jobs",
    label: "Jobs",
    icon: Briefcase,
    roles: ["SUPER_ADMIN", "MODERATOR", "ANALYST"],
  },
  {
    href: "/admin/comments",
    label: "Comments",
    icon: MessageSquare,
    roles: ["SUPER_ADMIN", "MODERATOR"],
  },
  {
    href: "/admin/tools",
    label: "Tools",
    icon: Wrench,
    roles: ["SUPER_ADMIN", "MODERATOR"],
  },
  {
    href: "/admin/blog",
    label: "Blog",
    icon: FileText,
    roles: ["SUPER_ADMIN", "MODERATOR"],
  },
  {
    href: "/admin/analytics",
    label: "Analytics",
    icon: BarChart3,
    roles: ["SUPER_ADMIN", "MODERATOR", "ANALYST"],
  },
  {
    href: "/admin/users",
    label: "Admins",
    icon: Users,
    roles: ["SUPER_ADMIN"],
  },
]

interface AdminSidebarProps {
  user: { name: string; email: string; role: AdminRole }
  onNavigate?: () => void
}

export default function AdminSidebar({ user, onNavigate }: AdminSidebarProps) {
  const pathname = usePathname()

  const handleLogout = async () => {
    await fetch("/api/admin/auth/logout", { method: "POST" })
    toast.success("Logged out")
    window.location.href = "/admin/login"
  }

  const visibleItems = navItems.filter((item) => item.roles.includes(user.role))

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-neutral-800 p-4">
        <p className="text-sm font-semibold text-neutral-100">
          DevTools Academy
        </p>
        <p className="text-xs text-neutral-500">Admin Panel</p>
      </div>
      <nav className="flex-1 space-y-1 p-3">
        {visibleItems.map((item) => {
          const Icon = item.icon
          const active =
            pathname === item.href ||
            (item.href !== "/admin" && pathname.startsWith(item.href))
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                active
                  ? "bg-neutral-800 text-neutral-100"
                  : "text-neutral-400 hover:bg-neutral-900 hover:text-neutral-200"
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          )
        })}
      </nav>
      <div className="border-t border-neutral-800 p-4">
        <p className="truncate text-sm text-neutral-200">{user.name}</p>
        <p className="truncate text-xs text-neutral-500">{user.email}</p>
        <p className="mt-1 text-xs text-neutral-600">{user.role}</p>
        <Button
          variant="ghost"
          size="sm"
          className="mt-3 w-full justify-start text-neutral-400"
          onClick={handleLogout}
        >
          <LogOut className="mr-2 h-4 w-4" />
          Log out
        </Button>
      </div>
    </div>
  )
}
