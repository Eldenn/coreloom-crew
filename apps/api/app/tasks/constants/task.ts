export const TASK_STATES = [
  'draft',
  'ready',
  'in_progress',
  'in_review',
  'done',
  'canceled',
] as const
export type TaskState = (typeof TASK_STATES)[number]

export const TASK_PRIORITIES = ['urgent', 'high', 'normal', 'low'] as const
export type TaskPriority = (typeof TASK_PRIORITIES)[number]
