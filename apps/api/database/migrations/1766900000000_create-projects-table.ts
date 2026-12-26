import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'projects'

  override async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id').notNullable()
      table.integer('user_id').notNullable().references('users.id').onDelete('CASCADE')
      table.string('name', 80).notNullable()
      table.string('prefix', 10).notNullable()
      table.text('description').nullable()
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').notNullable()
      // Also what finds the projects of someone.
      table.unique(['user_id', 'prefix'])
    })
  }

  override async down() {
    this.schema.dropTable(this.tableName)
  }
}
