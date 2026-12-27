import app from '@adonisjs/core/services/app'
import testUtils from '@adonisjs/core/services/test_utils'
import { apiClient } from '@japa/api-client'
import { assert } from '@japa/assert'
import { pluginAdonisJS } from '@japa/plugin-adonisjs'
import type { Config } from '@japa/runner/types'
import { useFakeGithub } from '#tests/github'
import { useFakeLogto } from '#tests/logto'

export const plugins: Config['plugins'] = [assert(), apiClient(), pluginAdonisJS(app)]

export const reporters: Config['reporters'] = {
  activated: ['spec'],
}

export const configureSuite: Config['configureSuite'] = (suite) => {
  if (suite.name !== 'functional') return
  suite.setup(useFakeLogto)
  suite.setup(useFakeGithub)
  suite.setup(() => testUtils.db().migrate())
  // What the browser tests left.
  suite.setup(async () => (await testUtils.db().truncate())())
  suite.setup(() => testUtils.httpServer().start())
}
