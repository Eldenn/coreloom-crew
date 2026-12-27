import db from '@adonisjs/lucid/services/db'
import Connection from '#app/platforms/models/connection'
import { findConnection, openConnection } from '#app/platforms/services/connections'
import Project from '#app/projects/models/project'
import { findProject } from '#app/projects/services/projects'
import { Refusal } from '#app/shared/exceptions/refusal'
import ProjectSource from '#app/sync/models/project-source'
import TaskIssue from '#app/sync/models/task-issue'
import { syncQueue } from '#app/sync/services/sync-queue'
import Task from '#app/tasks/models/task'
import { findTask } from '#app/tasks/services/tasks'
import type User from '#app/users/models/user'

export async function findSource(user: User, projectId: number): Promise<ProjectSource | null> {
  const project = await findProject(user, projectId)
  return ProjectSource.query().where('projectId', project.id).preload('connection').first()
}

export async function linkRepository(
  user: User,
  projectId: number,
  { connectionId, repository: name }: { connectionId: number; repository: string },
): Promise<ProjectSource> {
  const project = await findProject(user, projectId)
  const connection = await findConnection(user, connectionId)
  const { repository } = await openConnection(connection).repository(name)
  const source = await db.transaction(async (trx) => {
    // A new one each time: a synchronization with the one before stops there.
    await ProjectSource.query({ client: trx }).where('projectId', project.id).delete()
    return ProjectSource.create(
      {
        projectId: project.id,
        connectionId: connection.id,
        repositoryId: repository.id,
        repository: repository.name,
        url: repository.url,
        readUntil: null,
        syncedAt: null,
        error: null,
      },
      { client: trx },
    )
  })
  syncQueue.request(source.id)
  source.$setRelated('connection', connection)
  return source
}

/** The tasks stay, and still know their issue: linking the repository again finds them. */
export async function unlinkRepository(user: User, projectId: number): Promise<void> {
  await (await findSource(user, projectId))?.delete()
}

export async function syncNow(user: User, projectId: number): Promise<ProjectSource> {
  const source = await findSource(user, projectId)
  if (!source) throw new Refusal('not_found', 'This project has no repository')
  syncQueue.request(source.id)
  return source
}

/** Creates the issue of a task that began in Crew. */
export async function publishTask(user: User, projectId: number, number: number): Promise<Task> {
  await findProject(user, projectId)
  const sourceId = await db.transaction(async (trx) => {
    // In the order of `receiveIssue`, which waits: it would make another task from this issue.
    await Project.query({ client: trx }).where('id', projectId).forUpdate().first()
    const source = await ProjectSource.query({ client: trx })
      .where('projectId', projectId)
      .forUpdate()
      .first()
    if (!source) throw new Refusal('not_found', 'This project has no repository')
    const task = await findTask(user, projectId, number, trx)
    if (task.issue) return source.id

    const connection = await Connection.findOrFail(source.connectionId, { client: trx })
    const issue = await openConnection(connection).createIssue(source.repository, task)
    await TaskIssue.create(
      {
        projectId,
        taskId: task.id,
        platform: connection.platform,
        repositoryId: source.repositoryId,
        number: issue.number,
        url: issue.url,
        title: issue.title,
        description: issue.description,
        open: issue.open,
      },
      { client: trx },
    )
    return source.id
  })
  // Closes it, when the task already is.
  syncQueue.request(sourceId)
  return findTask(user, projectId, number)
}
