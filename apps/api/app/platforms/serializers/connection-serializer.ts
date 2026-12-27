import type Connection from '#app/platforms/models/connection'

export function serializeConnection({ id, platform, server, login }: Connection) {
  return { id, platform, server, login }
}
