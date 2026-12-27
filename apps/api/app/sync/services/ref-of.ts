import type { RepositoryRef } from '#app/platforms/types'
import type ProjectSource from '#app/sync/models/project-source'

export function refOf({ repositoryId, repository }: ProjectSource): RepositoryRef {
  return { id: repositoryId, name: repository }
}
