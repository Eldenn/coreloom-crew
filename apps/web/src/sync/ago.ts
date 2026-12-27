const UNITS = [
  ['day', 86_400],
  ['hour', 3600],
  ['minute', 60],
] as const

/** How long ago, in the person's language: "2 minutes ago", "now". */
export function ago(date: string, now: number, locale: string): string {
  const seconds = Math.max(0, (now - Date.parse(date)) / 1000)
  const [unit, length] = UNITS.find(([, one]) => seconds >= one) ?? ['second', 1]
  const count = unit === 'second' ? 0 : Math.floor(seconds / length)
  return new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(-count, unit)
}
