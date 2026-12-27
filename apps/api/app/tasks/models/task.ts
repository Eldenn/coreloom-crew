import { column, hasMany } from '@adonisjs/lucid/orm'
import type { HasMany } from '@adonisjs/lucid/types/relations'
import type { TaskPriority, TaskState } from '#app/tasks/constants/task'
import TaskCriterion from '#app/tasks/models/task-criterion'
import { TaskSchema } from '#database/schema'

export default class Task extends TaskSchema {
  @column()
  declare state: TaskState

  @column()
  declare priority: TaskPriority

  @hasMany(() => TaskCriterion, { onQuery: (query) => query.orderBy('position') })
  declare criteria: HasMany<typeof TaskCriterion>
}
