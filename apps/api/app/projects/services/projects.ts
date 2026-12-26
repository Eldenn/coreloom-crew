import type { Infer } from '@vinejs/vine/types'
import Project from '#app/projects/models/project'
import type {
  createProjectInput,
  updateProjectInput,
} from '#app/projects/validators/projects-input'
import { isUniqueViolation } from '#app/shared/database/pg-error'
import { Refusal } from '#app/shared/exceptions/refusal'
import type User from '#app/users/models/user'

export function listProjects(user: User): Promise<Project[]> {
  return Project.query().where('userId', user.id).orderBy('name').orderBy('id')
}

/** One of someone's own projects. The one of someone else does not exist for them. */
export async function findProject(user: User, id: number): Promise<Project> {
  const project = await Project.query().where({ userId: user.id, id }).first()
  if (!project) throw new Refusal('not_found', 'This project does not exist')
  return project
}

export async function createProject(
  user: User,
  { name, prefix, description = null }: Infer<typeof createProjectInput>,
): Promise<Project> {
  try {
    return await Project.create({ userId: user.id, name, prefix, description })
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new Refusal('prefix_taken', `Another project already has the prefix ${prefix}`)
    }
    throw error
  }
}

export async function updateProject(
  user: User,
  id: number,
  changes: Infer<typeof updateProjectInput>,
): Promise<Project> {
  return (await findProject(user, id)).merge(changes).save()
}

export async function deleteProject(user: User, id: number): Promise<void> {
  await (await findProject(user, id)).delete()
}
