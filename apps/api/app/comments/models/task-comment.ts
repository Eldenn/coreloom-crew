import { belongsTo, hasOne } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasOne } from '@adonisjs/lucid/types/relations'
import IssueComment from '#app/comments/models/issue-comment'
import User from '#app/users/models/user'
import { TaskCommentSchema } from '#database/schema'

export default class TaskComment extends TaskCommentSchema {
  /** Who wrote it, when they have an account here. */
  @belongsTo(() => User)
  declare user: BelongsTo<typeof User>

  @hasOne(() => IssueComment, { foreignKey: 'commentId' })
  declare remote: HasOne<typeof IssueComment>
}
