import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  override async up() {
    this.schema.createTable('task_comments', (table) => {
      table.increments('id').notNullable()
      table.integer('task_id').notNullable().references('tasks.id').onDelete('CASCADE')
      // Null when someone who has no account here wrote it on the platform, under this name.
      table.integer('user_id').nullable().references('users.id').onDelete('SET NULL')
      table.string('author').nullable()
      table.text('text').notNullable()
      table.timestamp('created_at').notNullable()
      table.timestamp('edited_at').nullable()
      table.index(['task_id', 'created_at', 'id'])
    })
    this.schema.createTable('issue_comments', (table) => {
      table.increments('id').notNullable()
      table.integer('issue_id').notNullable().references('task_issues.id').onDelete('CASCADE')
      table
        .integer('comment_id')
        .nullable()
        .unique()
        .references('task_comments.id')
        .onDelete('SET NULL')
      table.string('remote_id').notNullable()
      table.string('url', 2048).notNullable()
      table.text('text').notNullable()
      // Said, never guessed from a missing comment: deleting a task must not empty its issue.
      table.boolean('to_delete').notNullable().defaultTo(false)
      table.unique(['issue_id', 'remote_id'])
    })
    // Reads every issue once more: the comments from before were never brought in.
    this.defer(async (db) => {
      await db.from('project_sources').update({ read_until: null })
    })
  }

  override async down() {
    this.schema.dropTable('issue_comments')
    this.schema.dropTable('task_comments')
  }
}
