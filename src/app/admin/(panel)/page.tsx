"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import {
  BarChart3,
  Briefcase,
  FileText,
  MessageSquare,
  Wrench,
} from "lucide-react"

import { Card, CardContent, CardHeader } from "@/components/ui/card"

export default function AdminDashboardPage() {
  const [stats, setStats] = useState({
    totalJobs: 0,
    pendingJobs: 0,
    totalComments: 0,
    totalTools: 0,
    pendingReports: 0,
  })

  useEffect(() => {
    fetch("/api/admin/analytics?days=30")
      .then((r) => r.json())
      .then((data) => {
        if (data.summary) {
          setStats({
            totalJobs: data.summary.totalJobs,
            pendingJobs: data.summary.pendingJobs,
            totalComments: data.summary.totalComments,
            totalTools: data.summary.totalTools,
            pendingReports: data.summary.pendingReports ?? 0,
          })
        }
      })
      .catch(() => {})
  }, [])

  const { totalJobs, pendingJobs, totalComments, totalTools, pendingReports } =
    stats

  const statCards = [
    { label: "Total Jobs", value: totalJobs, href: "/admin/jobs" },
    {
      label: "Pending Approval",
      value: pendingJobs,
      href: "/admin/jobs?approved=false",
    },
    { label: "Comments", value: totalComments, href: "/admin/comments" },
    { label: "Tools", value: totalTools, href: "/admin/tools" },
    {
      label: "Pending Reports",
      value: pendingReports,
      href: "/admin/comments",
    },
  ]

  const quickLinks = [
    { href: "/admin/jobs", label: "Manage Jobs", icon: Briefcase },
    {
      href: "/admin/comments",
      label: "Moderate Comments",
      icon: MessageSquare,
    },
    { href: "/admin/tools", label: "Manage Tools", icon: Wrench },
    { href: "/admin/blog", label: "Blog Posts", icon: FileText },
    { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-neutral-100">Dashboard</h1>
        <p className="text-sm text-neutral-500">Platform overview</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {statCards.map((stat) => (
          <Link key={stat.label} href={stat.href}>
            <Card className="border-neutral-800 bg-neutral-900 transition-colors hover:border-neutral-700">
              <CardHeader className="pb-2">
                <p className="text-sm text-neutral-500">{stat.label}</p>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-neutral-100">
                  {stat.value}
                </p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <Card className="border-neutral-800 bg-neutral-900">
        <CardHeader>
          <h2 className="text-lg font-medium text-neutral-100">
            Quick Actions
          </h2>
        </CardHeader>
        <CardContent className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {quickLinks.map((link) => {
            const Icon = link.icon
            return (
              <Link
                key={link.href}
                href={link.href}
                className="flex items-center gap-3 rounded-md border border-neutral-800 px-4 py-3 text-sm text-neutral-300 transition-colors hover:border-neutral-700 hover:bg-neutral-800"
              >
                <Icon className="h-4 w-4" />
                {link.label}
              </Link>
            )
          })}
        </CardContent>
      </Card>
    </div>
  )
}
