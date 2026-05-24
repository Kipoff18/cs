"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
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
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

interface Job {
  id: string
  title: string
  company: string
  location: string
  active: boolean
  approved: boolean
  createdAt: string
  description: string
  type: string
  salary: string | null
  applyUrl: string
}

export default function AdminJobsPage() {
  const [jobs, setJobs] = useState<Job[]>([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [search, setSearch] = useState("")
  const [activeFilter, setActiveFilter] = useState("all")
  const [approvedFilter, setApprovedFilter] = useState("all")
  const [previewJob, setPreviewJob] = useState<Job | null>(null)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  const fetchJobs = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams({
      page: String(page),
      search,
      active: activeFilter,
      approved: approvedFilter,
    })
    const res = await fetch(`/api/admin/jobs?${params}`)
    const data = await res.json()
    if (res.ok) {
      setJobs(data.jobs)
      setTotalPages(data.pagination.totalPages)
    }
    setLoading(false)
  }, [page, search, activeFilter, approvedFilter])

  useEffect(() => {
    fetchJobs()
  }, [fetchJobs])

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const bulkAction = async (action: string) => {
    if (selected.size === 0) return
    const res = await fetch("/api/admin/jobs", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: Array.from(selected), action }),
    })
    if (res.ok) {
      toast.success(`Bulk ${action} completed`)
      setSelected(new Set())
      fetchJobs()
    } else {
      toast.error("Bulk action failed")
    }
  }

  const updateJob = async (id: string, data: Partial<Job>) => {
    const res = await fetch("/api/admin/jobs", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...data }),
    })
    if (res.ok) {
      toast.success("Job updated")
      fetchJobs()
    } else {
      toast.error("Update failed")
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-100">Jobs</h1>
          <p className="text-sm text-neutral-500">
            Moderate and manage job listings
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            onClick={() => bulkAction("approve")}
            disabled={selected.size === 0}
          >
            Approve
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => bulkAction("reject")}
            disabled={selected.size === 0}
          >
            Reject
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => bulkAction("delete")}
            disabled={selected.size === 0}
          >
            Delete
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Input
          placeholder="Search jobs..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="sm:max-w-xs"
        />
        <Select value={activeFilter} onValueChange={setActiveFilter}>
          <SelectTrigger className="sm:w-36">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All status</SelectItem>
            <SelectItem value="true">Active</SelectItem>
            <SelectItem value="false">Inactive</SelectItem>
          </SelectContent>
        </Select>
        <Select value={approvedFilter} onValueChange={setApprovedFilter}>
          <SelectTrigger className="sm:w-36">
            <SelectValue placeholder="Approval" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="true">Approved</SelectItem>
            <SelectItem value="false">Pending</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-md border border-neutral-800">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10" />
              <TableHead>Title</TableHead>
              <TableHead>Company</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Created</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-neutral-500">
                  Loading...
                </TableCell>
              </TableRow>
            ) : jobs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-neutral-500">
                  No jobs found
                </TableCell>
              </TableRow>
            ) : (
              jobs.map((job) => (
                <TableRow key={job.id}>
                  <TableCell>
                    <Checkbox
                      checked={selected.has(job.id)}
                      onCheckedChange={() => toggleSelect(job.id)}
                    />
                  </TableCell>
                  <TableCell className="font-medium">{job.title}</TableCell>
                  <TableCell>{job.company}</TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Badge variant={job.active ? "default" : "secondary"}>
                        {job.active ? "Active" : "Inactive"}
                      </Badge>
                      <Badge variant={job.approved ? "default" : "secondary"}>
                        {job.approved ? "Approved" : "Pending"}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell className="text-neutral-500">
                    {new Date(job.createdAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setPreviewJob(job)}
                      >
                        Preview
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          updateJob(job.id, { approved: true, active: true })
                        }
                      >
                        Approve
                      </Button>
                      <Link href={`/admin/jobs/${job.id}`}>
                        <Button size="sm" variant="ghost">
                          Edit
                        </Button>
                      </Link>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          disabled={page <= 1}
          onClick={() => setPage((p) => p - 1)}
        >
          Previous
        </Button>
        <span className="text-sm text-neutral-500">
          Page {page} of {totalPages}
        </span>
        <Button
          variant="ghost"
          disabled={page >= totalPages}
          onClick={() => setPage((p) => p + 1)}
        >
          Next
        </Button>
      </div>

      <Dialog open={!!previewJob} onOpenChange={() => setPreviewJob(null)}>
        <DialogContent className="max-h-[80vh] overflow-y-auto border-neutral-800 bg-neutral-900">
          <DialogHeader>
            <DialogTitle>{previewJob?.title}</DialogTitle>
          </DialogHeader>
          {previewJob && (
            <div className="space-y-3 text-sm text-neutral-300">
              <p>
                <strong>Company:</strong> {previewJob.company}
              </p>
              <p>
                <strong>Location:</strong> {previewJob.location}
              </p>
              <p>
                <strong>Type:</strong> {previewJob.type}
              </p>
              {previewJob.salary && (
                <p>
                  <strong>Salary:</strong> {previewJob.salary}
                </p>
              )}
              <p className="whitespace-pre-wrap">{previewJob.description}</p>
              <a
                href={previewJob.applyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-400 hover:underline"
              >
                Apply URL
              </a>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
