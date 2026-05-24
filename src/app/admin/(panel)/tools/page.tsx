"use client"

import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

interface Tool {
  id: string
  name: string
  headline: string
  stars: number
  forks: number
  githubUrl: string
  categories: string[]
}

export default function AdminToolsPage() {
  const [tools, setTools] = useState<Tool[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [showForm, setShowForm] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [form, setForm] = useState({
    name: "",
    headline: "",
    description: "",
    githubUrl: "",
    logo: "",
    categories: "",
    tags: "",
    stars: 0,
    forks: 0,
    features: "",
  })

  const fetchTools = useCallback(async () => {
    setLoading(true)
    const res = await fetch(
      `/api/admin/tools?search=${encodeURIComponent(search)}`
    )
    const data = await res.json()
    if (res.ok) setTools(data.tools)
    setLoading(false)
  }, [search])

  useEffect(() => {
    fetchTools()
  }, [fetchTools])

  const syncAll = async () => {
    setSyncing(true)
    const res = await fetch("/api/admin/tools", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "sync_all" }),
    })
    const data = await res.json()
    if (res.ok) {
      toast.success(`Synced ${data.synced}/${data.total} tools from GitHub`)
      fetchTools()
    } else {
      toast.error("Sync failed")
    }
    setSyncing(false)
  }

  const createTool = async () => {
    const res = await fetch("/api/admin/tools", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.name,
        headline: form.headline,
        description: form.description,
        githubUrl: form.githubUrl,
        logo: form.logo,
        categories: form.categories
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        tags: form.tags
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        stars: form.stars,
        forks: form.forks,
        features: form.features
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      }),
    })
    if (res.ok) {
      toast.success("Tool created")
      setShowForm(false)
      fetchTools()
    } else {
      toast.error("Failed to create tool")
    }
  }

  const deleteTool = async (id: string) => {
    if (!confirm("Delete this tool?")) return
    const res = await fetch(`/api/admin/tools?id=${id}`, { method: "DELETE" })
    if (res.ok) {
      toast.success("Tool deleted")
      fetchTools()
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-100">Tools</h1>
          <p className="text-sm text-neutral-500">Manage dev tools database</p>
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="ghost"
            onClick={syncAll}
            disabled={syncing}
          >
            {syncing ? "Syncing..." : "Sync GitHub"}
          </Button>
          <Button size="sm" onClick={() => setShowForm(true)}>
            Add Tool
          </Button>
        </div>
      </div>

      <Input
        placeholder="Search tools..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="max-w-sm"
      />

      <div className="rounded-md border border-neutral-800">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Stars</TableHead>
              <TableHead>Forks</TableHead>
              <TableHead>Categories</TableHead>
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
              tools.map((tool) => (
                <TableRow key={tool.id}>
                  <TableCell>
                    <p className="font-medium">{tool.name}</p>
                    <p className="text-xs text-neutral-500">{tool.headline}</p>
                  </TableCell>
                  <TableCell>{tool.stars}</TableCell>
                  <TableCell>{tool.forks}</TableCell>
                  <TableCell className="text-neutral-400">
                    {tool.categories.join(", ")}
                  </TableCell>
                  <TableCell>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => deleteTool(tool.id)}
                    >
                      Delete
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-h-[85vh] overflow-y-auto border-neutral-800 bg-neutral-900">
          <DialogHeader>
            <DialogTitle>Add Tool</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {(["name", "headline", "githubUrl", "logo"] as const).map(
              (field) => (
                <div key={field} className="space-y-1">
                  <Label>{field}</Label>
                  <Input
                    value={form[field]}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, [field]: e.target.value }))
                    }
                  />
                </div>
              )
            )}
            <div className="space-y-1">
              <Label>Description</Label>
              <Textarea
                value={form.description}
                onChange={(e) =>
                  setForm((f) => ({ ...f, description: e.target.value }))
                }
              />
            </div>
            <div className="space-y-1">
              <Label>Categories (comma-separated)</Label>
              <Input
                value={form.categories}
                onChange={(e) =>
                  setForm((f) => ({ ...f, categories: e.target.value }))
                }
              />
            </div>
            <Button onClick={createTool}>Create</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
