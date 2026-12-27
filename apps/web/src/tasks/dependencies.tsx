import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { PlusIcon, XIcon } from 'lucide-react'
import { type ReactNode, useDeferredValue, useId, useState } from 'react'
import { FormError } from '@/components/form-error'
import { Button } from '@/components/ui/button'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { listQuery, projectQuery, type Task } from '@/lib/api'
import { useAppI18n } from '@/lib/app-i18n'
import { StateBadge } from './state-badge'

type Neighbor = Task['requires'][number]

/** What to finish before a task, and what waits for it. */
export function Dependencies({
  projectId,
  task,
  error,
  onChange,
}: {
  projectId: string
  task: Task
  error: string | null
  onChange: (change: { added?: number; removed?: number }) => void
}) {
  const { tasks: t } = useAppI18n().messages
  const titleId = useId()
  const [picking, setPicking] = useState(false)
  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={titleId} className="m-0 font-display text-[17px] font-semibold">
          {t.dependencies}
        </h2>
        <Button type="button" variant="outline" size="sm" onClick={() => setPicking(true)}>
          <PlusIcon aria-hidden="true" />
          {t.addDependency}
        </Button>
      </div>
      {task.requires.length === 0 && task.requiredBy.length === 0 && (
        <p className="m-0 text-[14px] text-muted-foreground">{t.noDependency}</p>
      )}
      <Neighbors
        title={t.requires}
        projectId={projectId}
        tasks={task.requires}
        action={({ number, title }) => (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={t.removeDependency(title)}
            onClick={() => onChange({ removed: number })}
          >
            <XIcon aria-hidden="true" />
          </Button>
        )}
      />
      <Neighbors title={t.requiredBy} projectId={projectId} tasks={task.requiredBy} />
      <FormError message={error} />
      <Picker
        projectId={projectId}
        task={task}
        open={picking}
        onClose={() => setPicking(false)}
        onPick={(number) => onChange({ added: number })}
      />
    </section>
  )
}

function Neighbors({
  title,
  projectId,
  tasks,
  action,
}: {
  title: string
  projectId: string
  tasks: Neighbor[]
  action?: (task: Neighbor) => ReactNode
}) {
  const id = useId()
  const { data: project } = useQuery(projectQuery(projectId))
  if (tasks.length === 0) return null
  return (
    <div className="flex flex-col gap-1">
      <h3 id={id} className="m-0 text-[13px] font-medium text-muted-foreground">
        {title}
      </h3>
      <ul aria-labelledby={id} className="flex flex-col">
        {tasks.map((task) => (
          <li
            key={task.number}
            className="flex items-center gap-3 border-b border-border-subtle py-2"
          >
            <Link
              to="/projects/$id/tasks/$number"
              params={{ id: projectId, number: String(task.number) }}
              className="min-w-0 flex-1 text-[14px] wrap-anywhere text-foreground hover:underline"
            >
              <span className="mr-1 font-mono text-[13px] text-muted-foreground">
                {project?.prefix}-{task.number}
              </span>{' '}
              {task.title}
            </Link>
            <StateBadge state={task.state} />
            {action?.(task)}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Finds another task of the project, by its text or its number. */
function Picker({
  projectId,
  task,
  open,
  onClose,
  onPick,
}: {
  projectId: string
  task: Task
  open: boolean
  onClose: () => void
  onPick: (number: number) => void
}) {
  const { tasks: t } = useAppI18n().messages
  const [text, setText] = useState('')
  const search = useDeferredValue(text.trim()) || undefined
  const { data: project } = useQuery(projectQuery(projectId))
  const { data, isPlaceholderData } = useQuery({
    ...listQuery(projectId, { search }),
    placeholderData: keepPreviousData,
    enabled: open,
  })
  const known = [task.number, ...task.requires.map(({ number }) => number)]
  const choices = (data?.tasks ?? []).filter(({ number }) => !known.includes(number))
  const close = () => {
    setText('')
    onClose()
  }
  return (
    <Dialog open={open} onOpenChange={(next) => next || close()}>
      <DialogContent className="overflow-hidden p-0">
        <DialogHeader className="sr-only">
          <DialogTitle>{t.addDependency}</DialogTitle>
          <DialogDescription>{t.pickDependency}</DialogDescription>
        </DialogHeader>
        {/* The API has done the search. */}
        <Command shouldFilter={false}>
          <CommandInput placeholder={t.search} value={text} onValueChange={setText} />
          <CommandList aria-busy={isPlaceholderData}>
            {data && <CommandEmpty>{t.found(0)}</CommandEmpty>}
            <CommandGroup>
              {choices.map(({ number, title }) => (
                <CommandItem
                  key={number}
                  value={String(number)}
                  onSelect={() => {
                    onPick(number)
                    close()
                  }}
                >
                  <span className="font-mono text-[13px] text-muted-foreground">
                    {project?.prefix}-{number}
                  </span>
                  <span className="min-w-0 truncate">{title}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  )
}
