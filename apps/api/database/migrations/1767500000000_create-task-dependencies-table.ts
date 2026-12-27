import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  override async up() {
    this.schema.createTable('task_dependencies', (table) => {
      table.integer('task_id').notNullable().references('tasks.id').onDelete('CASCADE')
      table.integer('required_id').notNullable().references('tasks.id').onDelete('CASCADE')
      table.primary(['task_id', 'required_id'])
      table.index('required_id')
    })
    this.schema.alterTable('tasks', (table) => {
      table.jsonb('links').notNullable().defaultTo('[]')
    })
  }

  override async down() {
    this.schema.alterTable('tasks', (table) => table.dropColumn('links'))
    this.schema.dropTable('task_dependencies')
  }
}
