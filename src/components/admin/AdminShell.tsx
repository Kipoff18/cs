"use client"

import type { ReactNode } from "react"
import { useState } from "react"
import { Menu } from "lucide-react"

import AdminSidebar from "@/components/admin/AdminSidebar"
import { Button } from "@/components/ui/button"
import type { AdminSession } from "@/lib/admin/types"

interface AdminShellProps {
  user: AdminSession
  children: ReactNode
}

export default function AdminShell({ user, children }: AdminShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <div className="flex min-h-screen bg-neutral-950">
      <aside className="hidden w-64 shrink-0 border-r border-neutral-800 lg:block">
        <AdminSidebar user={user} />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/60"
            aria-label="Close menu"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative h-full w-64 bg-neutral-950">
            <AdminSidebar user={user} onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex flex-1 flex-col">
        <header className="flex items-center gap-3 border-b border-neutral-800 px-4 py-3 lg:hidden">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </Button>
          <span className="text-sm font-medium text-neutral-200">Admin</span>
        </header>
        <main className="flex-1 overflow-auto p-4 md:p-6">{children}</main>
      </div>
    </div>
  )
}
