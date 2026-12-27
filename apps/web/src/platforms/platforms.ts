import type { Connection } from '@/lib/api'

type Platform = Connection['platform']

export const PLATFORM_NAMES = {
  github: 'GitHub',
  gitlab: 'GitLab',
} as const satisfies Record<Platform, string>

export const GITLAB = 'https://gitlab.com'

/** The page where people create a token, with what Crew needs already chosen. */
export function newTokenAddress(platform: Platform, server: string): string {
  const name = 'Coreloom Crew'
  return platform === 'github'
    ? `https://github.com/settings/personal-access-tokens/new?${new URLSearchParams({ name, issues: 'write' })}`
    : `${server}/-/user_settings/personal_access_tokens?${new URLSearchParams({ name, scopes: 'api' })}`
}

/** Without what is the same everywhere: `gitlab.example.com`. */
export const hostOf = (server: string) => server.replace(/^https?:\/\//, '')
