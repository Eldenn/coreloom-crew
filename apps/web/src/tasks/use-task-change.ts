import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRef } from 'react'
import { refusalOf, type Task, taskQuery, tasksKey } from '@/lib/api'
import { useAppI18n } from '@/lib/app-i18n'
import { whyNot } from '@/lib/refusals'

type Part = 'details' | 'criteria' | 'dependencies' | 'links'

type Change = {
  part: Part
  /** Gets the task as the change before this one left it, with its version. */
  run: (task: Task) => Promise<Task>
  onSaved?: () => void
}

/** Changes made on the page of a task, one after the other: each one sends the version it was made on. */
export function useTaskChange(projectId: string, task: Task) {
  const { messages } = useAppI18n()
  const queryClient = useQueryClient()
  const { queryKey } = taskQuery(projectId, String(task.number))
  const criteriaSaving = useRef(false)
  const { mutate, isPending, error, variables } = useMutation({
    scope: { id: queryKey.join('/') },
    mutationFn: ({ run }: Change) => run(queryClient.getQueryData(queryKey) ?? task),
    onSuccess: async (saved, { onSaved }) => {
      queryClient.setQueryData(queryKey, saved)
      onSaved?.()
      await queryClient.invalidateQueries({ queryKey: tasksKey(projectId) })
    },
    onError: async (failure) => {
      if (refusalOf(failure) === 'stale') await queryClient.invalidateQueries({ queryKey })
    },
    onSettled: (_saved, _error, { part }) => {
      if (part === 'criteria') criteriaSaving.current = false
    },
  })
  return {
    isPending,
    change: (part: Part, run: Change['run'], onSaved?: () => void) => {
      // A list of criteria comes whole: a second one, made without the first, would undo it.
      if (part === 'criteria') {
        if (criteriaSaving.current) return
        criteriaSaving.current = true
      }
      mutate({ part, run, onSaved })
    },
    /** Why the last change was refused, where it was asked. */
    errorOf: (part: Part) => (error && variables.part === part ? whyNot(error, messages) : null),
  }
}
