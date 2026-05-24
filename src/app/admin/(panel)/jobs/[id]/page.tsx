"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader } from "@/components/ui/card"

export default function AdminJobEditPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    title: "",
    company: "",
    location: "",
    description: "",
    applyUrl: "",
    salary: "",
    active: true,
    approved: false,
  })

  useEffect(() => {
    async function load() {
      const res = await fetch(`/api/admin/jobs?page=1&perPage=100`)
      const data = await res.json()
      const job = data.jobs?.find((j: { id: string }) => j.id === id)
      if (job) {
        setForm({
          title: job.title,
          company: job.company,
          location: job.location,
          description: job.description,
          applyUrl: job.applyUrl,
          salary: job.salary || "",
          active: job.active,
          approved: job.approved,
        })
      }
      setLoading(false)
    }
    load()
  }, [id])

  const handleSave = async () => {
    setSaving(true)
    const res = await fetch("/api/admin/jobs", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...form }),
    })
    if (res.ok) {
      toast.success("Job saved")
      router.push("/admin/jobs")
    } else {
      toast.error("Failed to save")
    }
    setSaving(false)
  }

  if (loading) return <p className="text-neutral-500">Loading...</p>

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold text-neutral-100">Edit Job</h1>
      <Card className="border-neutral-800 bg-neutral-900">
        <CardHeader />
        <CardContent className="space-y-4">
          {(
            ["title", "company", "location", "applyUrl", "salary"] as const
          ).map((field) => (
            <div key={field} className="space-y-2">
              <Label htmlFor={field}>
                {field.charAt(0).toUpperCase() + field.slice(1)}
              </Label>
              <Input
                id={field}
                value={form[field]}
                onChange={(e) =>
                  setForm((f) => ({ ...f, [field]: e.target.value }))
                }
              />
            </div>
          ))}
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              rows={8}
              value={form.description}
              onChange={(e) =>
                setForm((f) => ({ ...f, description: e.target.value }))
              }
            />
          </div>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 text-sm text-neutral-300">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) =>
                  setForm((f) => ({ ...f, active: e.target.checked }))
                }
              />
              Active
            </label>
            <label className="flex items-center gap-2 text-sm text-neutral-300">
              <input
                type="checkbox"
                checked={form.approved}
                onChange={(e) =>
                  setForm((f) => ({ ...f, approved: e.target.checked }))
                }
              />
              Approved
            </label>
          </div>
          <div className="flex gap-2">
            <Button onClick={handleSave} disabled={saving}>
              {saving ? "Saving..." : "Save"}
            </Button>
            <Button variant="ghost" onClick={() => router.back()}>
              Cancel
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
