import '@adonisjs/core/types/http'

type ParamValue = string | number | bigint | boolean

export type ScannedRoutes = {
  ALL: {
    'coreloom_auth.login': { paramsTuple?: []; params?: {} }
    'coreloom_auth.callback': { paramsTuple?: []; params?: {} }
    'coreloom_auth.logout': { paramsTuple?: []; params?: {} }
    'coreloom_auth.backchannel_logout': { paramsTuple?: []; params?: {} }
    'health': { paramsTuple?: []; params?: {} }
    'session.show': { paramsTuple?: []; params?: {} }
    'projects.index': { paramsTuple?: []; params?: {} }
    'projects.store': { paramsTuple?: []; params?: {} }
    'projects.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'projects.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'projects.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'connections.index': { paramsTuple?: []; params?: {} }
    'connections.github': { paramsTuple?: []; params?: {} }
    'connections.gitlab': { paramsTuple?: []; params?: {} }
    'connections.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'connections.repositories': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'source.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'source.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'source.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'source.sync': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'board': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'labels': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'search': { paramsTuple?: []; params?: {} }
    'tasks.index': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'tasks.store': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'tasks.show': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'number': ParamValue} }
    'tasks.update': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'number': ParamValue} }
    'tasks.destroy': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'number': ParamValue} }
    'tasks.move': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'number': ParamValue} }
    'tasks.criteria': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'number': ParamValue} }
    'tasks.dependencies': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'number': ParamValue} }
    'tasks.publish': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'number': ParamValue} }
    'comments.index': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'number': ParamValue} }
    'comments.store': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'number': ParamValue} }
    'comments.update': { paramsTuple: [ParamValue,ParamValue,ParamValue]; params: {'id': ParamValue,'number': ParamValue,'commentId': ParamValue} }
    'comments.destroy': { paramsTuple: [ParamValue,ParamValue,ParamValue]; params: {'id': ParamValue,'number': ParamValue,'commentId': ParamValue} }
    'events': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'number': ParamValue} }
  }
  GET: {
    'coreloom_auth.login': { paramsTuple?: []; params?: {} }
    'coreloom_auth.callback': { paramsTuple?: []; params?: {} }
    'health': { paramsTuple?: []; params?: {} }
    'session.show': { paramsTuple?: []; params?: {} }
    'projects.index': { paramsTuple?: []; params?: {} }
    'projects.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'connections.index': { paramsTuple?: []; params?: {} }
    'connections.repositories': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'source.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'board': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'labels': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'search': { paramsTuple?: []; params?: {} }
    'tasks.index': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'tasks.show': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'number': ParamValue} }
    'comments.index': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'number': ParamValue} }
    'events': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'number': ParamValue} }
  }
  HEAD: {
    'coreloom_auth.login': { paramsTuple?: []; params?: {} }
    'coreloom_auth.callback': { paramsTuple?: []; params?: {} }
    'health': { paramsTuple?: []; params?: {} }
    'session.show': { paramsTuple?: []; params?: {} }
    'projects.index': { paramsTuple?: []; params?: {} }
    'projects.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'connections.index': { paramsTuple?: []; params?: {} }
    'connections.repositories': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'source.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'board': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'labels': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'search': { paramsTuple?: []; params?: {} }
    'tasks.index': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'tasks.show': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'number': ParamValue} }
    'comments.index': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'number': ParamValue} }
    'events': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'number': ParamValue} }
  }
  POST: {
    'coreloom_auth.logout': { paramsTuple?: []; params?: {} }
    'coreloom_auth.backchannel_logout': { paramsTuple?: []; params?: {} }
    'projects.store': { paramsTuple?: []; params?: {} }
    'connections.github': { paramsTuple?: []; params?: {} }
    'connections.gitlab': { paramsTuple?: []; params?: {} }
    'source.sync': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'tasks.store': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'tasks.move': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'number': ParamValue} }
    'tasks.publish': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'number': ParamValue} }
    'comments.store': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'number': ParamValue} }
  }
  PATCH: {
    'projects.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'tasks.update': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'number': ParamValue} }
    'comments.update': { paramsTuple: [ParamValue,ParamValue,ParamValue]; params: {'id': ParamValue,'number': ParamValue,'commentId': ParamValue} }
  }
  DELETE: {
    'projects.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'connections.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'source.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'tasks.destroy': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'number': ParamValue} }
    'comments.destroy': { paramsTuple: [ParamValue,ParamValue,ParamValue]; params: {'id': ParamValue,'number': ParamValue,'commentId': ParamValue} }
  }
  PUT: {
    'source.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'tasks.criteria': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'number': ParamValue} }
    'tasks.dependencies': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'number': ParamValue} }
  }
  OPTIONS: {
  }
}
declare module '@adonisjs/core/types/http' {
  export interface RoutesList extends ScannedRoutes {}
}