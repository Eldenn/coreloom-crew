export const PLATFORMS = ['github', 'gitlab'] as const
/** The address of GitHub, for people. */
export const GITHUB = 'https://github.com'

export type Platform = (typeof PLATFORMS)[number]
