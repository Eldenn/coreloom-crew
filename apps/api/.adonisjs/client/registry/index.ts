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
  'connections.index': {
    methods: ["GET","HEAD"],
    pattern: '/api/connections',
    tokens: [{"old":"/api/connections","type":0,"val":"api","end":""},{"old":"/api/connections","type":0,"val":"connections","end":""}],
    types: placeholder as Registry['connections.index']['types'],
  },
  'connections.github': {
    methods: ["POST"],
    pattern: '/api/connections/github',
    tokens: [{"old":"/api/connections/github","type":0,"val":"api","end":""},{"old":"/api/connections/github","type":0,"val":"connections","end":""},{"old":"/api/connections/github","type":0,"val":"github","end":""}],
    types: placeholder as Registry['connections.github']['types'],
  },
  'connections.gitlab': {
    methods: ["POST"],
    pattern: '/api/connections/gitlab',
    tokens: [{"old":"/api/connections/gitlab","type":0,"val":"api","end":""},{"old":"/api/connections/gitlab","type":0,"val":"connections","end":""},{"old":"/api/connections/gitlab","type":0,"val":"gitlab","end":""}],
    types: placeholder as Registry['connections.gitlab']['types'],
  },
  'connections.destroy': {
    methods: ["DELETE"],
    pattern: '/api/connections/:id',
    tokens: [{"old":"/api/connections/:id","type":0,"val":"api","end":""},{"old":"/api/connections/:id","type":0,"val":"connections","end":""},{"old":"/api/connections/:id","type":1,"val":"id","end":""}],
    types: placeholder as Registry['connections.destroy']['types'],
  },
  'connections.repositories': {
    methods: ["GET","HEAD"],
    pattern: '/api/connections/:id/repositories',
    tokens: [{"old":"/api/connections/:id/repositories","type":0,"val":"api","end":""},{"old":"/api/connections/:id/repositories","type":0,"val":"connections","end":""},{"old":"/api/connections/:id/repositories","type":1,"val":"id","end":""},{"old":"/api/connections/:id/repositories","type":0,"val":"repositories","end":""}],
    types: placeholder as Registry['connections.repositories']['types'],
  },
  'source.show': {
    methods: ["GET","HEAD"],
    pattern: '/api/projects/:id/source',
    tokens: [{"old":"/api/projects/:id/source","type":0,"val":"api","end":""},{"old":"/api/projects/:id/source","type":0,"val":"projects","end":""},{"old":"/api/projects/:id/source","type":1,"val":"id","end":""},{"old":"/api/projects/:id/source","type":0,"val":"source","end":""}],
    types: placeholder as Registry['source.show']['types'],
  },
  'source.update': {
    methods: ["PUT"],
    pattern: '/api/projects/:id/source',
    tokens: [{"old":"/api/projects/:id/source","type":0,"val":"api","end":""},{"old":"/api/projects/:id/source","type":0,"val":"projects","end":""},{"old":"/api/projects/:id/source","type":1,"val":"id","end":""},{"old":"/api/projects/:id/source","type":0,"val":"source","end":""}],
    types: placeholder as Registry['source.update']['types'],
  },
  'source.destroy': {
    methods: ["DELETE"],
    pattern: '/api/projects/:id/source',
    tokens: [{"old":"/api/projects/:id/source","type":0,"val":"api","end":""},{"old":"/api/projects/:id/source","type":0,"val":"projects","end":""},{"old":"/api/projects/:id/source","type":1,"val":"id","end":""},{"old":"/api/projects/:id/source","type":0,"val":"source","end":""}],
    types: placeholder as Registry['source.destroy']['types'],
  },
  'source.sync': {
    methods: ["POST"],
    pattern: '/api/projects/:id/source/sync',
    tokens: [{"old":"/api/projects/:id/source/sync","type":0,"val":"api","end":""},{"old":"/api/projects/:id/source/sync","type":0,"val":"projects","end":""},{"old":"/api/projects/:id/source/sync","type":1,"val":"id","end":""},{"old":"/api/projects/:id/source/sync","type":0,"val":"source","end":""},{"old":"/api/projects/:id/source/sync","type":0,"val":"sync","end":""}],
    types: placeholder as Registry['source.sync']['types'],
  },
  'board': {
    methods: ["GET","HEAD"],
    pattern: '/api/projects/:id/board',
    tokens: [{"old":"/api/projects/:id/board","type":0,"val":"api","end":""},{"old":"/api/projects/:id/board","type":0,"val":"projects","end":""},{"old":"/api/projects/:id/board","type":1,"val":"id","end":""},{"old":"/api/projects/:id/board","type":0,"val":"board","end":""}],
    types: placeholder as Registry['board']['types'],
  },
  'labels': {
    methods: ["GET","HEAD"],
    pattern: '/api/projects/:id/labels',
    tokens: [{"old":"/api/projects/:id/labels","type":0,"val":"api","end":""},{"old":"/api/projects/:id/labels","type":0,"val":"projects","end":""},{"old":"/api/projects/:id/labels","type":1,"val":"id","end":""},{"old":"/api/projects/:id/labels","type":0,"val":"labels","end":""}],
    types: placeholder as Registry['labels']['types'],
  },
  'search': {
    methods: ["GET","HEAD"],
    pattern: '/api/tasks',
    tokens: [{"old":"/api/tasks","type":0,"val":"api","end":""},{"old":"/api/tasks","type":0,"val":"tasks","end":""}],
    types: placeholder as Registry['search']['types'],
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
  'tasks.dependencies': {
    methods: ["PUT"],
    pattern: '/api/projects/:id/tasks/:number/dependencies',
    tokens: [{"old":"/api/projects/:id/tasks/:number/dependencies","type":0,"val":"api","end":""},{"old":"/api/projects/:id/tasks/:number/dependencies","type":0,"val":"projects","end":""},{"old":"/api/projects/:id/tasks/:number/dependencies","type":1,"val":"id","end":""},{"old":"/api/projects/:id/tasks/:number/dependencies","type":0,"val":"tasks","end":""},{"old":"/api/projects/:id/tasks/:number/dependencies","type":1,"val":"number","end":""},{"old":"/api/projects/:id/tasks/:number/dependencies","type":0,"val":"dependencies","end":""}],
    types: placeholder as Registry['tasks.dependencies']['types'],
  },
  'tasks.publish': {
    methods: ["POST"],
    pattern: '/api/projects/:id/tasks/:number/issue',
    tokens: [{"old":"/api/projects/:id/tasks/:number/issue","type":0,"val":"api","end":""},{"old":"/api/projects/:id/tasks/:number/issue","type":0,"val":"projects","end":""},{"old":"/api/projects/:id/tasks/:number/issue","type":1,"val":"id","end":""},{"old":"/api/projects/:id/tasks/:number/issue","type":0,"val":"tasks","end":""},{"old":"/api/projects/:id/tasks/:number/issue","type":1,"val":"number","end":""},{"old":"/api/projects/:id/tasks/:number/issue","type":0,"val":"issue","end":""}],
    types: placeholder as Registry['tasks.publish']['types'],
  },
  'comments.index': {
    methods: ["GET","HEAD"],
    pattern: '/api/projects/:id/tasks/:number/comments',
    tokens: [{"old":"/api/projects/:id/tasks/:number/comments","type":0,"val":"api","end":""},{"old":"/api/projects/:id/tasks/:number/comments","type":0,"val":"projects","end":""},{"old":"/api/projects/:id/tasks/:number/comments","type":1,"val":"id","end":""},{"old":"/api/projects/:id/tasks/:number/comments","type":0,"val":"tasks","end":""},{"old":"/api/projects/:id/tasks/:number/comments","type":1,"val":"number","end":""},{"old":"/api/projects/:id/tasks/:number/comments","type":0,"val":"comments","end":""}],
    types: placeholder as Registry['comments.index']['types'],
  },
  'comments.store': {
    methods: ["POST"],
    pattern: '/api/projects/:id/tasks/:number/comments',
    tokens: [{"old":"/api/projects/:id/tasks/:number/comments","type":0,"val":"api","end":""},{"old":"/api/projects/:id/tasks/:number/comments","type":0,"val":"projects","end":""},{"old":"/api/projects/:id/tasks/:number/comments","type":1,"val":"id","end":""},{"old":"/api/projects/:id/tasks/:number/comments","type":0,"val":"tasks","end":""},{"old":"/api/projects/:id/tasks/:number/comments","type":1,"val":"number","end":""},{"old":"/api/projects/:id/tasks/:number/comments","type":0,"val":"comments","end":""}],
    types: placeholder as Registry['comments.store']['types'],
  },
  'comments.update': {
    methods: ["PATCH"],
    pattern: '/api/projects/:id/tasks/:number/comments/:commentId',
    tokens: [{"old":"/api/projects/:id/tasks/:number/comments/:commentId","type":0,"val":"api","end":""},{"old":"/api/projects/:id/tasks/:number/comments/:commentId","type":0,"val":"projects","end":""},{"old":"/api/projects/:id/tasks/:number/comments/:commentId","type":1,"val":"id","end":""},{"old":"/api/projects/:id/tasks/:number/comments/:commentId","type":0,"val":"tasks","end":""},{"old":"/api/projects/:id/tasks/:number/comments/:commentId","type":1,"val":"number","end":""},{"old":"/api/projects/:id/tasks/:number/comments/:commentId","type":0,"val":"comments","end":""},{"old":"/api/projects/:id/tasks/:number/comments/:commentId","type":1,"val":"commentId","end":""}],
    types: placeholder as Registry['comments.update']['types'],
  },
  'comments.destroy': {
    methods: ["DELETE"],
    pattern: '/api/projects/:id/tasks/:number/comments/:commentId',
    tokens: [{"old":"/api/projects/:id/tasks/:number/comments/:commentId","type":0,"val":"api","end":""},{"old":"/api/projects/:id/tasks/:number/comments/:commentId","type":0,"val":"projects","end":""},{"old":"/api/projects/:id/tasks/:number/comments/:commentId","type":1,"val":"id","end":""},{"old":"/api/projects/:id/tasks/:number/comments/:commentId","type":0,"val":"tasks","end":""},{"old":"/api/projects/:id/tasks/:number/comments/:commentId","type":1,"val":"number","end":""},{"old":"/api/projects/:id/tasks/:number/comments/:commentId","type":0,"val":"comments","end":""},{"old":"/api/projects/:id/tasks/:number/comments/:commentId","type":1,"val":"commentId","end":""}],
    types: placeholder as Registry['comments.destroy']['types'],
  },
  'events': {
    methods: ["GET","HEAD"],
    pattern: '/api/projects/:id/tasks/:number/events',
    tokens: [{"old":"/api/projects/:id/tasks/:number/events","type":0,"val":"api","end":""},{"old":"/api/projects/:id/tasks/:number/events","type":0,"val":"projects","end":""},{"old":"/api/projects/:id/tasks/:number/events","type":1,"val":"id","end":""},{"old":"/api/projects/:id/tasks/:number/events","type":0,"val":"tasks","end":""},{"old":"/api/projects/:id/tasks/:number/events","type":1,"val":"number","end":""},{"old":"/api/projects/:id/tasks/:number/events","type":0,"val":"events","end":""}],
    types: placeholder as Registry['events']['types'],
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
