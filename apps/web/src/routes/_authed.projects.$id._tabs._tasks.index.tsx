import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { projectQuery, tasksQuery } from '@/lib/api'
import { Board } from '@/tasks/board'
import { TaskSheet } from '@/tasks/task-sheet'

export const Route = createFileRoute('/_authed/projects/$id/_tabs/_tasks/')({
  // The task that is open beside the board: going back closes it, and its address can be shared.
  validateSearch: z.object({ task: z.int().positive().optional().catch(undefined) }),
  component: BoardPage,
})

function BoardPage() {
  const { id } = Route.useParams()
  const { task } = Route.useSearch()
  const navigate = Route.useNavigate()
  const { data: project } = useSuspenseQuery(projectQuery(id))
  const { data: tasks } = useSuspenseQuery(tasksQuery(id))
  return (
    <>
      <Board
        project={project}
        tasks={tasks}
        onOpen={(number) => void navigate({ search: { task: number } })}
      />
      <TaskSheet
        project={project}
        number={task}
        onClose={() => void navigate({ search: {}, replace: true })}
      />
    </>
  )
}
