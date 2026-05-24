"use client"

import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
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
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"

interface Comment {
  id: number
  content: string
  postSlug: string
  createdAt: string
  user: { id: string; name: string; email: string }
  reports: { id: string; reason: string; status: string }[]
}

export default function AdminCommentsPage() {
  const [comments, setComments] = useState<Comment[]>([])
  const [loading, setLoading] = useState(true)
  const [postSlug, setPostSlug] = useState("")
  const [deleteId, setDeleteId] = useState<number | null>(null)
  const [deleteReason, setDeleteReason] = useState("")
  const [pendingReports, setPendingReports] = useState(0)

  const fetchComments = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams()
    if (postSlug) params.set("postSlug", postSlug)
    const res = await fetch(`/api/admin/comments?${params}`)
    const data = await res.json()
    if (res.ok) {
      setComments(data.comments)
      setPendingReports(data.pendingReports)
    }
    setLoading(false)
  }, [postSlug])

  useEffect(() => {
    fetchComments()
  }, [fetchComments])

  const handleDelete = async () => {
    if (!deleteId || !deleteReason) return
    const res = await fetch(`/api/admin/comments?id=${deleteId}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: deleteReason }),
    })
    if (res.ok) {
      toast.success("Comment deleted")
      setDeleteId(null)
      setDeleteReason("")
      fetchComments()
    } else {
      toast.error("Delete failed")
    }
  }

  const blockUser = async (userId: string) => {
    const reason = prompt("Block reason:")
    if (!reason) return
    const res = await fetch("/api/admin/comments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "block_user", userId, reason }),
    })
    if (res.ok) toast.success("User blocked")
    else toast.error("Failed to block user")
  }

  const resolveReport = async (
    reportId: string,
    status: "RESOLVED" | "DISMISSED",
    deleteComment = false
  ) => {
    const res = await fetch("/api/admin/comments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "resolve_report",
        reportId,
        status,
        deleteComment,
      }),
    })
    if (res.ok) {
      toast.success("Report resolved")
      fetchComments()
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-neutral-100">Comments</h1>
        <p className="text-sm text-neutral-500">
          {pendingReports} pending report{pendingReports !== 1 ? "s" : ""}
        </p>
      </div>

      <Input
        placeholder="Filter by post slug..."
        value={postSlug}
        onChange={(e) => setPostSlug(e.target.value)}
        className="max-w-sm"
      />

      <div className="rounded-md border border-neutral-800">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead>Post</TableHead>
              <TableHead>Content</TableHead>
              <TableHead>Reports</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-neutral-500">
                  Loading...
                </TableCell>
              </TableRow>
            ) : (
              comments.map((comment) => (
                <TableRow key={comment.id}>
                  <TableCell>
                    <p className="font-medium">{comment.user.name}</p>
                    <p className="text-xs text-neutral-500">
                      {comment.user.email}
                    </p>
                  </TableCell>
                  <TableCell className="text-neutral-400">
                    {comment.postSlug}
                  </TableCell>
                  <TableCell className="max-w-xs truncate">
                    {comment.content}
                  </TableCell>
                  <TableCell>
                    {comment.reports.length > 0 ? (
                      <Badge>{comment.reports.length} pending</Badge>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setDeleteId(comment.id)}
                      >
                        Delete
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => blockUser(comment.user.id)}
                      >
                        Block
                      </Button>
                      {comment.reports[0] && (
                        <>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              resolveReport(
                                comment.reports[0].id,
                                "RESOLVED",
                                true
                              )
                            }
                          >
                            Resolve
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              resolveReport(comment.reports[0].id, "DISMISSED")
                            }
                          >
                            Dismiss
                          </Button>
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={deleteId !== null} onOpenChange={() => setDeleteId(null)}>
        <DialogContent className="border-neutral-800 bg-neutral-900">
          <DialogHeader>
            <DialogTitle>Delete Comment</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Reason</Label>
              <Textarea
                value={deleteReason}
                onChange={(e) => setDeleteReason(e.target.value)}
              />
            </div>
            <Button onClick={handleDelete}>Confirm Delete</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
