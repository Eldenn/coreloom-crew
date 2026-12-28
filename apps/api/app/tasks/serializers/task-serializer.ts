import type Project from '#app/projects/models/project'
import type Task from '#app/tasks/models/task'

/** A line of a list. */
export function serializeTaskSummary(task: Task) {
  const { number, title, state, priority, position, version, labels, blocked, criteria } = task
  return {
    number,
    title,
    state,
    priority,
    position,
    version,
    labels,
    blocked,
    criteria: { total: criteria.length, checked: criteria.filter((one) => one.checked).length },
  }
}

/** A task among those of every project. */
export function serializeFound({ task, project }: { task: Task; project: Project }) {
  const { number, title, state } = task
  return { projectId: project.id, prefix: project.prefix, number, title, state }
}

export function serializeTask(task: Task) {
  const {
    number,
    title,
    description,
    state,
    priority,
    version,
    labels,
    blocked,
    links,
    criteria,
    issue,
  } = task
  return {
    number,
    title,
    description,
    state,
    priority,
    version,
    labels,
    blocked,
    links,
    criteria: criteria.map(({ text, checked }) => ({ text, checked })),
    requires: serializeNeighbors(task.requires),
    requiredBy: serializeNeighbors(task.requiredBy),
    issue: issue && { platform: issue.platform, number: issue.number, url: issue.url },
  }
}

/** Other tasks, on the page of one. */
function serializeNeighbors(tasks: Task[]) {
  return tasks
    .toSorted((one, other) => one.number - other.number)
    .map(({ number, title, state }) => ({ number, title, state }))
}
