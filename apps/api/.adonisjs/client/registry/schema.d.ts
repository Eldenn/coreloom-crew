/* eslint-disable prettier/prettier */
/// <reference path="../manifest.d.ts" />

import type { ExtractBody, ExtractErrorResponse, ExtractQuery, ExtractQueryForGet, ExtractResponse } from '@tuyau/core/types'
import type { InferInput, SimpleError } from '@vinejs/vine/types'

export type ParamValue = string | number | bigint | boolean

export interface Registry {
  'coreloom_auth.login': {
    methods: ["GET","HEAD"]
    pattern: '/auth/login'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: unknown
      errorResponse: unknown
    }
  }
  'coreloom_auth.callback': {
    methods: ["GET","HEAD"]
    pattern: '/auth/callback'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: unknown
      errorResponse: unknown
    }
  }
  'coreloom_auth.logout': {
    methods: ["POST"]
    pattern: '/auth/logout'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: unknown
      errorResponse: unknown
    }
  }
  'coreloom_auth.backchannel_logout': {
    methods: ["POST"]
    pattern: '/auth/backchannel-logout'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: unknown
      errorResponse: unknown
    }
  }
  'health': {
    methods: ["GET","HEAD"]
    pattern: '/api/health'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#app/health/controllers/health-controller').default['handle']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#app/health/controllers/health-controller').default['handle']>>>
    }
  }
  'session.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/session'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#app/users/controllers/session-controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#app/users/controllers/session-controller').default['show']>>>
    }
  }
  'projects.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/projects'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#app/projects/controllers/projects-controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#app/projects/controllers/projects-controller').default['index']>>>
    }
  }
  'projects.store': {
    methods: ["POST"]
    pattern: '/api/projects'
    types: {
      body: ExtractBody<InferInput<(typeof import('#app/projects/validators/projects-input').createProjectInput)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#app/projects/validators/projects-input').createProjectInput)>>
      response: ExtractResponse<Awaited<ReturnType<import('#app/projects/controllers/projects-controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#app/projects/controllers/projects-controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'projects.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/projects/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#app/projects/controllers/projects-controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#app/projects/controllers/projects-controller').default['show']>>>
    }
  }
  'projects.update': {
    methods: ["PATCH"]
    pattern: '/api/projects/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#app/projects/validators/projects-input').updateProjectInput)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#app/projects/validators/projects-input').updateProjectInput)>>
      response: ExtractResponse<Awaited<ReturnType<import('#app/projects/controllers/projects-controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#app/projects/controllers/projects-controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'projects.destroy': {
    methods: ["DELETE"]
    pattern: '/api/projects/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#app/projects/controllers/projects-controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#app/projects/controllers/projects-controller').default['destroy']>>>
    }
  }
  'connections.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/connections'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#app/platforms/controllers/connections-controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#app/platforms/controllers/connections-controller').default['index']>>>
    }
  }
  'connections.github': {
    methods: ["POST"]
    pattern: '/api/connections/github'
    types: {
      body: ExtractBody<InferInput<(typeof import('#app/platforms/validators/connections-input').connectGithubInput)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#app/platforms/validators/connections-input').connectGithubInput)>>
      response: ExtractResponse<Awaited<ReturnType<import('#app/platforms/controllers/connections-controller').default['github']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#app/platforms/controllers/connections-controller').default['github']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'connections.gitlab': {
    methods: ["POST"]
    pattern: '/api/connections/gitlab'
    types: {
      body: ExtractBody<InferInput<(typeof import('#app/platforms/validators/connections-input').connectGitlabInput)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#app/platforms/validators/connections-input').connectGitlabInput)>>
      response: ExtractResponse<Awaited<ReturnType<import('#app/platforms/controllers/connections-controller').default['gitlab']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#app/platforms/controllers/connections-controller').default['gitlab']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'connections.destroy': {
    methods: ["DELETE"]
    pattern: '/api/connections/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#app/platforms/controllers/connections-controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#app/platforms/controllers/connections-controller').default['destroy']>>>
    }
  }
  'connections.repositories': {
    methods: ["GET","HEAD"]
    pattern: '/api/connections/:id/repositories'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#app/platforms/controllers/connections-controller').default['repositories']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#app/platforms/controllers/connections-controller').default['repositories']>>>
    }
  }
  'source.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/projects/:id/source'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#app/sync/controllers/sources-controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#app/sync/controllers/sources-controller').default['show']>>>
    }
  }
  'source.update': {
    methods: ["PUT"]
    pattern: '/api/projects/:id/source'
    types: {
      body: ExtractBody<InferInput<(typeof import('#app/sync/validators/sources-input').linkRepositoryInput)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#app/sync/validators/sources-input').linkRepositoryInput)>>
      response: ExtractResponse<Awaited<ReturnType<import('#app/sync/controllers/sources-controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#app/sync/controllers/sources-controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'source.destroy': {
    methods: ["DELETE"]
    pattern: '/api/projects/:id/source'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#app/sync/controllers/sources-controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#app/sync/controllers/sources-controller').default['destroy']>>>
    }
  }
  'source.sync': {
    methods: ["POST"]
    pattern: '/api/projects/:id/source/sync'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#app/sync/controllers/sources-controller').default['sync']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#app/sync/controllers/sources-controller').default['sync']>>>
    }
  }
  'board': {
    methods: ["GET","HEAD"]
    pattern: '/api/projects/:id/board'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#app/tasks/controllers/tasks-controller').default['board']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#app/tasks/controllers/tasks-controller').default['board']>>>
    }
  }
  'labels': {
    methods: ["GET","HEAD"]
    pattern: '/api/projects/:id/labels'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#app/tasks/controllers/tasks-controller').default['labels']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#app/tasks/controllers/tasks-controller').default['labels']>>>
    }
  }
  'search': {
    methods: ["GET","HEAD"]
    pattern: '/api/tasks'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#app/tasks/validators/tasks-input').searchTasksInput)>>
      response: ExtractResponse<Awaited<ReturnType<import('#app/tasks/controllers/tasks-controller').default['search']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#app/tasks/controllers/tasks-controller').default['search']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'tasks.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/projects/:id/tasks'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#app/tasks/validators/tasks-input').listTasksInput)>>
      response: ExtractResponse<Awaited<ReturnType<import('#app/tasks/controllers/tasks-controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#app/tasks/controllers/tasks-controller').default['index']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'tasks.store': {
    methods: ["POST"]
    pattern: '/api/projects/:id/tasks'
    types: {
      body: ExtractBody<InferInput<(typeof import('#app/tasks/validators/tasks-input').createTaskInput)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#app/tasks/validators/tasks-input').createTaskInput)>>
      response: ExtractResponse<Awaited<ReturnType<import('#app/tasks/controllers/tasks-controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#app/tasks/controllers/tasks-controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'tasks.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/projects/:id/tasks/:number'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; number: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#app/tasks/controllers/tasks-controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#app/tasks/controllers/tasks-controller').default['show']>>>
    }
  }
  'tasks.update': {
    methods: ["PATCH"]
    pattern: '/api/projects/:id/tasks/:number'
    types: {
      body: ExtractBody<InferInput<(typeof import('#app/tasks/validators/tasks-input').updateTaskInput)>>
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; number: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#app/tasks/validators/tasks-input').updateTaskInput)>>
      response: ExtractResponse<Awaited<ReturnType<import('#app/tasks/controllers/tasks-controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#app/tasks/controllers/tasks-controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'tasks.destroy': {
    methods: ["DELETE"]
    pattern: '/api/projects/:id/tasks/:number'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; number: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#app/tasks/controllers/tasks-controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#app/tasks/controllers/tasks-controller').default['destroy']>>>
    }
  }
  'tasks.move': {
    methods: ["POST"]
    pattern: '/api/projects/:id/tasks/:number/move'
    types: {
      body: ExtractBody<InferInput<(typeof import('#app/tasks/validators/tasks-input').moveTaskInput)>>
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; number: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#app/tasks/validators/tasks-input').moveTaskInput)>>
      response: ExtractResponse<Awaited<ReturnType<import('#app/tasks/controllers/tasks-controller').default['move']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#app/tasks/controllers/tasks-controller').default['move']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'tasks.criteria': {
    methods: ["PUT"]
    pattern: '/api/projects/:id/tasks/:number/criteria'
    types: {
      body: ExtractBody<InferInput<(typeof import('#app/tasks/validators/tasks-input').taskCriteriaInput)>>
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; number: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#app/tasks/validators/tasks-input').taskCriteriaInput)>>
      response: ExtractResponse<Awaited<ReturnType<import('#app/tasks/controllers/tasks-controller').default['criteria']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#app/tasks/controllers/tasks-controller').default['criteria']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'tasks.dependencies': {
    methods: ["PUT"]
    pattern: '/api/projects/:id/tasks/:number/dependencies'
    types: {
      body: ExtractBody<InferInput<(typeof import('#app/tasks/validators/tasks-input').taskDependenciesInput)>>
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; number: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#app/tasks/validators/tasks-input').taskDependenciesInput)>>
      response: ExtractResponse<Awaited<ReturnType<import('#app/tasks/controllers/tasks-controller').default['dependencies']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#app/tasks/controllers/tasks-controller').default['dependencies']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'tasks.publish': {
    methods: ["POST"]
    pattern: '/api/projects/:id/tasks/:number/issue'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; number: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#app/sync/controllers/sources-controller').default['publish']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#app/sync/controllers/sources-controller').default['publish']>>>
    }
  }
  'comments.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/projects/:id/tasks/:number/comments'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; number: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#app/comments/validators/comments-input').listCommentsInput)>>
      response: ExtractResponse<Awaited<ReturnType<import('#app/comments/controllers/comments-controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#app/comments/controllers/comments-controller').default['index']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'comments.store': {
    methods: ["POST"]
    pattern: '/api/projects/:id/tasks/:number/comments'
    types: {
      body: ExtractBody<InferInput<(typeof import('#app/comments/validators/comments-input').commentInput)>>
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; number: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#app/comments/validators/comments-input').commentInput)>>
      response: ExtractResponse<Awaited<ReturnType<import('#app/comments/controllers/comments-controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#app/comments/controllers/comments-controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'comments.update': {
    methods: ["PATCH"]
    pattern: '/api/projects/:id/tasks/:number/comments/:commentId'
    types: {
      body: ExtractBody<InferInput<(typeof import('#app/comments/validators/comments-input').commentInput)>>
      paramsTuple: [ParamValue, ParamValue, ParamValue]
      params: { id: ParamValue; number: ParamValue; commentId: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#app/comments/validators/comments-input').commentInput)>>
      response: ExtractResponse<Awaited<ReturnType<import('#app/comments/controllers/comments-controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#app/comments/controllers/comments-controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'comments.destroy': {
    methods: ["DELETE"]
    pattern: '/api/projects/:id/tasks/:number/comments/:commentId'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue, ParamValue]
      params: { id: ParamValue; number: ParamValue; commentId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#app/comments/controllers/comments-controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#app/comments/controllers/comments-controller').default['destroy']>>>
    }
  }
  'events': {
    methods: ["GET","HEAD"]
    pattern: '/api/projects/:id/tasks/:number/events'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; number: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#app/history/validators/events-input').listEventsInput)>>
      response: ExtractResponse<Awaited<ReturnType<import('#app/history/controllers/events-controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#app/history/controllers/events-controller').default['index']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
}
