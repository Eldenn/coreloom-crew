export const TASK_STATES = [
  'draft',
  'ready',
  'in_progress',
  'in_review',
  'done',
  'canceled',
] as const
/** Nothing is left to do. */
export const CLOSED_STATES = ['done', 'canceled'] as const satisfies (typeof TASK_STATES)[number][]
export type TaskState = (typeof TASK_STATES)[number]

export const TASK_PRIORITIES = ['urgent', 'high', 'normal', 'low'] as const
export type TaskPriority = (typeof TASK_PRIORITIES)[number]

export function isOpen(state: TaskState): boolean {
  return state !== 'done' && state !== 'canceled'
}
