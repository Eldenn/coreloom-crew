import { column } from '@adonisjs/lucid/orm'
import type { Platform } from '#app/platforms/constants/platform'
import { TaskIssueSchema } from '#database/schema'

/** The issue of a task, as the platform said it last. */
export default class TaskIssue extends TaskIssueSchema {
  @column()
  declare platform: Platform

  @column()
  declare labels: string[]
}
