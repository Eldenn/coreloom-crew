import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { ExternalLinkIcon } from 'lucide-react'
import { z } from 'zod'
import { FormError } from '@/components/form-error'
import { SettingsSection } from '@/components/settings-section'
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
import { useAppForm } from '@/components/ui/form'
import { type Connection, connect, connectionsQuery, disconnect, projectsQuery } from '@/lib/api'
import { useAppI18n } from '@/lib/app-i18n'
import { whyNot } from '@/lib/refusals'
import { NEW_TOKEN, PLATFORM_NAMES } from './platforms'

/** The account whose repositories people can link to their projects. */
export function GithubSettings() {
  const { messages } = useAppI18n()
  const { settings: t } = messages
  const { data: connections } = useSuspenseQuery(connectionsQuery)
  const connection = connections.find(({ platform }) => platform === 'github')
  const queryClient = useQueryClient()
  const connecting = useMutation({
    mutationFn: (token: string) => connect('github', token),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: connectionsQuery.queryKey }),
  })
  const form = useAppForm({
    defaultValues: { token: '' },
    validators: { onChange: z.object({ token: z.string().trim().min(1, t.tokenMissing) }) },
    onSubmit: async ({ value, formApi }) => {
      try {
        await connecting.mutateAsync(value.token)
        formApi.reset()
      } catch {
        // Said below.
      }
    },
  })
  return (
    <SettingsSection
      title={PLATFORM_NAMES.github}
      description={connection ? t.connectedAs(connection.login) : t.platformsDescription}
      form={form}
      submitLabel={connection ? t.replaceToken : t.connect}
      footer={connection && <Disconnect connection={connection} />}
    >
      <form.AppField name="token">
        {(field) => (
          <field.TextField
            label={t.token}
            description={t.tokenHint}
            type="password"
            autoComplete="off"
            spellCheck={false}
          />
        )}
      </form.AppField>
      <p className="m-0 text-[13px] text-muted-foreground">
        <a
          href={NEW_TOKEN}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-primary-text underline"
        >
          {t.createToken}
          <ExternalLinkIcon aria-hidden="true" className="size-3.5" />
        </a>
        <br />
        {t.createTokenHint}
      </p>
      <FormError message={connecting.isError ? whyNot(connecting.error, messages) : null} />
    </SettingsSection>
  )
}

function Disconnect({ connection: { id, platform } }: { connection: Connection }) {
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
