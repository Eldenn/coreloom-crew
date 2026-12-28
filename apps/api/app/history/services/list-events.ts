import TaskEvent from '#app/history/models/task-event'
import { findTask } from '#app/tasks/services/tasks'
import type User from '#app/users/models/user'

/** The last ones, from the newest. */
export async function listEvents(
  user: User,
  projectId: number,
  number: number,
  last: number,
): Promise<{ events: TaskEvent[]; total: number }> {
  const { id: taskId } = await findTask(user, projectId, number)
  const events = await TaskEvent.query()
    .where({ taskId })
    .preload('user')
    .orderBy('id', 'desc')
    .limit(last)
  const count = await TaskEvent.query().where({ taskId }).count('* as total').first()
  return { events, total: Number(count?.$extras.total ?? 0) }
}
