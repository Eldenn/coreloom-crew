import { belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import type { EventAuthor, TaskChange } from '#app/history/constants/task-event'
import type { Platform } from '#app/platforms/constants/platform'
import User from '#app/users/models/user'
import { TaskEventSchema } from '#database/schema'

/** Something that happened to a task. Never changed, nor deleted before its task. */
export default class TaskEvent extends TaskEventSchema {
  @column()
  declare authorType: EventAuthor['type']

  @column()
  declare platform: Platform | null

  @column({ prepare: (change: TaskChange) => JSON.stringify(change) })
  declare change: TaskChange

  @belongsTo(() => User)
  declare user: BelongsTo<typeof User>
}
