import { z } from 'zod'

const requiredString = (label) => z.string({ error: `${label} is required.` })

export const registerSchema = z.object({
  name: requiredString('Name')
    .trim()
    .min(1, 'Name is required.')
    .max(100, 'Name must be at most 100 characters.'),
  email: requiredString('Email')
    .trim()
    .toLowerCase()
    .pipe(z.email('Please enter a valid email address.')),
  password: requiredString('Password')
    .min(8, 'Password must be at least 8 characters.')
    // bcrypt only uses the first 72 bytes, so longer passwords are rejected instead of truncated.
    .refine((value) => Buffer.byteLength(value) <= 72, 'Password is too long.'),
})

export const loginSchema = z.object({
  email: requiredString('Email').trim().toLowerCase(),
  password: requiredString('Password').min(1, 'Password is required.'),
})