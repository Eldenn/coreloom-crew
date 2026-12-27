import type { Connection } from '@/lib/api'

export const PLATFORM_NAMES = { github: 'GitHub' } as const satisfies Record<
  Connection['platform'],
  string
>

/** The page where people create a token, with what Crew needs already chosen. */
export const NEW_TOKEN = `https://github.com/settings/personal-access-tokens/new?${new URLSearchParams(
  { name: 'Coreloom Crew', issues: 'write' },
)}`
