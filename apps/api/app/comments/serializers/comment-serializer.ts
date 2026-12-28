import type TaskComment from '#app/comments/models/task-comment'
import type User from '#app/users/models/user'

export function serializeComment(comment: TaskComment, reader: User) {
  const { id, user, author, text, createdAt, editedAt, remote } = comment
  return {
    id,
    author: user ? (user.name ?? user.email) : author,
    mine: comment.userId === reader.id,
    text,
    createdAt: createdAt.toUTC().toISO(),
    editedAt: editedAt?.toUTC().toISO() ?? null,
    url: remote?.url ?? null,
  }
}
