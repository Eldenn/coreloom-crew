import { column } from '@adonisjs/lucid/orm'
import type { Platform } from '#app/platforms/constants/platform'
import { ConnectionSchema } from '#database/schema'

/** Someone's account on a platform. */
export default class Connection extends ConnectionSchema {
  @column()
  declare platform: Platform

  /** Never in an answer, even by accident. */
  @column({ serializeAs: null })
  declare encryptedToken: string
}
