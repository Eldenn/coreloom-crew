import { indexEntities } from '@adonisjs/core'
import { defineConfig } from '@adonisjs/core/app'
import { generateRegistry } from '@tuyau/core/hooks'

export default defineConfig({
  // They write .adonisjs, on `dev` and `codegen`: the types of the API, that apps/web imports.
  hooks: {
    init: [indexEntities({ manifest: { enabled: true } }), generateRegistry()],
  },

  commands: [() => import('@adonisjs/core/commands'), () => import('@adonisjs/lucid/commands')],

  providers: [
    () => import('@adonisjs/core/providers/app_provider'),
    () => import('@adonisjs/core/providers/vinejs_provider'),
    () => import('@adonisjs/lucid/database_provider'),
    () => import('@adonisjs/session/session_provider'),
    () => import('@adonisjs/auth/auth_provider'),
    () => import('@coreloom-auth/adonis/provider'),
    () => import('@adonisjs/static/static_provider'),
  ],

  preloads: [() => import('#start/routes'), () => import('#start/kernel')],

  tests: {
    suites: [
      {
        name: 'functional',
        files: ['tests/functional/**/*.spec.{ts,js}'],
        timeout: 5000,
      },
    ],
  },
})
