/* eslint-disable prettier/prettier */
import type { AdonisEndpoint } from '@tuyau/core/types'
import type { Registry } from './schema.d.ts'
import type { ApiDefinition } from './tree.d.ts'

const placeholder: any = {}

const routes = {
  'coreloom_auth.login': {
    methods: ["GET","HEAD"],
    pattern: '/auth/login',
    tokens: [{"old":"/auth/login","type":0,"val":"auth","end":""},{"old":"/auth/login","type":0,"val":"login","end":""}],
    types: placeholder as Registry['coreloom_auth.login']['types'],
  },
  'coreloom_auth.callback': {
    methods: ["GET","HEAD"],
    pattern: '/auth/callback',
    tokens: [{"old":"/auth/callback","type":0,"val":"auth","end":""},{"old":"/auth/callback","type":0,"val":"callback","end":""}],
    types: placeholder as Registry['coreloom_auth.callback']['types'],
  },
  'coreloom_auth.logout': {
    methods: ["POST"],
    pattern: '/auth/logout',
    tokens: [{"old":"/auth/logout","type":0,"val":"auth","end":""},{"old":"/auth/logout","type":0,"val":"logout","end":""}],
    types: placeholder as Registry['coreloom_auth.logout']['types'],
  },
  'coreloom_auth.backchannel_logout': {
    methods: ["POST"],
    pattern: '/auth/backchannel-logout',
    tokens: [{"old":"/auth/backchannel-logout","type":0,"val":"auth","end":""},{"old":"/auth/backchannel-logout","type":0,"val":"backchannel-logout","end":""}],
    types: placeholder as Registry['coreloom_auth.backchannel_logout']['types'],
  },
  'health': {
    methods: ["GET","HEAD"],
    pattern: '/api/health',
    tokens: [{"old":"/api/health","type":0,"val":"api","end":""},{"old":"/api/health","type":0,"val":"health","end":""}],
    types: placeholder as Registry['health']['types'],
  },
  'session.show': {
    methods: ["GET","HEAD"],
    pattern: '/api/session',
    tokens: [{"old":"/api/session","type":0,"val":"api","end":""},{"old":"/api/session","type":0,"val":"session","end":""}],
    types: placeholder as Registry['session.show']['types'],
  },
  'projects.index': {
    methods: ["GET","HEAD"],
    pattern: '/api/projects',
    tokens: [{"old":"/api/projects","type":0,"val":"api","end":""},{"old":"/api/projects","type":0,"val":"projects","end":""}],
    types: placeholder as Registry['projects.index']['types'],
  },
  'projects.store': {
    methods: ["POST"],
    pattern: '/api/projects',
    tokens: [{"old":"/api/projects","type":0,"val":"api","end":""},{"old":"/api/projects","type":0,"val":"projects","end":""}],
    types: placeholder as Registry['projects.store']['types'],
  },
  'projects.show': {
    methods: ["GET","HEAD"],
    pattern: '/api/projects/:id',
    tokens: [{"old":"/api/projects/:id","type":0,"val":"api","end":""},{"old":"/api/projects/:id","type":0,"val":"projects","end":""},{"old":"/api/projects/:id","type":1,"val":"id","end":""}],
    types: placeholder as Registry['projects.show']['types'],
  },
  'projects.update': {
    methods: ["PATCH"],
    pattern: '/api/projects/:id',
    tokens: [{"old":"/api/projects/:id","type":0,"val":"api","end":""},{"old":"/api/projects/:id","type":0,"val":"projects","end":""},{"old":"/api/projects/:id","type":1,"val":"id","end":""}],
    types: placeholder as Registry['projects.update']['types'],
  },
  'projects.destroy': {
    methods: ["DELETE"],
    pattern: '/api/projects/:id',
    tokens: [{"old":"/api/projects/:id","type":0,"val":"api","end":""},{"old":"/api/projects/:id","type":0,"val":"projects","end":""},{"old":"/api/projects/:id","type":1,"val":"id","end":""}],
    types: placeholder as Registry['projects.destroy']['types'],
  },
  'tasks.index': {
    methods: ["GET","HEAD"],
    pattern: '/api/projects/:id/tasks',
    tokens: [{"old":"/api/projects/:id/tasks","type":0,"val":"api","end":""},{"old":"/api/projects/:id/tasks","type":0,"val":"projects","end":""},{"old":"/api/projects/:id/tasks","type":1,"val":"id","end":""},{"old":"/api/projects/:id/tasks","type":0,"val":"tasks","end":""}],
    types: placeholder as Registry['tasks.index']['types'],
  },
  'tasks.store': {
    methods: ["POST"],
    pattern: '/api/projects/:id/tasks',
    tokens: [{"old":"/api/projects/:id/tasks","type":0,"val":"api","end":""},{"old":"/api/projects/:id/tasks","type":0,"val":"projects","end":""},{"old":"/api/projects/:id/tasks","type":1,"val":"id","end":""},{"old":"/api/projects/:id/tasks","type":0,"val":"tasks","end":""}],
    types: placeholder as Registry['tasks.store']['types'],
  },
  'tasks.show': {
    methods: ["GET","HEAD"],
    pattern: '/api/projects/:id/tasks/:number',
    tokens: [{"old":"/api/projects/:id/tasks/:number","type":0,"val":"api","end":""},{"old":"/api/projects/:id/tasks/:number","type":0,"val":"projects","end":""},{"old":"/api/projects/:id/tasks/:number","type":1,"val":"id","end":""},{"old":"/api/projects/:id/tasks/:number","type":0,"val":"tasks","end":""},{"old":"/api/projects/:id/tasks/:number","type":1,"val":"number","end":""}],
    types: placeholder as Registry['tasks.show']['types'],
  },
  'tasks.update': {
    methods: ["PATCH"],
    pattern: '/api/projects/:id/tasks/:number',
    tokens: [{"old":"/api/projects/:id/tasks/:number","type":0,"val":"api","end":""},{"old":"/api/projects/:id/tasks/:number","type":0,"val":"projects","end":""},{"old":"/api/projects/:id/tasks/:number","type":1,"val":"id","end":""},{"old":"/api/projects/:id/tasks/:number","type":0,"val":"tasks","end":""},{"old":"/api/projects/:id/tasks/:number","type":1,"val":"number","end":""}],
    types: placeholder as Registry['tasks.update']['types'],
  },
  'tasks.destroy': {
    methods: ["DELETE"],
    pattern: '/api/projects/:id/tasks/:number',
    tokens: [{"old":"/api/projects/:id/tasks/:number","type":0,"val":"api","end":""},{"old":"/api/projects/:id/tasks/:number","type":0,"val":"projects","end":""},{"old":"/api/projects/:id/tasks/:number","type":1,"val":"id","end":""},{"old":"/api/projects/:id/tasks/:number","type":0,"val":"tasks","end":""},{"old":"/api/projects/:id/tasks/:number","type":1,"val":"number","end":""}],
    types: placeholder as Registry['tasks.destroy']['types'],
  },
  'tasks.move': {
    methods: ["POST"],
    pattern: '/api/projects/:id/tasks/:number/move',
    tokens: [{"old":"/api/projects/:id/tasks/:number/move","type":0,"val":"api","end":""},{"old":"/api/projects/:id/tasks/:number/move","type":0,"val":"projects","end":""},{"old":"/api/projects/:id/tasks/:number/move","type":1,"val":"id","end":""},{"old":"/api/projects/:id/tasks/:number/move","type":0,"val":"tasks","end":""},{"old":"/api/projects/:id/tasks/:number/move","type":1,"val":"number","end":""},{"old":"/api/projects/:id/tasks/:number/move","type":0,"val":"move","end":""}],
    types: placeholder as Registry['tasks.move']['types'],
  },
  'tasks.criteria': {
    methods: ["PUT"],
    pattern: '/api/projects/:id/tasks/:number/criteria',
    tokens: [{"old":"/api/projects/:id/tasks/:number/criteria","type":0,"val":"api","end":""},{"old":"/api/projects/:id/tasks/:number/criteria","type":0,"val":"projects","end":""},{"old":"/api/projects/:id/tasks/:number/criteria","type":1,"val":"id","end":""},{"old":"/api/projects/:id/tasks/:number/criteria","type":0,"val":"tasks","end":""},{"old":"/api/projects/:id/tasks/:number/criteria","type":1,"val":"number","end":""},{"old":"/api/projects/:id/tasks/:number/criteria","type":0,"val":"criteria","end":""}],
    types: placeholder as Registry['tasks.criteria']['types'],
  },
} as const satisfies Record<string, AdonisEndpoint>

export { routes }

export const registry = {
  routes,
  $tree: {} as ApiDefinition,
}

declare module '@tuyau/core/types' {
  export interface UserRegistry {
    routes: typeof routes
    $tree: ApiDefinition
  }
}
