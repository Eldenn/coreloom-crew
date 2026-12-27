import type { HttpContext } from '@adonisjs/core/http'
import { serializeTask, serializeTaskSummary } from '#app/tasks/serializers/task-serializer'
import {
  createTask,
  deleteTask,
  findTask,
  listTasks,
  moveTask,
  replaceCriteria,
  updateTask,
} from '#app/tasks/services/tasks'
import {
  createTaskInput,
  moveTaskInput,
  taskCriteriaInput,
  updateTaskInput,
} from '#app/tasks/validators/tasks-input'

export default class TasksController {
  async index({ auth, params, response }: HttpContext) {
    const tasks = await listTasks(auth.getUserOrFail(), params.id)
    return response.ok({ tasks: tasks.map(serializeTaskSummary) })
  }

  async store({ auth, params, request, response }: HttpContext) {
    const input = await request.validateUsing(createTaskInput)
    const task = await createTask(auth.getUserOrFail(), params.id, input)
    return response.created({ task: serializeTask(task) })
  }

  async show({ auth, params, response }: HttpContext) {
    const task = await findTask(auth.getUserOrFail(), params.id, params.number)
    return response.ok({ task: serializeTask(task) })
  }

  async update({ auth, params, request, response }: HttpContext) {
    const input = await request.validateUsing(updateTaskInput)
    const task = await updateTask(auth.getUserOrFail(), params.id, params.number, input)
    return response.ok({ task: serializeTask(task) })
  }

  async move({ auth, params, request, response }: HttpContext) {
    const input = await request.validateUsing(moveTaskInput)
    const task = await moveTask(auth.getUserOrFail(), params.id, params.number, input)
    return response.ok({ task: serializeTask(task) })
  }

  async criteria({ auth, params, request, response }: HttpContext) {
    const input = await request.validateUsing(taskCriteriaInput)
    const task = await replaceCriteria(auth.getUserOrFail(), params.id, params.number, input)
    return response.ok({ task: serializeTask(task) })
  }

  async destroy({ auth, params, response }: HttpContext) {
    await deleteTask(auth.getUserOrFail(), params.id, params.number)
    return response.noContent()
  }
}
