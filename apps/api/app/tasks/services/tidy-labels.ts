/** Once each, and always in the same order: two lists are the same when they look the same. */
export function tidyLabels(labels: string[]): string[] {
  return [...new Set(labels.map((label) => label.trim()).filter((label) => label !== ''))].sort()
}
