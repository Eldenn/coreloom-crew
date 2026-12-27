import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { refusalOf, type Task, taskQuery, tasksQuery, updateTask } from '@/lib/api'
import { useAppI18n } from '@/lib/app-i18n'
import { TaskForm } from './task-form'

export function EditTaskDialog({
  open,
  onClose,
  ...props
}: {
  projectId: string
  task: Task
  open: boolean
  onClose: () => void
}) {
  const { tasks: t } = useAppI18n().messages
  return (
    <Dialog open={open} onOpenChange={(next) => next || onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t.editTitle}</DialogTitle>
          <DialogDescription>{t.editDescription}</DialogDescription>
        </DialogHeader>
        <EditTaskForm {...props} onSaved={onClose} />
      </DialogContent>
    </Dialog>
  )
}

function EditTaskForm({
  projectId,
  task,
  onSaved,
}: {
  projectId: string
  task: Task
  onSaved: () => void
}) {
  const { tasks: t, save, notSaved } = useAppI18n().messages
  const queryClient = useQueryClient()
  // The page may read a newer version while people write here: it is not the one they started from.
  const [read, setRead] = useState(task)
  const query = taskQuery(projectId, String(task.number))
  const { mutateAsync, error } = useMutation({
    mutationFn: (values: { title: string; description: string }) =>
      updateTask(projectId, read, values),
    onSuccess: async (saved) => {
      queryClient.setQueryData(query.queryKey, saved)
      onSaved()
      await queryClient.invalidateQueries({ queryKey: tasksQuery(projectId).queryKey, exact: true })
    },
    onError: async (failure) => {
      // They are told: saving again is their choice.
      if (refusalOf(failure) === 'stale') {
        setRead(await queryClient.fetchQuery({ ...query, staleTime: 0 }))
      }
    },
  })
  return (
    <TaskForm
      initial={{ title: read.title, description: read.description ?? '' }}
      submit={save}
      error={error && (refusalOf(error) === 'stale' ? t.staleEdit : notSaved)}
      onSubmit={mutateAsync}
    />
  )
}
