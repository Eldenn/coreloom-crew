import type { HttpContext } from '@adonisjs/core/http'
import {
  serializeFound,
  serializeTask,
  serializeTaskSummary,
} from '#app/tasks/serializers/task-serializer'
import { listLabels, listTasks, readBoard, searchTasks } from '#app/tasks/services/list-tasks'
import {
  createTask,
  deleteTask,
  findTask,
  moveTask,
  replaceCriteria,
  requireTasks,
  updateTask,
} from '#app/tasks/services/tasks'
import {
  createTaskInput,
  listTasksInput,
  moveTaskInput,
  searchTasksInput,
  taskCriteriaInput,
  taskDependenciesInput,
  updateTaskInput,
} from '#app/tasks/validators/tasks-input'

export default class TasksController {
  async index({ auth, params, request, response }: HttpContext) {
    const input = await request.validateUsing(listTasksInput)
    const { tasks, ...rest } = await listTasks(auth.getUserOrFail(), params.id, input)
    return response.ok({ tasks: tasks.map(serializeTaskSummary), ...rest })
  }

  async search({ auth, request, response }: HttpContext) {
    const found = await searchTasks(
      auth.getUserOrFail(),
      await request.validateUsing(searchTasksInput),
    )
    return response.ok({ tasks: found.map(serializeFound) })
  }

  async board({ auth, params, response }: HttpContext) {
    const { tasks, ...rest } = await readBoard(auth.getUserOrFail(), params.id)
    return response.ok({ tasks: tasks.map(serializeTaskSummary), ...rest })
  }

  async labels({ auth, params, response }: HttpContext) {
    return response.ok({ labels: await listLabels(auth.getUserOrFail(), params.id) })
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

  async dependencies({ auth, params, request, response }: HttpContext) {
    const input = await request.validateUsing(taskDependenciesInput)
    const task = await requireTasks(auth.getUserOrFail(), params.id, params.number, input)
    return response.ok({ task: serializeTask(task) })
  }

  async destroy({ auth, params, response }: HttpContext) {
    await deleteTask(auth.getUserOrFail(), params.id, params.number)
    return response.noContent()
  }
}
