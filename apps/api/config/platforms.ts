import env from '#start/env'

const platforms = {
  github: { apiUrl: env.get('GITHUB_API_URL', 'https://api.github.com') },
}

export type PlatformsConfig = typeof platforms

export default platforms
