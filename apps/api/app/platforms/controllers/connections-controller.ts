import type { HttpContext } from '@adonisjs/core/http'
import { GITHUB } from '#app/platforms/constants/platform'
import { serializeConnection } from '#app/platforms/serializers/connection-serializer'
import {
  connect,
  disconnect,
  listConnections,
  listRepositories,
} from '#app/platforms/services/connections'
import { connectGithubInput, connectGitlabInput } from '#app/platforms/validators/connections-input'

export default class ConnectionsController {
  async index({ auth, response }: HttpContext) {
    const connections = await listConnections(auth.getUserOrFail())
    return response.ok({ connections: connections.map(serializeConnection) })
  }

  async github({ auth, request, response }: HttpContext) {
    const { token } = await request.validateUsing(connectGithubInput)
    const account = { platform: 'github', server: GITHUB } as const
    const connection = await connect(auth.getUserOrFail(), account, token)
    return response.ok({ connection: serializeConnection(connection) })
  }

  async gitlab({ auth, request, response }: HttpContext) {
    const { server, token } = await request.validateUsing(connectGitlabInput)
    const account = { platform: 'gitlab', server } as const
    const connection = await connect(auth.getUserOrFail(), account, token)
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
