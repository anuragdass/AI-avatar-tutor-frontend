import { z } from "zod"

// The same rules as the backend, so that most mistakes show before anything is sent.
export const email = z.email("Enter a valid email address.")
export const newPassword = z
  .string()
  .min(12, "Use at least 12 characters.")
  .max(128, "Use at most 128 characters.")
export const password = z.string().min(1, "Enter your password.")
