import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ListChecksIcon } from 'lucide-react'
import { useMemo } from 'react'
import { FormError } from '@/components/form-error'
import { KanbanBoard, type KanbanCard } from '@/components/kanban'
import { moveTask, type Project, type TaskSummary, taskQuery, tasksQuery } from '@/lib/api'
import { useAppI18n } from '@/lib/app-i18n'
import { whyNot } from '@/lib/refusals'
import { findMove } from './find-move'
import { isState, STATES, type TaskState } from './states'

/** A project brings hundreds of closed issues: the list has them all. */
const DONE_SHOWN = 20

type Move = { number: number; state: TaskState; after: number | null }

/** The tasks by state, in the order people give them. The canceled ones are in the list only. */
export function Board({
  project,
  tasks,
  onOpen,
}: {
  project: Project
  tasks: TaskSummary[]
  onOpen: (number: number) => void
}) {
  const { messages } = useAppI18n()
  const { tasks: t } = messages
  const { mutate, error, variables } = useMove(String(project.id))

  // The same ones until the tasks change: the board would put a moving card back.
  const { cards, hidden } = useMemo(
    () => cardsOf(tasks, project, messages),
    [tasks, project, messages],
  )

  const onCardsChange = (next: KanbanCard[]) => {
    const move = findMove(cards, next)
    if (!move || !isState(move.columnId)) return
    // The top of the done tasks people see is not the top of all of them.
    const top = move.columnId === 'done' ? (hidden.at(-1)?.number ?? null) : null
    const after = move.above === null ? top : Number(move.above)
    mutate({ number: Number(move.id), state: move.columnId, after })
  }

  return (
    // Its columns scroll inside it, rather than make the page wider.
    <section
      aria-label={messages.project.board}
      className="flex flex-col gap-4 contain-inline-size"
    >
      <h2 className="sr-only">{messages.project.board}</h2>
      <FormError
        message={
          error && `${project.prefix}-${variables.number}${t.colon} ${whyNot(error, messages)}`
        }
      />
      <KanbanBoard
        columns={STATES.filter((state) => state !== 'canceled').map((state) => ({
          id: state,
          title: t.states[state],
        }))}
        cards={cards}
        onCardsChange={onCardsChange}
        onCardOpen={({ id }) => onOpen(Number(id))}
        columnFooter={({ id }) =>
          id === 'done' &&
          hidden.length > 0 && (
            <Link
              to="/projects/$id/list"
              params={{ id: String(project.id) }}
              className="px-1.5 py-1 text-[13px] text-primary-text underline"
            >
              {t.moreInList(hidden.length)}
            </Link>
          )
        }
      />
    </section>
  )
}

function cardsOf(
  tasks: TaskSummary[],
  project: Project,
  messages: ReturnType<typeof useAppI18n>['messages'],
) {
  const sorted = tasks.toSorted((one, other) => one.position - other.position)
  const hidden = sorted.filter(({ state }) => state === 'done').slice(0, -DONE_SHOWN)
  const cards = sorted
    .filter((task) => task.state !== 'canceled' && !hidden.includes(task))
    .map((task) => cardOf(task, project, messages))
  return { cards, hidden }
}

function cardOf(
  { number, title, state, priority, criteria }: TaskSummary,
  { prefix }: Project,
  { tasks: t }: ReturnType<typeof useAppI18n>['messages'],
): KanbanCard {
  return {
    id: String(number),
    columnId: state,
    title,
    description: (
      <span className="flex items-center gap-2 font-mono">
        {prefix}-{number}
        {criteria.total > 0 && (
          <span className="flex items-center gap-1">
            <ListChecksIcon aria-hidden="true" className="size-3.5" />
            <span className="sr-only">{t.criteria}</span>
            {criteria.checked}/{criteria.total}
          </span>
        )}
      </span>
    ),
    labels:
      priority === 'normal'
        ? []
        : [
            {
              label: t.priorities[priority],
              tone: priority === 'urgent' ? 'destructive' : 'secondary',
            },
          ],
  }
}

/** Moves a task at once, and puts it back when that is refused. */
function useMove(projectId: string) {
  const queryClient = useQueryClient()
  const { queryKey } = tasksQuery(projectId)
  return useMutation({
    // One at a time: the next one needs the version that this one gives.
    scope: { id: `move-${projectId}` },
    mutationFn: ({ number, state, after }: Move) => {
      const version = queryClient
        .getQueryData(queryKey)
        ?.find((one) => one.number === number)?.version
      return moveTask(projectId, { number, version: version ?? 0 }, state, after)
    },
    onMutate: async (move) => {
      await queryClient.cancelQueries({ queryKey, exact: true })
      const before = queryClient.getQueryData(queryKey)
      queryClient.setQueryData(queryKey, (tasks) => tasks && moved(tasks, move))
      return before
    },
    onError: (_error, _move, before) => queryClient.setQueryData(queryKey, before),
    onSuccess: (task) =>
      queryClient.setQueryData(taskQuery(projectId, String(task.number)).queryKey, task),
    onSettled: () => queryClient.invalidateQueries({ queryKey, exact: true }),
  })
}

/** Where the server will put it: between the one above and the next. */
function moved(tasks: TaskSummary[], { number, state, after }: Move): TaskSummary[] {
  const column = tasks
    .filter((task) => task.state === state && task.number !== number)
    .toSorted((one, other) => one.position - other.position)
  const index = column.findIndex((task) => task.number === after) + 1
  const above = column[index - 1]?.position ?? (column[index]?.position ?? 1) - 1
  const below = column[index]?.position ?? above + 1
  const position = (above + below) / 2
  return tasks.map((task) => (task.number === number ? { ...task, state, position } : task))
}
