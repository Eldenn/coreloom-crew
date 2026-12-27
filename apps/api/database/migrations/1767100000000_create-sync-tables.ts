import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  override async up() {
    // As long as the title of an issue can be.
    this.schema.alterTable('tasks', (table) => {
      table.string('title', 256).notNullable().alter()
    })
    this.schema.createTable('connections', (table) => {
      table.increments('id').notNullable()
      table.integer('user_id').notNullable().references('users.id').onDelete('CASCADE')
      table.enum('platform', ['github']).notNullable()
      table.string('login').notNullable()
      table.text('encrypted_token').notNullable()
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').notNullable()
      table.unique(['user_id', 'platform'])
    })
    this.schema.createTable('project_sources', (table) => {
      table.increments('id').notNullable()
      table
        .integer('project_id')
        .notNullable()
        .unique()
        .references('projects.id')
        .onDelete('CASCADE')
      table.integer('connection_id').notNullable().references('connections.id').onDelete('CASCADE')
      table.string('repository_id').notNullable()
      table.string('repository').notNullable()
      table.string('url', 2048).notNullable()
      table.timestamp('read_until').nullable()
      table.timestamp('synced_at').nullable()
      table.string('error').nullable()
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').notNullable()
      table.index('connection_id')
    })
    // Not tied to `project_sources`: linking the same repository again finds its tasks.
    this.schema.createTable('task_issues', (table) => {
      table.increments('id').notNullable()
      table.integer('project_id').notNullable().references('projects.id').onDelete('CASCADE')
      // Null once the task is deleted: its issue does not come back.
      table.integer('task_id').nullable().unique().references('tasks.id').onDelete('SET NULL')
      table.enum('platform', ['github']).notNullable()
      table.string('repository_id').notNullable()
      table.integer('number').notNullable()
      table.string('url', 2048).notNullable()
      // What the platform said last. A task that differs was changed here.
      table.string('title', 256).notNullable()
      table.text('description').nullable()
      table.boolean('open').notNullable()
      table.unique(['project_id', 'platform', 'repository_id', 'number'])
    })
  }

  override async down() {
    this.schema.dropTable('task_issues')
    this.schema.dropTable('project_sources')
    this.schema.dropTable('connections')
  }
}
