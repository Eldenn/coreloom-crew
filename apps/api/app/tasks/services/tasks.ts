import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import type { Infer } from '@vinejs/vine/types'
import Project from '#app/projects/models/project'
import { findProject } from '#app/projects/services/projects'
import { Refusal } from '#app/shared/exceptions/refusal'
import { changesFor } from '#app/sync/services/merge-issue'
import { syncSoon } from '#app/sync/services/sync-queue'
import type { TaskState } from '#app/tasks/constants/task'
import Task from '#app/tasks/models/task'
import { addTask } from '#app/tasks/services/add-task'
import { lastPosition, positionAfter } from '#app/tasks/services/place-task'
import type {
  createTaskInput,
  moveTaskInput,
  taskCriteriaInput,
  updateTaskInput,
} from '#app/tasks/validators/tasks-input'
import type User from '#app/users/models/user'

type Criterion = Infer<typeof taskCriteriaInput>['criteria'][number]

export async function listTasks(user: User, projectId: number): Promise<Task[]> {
  const project = await findProject(user, projectId)
  return Task.query().where('projectId', project.id).preload('criteria').orderBy('number', 'desc')
}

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
  // Two changes at once take turns: the second one sees the version the first one left.
  const task = await (trx ? query.forUpdate() : query).first()
  if (!task) throw new Refusal('not_found', 'This task does not exist')
  return task
}

export async function createTask(
  user: User,
  projectId: number,
  { title, description = null, priority = 'normal', criteria = [] }: Infer<typeof createTaskInput>,
): Promise<Task> {
  return db.transaction(async (trx) => {
    // Locks the project until the end: two tasks created at once never get the same number.
    const project = await Project.query({ client: trx })
      .where({ userId: user.id, id: projectId })
      .forUpdate()
      .first()
    if (!project) throw new Refusal('not_found', 'This project does not exist')
    const task = await addTask(project, { title, description, priority })
    await writeCriteria(
      task,
      criteria.map((text) => ({ text, checked: false })),
    )
    await task.load('issue')
    return task
  })
}

export async function updateTask(
  user: User,
  projectId: number,
  number: number,
  { version, ...changes }: Infer<typeof updateTaskInput>,
): Promise<Task> {
  return changeTask(user, projectId, number, version, async (task) => {
    task.merge(changes)
  })
}

export async function moveTask(
  user: User,
  projectId: number,
  number: number,
  { version, state, after }: Infer<typeof moveTaskInput>,
): Promise<Task> {
  const change = async (task: Task, trx: TransactionClientContract) => {
    if (state !== task.state) checkState(state, task.criteria)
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
    await change(task, trx)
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
