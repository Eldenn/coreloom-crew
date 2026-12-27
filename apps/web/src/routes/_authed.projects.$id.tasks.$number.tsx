import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link, notFound } from '@tanstack/react-router'
import { FileXIcon } from 'lucide-react'
import { PageHeader } from '@/components/app-shell'
import { MessagePage } from '@/components/message-page'
import { Button } from '@/components/ui/button'
import { projectQuery, refusalOf, taskQuery } from '@/lib/api'
import { useAppI18n } from '@/lib/app-i18n'
import { TaskView } from '@/tasks/task-view'

export const Route = createFileRoute('/_authed/projects/$id/tasks/$number')({
  loader: async ({ context: { queryClient }, params: { id, number } }) => {
    try {
      const [project] = await Promise.all([
        queryClient.ensureQueryData(projectQuery(id)),
        queryClient.ensureQueryData(taskQuery(id, number)),
      ])
      return { crumb: `${project.prefix}-${number}` }
    } catch (error) {
      throw refusalOf(error) === 'not_found' ? notFound() : error
    }
  },
  component: TaskPage,
  notFoundComponent: MissingTask,
})

function TaskPage() {
  const { id, number } = Route.useParams()
  const { crumb } = Route.useLoaderData()
  const navigate = Route.useNavigate()
  const { data: task } = useSuspenseQuery(taskQuery(id, number))
  return (
    <TaskView
      projectId={id}
      task={task}
      name={crumb}
      header={(title, actions) => <PageHeader title={title} actions={actions} />}
      onDeleted={() => navigate({ to: '/projects/$id', params: { id } })}
    />
  )
}

function MissingTask() {
  const { tasks: t } = useAppI18n().messages
  const { id } = Route.useParams()
  return (
    <MessagePage icon={FileXIcon} title={t.missingTitle} description={t.missingDescription}>
      <Button asChild variant="outline">
        <Link to="/projects/$id" params={{ id }}>
          {t.backToList}
        </Link>
      </Button>
    </MessagePage>
  )
}
