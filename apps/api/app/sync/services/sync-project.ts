import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'
import { openConnection } from '#app/platforms/services/connections'
import type { Issue, IssueChanges, PlatformClient } from '#app/platforms/types'
import Project from '#app/projects/models/project'
import { Refusal } from '#app/shared/exceptions/refusal'
import ProjectSource from '#app/sync/models/project-source'
import TaskIssue from '#app/sync/models/task-issue'
import { changesFor, mergeIssue, stateOf } from '#app/sync/services/merge-issue'
import { refOf } from '#app/sync/services/ref-of'
import Task from '#app/tasks/models/task'
import { addTask } from '#app/tasks/services/add-task'

/** What changed while the platform was answering is read again next time. */
const OVERLAP = 60_000

/** Someone unlinked the repository, or deleted the project, meanwhile. */
class Unlinked extends Error {}

/**
 * Reads what changed in the repository, then sends what changed in Crew. It can stop anywhere: the
 * next time finds what is left by comparing.
 */
export async function syncProject(projectId: number, signal: AbortSignal): Promise<void> {
  const source = await ProjectSource.query().where({ projectId }).preload('connection').first()
  if (!source) return
  try {
    const client = openConnection(source.connection, signal)
    const { repository, readAt } = await client.repository(refOf(source))
    if (repository.id !== source.repositoryId) {
      throw new Refusal('repository_missing', 'Another repository has taken this name')
    }
    // It may have been renamed.
    source.merge({ repository: repository.name, url: repository.url })

    for await (const issues of client.issues(refOf(source), source.readUntil?.toJSDate() ?? null)) {
      for (const issue of issues) {
        signal.throwIfAborted()
        await receiveIssue(source, issue)
      }
    }
    source.readUntil = DateTime.fromMillis(readAt.getTime() - OVERLAP)
    source.error = await sendChanges(source, client, signal)
    source.syncedAt = DateTime.now()
  } catch (error) {
    if (error instanceof Unlinked || signal.aborted) return
    if (!(error instanceof Refusal)) throw error
    source.error = error.reason
  }
  await source.save()
}

/** Brings a task up to date with its issue. `sent` is what Crew has just written there. */
async function receiveIssue(
  { id, projectId, repositoryId, connection: { platform, server } }: ProjectSource,
  issue: Issue,
  sent: IssueChanges = {},
): Promise<void> {
  await db.transaction(async (trx) => {
    // Always in this order, as when a project is deleted. Nobody links a task meanwhile.
    const project = await Project.query({ client: trx }).where('id', projectId).forUpdate().first()
    const source = await ProjectSource.query({ client: trx }).where('id', id).forUpdate().first()
    if (!project || !source) throw new Unlinked()

    const { number, url, title, description, labels, open } = issue
    const identity = { projectId, platform, server, repositoryId, number }
    const known = await TaskIssue.query({ client: trx }).where(identity).first()
    const news = { url, title, description, labels, open }
    if (!known) {
      const task = await addTask(project, { title, description, labels, state: stateOf(issue) })
      await TaskIssue.create({ ...identity, ...news, taskId: task.id }, { client: trx })
      return
    }
    // Its task was deleted in Crew.
    if (known.taskId === null) return
    const task = await Task.query({ client: trx }).where('id', known.taskId).forUpdate().first()
    if (!task) return

    known.merge({
      ...(sent.title !== undefined && { title: sent.title }),
      ...(sent.description !== undefined && { description: sent.description }),
      ...(sent.labels !== undefined && { labels: sent.labels }),
      ...(sent.open !== undefined && { open: sent.open }),
    })
    task.merge(mergeIssue(task, known, issue))
    if (task.$isDirty) await task.merge({ version: task.version + 1 }).save()
    await known.merge(news).save()
  })
}

/** Returns why something could not be sent, if so. */
async function sendChanges(
  source: ProjectSource,
  client: PlatformClient,
  signal: AbortSignal,
): Promise<Refusal['reason'] | null> {
  let failure: Refusal['reason'] | null = null
  for (const known of await changedTasks(source)) {
    signal.throwIfAborted()
    const task = await Task.find(known.taskId)
    if (!task) continue
    const changes = changesFor(task, known)
    try {
      const issue = await client.updateIssue(refOf(source), known.number, changes)
      await receiveIssue(source, issue, changes)
    } catch (error) {
      if (!(error instanceof Refusal)) throw error
      if (error.reason === 'issue_gone') {
        // The task goes on without it.
        await known.delete()
        continue
      }
      failure = error.reason
      // Only this one was refused: the others may go through.
      if (error.reason !== 'platform_failed') break
    }
  }
  return failure
}

function changedTasks({
  projectId,
  repositoryId,
  connection,
}: ProjectSource): Promise<TaskIssue[]> {
  return TaskIssue.query()
    .select('task_issues.*')
    .join('tasks', 'tasks.id', 'task_issues.task_id')
    .where({
      'task_issues.project_id': projectId,
      'task_issues.repository_id': repositoryId,
      'task_issues.platform': connection.platform,
      'task_issues.server': connection.server,
    })
    .whereRaw(
      `(tasks.title, tasks.description, tasks.labels, tasks.state not in ('done', 'canceled'))
        is distinct from (
          task_issues.title, task_issues.description, task_issues.labels, task_issues.open
        )`,
    )
    .orderBy('task_issues.number')
}
