import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { createTask, tasksQuery } from '@/lib/api'
import { useAppI18n } from '@/lib/app-i18n'
import { TaskForm } from './task-form'

export function NewTaskDialog({
  projectId,
  open,
  onClose,
}: {
  projectId: string
  open: boolean
  onClose: () => void
}) {
  const { tasks: t, notSaved } = useAppI18n().messages
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { mutateAsync, isError, reset } = useMutation({
    mutationFn: (values: { title: string; description: string }) => createTask(projectId, values),
    onSuccess: async ({ number }) => {
      await queryClient.invalidateQueries({ queryKey: tasksQuery(projectId).queryKey })
      await navigate({
        to: '/projects/$id/tasks/$number',
        params: { id: projectId, number: String(number) },
        // Going back leads to the list, not to this dialog.
        replace: true,
      })
    },
  })
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) return
        reset()
        onClose()
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t.create}</DialogTitle>
          <DialogDescription>{t.createDescription}</DialogDescription>
        </DialogHeader>
        <TaskForm
          initial={{ title: '', description: '' }}
          submit={t.createSubmit}
          error={isError ? notSaved : null}
          onSubmit={mutateAsync}
        />
      </DialogContent>
    </Dialog>
  )
}
