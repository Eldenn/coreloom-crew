import type Task from '#app/tasks/models/task'

/** A line of a list. */
export function serializeTaskSummary(task: Task) {
  const { number, title, state, priority, position, version, labels, criteria } = task
  return {
    number,
    title,
    state,
    priority,
    position,
    version,
    labels,
    criteria: { total: criteria.length, checked: criteria.filter((one) => one.checked).length },
  }
}

export function serializeTask(task: Task) {
  const { number, title, description, state, priority, version, labels, criteria, issue } = task
  return {
    number,
    title,
    description,
    state,
    priority,
    version,
    labels,
    criteria: criteria.map(({ text, checked }) => ({ text, checked })),
    issue: issue && { platform: issue.platform, number: issue.number, url: issue.url },
  }
}
