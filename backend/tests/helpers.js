import { prisma } from '../src/lib/prisma.js'

// Readings are removed through the cascade on the user relation.
export async function resetDatabase() {
  await prisma.user.deleteMany()
}