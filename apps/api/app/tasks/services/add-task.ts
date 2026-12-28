import type { EventAuthor } from '#app/history/constants/task-event'
import { record } from '#app/history/services/events'
import type Project from '#app/projects/models/project'
import Task from '#app/tasks/models/task'
import { lastPosition } from '#app/tasks/services/place-task'

/** Gives a task the next number of its project, which its transaction must have locked. */
export async function addTask(
  project: Project,
  task: Partial<Pick<Task, 'title' | 'description' | 'priority' | 'labels' | 'state'>>,
  author: EventAuthor,
): Promise<Task> {
  const number = project.lastTaskNumber + 1
  await project.merge({ lastTaskNumber: number }).save()
  const client = project.$trx
  if (!client) throw new Error('The project must be locked')
  const position = await lastPosition(project.id, client)
  const created = await Task.create(
    {
      state: 'draft',
      priority: 'normal',
      links: [],
      ...task,
      projectId: project.id,
      number,
      position,
      version: 1,
    },
    { client },
  )
  await record(created.id, author, [{ type: 'created' }], client)
  return created
}
