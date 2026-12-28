import db from '@adonisjs/lucid/services/db'
import { record } from '#app/history/services/events'
import type TaskIssue from '#app/sync/models/task-issue'

/** The issue was deleted from the platform. Its task goes on without it. */
export async function forgetIssue(issue: TaskIssue): Promise<void> {
  const { taskId, platform, number } = issue
  await db.transaction(async (trx) => {
    await issue.useTransaction(trx).delete()
    if (taskId === null) return
    const before = { platform, number }
    const change = { type: 'issue' as const, before, after: null }
    await record(taskId, { type: 'platform', platform }, [change], trx)
  })
}
