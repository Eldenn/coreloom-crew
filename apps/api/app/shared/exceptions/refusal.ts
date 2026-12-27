import { Exception } from '@adonisjs/core/exceptions'
import type { HttpContext } from '@adonisjs/core/http'

const STATUS = {
  signed_out: 401,
  not_found: 404,
  prefix_taken: 409,
  stale: 409,
  criteria_required: 422,
  criteria_unchecked: 422,
} as const

export type RefusalCode = keyof typeof STATUS

/** Something Crew will not do. The web app puts `code` into words, in the person's language. */
export class Refusal extends Exception {
  readonly reason: RefusalCode

  constructor(reason: RefusalCode, message: string) {
    super(message, { status: STATUS[reason] })
    this.reason = reason
  }

  handle(error: this, { response }: HttpContext) {
    response.status(error.status).send({ code: error.reason, message: error.message })
  }
}
