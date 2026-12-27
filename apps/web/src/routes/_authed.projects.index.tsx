import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { FolderIcon, PlusIcon } from 'lucide-react'
import { z } from 'zod'
import { PageHeader } from '@/components/app-shell'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { projectsQuery } from '@/lib/api'
import { useAppI18n } from '@/lib/app-i18n'
import { NewProjectDialog } from '@/projects/new-project-dialog'

export const Route = createFileRoute('/_authed/projects/')({
  validateSearch: z.object({ new: z.literal(true).optional().catch(undefined) }),
  loader: ({ context }) => context.queryClient.ensureQueryData(projectsQuery),
  component: Projects,
})

function Projects() {
  const { projects: t } = useAppI18n().messages
  const { data: projects } = useSuspenseQuery(projectsQuery)
  const { new: creating = false } = Route.useSearch()
  const navigate = Route.useNavigate()
  const create = (
    <Button asChild>
      <Link to="/projects" search={{ new: true }}>
        <PlusIcon aria-hidden="true" />
        {t.create}
      </Link>
    </Button>
  )
  return (
    <>
      <PageHeader title={t.title} actions={projects.length > 0 && create} />
      {projects.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FolderIcon aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>
              <h2>{t.emptyTitle}</h2>
            </EmptyTitle>
            <EmptyDescription>{t.emptyDescription}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>{create}</EmptyContent>
        </Empty>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {projects.map(({ id, name, prefix, description, open, blocked }) => (
            <li key={id}>
              <Card className="relative h-full focus-within:border-primary hover:border-primary">
                <CardHeader>
                  <CardTitle asChild>
                    <h2 className="wrap-anywhere">
                      <Link
                        to="/projects/$id"
                        params={{ id: String(id) }}
                        className="outline-none after:absolute after:inset-0"
                      >
                        {name}
                      </Link>
                    </h2>
                  </CardTitle>
                  <CardAction>
                    <Badge>{prefix}</Badge>
                  </CardAction>
                  {description && (
                    <CardDescription className="line-clamp-3 wrap-anywhere">
                      {description}
                    </CardDescription>
                  )}
                </CardHeader>
                <CardFooter className="mt-auto gap-3 text-[13px] text-muted-foreground">
                  <span>{t.openTasks(open)}</span>
                  {blocked > 0 && <Badge variant="destructive">{t.blockedTasks(blocked)}</Badge>}
                </CardFooter>
              </Card>
            </li>
          ))}
        </ul>
      )}
      <NewProjectDialog
        open={creating}
        onClose={() => void navigate({ search: {}, replace: true })}
      />
    </>
  )
}
