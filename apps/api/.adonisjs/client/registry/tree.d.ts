/* eslint-disable prettier/prettier */
import type { routes } from './index.ts'

export interface ApiDefinition {
  coreloomAuth: {
    login: typeof routes['coreloom_auth.login']
    callback: typeof routes['coreloom_auth.callback']
    logout: typeof routes['coreloom_auth.logout']
    backchannelLogout: typeof routes['coreloom_auth.backchannel_logout']
  }
  health: typeof routes['health']
  session: {
    show: typeof routes['session.show']
  }
  projects: {
    index: typeof routes['projects.index']
    store: typeof routes['projects.store']
    show: typeof routes['projects.show']
    update: typeof routes['projects.update']
    destroy: typeof routes['projects.destroy']
  }
  connections: {
    index: typeof routes['connections.index']
    github: typeof routes['connections.github']
    gitlab: typeof routes['connections.gitlab']
    destroy: typeof routes['connections.destroy']
    repositories: typeof routes['connections.repositories']
  }
  source: {
    show: typeof routes['source.show']
    update: typeof routes['source.update']
    destroy: typeof routes['source.destroy']
    sync: typeof routes['source.sync']
  }
  board: typeof routes['board']
  labels: typeof routes['labels']
  search: typeof routes['search']
  tasks: {
    index: typeof routes['tasks.index']
    store: typeof routes['tasks.store']
    show: typeof routes['tasks.show']
    update: typeof routes['tasks.update']
    destroy: typeof routes['tasks.destroy']
    move: typeof routes['tasks.move']
    criteria: typeof routes['tasks.criteria']
    dependencies: typeof routes['tasks.dependencies']
    publish: typeof routes['tasks.publish']
  }
  comments: {
    index: typeof routes['comments.index']
    store: typeof routes['comments.store']
    update: typeof routes['comments.update']
    destroy: typeof routes['comments.destroy']
  }
  events: typeof routes['events']
}
