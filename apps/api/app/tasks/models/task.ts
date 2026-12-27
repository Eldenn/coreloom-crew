import { column, hasMany, hasOne, manyToMany } from '@adonisjs/lucid/orm'
import type { HasMany, HasOne, ManyToMany } from '@adonisjs/lucid/types/relations'
import TaskIssue from '#app/sync/models/task-issue'
import { isOpen, type TaskPriority, type TaskState } from '#app/tasks/constants/task'
import TaskCriterion from '#app/tasks/models/task-criterion'
import { TaskSchema } from '#database/schema'

export type TaskLink = { url: string; label: string | null }

export default class Task extends TaskSchema {
  @column()
  declare state: TaskState

  @column()
  declare priority: TaskPriority

  @column()
  declare labels: string[]

  /** Pages that say more. PostgreSQL would take the list for one of its own arrays. */
  @column({ prepare: (links: TaskLink[]) => JSON.stringify(links) })
  declare links: TaskLink[]

  @hasMany(() => TaskCriterion, { onQuery: (query) => query.orderBy('position') })
  declare criteria: HasMany<typeof TaskCriterion>

  @hasOne(() => TaskIssue)
  declare issue: HasOne<typeof TaskIssue>

  /** The ones to finish before it. */
  @manyToMany(() => Task, {
    pivotTable: 'task_dependencies',
    pivotForeignKey: 'task_id',
    pivotRelatedForeignKey: 'required_id',
  })
  declare requires: ManyToMany<typeof Task>

  /** The ones that wait for it. */
  @manyToMany(() => Task, {
    pivotTable: 'task_dependencies',
    pivotForeignKey: 'required_id',
    pivotRelatedForeignKey: 'task_id',
  })
  declare requiredBy: ManyToMany<typeof Task>

  /** Computed from `requires`, which must be loaded: never written, so never wrong. */
  get blocked(): boolean {
    return isOpen(this.state) && this.requires.some(({ state }) => isOpen(state))
  }
}
