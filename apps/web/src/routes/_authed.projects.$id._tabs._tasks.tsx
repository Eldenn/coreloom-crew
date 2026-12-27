import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link, Outlet } from '@tanstack/react-router'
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
import { boardQuery } from '@/lib/api'
import { useAppI18n } from '@/lib/app-i18n'
import { SourceStatus } from '@/sync/source-status'
import { useSource } from '@/sync/use-source'
import { NewTaskDialog } from '@/tasks/new-task-dialog'

/** What the board and the list share. */
export const Route = createFileRoute('/_authed/projects/$id/_tabs/_tasks')({
  validateSearch: z.object({ new: z.literal(true).optional().catch(undefined) }),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(boardQuery(params.id)),
  component: Tasks,
})

function Tasks() {
  const { tasks: t } = useAppI18n().messages
  const { id } = Route.useParams()
  const { new: creating = false } = Route.useSearch()
  const navigate = Route.useNavigate()
  const source = useSource(id)
  const { data: board } = useSuspenseQuery(boardQuery(id))
  const create = (
    <Button asChild>
      <Link from={Route.fullPath} to="." search={(previous) => ({ ...previous, new: true })}>
        <PlusIcon aria-hidden="true" />
        {t.create}
      </Link>
    </Button>
  )
  return (
    <>
      {source && <SourceStatus projectId={id} source={source} />}
      {board.total === 0 ? (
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
          <Outlet />
        </>
      )}
      <NewTaskDialog
        projectId={id}
        open={creating}
        onClose={() =>
          void navigate({
            to: '.',
            search: (previous) => ({ ...previous, new: undefined }),
            replace: true,
          })
        }
      />
    </>
  )
}
