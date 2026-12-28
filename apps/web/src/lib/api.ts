import { registry } from '@coreloom-crew/api/registry'
import { queryOptions } from '@tanstack/react-query'
import { createTuyau, TuyauHTTPError } from '@tuyau/core/client'
import { z } from 'zod'

/** Typed from the routes of apps/api. The API answers at the same address as the pages. */
const client = createTuyau({
  registry,
  baseUrl: window.location.origin,
  headers: { Accept: 'application/json' },
  retry: 1,
})

export const healthQuery = queryOptions({
  queryKey: ['health'],
  queryFn: () => client.api.health({}),
  staleTime: Number.POSITIVE_INFINITY,
})

export const sessionQuery = queryOptions({
  queryKey: ['session'],
  queryFn: () => client.api.session.show({}),
})

export type User = NonNullable<Awaited<ReturnType<typeof client.api.session.show>>['user']>

// The package that answers says nothing of its types to the client.
const signedOutOutput = z.object({ redirectTo: z.url() })

/** Closes the session here. Only a real visit to the address it gives closes the other apps. */
export async function signOut(): Promise<string> {
  return signedOutOutput.parse(await client.api.coreloomAuth.logout({})).redirectTo
}

/** The page of the API that leaves for Coreloom Auth. */
export function signInAddress(returnTo: string): string {
  return `/auth/login?${new URLSearchParams({ return_to: returnTo })}`
}

const refusalOutput = z.object({
  code: z.enum([
    'signed_out',
    'not_found',
    'prefix_taken',
    'stale',
    'criteria_required',
    'criteria_unchecked',
    'dependencies_open',
    'dependency_loop',
    'token_refused',
    'token_forbidden',
    'repository_missing',
    'issue_gone',
    'platform_busy',
    'platform_failed',
    'platform_unreachable',
  ]),
})

export type RefusalCode = z.infer<typeof refusalOutput>['code']

/** Why the API refused, when it said so. */
export function refusalOf(error: unknown): RefusalCode | undefined {
  if (!(error instanceof TuyauHTTPError)) return undefined
  return refusalOutput.safeParse(error.response).data?.code
}

export const projectsQuery = queryOptions({
  queryKey: ['projects'],
  queryFn: async () => (await client.api.projects.index({})).projects,
})

export const projectQuery = (id: string) =>
  queryOptions({
    queryKey: ['projects', id],
    queryFn: async () => (await client.api.projects.show({ params: { id } })).project,
  })

export type Project = Awaited<ReturnType<typeof client.api.projects.show>>['project']
export type ProjectInput = Pick<Project, 'name' | 'prefix' | 'description'>

export const createProject = async (body: ProjectInput) =>
  (await client.api.projects.store({ body })).project
export const updateProject = async (id: number, body: Omit<ProjectInput, 'prefix'>) =>
  (await client.api.projects.update({ params: { id }, body })).project
export const deleteProject = (id: number) => client.api.projects.destroy({ params: { id } })

/** What every reading of the tasks of a project begins with: one change can touch them all. */
export const tasksKey = (projectId: string) => [...projectQuery(projectId).queryKey, 'tasks']

export const boardQuery = (projectId: string) =>
  queryOptions({
    queryKey: [...tasksKey(projectId), 'board'],
    queryFn: () => client.api.board({ params: { id: projectId } }),
  })

export type BoardTasks = Awaited<ReturnType<typeof client.api.board>>

export type TaskSearch = NonNullable<Parameters<typeof client.api.tasks.index>[0]['query']>

export const listQuery = (projectId: string, query: TaskSearch) =>
  queryOptions({
    queryKey: [...tasksKey(projectId), 'list', query],
    queryFn: () => client.api.tasks.index({ params: { id: projectId }, query }),
  })

/** In every project at once, a few at most. */
export const searchTasks = async (search: string) =>
  (await client.api.search({ query: { search } })).tasks

export const labelsQuery = (projectId: string) =>
  queryOptions({
    queryKey: [...tasksKey(projectId), 'labels'],
    queryFn: async () => (await client.api.labels({ params: { id: projectId } })).labels,
  })

export const taskQuery = (projectId: string, number: string) =>
  queryOptions({
    queryKey: [...tasksKey(projectId), number],
    queryFn: async () => (await client.api.tasks.show({ params: { id: projectId, number } })).task,
  })

export type Task = Awaited<ReturnType<typeof client.api.tasks.show>>['task']
export type TaskSummary = Awaited<ReturnType<typeof client.api.tasks.index>>['tasks'][number]

