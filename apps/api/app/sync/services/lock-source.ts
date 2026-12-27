import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import Project from '#app/projects/models/project'
import ProjectSource from '#app/sync/models/project-source'

/** Someone unlinked the repository, or deleted the project, meanwhile. */
export class Unlinked extends Error {}

/** Always in this order, as when a project is deleted. Nobody links a task meanwhile. */
export async function lockSource(
  { id, projectId }: ProjectSource,
  client: TransactionClientContract,
): Promise<Project> {
  const project = await Project.query({ client }).where('id', projectId).forUpdate().first()
  const source = await ProjectSource.query({ client }).where('id', id).forUpdate().first()
  if (!project || !source) throw new Unlinked()
  return project
}

/** What the issues of this repository have in common. */
export function placeOf({ projectId, repositoryId, connection }: ProjectSource) {
  const { platform, server } = connection
  return { projectId, platform, server, repositoryId }
}
