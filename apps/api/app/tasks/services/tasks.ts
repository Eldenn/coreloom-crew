import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import type { Infer } from '@vinejs/vine/types'
import { photograph, record } from '#app/history/services/events'
import { findChanges } from '#app/history/services/find-changes'
import Project from '#app/projects/models/project'
import { Refusal } from '#app/shared/exceptions/refusal'
import { changesFor } from '#app/sync/services/merge-issue'
import { syncSoon } from '#app/sync/services/sync-queue'
import { isOpen, type TaskState } from '#app/tasks/constants/task'
import Task from '#app/tasks/models/task'
import { addTask } from '#app/tasks/services/add-task'
import { lastPosition, positionAfter } from '#app/tasks/services/place-task'
import { replaceDependencies } from '#app/tasks/services/task-dependencies'
import { tidyLabels } from '#app/tasks/services/tidy-labels'
import type {
  createTaskInput,
  moveTaskInput,
  taskCriteriaInput,
  taskDependenciesInput,
  updateTaskInput,
} from '#app/tasks/validators/tasks-input'
import type User from '#app/users/models/user'

type Criterion = Infer<typeof taskCriteriaInput>['criteria'][number]

/** A task of one of someone's own projects. The one of someone else does not exist for them. */
export async function findTask(
  user: User,
  projectId: number,
  number: number,
  trx?: TransactionClientContract,
): Promise<Task> {
  const query = Task.query({ client: trx })
    .where({ projectId, number })
    .whereIn('projectId', Project.query().select('id').where('userId', user.id))
    .preload('criteria')
    .preload('issue')
    .preload('requires')
    .preload('requiredBy')
  // Two changes at once take turns: the second one sees the version the first one left.
  const task = await (trx ? query.forUpdate() : query).first()
  if (!task) throw new Refusal('not_found', 'This task does not exist')
  return task
}

export async function createTask(
  user: User,
  projectId: number,
  {
    title,
    description = null,
    priority = 'normal',
    labels = [],
    criteria = [],
  }: Infer<typeof createTaskInput>,
): Promise<Task> {
  return db.transaction(async (trx) => {
    // Locks the project until the end: two tasks created at once never get the same number.
    const project = await Project.query({ client: trx })
      .where({ userId: user.id, id: projectId })
      .forUpdate()
      .first()
    if (!project) throw new Refusal('not_found', 'This project does not exist')
    const task = await addTask(
      project,
      { title, description, priority, labels: tidyLabels(labels) },
      { type: 'user', userId: user.id },
    )
    await writeCriteria(
      task,
      criteria.map((text) => ({ text, checked: false })),
    )
    await task.load('issue')
    await task.load('requires')
    await task.load('requiredBy')
    return task
  })
}

export async function updateTask(
  user: User,
  projectId: number,
  number: number,
  { version, labels, ...changes }: Infer<typeof updateTaskInput>,
): Promise<Task> {
  return changeTask(user, projectId, number, version, async (task) => {
    task.merge({ ...changes, ...(labels && { labels: tidyLabels(labels) }) })
  })
}

export async function moveTask(
  user: User,
  projectId: number,
  number: number,
  { version, state, after }: Infer<typeof moveTaskInput>,
): Promise<Task> {
  const change = async (task: Task, trx: TransactionClientContract) => {
    if (state !== task.state) {
      checkState(state, task.criteria)
      if (state === 'in_progress' && task.requires.some((one) => isOpen(one.state))) {
        throw new Refusal('dependencies_open', 'Other tasks come before this one')
      }
    }
    task.state = state
    task.position =
      after === undefined
        ? await lastPosition(projectId, trx)
        : await positionAfter(task, after, trx)
  }
  return changeTask(user, projectId, number, version, change, { lockProject: true })
}

export async function replaceCriteria(
  user: User,
  projectId: number,
  number: number,
  { version, criteria }: Infer<typeof taskCriteriaInput>,
): Promise<Task> {
  return changeTask(user, projectId, number, version, async (task) => {
    // A task closed on GitHub may be done without them: they can still be checked one by one.
    if (!stateRefusal(task.state, task.criteria)) checkState(task.state, criteria)
    await task.related('criteria').query().delete()
    await writeCriteria(task, criteria)
  })
}

export async function requireTasks(
  user: User,
  projectId: number,
  number: number,
  { version, requires }: Infer<typeof taskDependenciesInput>,
): Promise<Task> {
  // Two at once could each close half of a loop.
  return changeTask(
    user,
    projectId,
    number,
    version,
    (task, trx) => replaceDependencies(task, requires, trx),
    { lockProject: true },
  )
}

export async function deleteTask(user: User, projectId: number, number: number): Promise<void> {
  await (await findTask(user, projectId, number)).delete()
}

async function changeTask(
  user: User,
  projectId: number,
  number: number,
  version: number,
  change: (task: Task, trx: TransactionClientContract) => Promise<void>,
  { lockProject = false } = {},
): Promise<Task> {
  const changed = await db.transaction(async (trx) => {
    // Before the task, as everywhere. The tasks of a project are put in order one at a time.
    if (lockProject) {
      await Project.query({ client: trx }).where('id', projectId).forUpdate().first()
    }
    const task = await findTask(user, projectId, number, trx)
    if (task.version !== version) {
      throw new Refusal('stale', 'This task changed since it was read')
    }
    const before = photograph(task)
    await change(task, trx)
    const changes = findChanges(before, photograph(task))
    await record(task.id, { type: 'user', userId: user.id }, changes, trx)
    task.version += 1
    return task.save()
  })
  const { issue } = changed
  if (issue && Object.keys(changesFor(changed, issue)).length > 0) await syncSoon(projectId)
  return changed
}

async function writeCriteria(task: Task, criteria: Criterion[]): Promise<void> {
  await task
    .related('criteria')
    .createMany(criteria.map(({ text, checked }, position) => ({ text, checked, position })))
  await task.load('criteria')
}

function checkState(state: TaskState, criteria: Pick<Criterion, 'checked'>[]): void {
  const refusal = stateRefusal(state, criteria)
  if (refusal) throw refusal
}

/** What a state asks of the criteria, whether the state changes or the criteria do. */
function stateRefusal(
  state: TaskState,
  criteria: Pick<Criterion, 'checked'>[],
): Refusal | undefined {
  if (state === 'ready' && criteria.length === 0) {
    return new Refusal('criteria_required', 'A task that is ready says how to know it is done')
  }
  if (state === 'done' && criteria.some(({ checked }) => !checked)) {
    return new Refusal('criteria_unchecked', 'A task is done when all its criteria are checked')
  }
  return undefined
}
