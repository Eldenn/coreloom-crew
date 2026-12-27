/** The ones that other services answer. For our own answers, AdonisJS has a method for each. */
export const HttpStatus = {
  Unauthorized: 401,
  Forbidden: 403,
  NotFound: 404,
  Gone: 410,
  TooManyRequests: 429,
} as const
