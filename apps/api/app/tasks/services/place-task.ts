import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import { Refusal } from '#app/shared/exceptions/refusal'
import type { TaskState } from '#app/tasks/constants/task'
import Task from '#app/tasks/models/task'

type Column = { projectId: number; state: TaskState }

/** After every task of a project, whose transaction must have locked it. */
export async function lastPosition(
  projectId: number,
  client: TransactionClientContract,
): Promise<number> {
  const last = await Task.query({ client }).where({ projectId }).orderBy('position', 'desc').first()
  return (last?.position ?? 0) + 1
}

/** The position of a task just below another one of its column, or at the top. */
export async function positionAfter(
  task: Pick<Task, 'id'> & Column,
  after: number | null,
  client: TransactionClientContract,
): Promise<number> {
  const { projectId, state } = task
  const column = await Task.query({ client })
    .where({ projectId, state })
    .whereNot('id', task.id)
    .orderBy('position')
    .orderBy('id')
  const above = column.findIndex(({ number }) => number === after)
  if (after !== null && above === -1) {
    throw new Refusal('stale', 'The task above it is no longer in this column')
  }
  const index = above + 1
  const previous = column[index - 1]?.position
  const next = column[index]?.position
  if (previous === undefined) return next === undefined ? 1 : next - 1
  if (next === undefined) return previous + 1
  const between = (previous + next) / 2
  if (between > previous && between < next) return between

  // No number is left between the two: gives the column whole ones again.
  await client.rawQuery(
    `update tasks set position = ranked.rank
      from (
        select id, row_number() over (order by position, id) as rank
        from tasks where project_id = ? and state = ? and id <> ?
      ) ranked
      where tasks.id = ranked.id`,
    [projectId, state, task.id],
  )
  return index + 0.5
}
