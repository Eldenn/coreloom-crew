export const PLATFORMS = ['github'] as const
export type Platform = (typeof PLATFORMS)[number]
