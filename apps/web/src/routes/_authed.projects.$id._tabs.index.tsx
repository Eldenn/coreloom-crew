import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { ListTodoIcon, PlusIcon } from 'lucide-react'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { projectQuery, tasksQuery } from '@/lib/api'
import { useAppI18n } from '@/lib/app-i18n'
import { SourceStatus } from '@/sync/source-status'
import { useSource } from '@/sync/use-source'
import { NewTaskDialog } from '@/tasks/new-task-dialog'
import { TaskList } from '@/tasks/task-list'

export const Route = createFileRoute('/_authed/projects/$id/_tabs/')({
  validateSearch: z.object({ new: z.literal(true).optional().catch(undefined) }),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(tasksQuery(params.id)),
  component: Tasks,
})

function Tasks() {
  const { tasks: t } = useAppI18n().messages
  const { id } = Route.useParams()
  const { new: creating = false } = Route.useSearch()
  const navigate = Route.useNavigate()
  const { data: project } = useSuspenseQuery(projectQuery(id))
  const source = useSource(id)
  const { data: tasks } = useSuspenseQuery(tasksQuery(id))
  const create = (
    <Button asChild>
      <Link to="/projects/$id" params={{ id }} search={{ new: true }}>
        <PlusIcon aria-hidden="true" />
        {t.create}
      </Link>
    </Button>
  )
  const closed = tasks.filter(({ state }) => state === 'done' || state === 'canceled')
  const open = tasks.filter((task) => !closed.includes(task))
  return (
    <>
      {source && <SourceStatus projectId={id} source={source} />}
      {tasks.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ListTodoIcon aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>
              <h2>{t.emptyTitle}</h2>
            </EmptyTitle>
            <EmptyDescription>{t.emptyDescription}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>{create}</EmptyContent>
        </Empty>
      ) : (
        <>
          <div className="flex justify-end">{create}</div>
          <TaskList title={t.open} project={project} tasks={open} />
          <TaskList title={t.closed} project={project} tasks={closed} />
        </>
      )}
      <NewTaskDialog
        projectId={id}
        open={creating}
        onClose={() => void navigate({ search: {}, replace: true })}
      />
    </>
  )
}
