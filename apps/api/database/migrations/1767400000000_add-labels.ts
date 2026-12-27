import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  override async up() {
    this.schema.raw(`
      alter table tasks add column labels text[] not null default '{}';
      create index tasks_labels_index on tasks using gin (labels);
      alter table task_issues add column labels text[] not null default '{}';
      -- The issues that are already here have labels too: reads them all again.
      update project_sources set read_until = null;
    `)
  }

  override async down() {
    this.schema.raw(`
      alter table task_issues drop column labels;
      alter table tasks drop column labels;
    `)
  }
}
