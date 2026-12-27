import { Link } from '@tanstack/react-router'
import { ListChecksIcon } from 'lucide-react'
import { useId } from 'react'
import { Badge, BadgeDot } from '@/components/ui/badge'
import type { Project, TaskSummary } from '@/lib/api'
import { useAppI18n } from '@/lib/app-i18n'
import type { TaskState } from './states'

const VARIANTS = {
  draft: 'secondary',
  ready: 'default',
  in_progress: 'warning',
  in_review: 'warning',
  done: 'success',
  canceled: 'secondary',
} as const satisfies Record<TaskState, string>

export function TaskList({
  project,
  tasks,
  total,
}: {
  project: Project
  tasks: TaskSummary[]
  /** With the ones of the other pages. */
  total: number
}) {
  const { tasks: t } = useAppI18n().messages
  const titleId = useId()
  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-3">
      <h2 id={titleId} className="m-0 text-[13px] text-muted-foreground">
        {t.found(total)}
      </h2>
      {tasks.length > 0 && (
        <ul className="overflow-hidden rounded-lg border border-border bg-card">
          {tasks.map(({ number, title: name, state, priority, labels, criteria }) => (
            <li
              key={number}
              className="relative flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border-subtle px-4 py-3 last:border-b-0 focus-within:bg-accent hover:bg-accent"
            >
              <Link
                to="/projects/$id/tasks/$number"
                params={{ id: String(project.id), number: String(number) }}
                className="min-w-0 flex-1 basis-60 text-[14px] font-medium wrap-anywhere text-foreground outline-none after:absolute after:inset-0"
              >
                <span className="mr-1 font-mono text-[13px] font-normal text-muted-foreground">
                  {project.prefix}-{number}
                </span>{' '}
                {name}
              </Link>
              <span className="flex flex-wrap items-center gap-2">
                {labels.map((label) => (
                  <Badge key={label} variant="outline" className="max-w-48">
                    <span className="truncate">{label}</span>
                  </Badge>
                ))}
                {criteria.total > 0 && (
                  <span className="flex items-center gap-1.5 font-mono text-[12px] text-muted-foreground">
                    <ListChecksIcon aria-hidden="true" className="size-3.5" />
                    <span className="sr-only">{t.criteria}</span>
                    {criteria.checked}/{criteria.total}
                  </span>
                )}
                {priority !== 'normal' && (
                  <Badge variant={priority === 'urgent' ? 'destructive' : 'outline'}>
                    {t.priorities[priority]}
                  </Badge>
                )}
                <Badge variant={VARIANTS[state]}>
                  <BadgeDot />
                  {t.states[state]}
                </Badge>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
