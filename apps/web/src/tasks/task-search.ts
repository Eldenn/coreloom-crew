import { z } from 'zod'
import { PRIORITIES, STATES } from './states'

export const STATE_FILTERS = ['open', 'blocked', 'closed', 'all', ...STATES] as const
export const SORTS = ['newest', 'oldest', 'updated', 'priority'] as const

/** The search of the list, in its address: to reload it, share it or go back to it. */
export const taskSearch = z.object({
  search: z
    .union([z.string(), z.number()])
    // `?search=12` reads as a number.
    .transform((text) => String(text).trim().slice(0, 200) || undefined)
    .optional()
    .catch(undefined),
  state: z.enum(STATE_FILTERS).optional().catch(undefined),
  priority: z.enum(PRIORITIES).optional().catch(undefined),
  label: z.coerce.string().optional().catch(undefined),
  sort: z.enum(SORTS).optional().catch(undefined),
  page: z.int().positive().optional().catch(undefined),
})

export type ListSearch = z.output<typeof taskSearch>
