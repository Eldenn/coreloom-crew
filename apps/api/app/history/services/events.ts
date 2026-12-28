import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import { DateTime } from 'luxon'
import type { EventAuthor, Followed, TaskChange } from '#app/history/constants/task-event'
import TaskEvent from '#app/history/models/task-event'
import type Task from '#app/tasks/models/task'

/** A copy: the task itself is about to change. Its criteria and what it requires must be loaded. */
export function photograph(task: Task): Omit<Followed, 'issue'> {
  const { title, description, state, priority, labels, links, criteria, requires } = task
  return {
    ...{ title, description, state, priority },
    labels: [...labels],
    links: links.map(({ url, label }) => ({ url, label })),
    criteria: criteria.map(({ text, checked }) => ({ text, checked })),
    requires: requires.map((one) => ({ number: one.number, title: one.title })),
  }
}

/** In the transaction of the change itself: neither can be there without the other. */
export async function record(
  taskId: number,
  author: EventAuthor,
  changes: TaskChange[],
  client: TransactionClientContract,
): Promise<void> {
  const createdAt = DateTime.now()
  await TaskEvent.createMany(
    changes.map((change) => ({
      taskId,
      authorType: author.type,
      userId: author.type === 'user' ? author.userId : null,
      platform: author.type === 'platform' ? author.platform : null,
      change,
      createdAt,
    })),
    { client },
  )
}
