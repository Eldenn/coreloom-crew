import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  override async up() {
    this.schema.alterTable('projects', (table) => {
      // Kept here rather than read from the tasks: the number of a deleted task never comes back.
      table.integer('last_task_number').notNullable().defaultTo(0)
    })
    this.schema.createTable('tasks', (table) => {
      table.increments('id').notNullable()
      table.integer('project_id').notNullable().references('projects.id').onDelete('CASCADE')
      table.integer('number').notNullable()
      table.string('title', 200).notNullable()
      table.text('description').nullable()
      table
        .enum('state', ['draft', 'ready', 'in_progress', 'in_review', 'done', 'canceled'])
        .notNullable()
      table.enum('priority', ['urgent', 'high', 'normal', 'low']).notNullable()
      table.integer('version').notNullable()
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').notNullable()
      table.unique(['project_id', 'number'])
    })
    this.schema.createTable('task_criteria', (table) => {
      table.increments('id').notNullable()
      table.integer('task_id').notNullable().references('tasks.id').onDelete('CASCADE')
      table.integer('position').notNullable()
      table.string('text', 500).notNullable()
      table.boolean('checked').notNullable()
      table.unique(['task_id', 'position'])
    })
  }

  override async down() {
    this.schema.dropTable('task_criteria')
    this.schema.dropTable('tasks')
    this.schema.alterTable('projects', (table) => table.dropColumn('last_task_number'))
  }
}
