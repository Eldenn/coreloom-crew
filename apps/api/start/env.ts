import { Env } from '@adonisjs/core/env'

export default await Env.create(new URL('../', import.meta.url), {
  NODE_ENV: Env.schema.enum(['development', 'production', 'test'] as const),
  HOST: Env.schema.string({ format: 'host' }),
  PORT: Env.schema.number(),
  LOG_LEVEL: Env.schema.enum.optional([
    'fatal',
    'error',
    'warn',
    'info',
    'debug',
    'trace',
    'silent',
  ] as const),
  APP_KEY: Env.schema.string(),
  /** The PostgreSQL database, as postgres://user:password@host:port/name. */
  DB_URL: Env.schema.string(),
  /** Set in the image when it is released. */
  CREW_VERSION: Env.schema.string.optional(),
})
