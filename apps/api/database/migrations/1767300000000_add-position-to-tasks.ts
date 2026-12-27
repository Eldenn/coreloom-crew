import { BaseSchema } from '@adonisjs/lucid/schema'

/** Where a task is in its column of the board. Not a whole number: a task fits between two others. */
export default class extends BaseSchema {
  override async up() {
    this.schema.raw(`
      alter table tasks add column position double precision;
      update tasks set position = number;
      alter table tasks alter column position set not null;
    `)
    this.schema.alterTable('tasks', (table) => {
      table.index(['project_id', 'position'])
    })
  }

  override async down() {
    this.schema.alterTable('tasks', (table) => table.dropColumn('position'))
  }
}
