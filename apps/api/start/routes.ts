import app from '@adonisjs/core/services/app'
import router from '@adonisjs/core/services/router'
import { registerAuthRoutes } from '@coreloom-auth/adonis'
import { middleware } from '#start/kernel'

const HealthController = () => import('#app/health/controllers/health-controller')
const ProjectsController = () => import('#app/projects/controllers/projects-controller')
const SessionController = () => import('#app/users/controllers/session-controller')
const TasksController = () => import('#app/tasks/controllers/tasks-controller')

// What fits in an integer of PostgreSQL.
const INTEGER = { match: /^[1-9]\d{0,8}$/, cast: Number }

registerAuthRoutes(router).use([middleware.session(), middleware.auth()])

router.get('/api/health', [HealthController]).as('health')
router
  .group(() => {
    router.get('/session', [SessionController, 'show']).as('session.show')
    router
      .group(() => {
        router.get('/projects', [ProjectsController, 'index']).as('projects.index')
        router.post('/projects', [ProjectsController, 'store']).as('projects.store')
        router.get('/projects/:id', [ProjectsController, 'show']).as('projects.show')
        router.patch('/projects/:id', [ProjectsController, 'update']).as('projects.update')
        router.delete('/projects/:id', [ProjectsController, 'destroy']).as('projects.destroy')

        router
          .group(() => {
            router.get('/', [TasksController, 'index']).as('index')
            router.post('/', [TasksController, 'store']).as('store')
            router.get('/:number', [TasksController, 'show']).as('show')
            router.patch('/:number', [TasksController, 'update']).as('update')
            router.delete('/:number', [TasksController, 'destroy']).as('destroy')
            router.post('/:number/move', [TasksController, 'move']).as('move')
            router.put('/:number/criteria', [TasksController, 'criteria']).as('criteria')
          })
          .prefix('/projects/:id/tasks')
          .as('tasks')
      })
      .where('id', INTEGER)
      .where('number', INTEGER)
      .use(middleware.signedIn())
  })
  .prefix('/api')
  .use([middleware.session(), middleware.auth()])
router.any('/api/*', ({ response }) => response.notFound({ message: 'Not found' }))
router.any('/auth/*', ({ response }) => response.notFound({ message: 'Not found' }))

// Every other address is a screen of the web app, which has its own router. In development, Vite
// serves them.
router.get('*', ({ response }) => {
  response.header('Cache-Control', 'no-cache')
  response.download(app.publicPath('index.html'))
})
