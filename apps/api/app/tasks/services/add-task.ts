import type Project from '#app/projects/models/project'
import Task from '#app/tasks/models/task'

/** Gives a task the next number of its project, which its transaction must have locked. */
export async function addTask(
  project: Project,
  task: Partial<Pick<Task, 'title' | 'description' | 'priority' | 'state'>>,
): Promise<Task> {
  const number = project.lastTaskNumber + 1
  await project.merge({ lastTaskNumber: number }).save()
  return Task.create(
    { state: 'draft', priority: 'normal', ...task, projectId: project.id, number, version: 1 },
    { client: project.$trx },
  )
}
