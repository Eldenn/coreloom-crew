import type { Task } from '@/lib/api'

type Criterion = Task['criteria'][number]
/**
 * A change to the list as it is once the changes before this one are saved. People see the list from
 * before: what they pointed at is found again by what it says.
 */
export type CriteriaChange = (criteria: Criterion[]) => Criterion[]

function find(criteria: Criterion[], index: number, { text }: Criterion): number {
  if (criteria[index]?.text === text) return index
  return criteria.findIndex((criterion) => criterion.text === text)
}

export function addCriterion(text: string): CriteriaChange {
  // Enter pressed twice adds it once.
  return (criteria) =>
    criteria.at(-1)?.text === text ? criteria : [...criteria, { text, checked: false }]
}

export function changeCriterion(
  index: number,
  before: Criterion,
  change: Partial<Criterion>,
): CriteriaChange {
  return (criteria) => {
    const at = find(criteria, index, before)
    const current = criteria[at]
    return current ? criteria.with(at, { ...current, ...change }) : criteria
  }
}

export function removeCriterion(index: number, before: Criterion): CriteriaChange {
  return (criteria) => {
    const at = find(criteria, index, before)
    return at === -1 ? criteria : criteria.toSpliced(at, 1)
  }
}
