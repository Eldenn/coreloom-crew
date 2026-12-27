import type { HttpContext } from '@adonisjs/core/http'
import { serializeProject } from '#app/projects/serializers/project-serializer'
import {
  createProject,
  deleteProject,
  findProject,
  listProjects,
  updateProject,
} from '#app/projects/services/projects'
import { createProjectInput, updateProjectInput } from '#app/projects/validators/projects-input'
import { countTasks } from '#app/tasks/services/list-tasks'

export default class ProjectsController {
  async index({ auth, response }: HttpContext) {
    const projects = await listProjects(auth.getUserOrFail())
    const countsOf = await countTasks(projects)
    return response.ok({
      projects: projects.map((one) => ({ ...serializeProject(one), ...countsOf(one) })),
    })
  }

  async store({ auth, request, response }: HttpContext) {
    const input = await request.validateUsing(createProjectInput)
    const project = await createProject(auth.getUserOrFail(), input)
    return response.created({ project: serializeProject(project) })
  }

  async show({ auth, params, response }: HttpContext) {
    const project = await findProject(auth.getUserOrFail(), params.id)
    return response.ok({ project: serializeProject(project) })
  }

  async update({ auth, params, request, response }: HttpContext) {
    const input = await request.validateUsing(updateProjectInput)
    const project = await updateProject(auth.getUserOrFail(), params.id, input)
    return response.ok({ project: serializeProject(project) })
  }

  async destroy({ auth, params, response }: HttpContext) {
    await deleteProject(auth.getUserOrFail(), params.id)
    return response.noContent()
  }
}
