import { useMutation, useQueryClient } from '@tanstack/react-query'
import { refusalOf, type Task, taskQuery, tasksQuery } from '@/lib/api'
import { useAppI18n } from '@/lib/app-i18n'
import { whyNot } from '@/lib/refusals'

type Part = 'details' | 'criteria'

/** Changes made on the page of a task, one at a time: each one sends the version it was made on. */
export function useTaskChange(projectId: string, { number }: Task) {
  const { messages } = useAppI18n()
  const queryClient = useQueryClient()
  const { mutate, isPending, error, variables } = useMutation({
    mutationFn: ({ run }: { part: Part; run: () => Promise<Task> }) => run(),
    onSuccess: async (task) => {
      queryClient.setQueryData(taskQuery(projectId, String(number)).queryKey, task)
      await queryClient.invalidateQueries({ queryKey: tasksQuery(projectId).queryKey, exact: true })
    },
    onError: async (failure) => {
      if (refusalOf(failure) !== 'stale') return
      await queryClient.invalidateQueries(taskQuery(projectId, String(number)))
    },
  })
  return {
    isPending,
    change: (part: Part, run: () => Promise<Task>, onSaved?: () => void) => {
      if (!isPending) mutate({ part, run }, { onSuccess: onSaved })
    },
    /** Why the last change was refused, where it was asked. */
    errorOf: (part: Part) => (error && variables.part === part ? whyNot(error, messages) : null),
  }
}
