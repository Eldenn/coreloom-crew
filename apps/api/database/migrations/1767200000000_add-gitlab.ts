import { BaseSchema } from '@adonisjs/lucid/schema'

/** GitLab runs on many servers: an account and an issue now say which one they are on. */
export default class extends BaseSchema {
  override async up() {
    for (const table of ['connections', 'task_issues']) {
      this.schema.raw(`
        alter table ${table} drop constraint ${table}_platform_check;
        alter table ${table} add constraint ${table}_platform_check
          check (platform in ('github', 'gitlab'));
        alter table ${table} add column server varchar(255) not null default 'https://github.com';
        alter table ${table} alter column server drop default;
      `)
    }
    this.schema.alterTable('connections', (table) => {
      table.dropUnique(['user_id', 'platform'])
      table.unique(['user_id', 'platform', 'server'])
    })
    this.schema.alterTable('task_issues', (table) => {
      table.dropUnique(['project_id', 'platform', 'repository_id', 'number'])
      table.unique(['project_id', 'platform', 'server', 'repository_id', 'number'], {
        indexName: 'task_issues_identity_unique',
      })
    })
  }

  override async down() {
    this.schema.alterTable('task_issues', (table) => {
      table.dropUnique([], 'task_issues_identity_unique')
    })
    this.schema.alterTable('connections', (table) => {
      table.dropUnique(['user_id', 'platform', 'server'])
    })
    for (const table of ['connections', 'task_issues']) {
      this.schema.raw(`
        delete from ${table} where platform = 'gitlab';
        alter table ${table} drop column server;
        alter table ${table} drop constraint ${table}_platform_check;
        alter table ${table} add constraint ${table}_platform_check check (platform in ('github'));
      `)
    }
    this.schema.alterTable('connections', (table) => table.unique(['user_id', 'platform']))
    this.schema.alterTable('task_issues', (table) => {
      table.unique(['project_id', 'platform', 'repository_id', 'number'])
    })
  }
}
