import { Exception } from '@adonisjs/core/exceptions'
import type { HttpContext } from '@adonisjs/core/http'

const STATUS = {
  signed_out: 401,
  not_found: 404,
  prefix_taken: 409,
  stale: 409,
  criteria_required: 422,
  criteria_unchecked: 422,
  dependencies_open: 422,
  dependency_loop: 422,
  // From GitHub. Never 401, which says that people left Crew.
  token_refused: 422,
  token_forbidden: 422,
  repository_missing: 422,
  issue_gone: 422,
  platform_busy: 503,
  platform_failed: 502,
  platform_unreachable: 502,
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
