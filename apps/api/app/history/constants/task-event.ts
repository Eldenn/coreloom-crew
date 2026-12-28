import type { Platform } from '#app/platforms/constants/platform'
import type { TaskPriority, TaskState } from '#app/tasks/constants/task'
import type { TaskLink } from '#app/tasks/models/task'

/** What the history of a task follows. */
export type Followed = {
  title: string
  description: string | null
  state: TaskState
  priority: TaskPriority
  labels: string[]
  links: TaskLink[]
  criteria: { text: string; checked: boolean }[]
  requires: { number: number; title: string }[]
  issue: { platform: Platform; number: number } | null
}

/** Of a list, `before` holds what left it and `after` what joined it, rather than all of it twice. */
export type TaskChange =
  | { type: 'created' }
  | {
      [Name in keyof Followed]: { type: Name; before: Followed[Name]; after: Followed[Name] }
    }[keyof Followed]

export type EventAuthor =
  | { type: 'user'; userId: number }
  | { type: 'platform'; platform: Platform }
