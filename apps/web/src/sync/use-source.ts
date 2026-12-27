import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { sourceQuery, tasksQuery } from '@/lib/api'

const WHILE_SYNCING = 1000
const OTHERWISE = 60_000

/** The repository of a project. Its tasks are read again each time it is synchronized. */
export function useSource(projectId: string) {
  const queryClient = useQueryClient()
  const { data: source } = useQuery({
    ...sourceQuery(projectId),
    refetchInterval: ({ state }) => (state.data?.syncing ? WHILE_SYNCING : OTHERWISE),
  })
  const syncing = source?.syncing
  const syncedAt = source?.syncedAt
  // biome-ignore lint/correctness/useExhaustiveDependencies: both say that there is something new.
  useEffect(() => {
    void queryClient.invalidateQueries({ queryKey: tasksQuery(projectId).queryKey })
  }, [queryClient, projectId, syncing, syncedAt])
  return source
}
