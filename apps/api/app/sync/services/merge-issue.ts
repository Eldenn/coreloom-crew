import type { Issue, IssueChanges } from '#app/platforms/types'
import type { TaskState } from '#app/tasks/constants/task'

type Texts = Pick<Issue, 'title' | 'description'>
type TaskTexts = Texts & { state: TaskState }
type Known = Texts & { open: boolean }

export function isOpen(state: TaskState): boolean {
  return state !== 'done' && state !== 'canceled'
}

/** The state of a task whose issue was just opened or closed. */
export function stateOf({ open, dropped }: Pick<Issue, 'open' | 'dropped'>): TaskState {
  if (open) return 'draft'
  return dropped ? 'canceled' : 'done'
}

/**
 * What to change in a task, from what its issue was and what it is now. When both changed the same
 * thing, the platform wins: other people read it there.
 */
export function mergeIssue(task: TaskTexts, known: Known, issue: Issue): Partial<TaskTexts> {
  const changes: Partial<TaskTexts> = {}
  if (issue.title !== known.title && issue.title !== task.title) changes.title = issue.title
  if (issue.description !== known.description && issue.description !== task.description) {
    changes.description = issue.description
  }
  if (issue.open !== known.open && issue.open !== isOpen(task.state)) changes.state = stateOf(issue)
  return changes
}

/** What to change in the issue: what was changed in the task since. */
export function changesFor(task: TaskTexts, known: Known): IssueChanges {
  const open = isOpen(task.state)
  return {
    ...(task.title !== known.title && { title: task.title }),
    ...(task.description !== known.description && { description: task.description }),
    ...(open !== known.open && { open, dropped: task.state === 'canceled' }),
  }
}
