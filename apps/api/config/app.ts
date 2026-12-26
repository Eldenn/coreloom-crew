import { defineConfig } from '@adonisjs/core/http'

export const http = defineConfig({
  generateRequestId: true,
  cookie: {
    httpOnly: true,
    // Not `strict`: people come back from Coreloom Auth with a cookie.
    sameSite: 'lax',
  },
})