/** The task a change was made on: the API refuses it when the task has changed since. */
type Read = Pick<Task, 'number' | 'version'>

export const createTask = async (id: string, body: { title: string; description: string }) =>
  (await client.api.tasks.store({ params: { id }, body })).task
export const updateTask = async (
  id: string,
  { number, version }: Read,
  changes: Partial<Pick<Task, 'title' | 'description' | 'priority' | 'labels' | 'links'>>,
) => (await client.api.tasks.update({ params: { id, number }, body: { version, ...changes } })).task
/** `after` is the number of the task above it in the board, or null for the top. */
export const moveTask = async (
  id: string,
  { number, version }: Read,
  state: Task['state'],
  after?: number | null,
) => (await client.api.tasks.move({ params: { id, number }, body: { version, state, after } })).task
export const setCriteria = async (
  id: string,
  { number, version }: Read,
  criteria: Task['criteria'],
) => (await client.api.tasks.criteria({ params: { id, number }, body: { version, criteria } })).task
/** `requires` holds the numbers of the tasks to finish before it. */
export const requireTasks = async (id: string, { number, version }: Read, requires: number[]) =>
  (
    await client.api.tasks.dependencies({
      params: { id, number },
      body: { version, requires },
    })
  ).task
export const deleteTask = (id: string, number: number) =>
  client.api.tasks.destroy({ params: { id, number } })

/** The last ones, from the oldest. */
export const commentsQuery = (projectId: string, number: number, last: number) =>
  queryOptions({
    queryKey: [...tasksKey(projectId), String(number), 'comments', last],
    queryFn: () =>
      client.api.comments.index({ params: { id: projectId, number }, query: { last } }),
  })

export type Comment = Awaited<ReturnType<typeof client.api.comments.index>>['comments'][number]

export const addComment = (id: string, number: number, text: string) =>
  client.api.comments.store({ params: { id, number }, body: { text } })
export const editComment = (id: string, number: number, commentId: number, text: string) =>
  client.api.comments.update({ params: { id, number, commentId }, body: { text } })
export const deleteComment = (id: string, number: number, commentId: number) =>
  client.api.comments.destroy({ params: { id, number, commentId } })

/** What happened to a task, from the newest. */
export const historyQuery = (projectId: string, number: number, last: number) =>
  queryOptions({
    queryKey: [...tasksKey(projectId), String(number), 'history', last],
    queryFn: () => client.api.events({ params: { id: projectId, number }, query: { last } }),
  })

export type TaskEvent = Awaited<ReturnType<typeof client.api.events>>['events'][number]

export const connectionsQuery = queryOptions({
  queryKey: ['connections'],
  queryFn: async () => (await client.api.connections.index({})).connections,
})

export type Connection = Awaited<
  ReturnType<typeof client.api.connections.index>
>['connections'][number]

export const repositoriesQuery = (connectionId: number) =>
  queryOptions({
    queryKey: [...connectionsQuery.queryKey, connectionId, 'repositories'],
    queryFn: async () =>
      (await client.api.connections.repositories({ params: { id: connectionId } })).repositories,
    staleTime: 60_000,
  })

export type Repository = Awaited<
  ReturnType<typeof client.api.connections.repositories>
>['repositories'][number]

export const connectGithub = (token: string) => client.api.connections.github({ body: { token } })
export const connectGitlab = (server: string, token: string) =>
  client.api.connections.gitlab({ body: { server, token } })
export const disconnect = (id: number) => client.api.connections.destroy({ params: { id } })

export const sourceQuery = (projectId: string) =>
  queryOptions({
    queryKey: [...projectQuery(projectId).queryKey, 'source'],
    queryFn: async () => (await client.api.source.show({ params: { id: projectId } })).source,
  })

export type Source = NonNullable<Awaited<ReturnType<typeof client.api.source.show>>['source']>

export const linkRepository = async (
  projectId: string,
  connectionId: number,
  { id, name }: Repository,
) =>
  (
    await client.api.source.update({
      params: { id: projectId },
      body: { connectionId, repository: { id, name } },
    })
  ).source
export const unlinkRepository = (id: string) => client.api.source.destroy({ params: { id } })
export const syncNow = async (id: string) =>
  (await client.api.source.sync({ params: { id } })).source
export const publishTask = async (id: string, number: number) =>
  (await client.api.tasks.publish({ params: { id, number } })).task
