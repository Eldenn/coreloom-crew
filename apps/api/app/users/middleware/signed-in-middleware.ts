import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import { Refusal } from '#app/shared/exceptions/refusal'

export default class SignedInMiddleware {
  async handle({ auth }: HttpContext, next: NextFn) {
    if (!(await auth.check())) throw new Refusal('signed_out', 'Sign in first')
    return next()
  }
}
