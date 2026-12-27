import { belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Connection from '#app/platforms/models/connection'
import type { RefusalCode } from '#app/shared/exceptions/refusal'
import { ProjectSourceSchema } from '#database/schema'

/** The repository whose issues are the tasks of a project. */
export default class ProjectSource extends ProjectSourceSchema {
  /** Why the last synchronization stopped. */
  @column()
  declare error: RefusalCode | null

  @belongsTo(() => Connection)
  declare connection: BelongsTo<typeof Connection>
}
