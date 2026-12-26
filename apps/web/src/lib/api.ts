import { registry } from '@coreloom-crew/api/registry'
import { queryOptions } from '@tanstack/react-query'
import { createTuyau } from '@tuyau/core/client'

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
})
