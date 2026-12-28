import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ExternalLinkIcon, PencilIcon, Trash2Icon } from 'lucide-react'
import { type ReactNode, useId, useState } from 'react'
import { FormError } from '@/components/form-error'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Field, FieldLabel } from '@/components/ui/field'
import { Markdown } from '@/components/ui/markdown'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import {
  boardQuery,
  deleteTask,
  moveTask,
  publishTask,
  requireTasks,
  setCriteria,
  type Task,
  taskQuery,
  tasksKey,
  updateTask,
} from '@/lib/api'
import { useAppI18n } from '@/lib/app-i18n'
import { PLATFORM_NAMES } from '@/platforms/platforms'
import { useSource } from '@/sync/use-source'
import { Comments } from './comments'
import { Criteria } from './criteria'
import { Dependencies } from './dependencies'
import { EditTaskDialog } from './edit-task-dialog'
import { History } from './history'
import { Labels } from './labels'
import { Links } from './links'
import { isPriority, isState, PRIORITIES, STATES } from './states'
import { useTaskChange } from './use-task-change'

/** A task and everything people can do with it, on its own page or beside the board. */
export function TaskView({
  projectId,
  task,
  name,
  header,
  onDeleted,
}: {
  projectId: string
  task: Task
  /** Such as CREW-12. */
  name: string
  header: (title: ReactNode, actions: ReactNode) => ReactNode
  onDeleted: () => Promise<void> | void
}) {
  const { tasks: t } = useAppI18n().messages
  const source = useSource(projectId)
  const [editing, setEditing] = useState(false)
  const descriptionId = useId()
  const { change, isPending, errorOf } = useTaskChange(projectId, task)
  return (
    <div className="@container flex flex-col gap-6">
      {header(
        <span className="wrap-anywhere">
          <span className="font-mono text-[0.72em] text-muted-foreground">{name}</span> {task.title}
        </span>,
        <>
          <Button type="button" variant="outline" onClick={() => setEditing(true)}>
            <PencilIcon aria-hidden="true" />
            {t.edit}
          </Button>
          <DeleteTask projectId={projectId} task={task} name={name} onDeleted={onDeleted} />
        </>,
      )}
      <div className="grid items-start gap-6 @3xl:grid-cols-[minmax(0,1fr)_16rem]">
        <aside aria-label={t.details} className="flex flex-col gap-4 @3xl:order-last">
          <div className="grid grid-cols-2 gap-4 @3xl:grid-cols-1">
            <Choice
              label={t.state}
              value={task.state}
              options={STATES.map((state) => [state, t.states[state]])}
              onChange={(state) =>
                isState(state) && change('details', (latest) => moveTask(projectId, latest, state))
              }
            />
            <Choice
              label={t.priority}
              value={task.priority}
              options={PRIORITIES.map((priority) => [priority, t.priorities[priority]])}
              onChange={(priority) =>
                isPriority(priority) &&
                change('details', (latest) => updateTask(projectId, latest, { priority }))
              }
            />
          </div>
          {task.blocked && (
            <p className="m-0 flex flex-wrap items-center gap-2 text-[13px] text-muted-foreground">
              <Badge variant="destructive">{t.blocked}</Badge>
              {t.blockedHint}
            </p>
          )}
          <Labels
            projectId={projectId}
            labels={task.labels}
            onChange={({ added, removed }) =>
              change('details', (latest) =>
                updateTask(projectId, latest, {
                  labels: [...latest.labels, ...added].filter((one) => !removed.includes(one)),
                }),
              )
            }
          />
          {task.issue ? (
            <a
              href={task.issue.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-[14px] text-primary-text underline"
            >
              <span className="sr-only">{t.issue}</span>
              {PLATFORM_NAMES[task.issue.platform]} #{task.issue.number}
              <ExternalLinkIcon aria-hidden="true" className="size-3.5" />
            </a>
          ) : (
            source && (
              <Button
                type="button"
                variant="outline"
                aria-disabled={isPending}
                onClick={() =>
                  isPending || change('details', () => publishTask(projectId, task.number))
                }
              >
                {t.publish(PLATFORM_NAMES[source.platform])}
              </Button>
            )
          )}
          <FormError message={errorOf('details')} />
        </aside>
        <div className="flex flex-col gap-8">
          <section aria-labelledby={descriptionId}>
            {/* The headings of the text come under it. */}
            <h2 id={descriptionId} className="sr-only">
              {t.form.description}
            </h2>
            {task.description === null ? (
              <p className="m-0 text-[14px] text-muted-foreground">{t.noDescription}</p>
            ) : (
              <Markdown>{task.description}</Markdown>
            )}
          </section>
          <Criteria
            criteria={task.criteria}
            pending={isPending}
            error={errorOf('criteria')}
            onChange={(apply, onSaved) =>
              change(
                'criteria',
                (latest) => setCriteria(projectId, latest, apply(latest.criteria)),
                onSaved,
              )
            }
          />
          <Dependencies
            projectId={projectId}
            task={task}
            error={errorOf('dependencies')}
            onChange={({ added, removed }) =>
              change('dependencies', (latest) => {
                const kept = latest.requires.map(({ number }) => number)
                return requireTasks(
                  projectId,
                  latest,
                  added ? [...kept, added] : kept.filter((number) => number !== removed),
                )
              })
            }
          />
          <Links
            links={task.links}
            error={errorOf('links')}
            onChange={({ added, removed }, onSaved) =>
              change(
                'links',
                (latest) =>
                  updateTask(projectId, latest, {
                    links: added
                      ? [...latest.links, added]
                      : latest.links.filter((_, index) => index !== removed),
                  }),
                onSaved,
              )
            }
          />
          <Comments projectId={projectId} task={task} />
          <History projectId={projectId} number={task.number} />
        </div>
      </div>
      <EditTaskDialog
        projectId={projectId}
        task={task}
        open={editing}
        onClose={() => setEditing(false)}
      />
    </div>
  )
}

function Choice({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: [value: string, label: string][]
  onChange: (value: string) => void
}) {
  const id = useId()
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <NativeSelect id={id} value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map(([option, text]) => (
          <NativeSelectOption key={option} value={option}>
            {text}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </Field>
  )
}

function DeleteTask({
  projectId,
  task,
  name,
  onDeleted,
}: {
  projectId: string
  task: Task
  name: string
  onDeleted: () => Promise<void> | void
}) {
  const { tasks: t, cancel } = useAppI18n().messages
  const queryClient = useQueryClient()
  const { mutate, isPending, isError } = useMutation({
    mutationFn: () => deleteTask(projectId, task.number),
    onSuccess: async () => {
      queryClient.setQueryData(
        boardQuery(projectId).queryKey,
        (board) =>
          board && {
            ...board,
            total: board.total - 1,
            tasks: board.tasks.filter(({ number }) => number !== task.number),
          },
      )
      await onDeleted()
      // After the page of the task is gone: it would ask for it again.
      queryClient.removeQueries({ queryKey: taskQuery(projectId, String(task.number)).queryKey })
      await queryClient.invalidateQueries({ queryKey: tasksKey(projectId) })
    },
  })
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button type="button" variant="outline">
          <Trash2Icon aria-hidden="true" />
          {t.delete}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t.deleteTitle(name)}</AlertDialogTitle>
          <AlertDialogDescription>{t.deleteDescription}</AlertDialogDescription>
        </AlertDialogHeader>
        <FormError message={isError ? t.notDeleted : null} />
        <AlertDialogFooter>
          <AlertDialogCancel>{cancel}</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={isPending}
            onClick={(event) => {
              // Stays open until it is done, to say so when it is not.
              event.preventDefault()
              mutate()
            }}
          >
            {t.deleteSubmit}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
