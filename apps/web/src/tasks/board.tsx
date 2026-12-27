import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ListChecksIcon } from 'lucide-react'
import { useMemo } from 'react'
import { FormError } from '@/components/form-error'
import { KanbanBoard, type KanbanCard } from '@/components/kanban'
import {
  type BoardTasks,
  boardQuery,
  moveTask,
  type Project,
  type TaskSummary,
  taskQuery,
  tasksKey,
} from '@/lib/api'
import { useAppI18n } from '@/lib/app-i18n'
import { whyNot } from '@/lib/refusals'
import { findMove } from './find-move'
import { isState, STATES, type TaskState } from './states'

type Move = { number: number; state: TaskState; after: number | null }

/** The tasks by state, in the order people give them. The canceled ones are in the list only. */
export function Board({
  project,
  board: { tasks, hidden, lastHidden },
  onOpen,
}: {
  project: Project
  board: BoardTasks
  onOpen: (number: number) => void
}) {
  const { messages } = useAppI18n()
  const { tasks: t } = messages
  const { mutate, error, variables } = useMove(String(project.id))

  // The same ones until the tasks change: the board would put a moving card back.
  const cards = useMemo(
    () =>
      tasks
        .toSorted((one, other) => one.position - other.position)
        .map((task) => cardOf(task, project, messages)),
    [tasks, project, messages],
  )

  const onCardsChange = (next: KanbanCard[]) => {
    const move = findMove(cards, next)
    if (!move || !isState(move.columnId)) return
    // The top of the done tasks people see is not the top of all of them.
    const top = move.columnId === 'done' ? lastHidden : null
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
          hidden > 0 && (
            <Link
              to="/projects/$id/list"
              params={{ id: String(project.id) }}
              search={{ state: 'done' }}
              className="px-1.5 py-1 text-[13px] text-primary-text underline"
            >
              {t.moreInList(hidden)}
            </Link>
          )
        }
      />
    </section>
  )
}

function cardOf(
  { number, title, state, priority, labels, blocked, criteria }: TaskSummary,
  { prefix }: Project,
  { tasks: t }: ReturnType<typeof useAppI18n>['messages'],
): KanbanCard {
  return {
    id: String(number),
    columnId: state,
    title,
    description: (
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="font-mono">
          {prefix}-{number}
        </span>
        {criteria.total > 0 && (
          <span className="flex items-center gap-1 font-mono">
            <ListChecksIcon aria-hidden="true" className="size-3.5" />
            <span className="sr-only">{t.criteria}</span>
            {criteria.checked}/{criteria.total}
          </span>
        )}
        {labels.length > 0 && <span className="wrap-anywhere">{labels.join(', ')}</span>}
      </span>
    ),
    labels: [
      ...(blocked ? [{ label: t.blocked, tone: 'destructive' as const }] : []),
      ...(priority === 'normal'
        ? []
        : [
            {
              label: t.priorities[priority],
              tone: priority === 'urgent' ? ('destructive' as const) : ('secondary' as const),
            },
          ]),
    ],
  }
}

/** Moves a task at once, and puts it back when that is refused. */
function useMove(projectId: string) {
  const queryClient = useQueryClient()
  const { queryKey } = boardQuery(projectId)
  return useMutation({
    // One at a time: the next one needs the version that this one gives.
    scope: { id: `move-${projectId}` },
    mutationFn: ({ number, state, after }: Move) => {
      const version = queryClient
        .getQueryData(queryKey)
        ?.tasks.find((one) => one.number === number)?.version
      return moveTask(projectId, { number, version: version ?? 0 }, state, after)
    },
    onMutate: async (move) => {
      await queryClient.cancelQueries({ queryKey })
      const before = queryClient.getQueryData(queryKey)
      queryClient.setQueryData(
        queryKey,
        (board) => board && { ...board, tasks: moved(board.tasks, move) },
      )
      return before
    },
    onError: (_error, _move, before) => queryClient.setQueryData(queryKey, before),
    onSuccess: (task) =>
      queryClient.setQueryData(taskQuery(projectId, String(task.number)).queryKey, task),
    onSettled: () => queryClient.invalidateQueries({ queryKey: tasksKey(projectId) }),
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
