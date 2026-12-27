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
}
