import db from '@adonisjs/lucid/services/db'
import { record } from '#app/history/services/events'
import Connection from '#app/platforms/models/connection'
import { findConnection, openConnection } from '#app/platforms/services/connections'
import type { RepositoryRef } from '#app/platforms/types'
import Project from '#app/projects/models/project'
import { findProject } from '#app/projects/services/projects'
import { Refusal } from '#app/shared/exceptions/refusal'
import ProjectSource from '#app/sync/models/project-source'
import TaskIssue from '#app/sync/models/task-issue'
import { refOf } from '#app/sync/services/ref-of'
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
  { connectionId, repository: ref }: { connectionId: number; repository: RepositoryRef },
): Promise<ProjectSource> {
  const project = await findProject(user, projectId)
  const connection = await findConnection(user, connectionId)
  const { repository } = await openConnection(connection).repository(ref)
  if (repository.id !== ref.id) {
    throw new Refusal('repository_missing', 'Another repository has taken this name')
  }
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
  syncQueue.request(projectId)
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
  syncQueue.request(projectId)
  return source
}

/** Creates the issue of a task that began in Crew. */
export async function publishTask(user: User, projectId: number, number: number): Promise<Task> {
  await findProject(user, projectId)
  await db.transaction(async (trx) => {
    // In the order of `receiveIssue`, which waits: it would make another task from this issue.
    await Project.query({ client: trx }).where('id', projectId).forUpdate().first()
    const source = await ProjectSource.query({ client: trx })
      .where('projectId', projectId)
      .forUpdate()
      .first()
    if (!source) throw new Refusal('not_found', 'This project has no repository')
    const task = await findTask(user, projectId, number, trx)
    if (task.issue) return

    const connection = await Connection.findOrFail(source.connectionId, { client: trx })
    const issue = await openConnection(connection).createIssue(refOf(source), task)
    await TaskIssue.create(
      {
        projectId,
        taskId: task.id,
        platform: connection.platform,
        server: connection.server,
        repositoryId: source.repositoryId,
        number: issue.number,
        url: issue.url,
        title: issue.title,
        description: issue.description,
        labels: issue.labels,
        open: issue.open,
      },
      { client: trx },
    )
    const after = { platform: connection.platform, number: issue.number }
    const change = { type: 'issue' as const, before: null, after }
    await record(task.id, { type: 'user', userId: user.id }, [change], trx)
  })
  // Closes it, when the task already is.
  syncQueue.request(projectId)
  return findTask(user, projectId, number)
}
