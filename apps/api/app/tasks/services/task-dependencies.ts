import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import { Refusal } from '#app/shared/exceptions/refusal'
import Task from '#app/tasks/models/task'

/** Says what to finish before a task. Its transaction must have locked the project. */
export async function replaceDependencies(
  task: Task,
  numbers: number[],
  client: TransactionClientContract,
): Promise<void> {
  const required = await Task.query({ client })
    .where({ projectId: task.projectId })
    .whereIn('number', numbers)
  if (required.length !== new Set(numbers).size) {
    throw new Refusal('not_found', 'One of these tasks does not exist')
  }
  const ids = required.map(({ id }) => id)
  if (await leadsTo(task.id, ids, client)) {
    throw new Refusal('dependency_loop', 'These tasks would wait for each other')
  }
  await task.related('requires').sync(ids)
  await task.load('requires')
}

/** Whether a task is among others, or among what they require, however far. */
async function leadsTo(
  id: number,
  from: number[],
  client: TransactionClientContract,
): Promise<boolean> {
  const { rows } = await client.rawQuery(
    `with recursive needed (id) as (
        select unnest(?::int[])
        union
        select required_id from task_dependencies join needed on task_id = needed.id
      )
      select 1 from needed where id = ?`,
    [from, id],
  )
  return rows.length > 0
}
