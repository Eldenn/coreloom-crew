import logger from '@adonisjs/core/services/logger'
import ProjectSource from '#app/sync/models/project-source'
import { syncProject } from '#app/sync/services/sync-project'

/** Where a synchronization runs: one at a time for each project, in this process. */
class SyncQueue {
  readonly #running = new Map<number, Promise<void>>()
  /** Asked again while they were running: what changed may have been missed. */
  readonly #again = new Set<number>()
  readonly #closing = new AbortController()

  isRunning(projectId: number): boolean {
    return this.#running.has(projectId)
  }

  request(projectId: number): void {
    if (this.#closing.signal.aborted) return
    if (this.isRunning(projectId)) {
      this.#again.add(projectId)
      return
    }
    this.#running.set(projectId, this.#run(projectId))
  }

  async #run(projectId: number): Promise<void> {
    do {
      this.#again.delete(projectId)
      try {
        await syncProject(projectId, this.#closing.signal)
      } catch (error) {
        logger.error({ err: error, projectId }, 'A synchronization failed')
      }
    } while (this.#again.has(projectId))
    this.#running.delete(projectId)
  }

  async requestAll(): Promise<void> {
    for (const { projectId } of await ProjectSource.query().select('projectId')) {
      this.request(projectId)
    }
  }

  /** Until nothing runs. */
  async idle(): Promise<void> {
    while (this.#running.size > 0) await Promise.all(this.#running.values())
  }

  async close(): Promise<void> {
    this.#closing.abort()
    await this.idle()
  }
}

export const syncQueue = new SyncQueue()

/** After a change to a task: its issue follows, when the project has a repository. */
export async function syncSoon(projectId: number): Promise<void> {
  const source = await ProjectSource.query().select('id').where('projectId', projectId).first()
  if (source) syncQueue.request(projectId)
}
