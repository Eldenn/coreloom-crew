import { type ChildProcess, spawn } from 'node:child_process'
import { once } from 'node:events'
import path from 'node:path'

export const API = path.resolve(import.meta.dirname, '../../api/build')

const SETTINGS = {
  NODE_ENV: 'production',
  LOG_LEVEL: 'warn',
  HOST: 'localhost',
  PORT: '43400',
  APP_KEY: 'only-for-tests-only-for-tests-only',
  APP_URL: 'http://localhost:43400',
  DB_URL: process.env.DB_URL ?? 'postgres://crew:crew@localhost:5434/crew_test',
  OIDC_ISSUER: 'http://localhost:1/oidc',
  OIDC_CLIENT_ID: 'crew',
  OIDC_CLIENT_SECRET: 'only-for-tests',
  // Nothing listens there: no test reaches the real one.
  GITHUB_API_URL: 'http://localhost:1',
}

/** Runs a file of the built API, as the image does. */
export function run(args: string[], settings: Partial<typeof SETTINGS> = {}): ChildProcess {
  return spawn(process.execPath, args, {
    cwd: API,
    env: { PATH: process.env.PATH, ...SETTINGS, ...settings },
    stdio: 'inherit',
  })
}

/** Stops waiting when the process ends first: it said why. */
export async function untilReady(url: string, server: ChildProcess): Promise<void> {
  for (let attempt = 0; attempt < 100 && server.exitCode === null; attempt++) {
    const response = await fetch(url).catch(() => undefined)
    if (response?.ok) return
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  throw new Error(`${url} never answered`)
}

export async function stop(server: ChildProcess): Promise<void> {
  if (server.exitCode !== null) return
  const ended = once(server, 'exit')
  server.kill()
  await ended
}
