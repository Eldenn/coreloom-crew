import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link, notFound, useNavigate } from '@tanstack/react-router'
import { ExternalLinkIcon, FileXIcon, PencilIcon, Trash2Icon } from 'lucide-react'
import { useId, useState } from 'react'
import { PageHeader } from '@/components/app-shell'
import { FormError } from '@/components/form-error'
import { MessagePage } from '@/components/message-page'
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
import { Button } from '@/components/ui/button'
import { Field, FieldLabel } from '@/components/ui/field'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import {
  deleteTask,
  moveTask,
  projectQuery,
  publishTask,
  refusalOf,
  setCriteria,
  type Task,
  taskQuery,
  tasksQuery,
  updateTask,
} from '@/lib/api'
import { useAppI18n } from '@/lib/app-i18n'
import { PLATFORM_NAMES } from '@/platforms/platforms'
import { useSource } from '@/sync/use-source'
import { Criteria } from '@/tasks/criteria'
import { EditTaskDialog } from '@/tasks/edit-task-dialog'
import { isPriority, isState, PRIORITIES, STATES } from '@/tasks/states'
import { useTaskChange } from '@/tasks/use-task-change'

export const Route = createFileRoute('/_authed/projects/$id/tasks/$number')({
  loader: async ({ context: { queryClient }, params: { id, number } }) => {
    try {
      const [project] = await Promise.all([
        queryClient.ensureQueryData(projectQuery(id)),
        queryClient.ensureQueryData(taskQuery(id, number)),
      ])
      return { crumb: `${project.prefix}-${number}` }
    } catch (error) {
      throw refusalOf(error) === 'not_found' ? notFound() : error
    }
  },
  component: TaskPage,
  notFoundComponent: MissingTask,
})

function TaskPage() {
  const { tasks: t } = useAppI18n().messages
  const { id, number } = Route.useParams()
  const { crumb } = Route.useLoaderData()
  const { data: task } = useSuspenseQuery(taskQuery(id, number))
  const source = useSource(id)
  const [editing, setEditing] = useState(false)
  const { change, isPending, errorOf } = useTaskChange(id, task)
  return (
    <>
      <PageHeader
        title={
          <span className="wrap-anywhere">
            <span className="font-mono text-[20px] text-muted-foreground">{crumb}</span>{' '}
            {task.title}
          </span>
        }
        actions={
          <>
            <Button type="button" variant="outline" onClick={() => setEditing(true)}>
              <PencilIcon aria-hidden="true" />
              {t.edit}
            </Button>
            <DeleteTask projectId={id} task={task} name={crumb} />
          </>
        }
      />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <aside aria-label={t.details} className="flex flex-col gap-4 lg:order-last">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-1">
            <Choice
              label={t.state}
              value={task.state}
              options={STATES.map((state) => [state, t.states[state]])}
              onChange={(state) =>
                isState(state) && change('details', () => moveTask(id, task, state))
              }
            />
            <Choice
              label={t.priority}
              value={task.priority}
              options={PRIORITIES.map((priority) => [priority, t.priorities[priority]])}
              onChange={(priority) =>
                isPriority(priority) && change('details', () => updateTask(id, task, { priority }))
              }
            />
          </div>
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
                onClick={() => change('details', () => publishTask(id, task.number))}
              >
                {t.publish(PLATFORM_NAMES[source.platform])}
              </Button>
            )
          )}
          <FormError message={errorOf('details')} />
        </aside>
        <div className="flex flex-col gap-8">
          <section aria-label={t.form.description}>
            {task.description === null ? (
              <p className="m-0 text-[14px] text-muted-foreground">{t.noDescription}</p>
            ) : (
              <p className="m-0 text-[15px] leading-[1.6] wrap-anywhere whitespace-pre-wrap">
                {task.description}
              </p>
            )}
          </section>
          <Criteria
            criteria={task.criteria}
            pending={isPending}
            error={errorOf('criteria')}
            onChange={(criteria, onSaved) =>
              change('criteria', () => setCriteria(id, task, criteria), onSaved)
            }
          />
        </div>
      </div>
      <EditTaskDialog projectId={id} task={task} open={editing} onClose={() => setEditing(false)} />
    </>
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

function DeleteTask({ projectId, task, name }: { projectId: string; task: Task; name: string }) {
  const { tasks: t, cancel } = useAppI18n().messages
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { mutate, isPending, isError } = useMutation({
    mutationFn: () => deleteTask(projectId, task.number),
    onSuccess: async () => {
      queryClient.removeQueries({ queryKey: tasksQuery(projectId).queryKey, exact: true })
      await navigate({ to: '/projects/$id', params: { id: projectId } })
      // After the page of the task is gone: it would ask for it again.
      queryClient.removeQueries({ queryKey: taskQuery(projectId, String(task.number)).queryKey })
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

function MissingTask() {
  const { tasks: t } = useAppI18n().messages
  const { id } = Route.useParams()
  return (
    <MessagePage icon={FileXIcon} title={t.missingTitle} description={t.missingDescription}>
      <Button asChild variant="outline">
        <Link to="/projects/$id" params={{ id }}>
          {t.backToList}
        </Link>
      </Button>
    </MessagePage>
  )
}
