import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link, notFound, Outlet } from '@tanstack/react-router'
import { FolderXIcon } from 'lucide-react'
import { PageHeader } from '@/components/app-shell'
import { MessagePage } from '@/components/message-page'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { projectQuery, refusalOf } from '@/lib/api'
import { useAppI18n } from '@/lib/app-i18n'

export const Route = createFileRoute('/_authed/projects/$id')({
  loader: async ({ context, params }) => {
    try {
      const { name } = await context.queryClient.ensureQueryData(projectQuery(params.id))
      return { crumb: name }
    } catch (error) {
      throw refusalOf(error) === 'not_found' ? notFound() : error
    }
  },
  component: Project,
  notFoundComponent: MissingProject,
})

const TAB =
  'border-b-2 border-transparent py-2.5 text-[14px] text-muted-foreground hover:text-foreground aria-[current=page]:border-primary aria-[current=page]:text-foreground'

function Project() {
  const { project: t } = useAppI18n().messages
  const { id } = Route.useParams()
  const { data: project } = useSuspenseQuery(projectQuery(id))
  return (
    <>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-3 wrap-anywhere">
            {project.name} <Badge>{project.prefix}</Badge>
          </span>
        }
        description={project.description}
      />
      <nav aria-label={t.sections} className="flex gap-5 border-b border-border">
        <Link to="/projects/$id" params={{ id }} activeOptions={{ exact: true }} className={TAB}>
          {t.tasks}
        </Link>
        <Link to="/projects/$id/settings" params={{ id }} className={TAB}>
          {t.settings}
        </Link>
      </nav>
      <Outlet />
    </>
  )
}

function MissingProject() {
  const { projects: t } = useAppI18n().messages
  return (
    <MessagePage icon={FolderXIcon} title={t.missingTitle} description={t.missingDescription}>
      <Button asChild variant="outline">
        <Link to="/projects">{t.backToList}</Link>
      </Button>
    </MessagePage>
  )
}
