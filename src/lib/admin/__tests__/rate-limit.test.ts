import { describe, expect, it } from "vitest"

import { checkRateLimit } from "@/lib/admin/rate-limit"

describe("rate limiting", () => {
  it("allows requests under the limit", () => {
    const key = `test-${Date.now()}-allow`
    expect(checkRateLimit(key).allowed).toBe(true)
    expect(checkRateLimit(key).allowed).toBe(true)
  })

  it("blocks after exceeding the limit", () => {
    const key = `test-${Date.now()}-block`
    for (let i = 0; i < 60; i++) {
      checkRateLimit(key)
    }
    const result = checkRateLimit(key)
    expect(result.allowed).toBe(false)
    expect(result.retryAfter).toBeGreaterThan(0)
  })
})
