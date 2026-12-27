import type Connection from '#app/platforms/models/connection'

export function serializeConnection({ id, platform, login }: Connection) {
  return { id, platform, login }
}
