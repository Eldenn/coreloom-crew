import config from '@adonisjs/core/services/config'
import encryption from '@adonisjs/core/services/encryption'
import type { Platform } from '#app/platforms/constants/platform'
import Connection from '#app/platforms/models/connection'
import { connectToGithub } from '#app/platforms/services/github'
import type { PlatformClient, Repository } from '#app/platforms/types'
import { Refusal } from '#app/shared/exceptions/refusal'
import type User from '#app/users/models/user'
import type { PlatformsConfig } from '#config/platforms'

/** So that nothing else that Crew encrypts can be taken for a token. */
const PURPOSE = 'platform-token'

export function listConnections(user: User): Promise<Connection[]> {
  return Connection.query().where('userId', user.id).orderBy('platform')
}

export async function findConnection(user: User, id: number): Promise<Connection> {
  const connection = await Connection.query().where({ userId: user.id, id }).first()
  if (!connection) throw new Refusal('not_found', 'This connection does not exist')
  return connection
}

/** Keeps a token, once the platform has said whose it is. Replaces the one before. */
export async function connect(user: User, platform: Platform, token: string): Promise<Connection> {
  const login = await clientFor(platform, token).login()
  return Connection.updateOrCreate(
    { userId: user.id, platform },
    { login, encryptedToken: encryption.encrypt(token, undefined, PURPOSE) },
  )
}

/** Its repositories are no longer read. The tasks that came from them stay. */
export async function disconnect(user: User, id: number): Promise<void> {
  await (await findConnection(user, id)).delete()
}

export async function listRepositories(user: User, id: number): Promise<Repository[]> {
  return openConnection(await findConnection(user, id)).repositories()
}

export function openConnection(
  { platform, encryptedToken }: Connection,
  signal?: AbortSignal,
): PlatformClient {
  const token = encryption.decrypt<string>(encryptedToken, PURPOSE)
  // The key of Crew has changed since: only the person can give the token again.
  if (token === null) throw new Refusal('token_refused', 'The token can no longer be read')
  return clientFor(platform, token, signal)
}

function clientFor(platform: Platform, token: string, signal?: AbortSignal): PlatformClient {
  const { apiUrl } = config.get<PlatformsConfig>('platforms')[platform]
  return connectToGithub(apiUrl, token, signal)
}
