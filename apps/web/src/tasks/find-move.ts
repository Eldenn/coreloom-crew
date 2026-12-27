type Card = { id: string; columnId: string }

/** The card that changed place between two orders of the board, and the one above it now. */
export function findMove(
  before: Card[],
  after: Card[],
): { id: string; columnId: string; above: string | null } | undefined {
  const columnOf = new Map(before.map(({ id, columnId }) => [id, columnId]))
  const moved =
    after.find(({ id, columnId }) => columnOf.get(id) !== columnId) ?? reordered(before, after)
  if (!moved) return undefined
  const column = after.filter(({ columnId }) => columnId === moved.columnId)
  const above = column[column.findIndex(({ id }) => id === moved.id) - 1]
  return { id: moved.id, columnId: moved.columnId, above: above?.id ?? null }
}

/** Without the one that moved, both orders are the same. */
function reordered(before: Card[], after: Card[]): Card | undefined {
  const start = after.findIndex(({ id }, index) => id !== before[index]?.id)
  if (start === -1) return undefined
  // It either came here from below, or left here for further down.
  const cameUp = after[start]
  const wentDown = after.find(({ id }) => id === before[start]?.id)
  return before[start]?.id === after[start + 1]?.id ? cameUp : wentDown
}
