import { describe, expect, it, beforeAll } from "vitest"

import {
  hashPassword,
  verifyPassword,
  createSessionToken,
  verifySessionToken,
} from "@/lib/admin/auth"

beforeAll(() => {
  process.env.ADMIN_JWT_SECRET = "test-secret-key-for-vitest-only-32chars"
})

describe("admin auth", () => {
  it("hashes and verifies passwords", async () => {
    const hash = await hashPassword("secure-password-123")
    expect(await verifyPassword("secure-password-123", hash)).toBe(true)
    expect(await verifyPassword("wrong-password", hash)).toBe(false)
  })

  it("creates and verifies session tokens", async () => {
    const session = {
      id: "admin-1",
      email: "admin@example.com",
      name: "Admin",
      role: "SUPER_ADMIN" as const,
    }
    const token = await createSessionToken(session)
    const verified = await verifySessionToken(token)
    expect(verified).toEqual(session)
  })

  it("rejects invalid tokens", async () => {
    const result = await verifySessionToken("invalid.token.here")
    expect(result).toBeNull()
  })
})
