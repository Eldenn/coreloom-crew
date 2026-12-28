import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import { DateTime } from 'luxon'
import IssueComment from '#app/comments/models/issue-comment'
import TaskComment from '#app/comments/models/task-comment'
import type { ChangedIssue, Comment, PlatformClient } from '#app/platforms/types'
import { Refusal } from '#app/shared/exceptions/refusal'
import type ProjectSource from '#app/sync/models/project-source'
import TaskIssue from '#app/sync/models/task-issue'
import { forgetIssue } from '#app/sync/services/forget-issue'
import { lockSource, placeOf } from '#app/sync/services/lock-source'
import { refOf } from '#app/sync/services/ref-of'

/** Brings in what was written, changed or deleted in the comments of the platform. */
export async function readComments(
  source: ProjectSource,
  client: PlatformClient,
  changed: ChangedIssue[],
  signal: AbortSignal,
): Promise<void> {
  const since = source.readUntil?.toJSDate() ?? null
  for await (const comments of client.comments(refOf(source), since, changed)) {
    signal.throwIfAborted()
    await receiveComments(source, comments)
  }
  // Nothing says which comments were deleted: only that fewer are left than Crew knows.
  for (const issue of await TaskIssue.query()
    .where(placeOf(source))
    .whereIn(
      'number',
      changed.map(({ number }) => number),
    )
    .whereNotNull('taskId')) {
    signal.throwIfAborted()
    const known = await IssueComment.query().where({ issueId: issue.id, toDelete: false })
    const left = changed.find(({ number }) => number === issue.number)?.comments ?? 0
    if (known.length > left) await forgetDeleted(source, client, issue)
  }
}

async function receiveComments(source: ProjectSource, comments: Comment[]): Promise<void> {
  await db.transaction(async (trx) => {
    await lockSource(source, trx)
    const issues = await TaskIssue.query({ client: trx })
      .where(placeOf(source))
      .whereIn(
        'number',
        comments.map(({ issue }) => issue),
      )
    const byNumber = new Map(issues.map((issue) => [issue.number, issue]))
    for (const comment of comments) {
      const issue = byNumber.get(comment.issue)
      // A pull request, or an issue whose task was deleted in Crew.
      if (issue?.taskId) await receiveComment(source, issue.id, issue.taskId, comment, trx)
    }
  })
}

async function receiveComment(
  { connection }: ProjectSource,
  issueId: number,
  taskId: number,
  { id: remoteId, url, author, text, createdAt, editedAt }: Comment,
  client: TransactionClientContract,
): Promise<void> {
  const known = await IssueComment.query({ client }).where({ issueId, remoteId }).first()
  if (!known) {
    // They wrote it there with the account they connected here.
    const userId = author === connection.login ? connection.userId : null
    const comment =
      (userId !== null && (await findUnsent(taskId, userId, text, client))) ||
      (await TaskComment.create(
        {
          ...{ taskId, userId, author, text },
          createdAt: DateTime.fromJSDate(createdAt),
          editedAt: editedAt && DateTime.fromJSDate(editedAt),
        },
        { client },
      ))
    await IssueComment.create({ issueId, commentId: comment.id, remoteId, url, text }, { client })
    return
  }
  // Deleted in Crew.
  if (known.commentId === null) return
  // When both sides changed it, the platform wins, as for the rest of the issue.
  if (text !== known.text) {
    await TaskComment.query({ client })
      .where('id', known.commentId)
      .whereNot('text', text)
      .update({ text, editedAt: (editedAt && DateTime.fromJSDate(editedAt)) ?? DateTime.now() })
  }
  await known.merge({ url, text }).save()
}

/** A comment that Crew sent just before it stopped: it never heard that it arrived. */
function findUnsent(
  taskId: number,
  userId: number,
  text: string,
  client: TransactionClientContract,
): Promise<TaskComment | null> {
  return TaskComment.query({ client })
    .where({ taskId, userId, text })
    .doesntHave('remote')
    .orderBy('id')
    .first()
}

