import app from '@adonisjs/core/services/app'
import type { PlatformsConfig } from '#config/platforms'
import { FakeGithub } from '#tests/github-stand-in'

/** GitHub, for every test. */
export const github = await new FakeGithub().start()

export function useFakeGithub(): () => Promise<void> {
  Object.assign(app.config.get<PlatformsConfig>('platforms').github, { apiUrl: github.url })
  return () => github.close()
}
