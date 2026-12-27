import type { HttpContext } from '@adonisjs/core/http'
import { serializeConnection } from '#app/platforms/serializers/connection-serializer'
import {
  connect,
  disconnect,
  listConnections,
  listRepositories,
} from '#app/platforms/services/connections'
import { connectInput } from '#app/platforms/validators/connections-input'

export default class ConnectionsController {
  async index({ auth, response }: HttpContext) {
    const connections = await listConnections(auth.getUserOrFail())
    return response.ok({ connections: connections.map(serializeConnection) })
  }

  async store({ auth, request, response }: HttpContext) {
    const { platform, token } = await request.validateUsing(connectInput)
    const connection = await connect(auth.getUserOrFail(), platform, token)
    return response.ok({ connection: serializeConnection(connection) })
  }

  async destroy({ auth, params, response }: HttpContext) {
    await disconnect(auth.getUserOrFail(), params.id)
    return response.noContent()
  }

  async repositories({ auth, params, response }: HttpContext) {
    const repositories = await listRepositories(auth.getUserOrFail(), params.id)
    return response.ok({ repositories })
  }
}
