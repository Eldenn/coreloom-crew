import { createFileRoute } from '@tanstack/react-router'
import { ListTodoIcon } from 'lucide-react'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { useAppI18n } from '@/lib/app-i18n'

export const Route = createFileRoute('/_authed/projects/$id/')({ component: Tasks })

function Tasks() {
  const { project: t } = useAppI18n().messages
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <ListTodoIcon aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle>
          <h2>{t.tasksTitle}</h2>
        </EmptyTitle>
        <EmptyDescription>{t.tasksDescription}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}
