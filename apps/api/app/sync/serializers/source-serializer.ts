import type ProjectSource from '#app/sync/models/project-source'
import { syncQueue } from '#app/sync/services/sync-queue'

export function serializeSource(source: ProjectSource) {
  const { id, connection, repository, url, syncedAt, error } = source
  return {
    platform: connection.platform,
    repository,
    url,
    syncedAt: syncedAt?.toUTC().toISO() ?? null,
    syncing: syncQueue.isRunning(id),
    error,
  }
}
