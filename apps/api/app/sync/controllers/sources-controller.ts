import type { HttpContext } from '@adonisjs/core/http'
import { serializeSource } from '#app/sync/serializers/source-serializer'
import {
  findSource,
  linkRepository,
  publishTask,
  syncNow,
  unlinkRepository,
} from '#app/sync/services/sources'
import { syncQueue } from '#app/sync/services/sync-queue'
import { linkRepositoryInput } from '#app/sync/validators/sources-input'
import { serializeTask } from '#app/tasks/serializers/task-serializer'

export default class SourcesController {
  async show({ auth, params, response }: HttpContext) {
    // Before reading: a synchronization that ends meanwhile would seem to have changed nothing.
    const syncing = syncQueue.isRunning(params.id)
    const source = await findSource(auth.getUserOrFail(), params.id)
    return response.ok({ source: source && serializeSource(source, syncing) })
  }

  async update({ auth, params, request, response }: HttpContext) {
    const input = await request.validateUsing(linkRepositoryInput)
    const source = await linkRepository(auth.getUserOrFail(), params.id, input)
    return response.ok({ source: serializeSource(source, true) })
  }

  async destroy({ auth, params, response }: HttpContext) {
    await unlinkRepository(auth.getUserOrFail(), params.id)
    return response.noContent()
  }

  async sync({ auth, params, response }: HttpContext) {
    const source = await syncNow(auth.getUserOrFail(), params.id)
    return response.ok({ source: serializeSource(source, true) })
  }

  async publish({ auth, params, response }: HttpContext) {
    const task = await publishTask(auth.getUserOrFail(), params.id, params.number)
    return response.ok({ task: serializeTask(task) })
  }
}
