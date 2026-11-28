import { Prisma } from '@prisma/client'

export function isUniqueViolation(error) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002'
}