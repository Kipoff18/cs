import type { ReactNode } from "react"
import { redirect } from "next/navigation"

export const dynamic = "force-dynamic"

import AdminShell from "@/components/admin/AdminShell"
import { getSessionFromCookies } from "@/lib/admin/auth"

interface PanelLayoutProps {
  children: ReactNode
}

export default async function AdminPanelLayout({ children }: PanelLayoutProps) {
  const session = await getSessionFromCookies()
  if (!session) {
    redirect("/admin/login")
  }

  return <AdminShell user={session}>{children}</AdminShell>
}
