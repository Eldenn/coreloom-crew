import { useMutation, useQueryClient } from '@tanstack/react-query'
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
import { Button } from '@/components/ui/button'
import { type Connection, connectionsQuery, disconnect, projectsQuery } from '@/lib/api'
import { useAppI18n } from '@/lib/app-i18n'
import { PLATFORM_NAMES } from './platforms'

export function Disconnect({ connection: { id, platform } }: { connection: Connection }) {
  const { settings: t, cancel } = useAppI18n().messages
  const queryClient = useQueryClient()
  const { mutate, isPending, isError } = useMutation({
    mutationFn: () => disconnect(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: connectionsQuery.queryKey })
      // Their repository is gone too.
      await queryClient.invalidateQueries({ queryKey: projectsQuery.queryKey })
    },
  })
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button type="button" variant="ghost" size="sm">
          {t.disconnect}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t.disconnectTitle(PLATFORM_NAMES[platform])}</AlertDialogTitle>
          <AlertDialogDescription>{t.disconnectDescription}</AlertDialogDescription>
        </AlertDialogHeader>
        <FormError message={isError ? t.notDisconnected : null} />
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
            {t.disconnect}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