async function forgetDeleted(
  source: ProjectSource,
  client: PlatformClient,
  issue: TaskIssue,
): Promise<void> {
  const left = await client.issueComments(refOf(source), issue.number)
  await db.transaction(async (trx) => {
    await lockSource(source, trx)
    const deleted = await IssueComment.query({ client: trx })
      .where('issueId', issue.id)
      .whereNotIn(
        'remoteId',
        left.map(({ id }) => id),
      )
    await TaskComment.query({ client: trx })
      .whereIn(
        'id',
        deleted.flatMap(({ commentId }) => commentId ?? []),
      )
      .delete()
    await IssueComment.query({ client: trx })
      .whereIn(
        'id',
        deleted.map(({ id }) => id),
      )
      .delete()
  })
}

/** Sends what was written, changed or deleted in Crew. Returns why something was refused, if so. */
export async function sendComments(
  source: ProjectSource,
  client: PlatformClient,
  signal: AbortSignal,
): Promise<Refusal['reason'] | null> {
  let failure: Refusal['reason'] | null = null
  for (const issue of await issuesToTell(source)) {
    signal.throwIfAborted()
    try {
      await tellIssue(source, client, issue, signal)
    } catch (error) {
      if (!(error instanceof Refusal)) throw error
      if (error.reason === 'issue_gone') {
        // Its task keeps the comments.
        await forgetIssue(issue)
        continue
      }
      failure = error.reason
      // Only this issue was refused, a locked one for example: the others may go through.
      if (error.reason !== 'platform_failed' && error.reason !== 'token_forbidden') break
    }
  }
  return failure
}

function issuesToTell(source: ProjectSource): Promise<TaskIssue[]> {
  return TaskIssue.query()
    .where(placeOf(source))
    .whereRaw(
      `(
        exists (
          select 1 from task_comments
          left join issue_comments on issue_comments.comment_id = task_comments.id
          where task_comments.task_id = task_issues.task_id
            and (
              (issue_comments.id is null and task_comments.user_id is not null)
              or issue_comments.text <> task_comments.text
            )
        )
        or exists (
          select 1 from issue_comments
          where issue_comments.issue_id = task_issues.id and issue_comments.to_delete
        )
      )`,
    )
    .orderBy('number')
}

async function tellIssue(
  source: ProjectSource,
  client: PlatformClient,
  issue: TaskIssue,
  signal: AbortSignal,
): Promise<void> {
  const ref = refOf(source)
  const at = { issue: issue.number }
  for (const known of await IssueComment.query().where({ issueId: issue.id, toDelete: true })) {
    signal.throwIfAborted()
    await client.deleteComment(ref, { ...at, id: known.remoteId })
    await known.delete()
  }

  if (issue.taskId === null) return
  const comments = await TaskComment.query()
    .where('taskId', issue.taskId)
    .preload('remote')
    .orderBy(['createdAt', 'id'])
  for (const { id, userId, text, remote } of comments) {
    signal.throwIfAborted()
    if (remote) {
      if (remote.text === text) continue
      const updated = await client.updateComment(ref, { ...at, id: remote.remoteId }, text)
      if (updated) await remote.merge({ text }).save()
      // Someone deleted it there.
      else await forgetDeleted(source, client, issue)
    } else if (userId !== null) {
      const { id: remoteId, url } = await client.createComment(ref, issue.number, text)
      await rememberSent(issue.id, id, { remoteId, url, text })
    }
  }
}

async function rememberSent(
  issueId: number,
  commentId: number,
  sent: Pick<IssueComment, 'remoteId' | 'url' | 'text'>,
): Promise<void> {
  await db.transaction(async (trx) => {
    const comment = await TaskComment.query({ client: trx })
      .where('id', commentId)
      .forUpdate()
      .first()
    // Deleted here while it was on its way: it must not stay there.
    const link = comment ? { commentId } : { commentId: null, toDelete: true }
    await IssueComment.create({ ...sent, ...link, issueId }, { client: trx })
  })
}
