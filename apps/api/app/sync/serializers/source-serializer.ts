import type ProjectSource from '#app/sync/models/project-source'

export function serializeSource(source: ProjectSource, syncing: boolean) {
  const { connection, repository, url, syncedAt, error } = source
  return {
    platform: connection.platform,
    repository,
    url,
    syncedAt: syncedAt?.toUTC().toISO() ?? null,
    syncing,
    error,
  }
}
