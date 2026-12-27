import logger from '@adonisjs/core/services/logger'
import ProjectSource from '#app/sync/models/project-source'
import { syncProject } from '#app/sync/services/sync-project'

/** Where a synchronization runs: one at a time for each project, in this process. */
class SyncQueue {
  readonly #running = new Map<number, Promise<void>>()
  /** Asked again while they were running: what changed may have been missed. */
  readonly #again = new Set<number>()
  readonly #closing = new AbortController()

  isRunning(sourceId: number): boolean {
    return this.#running.has(sourceId)
  }

  request(sourceId: number): void {
    if (this.#closing.signal.aborted) return
    if (this.isRunning(sourceId)) {
      this.#again.add(sourceId)
      return
    }
    this.#running.set(sourceId, this.#run(sourceId))
  }

  async #run(sourceId: number): Promise<void> {
    do {
      this.#again.delete(sourceId)
      try {
        await syncProject(sourceId, this.#closing.signal)
      } catch (error) {
        logger.error({ err: error, sourceId }, 'A synchronization failed')
      }
    } while (this.#again.has(sourceId))
    this.#running.delete(sourceId)
  }

  async requestAll(): Promise<void> {
    for (const { id } of await ProjectSource.query().select('id')) this.request(id)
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

/** After a change to a task: its issue follows. */
export async function syncSoon(projectId: number): Promise<void> {
  const source = await ProjectSource.query().select('id').where('projectId', projectId).first()
  if (source) syncQueue.request(source.id)
}
