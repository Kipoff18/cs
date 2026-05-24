/**
 * Seed the first SUPER_ADMIN user.
 * Usage: npx tsx scripts/seed-admin.ts
 *
 * Environment variables:
 *   ADMIN_EMAIL    (default: admin@devtoolsacademy.com)
 *   ADMIN_PASSWORD (default: changeme123)
 *   ADMIN_NAME     (default: Super Admin)
 */
import { PrismaClient } from "@prisma/client"
import bcrypt from "bcryptjs"

const prisma = new PrismaClient()

async function main() {
  const email = process.env.ADMIN_EMAIL || "admin@devtoolsacademy.com"
  const password = process.env.ADMIN_PASSWORD || "changeme123"
  const name = process.env.ADMIN_NAME || "Super Admin"

  const existing = await prisma.adminUser.findUnique({ where: { email } })
  if (existing) {
    console.log(`Admin user already exists: ${email}`)
    return
  }

  const passwordHash = await bcrypt.hash(password, 12)
  const user = await prisma.adminUser.create({
    data: {
      email,
      name,
      passwordHash,
      role: "SUPER_ADMIN",
    },
  })

  console.log(`Created SUPER_ADMIN: ${user.email} (id: ${user.id})`)
  console.log("Change the default password after first login.")
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
