import type { Infer } from '@vinejs/vine/types'
import type Project from '#app/projects/models/project'
import { findProject } from '#app/projects/services/projects'
import { CLOSED_STATES, TASK_PRIORITIES } from '#app/tasks/constants/task'
import Task from '#app/tasks/models/task'
import { type listTasksInput, TASKS_PER_PAGE } from '#app/tasks/validators/tasks-input'
import type User from '#app/users/models/user'

/** A repository brings hundreds of closed issues: the board shows the last ones. */
const DONE_ON_BOARD = 20

const tasksOf = (project: Project) => Task.query().where('projectId', project.id)

export async function listTasks(
  user: User,
  projectId: number,
  {
    search = '',
    state = 'open',
    priority,
    label,
    sort = 'newest',
    page = 1,
  }: Infer<typeof listTasksInput>,
) {
  const project = await findProject(user, projectId)
  const query = tasksOf(project)
  if (state === 'open') query.whereNotIn('state', CLOSED_STATES)
  else if (state === 'closed') query.whereIn('state', CLOSED_STATES)
  else if (state !== 'all') query.where({ state })
  if (priority) query.where({ priority })
  if (label) query.whereRaw('labels @> array[?]::text[]', [label])
  if (search !== '') {
    query.where((either) => {
      // What people type is a text, not a pattern.
      const pattern = `%${search.replace(/[\\%_]/g, '\\$&')}%`
      either.whereILike('title', pattern).orWhereILike('description', pattern)
      const number = numberIn(search, project)
      if (number !== undefined) either.orWhere({ number })
    })
  }
  if (sort === 'updated') query.orderBy('updatedAt', 'desc')
  if (sort === 'priority')
    query.orderByRaw('array_position(?::text[], priority)', [[...TASK_PRIORITIES]])
  const found = await query
    .orderBy('number', sort === 'oldest' ? 'asc' : 'desc')
    .preload('criteria')
    .paginate(page, TASKS_PER_PAGE)
  return { tasks: found.all(), total: found.total, pages: found.lastPage }
}

/** The 12 of `12`, `#12` or `CREW-12`. */
function numberIn(search: string, { prefix }: Project): number | undefined {
  const text = search.toUpperCase().replace(`${prefix}-`, '').replace(/^#/, '')
  // What fits in an integer of PostgreSQL.
  return /^\d{1,9}$/.test(text) ? Number(text) : undefined
}

export async function readBoard(user: User, projectId: number) {
  const project = await findProject(user, projectId)
  const [open, done, counts] = await Promise.all([
    tasksOf(project).whereNotIn('state', CLOSED_STATES).orderBy('position').preload('criteria'),
    tasksOf(project)
      .where('state', 'done')
      .orderBy('position', 'desc')
      .limit(DONE_ON_BOARD + 1)
      .preload('criteria'),
    tasksOf(project).select('state').groupBy('state').count('* as total').pojo<Count>(),
  ])
  const total = (keep: (state: string) => boolean) =>
    counts.filter(({ state }) => keep(state)).reduce((sum, count) => sum + Number(count.total), 0)
  const shown = done.slice(0, DONE_ON_BOARD)
  return {
    tasks: [...open, ...shown.toReversed()],
    total: total(() => true),
    hidden: total((state) => state === 'done') - shown.length,
    /** The first one that is not shown: the top of what is shown is just below it. */
    lastHidden: done[DONE_ON_BOARD]?.number ?? null,
  }
}

type Count = { state: string; total: string }

export async function listLabels(user: User, projectId: number): Promise<string[]> {
  const project = await findProject(user, projectId)
  const rows = await tasksOf(project)
    .distinct()
    .select(Task.query().client.raw('unnest(labels) as label'))
    .orderBy('label')
    .pojo<{ label: string }>()
  return rows.map(({ label }) => label)
}
