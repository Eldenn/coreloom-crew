import app from '@adonisjs/core/services/app'
import { defineConfig } from '@adonisjs/lucid'
import env from '#start/env'

export default defineConfig({
  connection: 'pg',
  connections: {
    pg: {
      client: 'pg',
      connection: { connectionString: env.get('DB_URL') },
      migrations: { naturalSort: true, paths: ['database/migrations'] },
      // It rewrites database/schema.ts, which an installed Crew does not have.
      schemaGeneration: { enabled: app.inDev },
    },
  },
})
