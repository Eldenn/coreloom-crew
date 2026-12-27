import { column, hasMany, hasOne } from '@adonisjs/lucid/orm'
import type { HasMany, HasOne } from '@adonisjs/lucid/types/relations'
import TaskIssue from '#app/sync/models/task-issue'
import type { TaskPriority, TaskState } from '#app/tasks/constants/task'
import TaskCriterion from '#app/tasks/models/task-criterion'
import { TaskSchema } from '#database/schema'

export default class Task extends TaskSchema {
  @column()
  declare state: TaskState

  @column()
  declare priority: TaskPriority

  @column()
  declare labels: string[]

  @hasMany(() => TaskCriterion, { onQuery: (query) => query.orderBy('position') })
  declare criteria: HasMany<typeof TaskCriterion>

  @hasOne(() => TaskIssue)
  declare issue: HasOne<typeof TaskIssue>
}
