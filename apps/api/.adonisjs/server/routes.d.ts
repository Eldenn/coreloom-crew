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
  }
  GET: {
    'coreloom_auth.login': { paramsTuple?: []; params?: {} }
    'coreloom_auth.callback': { paramsTuple?: []; params?: {} }
    'health': { paramsTuple?: []; params?: {} }
    'session.show': { paramsTuple?: []; params?: {} }
  }
  HEAD: {
    'coreloom_auth.login': { paramsTuple?: []; params?: {} }
    'coreloom_auth.callback': { paramsTuple?: []; params?: {} }
    'health': { paramsTuple?: []; params?: {} }
    'session.show': { paramsTuple?: []; params?: {} }
  }
  POST: {
    'coreloom_auth.logout': { paramsTuple?: []; params?: {} }
    'coreloom_auth.backchannel_logout': { paramsTuple?: []; params?: {} }
  }
  OPTIONS: {
  }
  PUT: {
  }
  PATCH: {
  }
  DELETE: {
  }
}
declare module '@adonisjs/core/types/http' {
  export interface RoutesList extends ScannedRoutes {}
}