const LENGTH = 4

/** A prefix to begin with: "Coreloom Crew" gives CC, "Oratoria" gives ORAT. */
export function suggestPrefix(name: string): string {
  const words = name
    // Accents become separate marks, that the next line drops.
    .normalize('NFD')
    .toUpperCase()
    .replace(/[^A-Z0-9\s_-]/g, '')
    .split(/[\s_-]+/)
    .filter((word) => word !== '')
  const letters = words.length > 1 ? words.map((word) => word.charAt(0)).join('') : words.join('')
  return letters.replace(/^[0-9]+/, '').slice(0, LENGTH)
}
