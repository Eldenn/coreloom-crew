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
  }
  GET: {
    'coreloom_auth.login': { paramsTuple?: []; params?: {} }
    'coreloom_auth.callback': { paramsTuple?: []; params?: {} }
    'health': { paramsTuple?: []; params?: {} }
    'session.show': { paramsTuple?: []; params?: {} }
    'projects.index': { paramsTuple?: []; params?: {} }
    'projects.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
  HEAD: {
    'coreloom_auth.login': { paramsTuple?: []; params?: {} }
    'coreloom_auth.callback': { paramsTuple?: []; params?: {} }
    'health': { paramsTuple?: []; params?: {} }
    'session.show': { paramsTuple?: []; params?: {} }
    'projects.index': { paramsTuple?: []; params?: {} }
    'projects.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
  POST: {
    'coreloom_auth.logout': { paramsTuple?: []; params?: {} }
    'coreloom_auth.backchannel_logout': { paramsTuple?: []; params?: {} }
    'projects.store': { paramsTuple?: []; params?: {} }
  }
  PATCH: {
    'projects.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
  DELETE: {
    'projects.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
  OPTIONS: {
  }
  PUT: {
  }
}
declare module '@adonisjs/core/types/http' {
  export interface RoutesList extends ScannedRoutes {}
}