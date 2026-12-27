import { createFileRoute, Link, notFound } from '@tanstack/react-router'
import { FolderXIcon } from 'lucide-react'
import { MessagePage } from '@/components/message-page'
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
  notFoundComponent: MissingProject,
})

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
