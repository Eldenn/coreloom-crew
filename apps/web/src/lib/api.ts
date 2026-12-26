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

const refusalOutput = z.object({ code: z.enum(['signed_out', 'not_found', 'prefix_taken']) })

/** Why the API refused, when it said so. */
export function refusalOf(error: unknown): z.infer<typeof refusalOutput>['code'] | undefined {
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
