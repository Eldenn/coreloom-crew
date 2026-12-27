import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Maximize2Icon } from 'lucide-react'
import { FormError } from '@/components/form-error'
import { Loading } from '@/components/loading'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { type Project, refusalOf, taskQuery } from '@/lib/api'
import { useAppI18n } from '@/lib/app-i18n'
import { whyNot } from '@/lib/refusals'
import { TaskView } from './task-view'

/** A task beside the board, that stays where it is. */
export function TaskSheet({
  project,
  number,
  onClose,
}: {
  project: Project
  number: number | undefined
  onClose: () => void
}) {
  return (
    <Sheet open={number !== undefined} onOpenChange={(open) => open || onClose()}>
      <SheetContent className="w-full overflow-y-auto p-6 sm:max-w-xl" aria-describedby={undefined}>
        {number !== undefined && <Content project={project} number={number} onClose={onClose} />}
      </SheetContent>
    </Sheet>
  )
}

function Content({
  project,
  number,
  onClose,
}: {
  project: Project
  number: number
  onClose: () => void
}) {
  const { messages } = useAppI18n()
  const { tasks: t } = messages
  const id = String(project.id)
  const name = `${project.prefix}-${number}`
  const { data: task, error } = useQuery(taskQuery(id, String(number)))
  if (!task) {
    return (
      <SheetHeader className="p-0">
        <SheetTitle>{name}</SheetTitle>
        {error ? (
          <FormError
            message={refusalOf(error) === 'not_found' ? t.missingTitle : whyNot(error, messages)}
          />
        ) : (
          <Loading />
        )}
      </SheetHeader>
    )
  }
  return (
    <TaskView
      projectId={id}
      task={task}
      name={name}
      header={(title, actions) => (
        <SheetHeader className="gap-4 p-0">
          <SheetTitle className="pr-8 text-[22px]">{title}</SheetTitle>
          <div className="flex flex-wrap gap-2">
            {actions}
            <Button asChild variant="ghost">
              <Link to="/projects/$id/tasks/$number" params={{ id, number: String(number) }}>
                <Maximize2Icon aria-hidden="true" />
                {t.openPage}
              </Link>
            </Button>
          </div>
        </SheetHeader>
      )}
      onDeleted={onClose}
    />
  )
}
