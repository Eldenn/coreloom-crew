import { isDeepStrictEqual } from 'node:util'
import type { Followed, TaskChange } from '#app/history/constants/task-event'

/** What differs between two moments of a task, among what both of them say. */
export function findChanges(before: Partial<Followed>, after: Partial<Followed>): TaskChange[] {
  return [
    ...changeOf('title', before.title, after.title),
    ...changeOf('description', before.description, after.description),
    ...changeOf('state', before.state, after.state),
    ...changeOf('priority', before.priority, after.priority),
    ...changeOf('labels', ...difference(before.labels, after.labels)),
    ...changeOf('criteria', ...difference(before.criteria, after.criteria)),
    ...changeOf('requires', ...difference(before.requires, after.requires, ({ number }) => number)),
    ...changeOf('links', ...difference(before.links, after.links)),
    ...changeOf('issue', before.issue, after.issue),
  ]
}

function changeOf<Name extends keyof Followed>(
  type: Name,
  before: Followed[Name] | undefined,
  after: Followed[Name] | undefined,
): { type: Name; before: Followed[Name]; after: Followed[Name] }[] {
  if (before === undefined || after === undefined || isDeepStrictEqual(before, after)) return []
  return [{ type, before, after }]
}

/** What only one of two lists has. The same thing can be twice in one. */
function difference<Item>(
  before: Item[] | undefined,
  after: Item[] | undefined,
  keyOf: (item: Item) => unknown = (item) => item,
): [Item[] | undefined, Item[] | undefined] {
  if (!before || !after) return [undefined, undefined]
  return [without(before, after, keyOf), without(after, before, keyOf)]
}

function without<Item>(items: Item[], others: Item[], keyOf: (item: Item) => unknown): Item[] {
  const left = others.map(keyOf)
  return items.filter((item) => {
    const index = left.findIndex((other) => isDeepStrictEqual(other, keyOf(item)))
    if (index !== -1) left.splice(index, 1)
    return index === -1
  })
}
