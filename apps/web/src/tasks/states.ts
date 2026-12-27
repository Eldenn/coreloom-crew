import type { Task } from '@/lib/api'

export type TaskState = Task['state']
export type TaskPriority = Task['priority']

// In the order people go through them.
export const STATES = [
  'draft',
  'ready',
  'in_progress',
  'in_review',
  'done',
  'canceled',
] as const satisfies TaskState[]
export const PRIORITIES = ['urgent', 'high', 'normal', 'low'] as const satisfies TaskPriority[]

export const isState = (value: string): value is TaskState =>
  STATES.some((state) => state === value)
export const isPriority = (value: string): value is TaskPriority =>
  PRIORITIES.some((priority) => priority === value)
