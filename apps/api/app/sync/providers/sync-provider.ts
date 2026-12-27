import type { ApplicationService } from '@adonisjs/core/types'

/** A machine at home cannot be called by GitHub: Crew asks. */
const EVERY = 5 * 60_000

export default class SyncProvider {
  protected app: ApplicationService
  #timer: NodeJS.Timeout | undefined
  #stop: (() => Promise<void>) | undefined

  constructor(app: ApplicationService) {
    this.app = app
  }

  async ready() {
    if (this.app.getEnvironment() !== 'web') return
    // Loaded late: the models need database/schema.ts, which the migrations write.
    const { syncQueue } = await import('#app/sync/services/sync-queue')
    const { default: logger } = await import('@adonisjs/core/services/logger')
    const syncAll = () =>
      syncQueue.requestAll().catch((error) => {
        logger.error({ err: error }, 'The projects to synchronize could not be read')
      })
    this.#timer = setInterval(syncAll, EVERY)
    this.#stop = () => syncQueue.close()
    void syncAll()
  }

  async shutdown() {
    clearInterval(this.#timer)
    await this.#stop?.()
  }
}
