"use client"

import { useEffect, useState } from "react"
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

interface AnalyticsData {
  summary: {
    totalJobs: number
    activeJobs: number
    pendingJobs: number
    totalComments: number
    totalTools: number
    totalPosts: number
    totalViews: number
  }
  charts: {
    commentsOverTime: { date: string; count: number }[]
    jobsOverTime: { date: string; count: number }[]
  }
  topTools: { id: string; name: string; stars: number; forks: number }[]
  topPosts: { slug: string; views: number }[]
}

export default function AdminAnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null)
  const [days, setDays] = useState("30")
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      setLoading(true)
      const res = await fetch(`/api/admin/analytics?days=${days}`)
      const json = await res.json()
      if (res.ok) setData(json)
      setLoading(false)
    }
    load()
  }, [days])

  const exportCsv = () => {
    window.open(`/api/admin/analytics?days=${days}&format=csv`, "_blank")
  }

  if (loading || !data) {
    return <p className="text-neutral-500">Loading analytics...</p>
  }

  const { summary } = data

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-100">Analytics</h1>
          <p className="text-sm text-neutral-500">
            Platform metrics and trends
          </p>
        </div>
        <div className="flex gap-2">
          <Select value={days} onValueChange={setDays}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">7 days</SelectItem>
              <SelectItem value="30">30 days</SelectItem>
              <SelectItem value="90">90 days</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="ghost" size="sm" onClick={exportCsv}>
            Export CSV
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Total Views", value: summary.totalViews },
          { label: "Active Jobs", value: summary.activeJobs },
          { label: "Pending Jobs", value: summary.pendingJobs },
          { label: "Comments", value: summary.totalComments },
        ].map((stat) => (
          <Card key={stat.label} className="border-neutral-800 bg-neutral-900">
            <CardHeader className="pb-2">
              <p className="text-sm text-neutral-500">{stat.label}</p>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-neutral-100">
                {stat.value}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-neutral-800 bg-neutral-900">
          <CardHeader>
            <h2 className="text-lg font-medium text-neutral-100">
              Comments over time
            </h2>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.charts.commentsOverTime}>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                <XAxis dataKey="date" tick={{ fill: "#888", fontSize: 10 }} />
                <YAxis tick={{ fill: "#888", fontSize: 10 }} />
                <Tooltip
                  contentStyle={{
                    background: "#171717",
                    border: "1px solid #333",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="count"
                  stroke="#a3a3a3"
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="border-neutral-800 bg-neutral-900">
          <CardHeader>
            <h2 className="text-lg font-medium text-neutral-100">
              Jobs over time
            </h2>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.charts.jobsOverTime}>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                <XAxis dataKey="date" tick={{ fill: "#888", fontSize: 10 }} />
                <YAxis tick={{ fill: "#888", fontSize: 10 }} />
                <Tooltip
                  contentStyle={{
                    background: "#171717",
                    border: "1px solid #333",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="count"
                  stroke="#737373"
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-neutral-800 bg-neutral-900">
          <CardHeader>
            <h2 className="text-lg font-medium text-neutral-100">Top Tools</h2>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Stars</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.topTools.map((tool) => (
                  <TableRow key={tool.id}>
                    <TableCell>{tool.name}</TableCell>
                    <TableCell>{tool.stars}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card className="border-neutral-800 bg-neutral-900">
          <CardHeader>
            <h2 className="text-lg font-medium text-neutral-100">Top Posts</h2>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Slug</TableHead>
                  <TableHead>Views</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.topPosts.map((post) => (
                  <TableRow key={post.slug}>
                    <TableCell className="truncate max-w-[200px]">
                      {post.slug}
                    </TableCell>
                    <TableCell>{post.views}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
