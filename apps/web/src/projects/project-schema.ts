import { z } from 'zod'
import type { Messages } from '@/messages'

/** The rules of apps/api, in words. */
export function projectSchema({ projects: { form: t } }: Messages) {
  return z.object({
    name: z.string().trim().min(1, t.nameMissing).max(80, t.nameTooLong),
    prefix: z
      .string()
      .trim()
      .regex(/^[A-Za-z][A-Za-z0-9]{1,9}$/, t.prefixWrong),
    description: z.string().trim().max(2000, t.descriptionTooLong),
  })
}
