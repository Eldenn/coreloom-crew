import type TaskEvent from '#app/history/models/task-event'

export function serializeEvent({ id, user, platform, change, createdAt }: TaskEvent) {
  return {
    id,
    /** Null for an account that was deleted, or when a platform did it. */
    author: user ? { name: user.name } : null,
    platform,
    // Kept, but not sent: a list of whole descriptions would be heavy.
    change:
      change.type === 'description' ? { type: change.type, before: null, after: null } : change,
    createdAt: createdAt.toUTC().toISO(),
  }
}
