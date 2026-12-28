import vine from '@vinejs/vine'
import { TASK_PRIORITIES, TASK_STATES } from '#app/tasks/constants/task'

/** What GitLab allows in an issue: GitHub takes one more. */
const title = () => vine.string().trim().minLength(1).maxLength(255)
/** What GitHub allows in an issue. */
const description = () => vine.string().trim().maxLength(65_536).nullable().optional()
/** What GitLab allows. */
const labels = () => vine.array(vine.string().trim().minLength(1).maxLength(255)).maxLength(50)
/** People press it: only what a browser opens safely. */
const link = () =>
  vine.object({
    url: vine
      .string()
      .trim()
      .maxLength(2048)
      .url({ protocols: ['https'], require_protocol: true }),
    label: vine.string().trim().maxLength(100).nullable(),
  })
const criterionText = () => vine.string().trim().minLength(1).maxLength(500)

/** The version that was read. A change made on an older one is refused. */
const version = () => vine.number().withoutDecimals().positive()

export const createTaskInput = vine.create({
  title: title(),
  description: description(),
  priority: vine.enum(TASK_PRIORITIES).optional(),
  labels: labels().optional(),
  criteria: vine.array(criterionText()).maxLength(50).optional(),
})

/** Without the state, which only moves through its own address, where the rules are. */
export const updateTaskInput = vine.create({
  version: version(),
  title: title().optional(),
  description: description(),
  priority: vine.enum(TASK_PRIORITIES).optional(),
  labels: labels().optional(),
  links: vine.array(link()).maxLength(50).optional(),
})

export const moveTaskInput = vine.create({
  version: version(),
  state: vine.enum(TASK_STATES),
  /** The number of the task above it in the board, or null for the top. At the end without it. */
  after: vine.number().withoutDecimals().positive().nullable().optional(),
})

/** The whole list, in its order. */
export const taskCriteriaInput = vine.create({
  version: version(),
  criteria: vine
    .array(vine.object({ text: criterionText(), checked: vine.boolean({ strict: true }) }))
    .maxLength(50),
})

/** The numbers of the tasks to finish before it: the whole list. */
export const taskDependenciesInput = vine.create({
  version: version(),
  requires: vine.array(vine.number().withoutDecimals().positive().max(999_999_999)).maxLength(50),
})

/** In every project at once. */
export const searchTasksInput = vine.create({
  search: vine.string().trim().minLength(1).maxLength(200),
})

export const TASKS_PER_PAGE = 50

export const listTasksInput = vine.create({
  /** Words of the title or the description, or a number such as 12 or CREW-12. */
  search: vine.string().trim().maxLength(200).optional(),
  state: vine.enum(['open', 'blocked', 'closed', 'all', ...TASK_STATES] as const).optional(),
  priority: vine.enum(TASK_PRIORITIES).optional(),
  label: vine.string().trim().maxLength(255).optional(),
  sort: vine.enum(['newest', 'oldest', 'updated', 'priority'] as const).optional(),
  page: vine.number().withoutDecimals().positive().max(1_000_000).optional(),
})
