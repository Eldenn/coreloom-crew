import type Task from '#app/tasks/models/task'

/** A line of a list. */
export function serializeTaskSummary({ number, title, state, priority, criteria }: Task) {
  return {
    number,
    title,
    state,
    priority,
    criteria: { total: criteria.length, checked: criteria.filter((one) => one.checked).length },
  }
}

export function serializeTask(task: Task) {
  const { number, title, description, state, priority, version, criteria, issue } = task
  return {
    number,
    title,
    description,
    state,
    priority,
    version,
    criteria: criteria.map(({ text, checked }) => ({ text, checked })),
    issue: issue && { platform: issue.platform, number: issue.number, url: issue.url },
  }
}
