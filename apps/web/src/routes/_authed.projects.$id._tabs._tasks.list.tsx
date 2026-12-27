import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { projectQuery, tasksQuery } from '@/lib/api'
import { useAppI18n } from '@/lib/app-i18n'
import { TaskList } from '@/tasks/task-list'

export const Route = createFileRoute('/_authed/projects/$id/_tabs/_tasks/list')({
  staticData: { crumb: (t) => t.project.list },
  component: List,
})

function List() {
  const { tasks: t } = useAppI18n().messages
  const { id } = Route.useParams()
  const { data: project } = useSuspenseQuery(projectQuery(id))
  const { data: tasks } = useSuspenseQuery(tasksQuery(id))
  const closed = tasks.filter(({ state }) => state === 'done' || state === 'canceled')
  const open = tasks.filter((task) => !closed.includes(task))
  return (
    <>
      <TaskList title={t.open} project={project} tasks={open} />
      <TaskList title={t.closed} project={project} tasks={closed} />
    </>
  )
}
