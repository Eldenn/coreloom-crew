import type { Issue, IssueChanges } from '#app/platforms/types'
import type { TaskState } from '#app/tasks/constants/task'
import { tidyLabels } from '#app/tasks/services/tidy-labels'

type Shared = Pick<Issue, 'title' | 'description' | 'labels'>
type TaskValues = Shared & { state: TaskState }
type Known = Shared & { open: boolean }

export function isOpen(state: TaskState): boolean {
  return state !== 'done' && state !== 'canceled'
}

/** The state of a task whose issue was just opened or closed. */
export function stateOf({ open, dropped }: Pick<Issue, 'open' | 'dropped'>): TaskState {
  if (open) return 'draft'
  return dropped ? 'canceled' : 'done'
}

/** Both are in the order of `tidyLabels`. */
function sameLabels(one: string[], other: string[]): boolean {
  return one.length === other.length && one.every((label, index) => label === other[index])
}

/** Each side adds and removes its own: one does not undo the other. */
function mergeLabels(here: string[], known: string[], there: string[]): string[] {
  const added = there.filter((label) => !known.includes(label))
  const removed = known.filter((label) => !there.includes(label))
  return tidyLabels([...here, ...added].filter((label) => !removed.includes(label)))
}

/**
 * What to change in a task, from what its issue was and what it is now. When both changed the same
 * thing, the platform wins: other people read it there.
 */
export function mergeIssue(task: TaskValues, known: Known, issue: Issue): Partial<TaskValues> {
  const changes: Partial<TaskValues> = {}
  if (issue.title !== known.title && issue.title !== task.title) changes.title = issue.title
  if (issue.description !== known.description && issue.description !== task.description) {
    changes.description = issue.description
  }
  const labels = mergeLabels(task.labels, known.labels, issue.labels)
  if (!sameLabels(labels, task.labels)) changes.labels = labels
  if (issue.open !== known.open && issue.open !== isOpen(task.state)) changes.state = stateOf(issue)
  return changes
}

/** What to change in the issue: what was changed in the task since. */
export function changesFor(task: TaskValues, known: Known): IssueChanges {
  const open = isOpen(task.state)
  return {
    ...(task.title !== known.title && { title: task.title }),
    ...(task.description !== known.description && { description: task.description }),
    ...(!sameLabels(task.labels, known.labels) && { labels: task.labels }),
    ...(open !== known.open && { open, dropped: task.state === 'canceled' }),
  }
}
