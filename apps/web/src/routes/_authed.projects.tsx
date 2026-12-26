import { createFileRoute } from '@tanstack/react-router'
import { FolderIcon } from 'lucide-react'
import { PageHeader } from '@/components/app-shell'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { useAppI18n } from '@/lib/app-i18n'

export const Route = createFileRoute('/_authed/projects')({
  staticData: { crumb: (t) => t.projects.title },
  component: Projects,
})

function Projects() {
  const { projects: t } = useAppI18n().messages
  return (
    <>
      <PageHeader title={t.title} />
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
      </Empty>
    </>
  )
}
