import { Refusal } from '#app/shared/exceptions/refusal'
import { HttpStatus } from '#app/shared/http/http-status'

const TIMEOUT = 20_000

type Options = {
  headers: Record<string, string>
  signal: AbortSignal | undefined
  redirect?: RequestInit['redirect']
}

/** Asks the API of a platform, and says why when it does not do it. */
export function asker({ headers, signal, redirect }: Options) {
  return async (address: string, method = 'GET', body?: object): Promise<Response> => {
    const timeout = AbortSignal.timeout(TIMEOUT)
    let response: Response
    try {
      response = await fetch(address, {
        method,
        redirect,
        headers: {
          'user-agent': 'coreloom-crew',
          ...headers,
          ...(body && { 'content-type': 'application/json' }),
        },
        body: body && JSON.stringify(body),
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      })
    } catch (error) {
      if (signal?.aborted) throw error
      throw new Refusal('platform_unreachable', 'The platform did not answer')
    }
    if (!response.ok) throw refusalFor(response)
    return response
  }
}

/** The body of an answer. Any site can be behind the address of a server. */
export async function read<Output>(
  response: Response,
  output: { validate(data: unknown): Promise<Output> },
): Promise<Output> {
  try {
    return await output.validate(await response.json())
  } catch {
    throw new Refusal('platform_failed', 'The platform gave an answer that makes no sense')
  }
}

/** The time over there: this machine may be late. */
export function timeOf({ headers }: Response): Date {
  const date = Date.parse(headers.get('date') ?? '')
  return Number.isNaN(date) ? new Date() : new Date(date)
}

/** Null instead of a refusal when the platform does not find it. */
export async function orNull<Found>(asked: Promise<Found>): Promise<Found | null> {
  try {
    return await asked
  } catch (error) {
    const missing =
      error instanceof Refusal &&
      (error.reason === 'repository_missing' || error.reason === 'issue_gone')
    if (missing) return null
    throw error
  }
}

/** When a comment was changed, from the two dates of the platform. */
export function editedAt(created: string, updated: string): Date | null {
  return Date.parse(updated) - Date.parse(created) > 1000 ? new Date(updated) : null
}

/** A text as Crew keeps it. PostgreSQL has no place for a null character. */
export function clean(text: string): string {
  return text.replaceAll('\r\n', '\n').replaceAll('\0', '').trim()
}

function refusalFor({ status, headers }: Response): Refusal {
  if (status === HttpStatus.Unauthorized) {
    return new Refusal('token_refused', 'The platform refused the token')
  }
  const limited = headers.get('x-ratelimit-remaining') === '0' || headers.has('retry-after')
  if (status === HttpStatus.TooManyRequests || (status === HttpStatus.Forbidden && limited)) {
    return new Refusal('platform_busy', 'The platform asks to wait')
  }
  if (status === HttpStatus.Forbidden) {
    return new Refusal('token_forbidden', 'The token does not allow this')
  }
  if (status === HttpStatus.NotFound) {
    return new Refusal('repository_missing', 'The platform does not find this, or hides it')
  }
  if (status === HttpStatus.Gone) {
    return new Refusal('issue_gone', 'This was deleted from the platform')
  }
  return new Refusal('platform_failed', `The platform answered ${status}`)
}
