import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  override async up() {
    this.schema.createTable('task_events', (table) => {
      table.increments('id').notNullable()
      table.integer('task_id').notNullable().references('tasks.id').onDelete('CASCADE')
      // `user`, `agent` later, or `platform` when it came from GitHub or GitLab.
      table.string('author_type', 16).notNullable()
      table.integer('user_id').nullable().references('users.id').onDelete('SET NULL')
      table.string('platform', 16).nullable()
      table.jsonb('change').notNullable()
      table.timestamp('created_at').notNullable()
      table.index(['task_id', 'id'])
    })
  }

  override async down() {
    this.schema.dropTable('task_events')
  }
}
