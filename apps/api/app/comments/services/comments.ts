import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'
import IssueComment from '#app/comments/models/issue-comment'
import TaskComment from '#app/comments/models/task-comment'
import { Refusal } from '#app/shared/exceptions/refusal'
import { syncSoon } from '#app/sync/services/sync-queue'
import type Task from '#app/tasks/models/task'
import { findTask } from '#app/tasks/services/tasks'
import type User from '#app/users/models/user'

/** The last ones, from the oldest. */
export async function listComments(
  user: User,
  projectId: number,
  number: number,
  last: number,
): Promise<{ comments: TaskComment[]; total: number }> {
  const task = await findTask(user, projectId, number)
  const comments = await TaskComment.query()
    .where('taskId', task.id)
    .preload('user')
    .preload('remote')
    .orderBy([
      { column: 'createdAt', order: 'desc' },
      { column: 'id', order: 'desc' },
    ])
    .limit(last)
  const count = await TaskComment.query().where('taskId', task.id).count('* as total').first()
  return { comments: comments.reverse(), total: Number(count?.$extras.total ?? 0) }
}

export async function addComment(
  user: User,
  projectId: number,
  number: number,
  text: string,
): Promise<TaskComment> {
  const task = await findTask(user, projectId, number)
  const comment = await TaskComment.create({
    taskId: task.id,
    userId: user.id,
    author: null,
    text,
    createdAt: DateTime.now(),
    editedAt: null,
  })
  await share(task)
  return withAuthor(comment)
}

export async function editComment(
  user: User,
  projectId: number,
  number: number,
  id: number,
  text: string,
): Promise<TaskComment> {
  const task = await findTask(user, projectId, number)
  const comment = await findOwn(user, task, id)
  if (comment.text !== text) {
    await comment.merge({ text, editedAt: DateTime.now() }).save()
    await share(task)
  }
  return withAuthor(comment)
}

export async function deleteComment(
  user: User,
  projectId: number,
  number: number,
  id: number,
): Promise<void> {
  const task = await findTask(user, projectId, number)
  const comment = await findOwn(user, task, id)
  await db.transaction(async (trx) => {
    await IssueComment.query({ client: trx }).where('commentId', id).update({ toDelete: true })
    await comment.useTransaction(trx).delete()
  })
  await share(task)
}

/** People change their own comments only: the others do not exist for that. */
async function findOwn(user: User, task: Task, id: number): Promise<TaskComment> {
  const comment = await TaskComment.query().where({ id, taskId: task.id, userId: user.id }).first()
  if (!comment) throw new Refusal('not_found', 'This comment does not exist')
  return comment
}

async function share({ issue, projectId }: Task): Promise<void> {
  if (issue) await syncSoon(projectId)
}

async function withAuthor(comment: TaskComment): Promise<TaskComment> {
  await comment.load('user')
  await comment.load('remote')
  return comment
}
