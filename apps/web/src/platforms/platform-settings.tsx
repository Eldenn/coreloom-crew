import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { ExternalLinkIcon } from 'lucide-react'
import { z } from 'zod'
import { FormError } from '@/components/form-error'
import { SettingsSection } from '@/components/settings-section'
import { useAppForm } from '@/components/ui/form'
import { type Connection, connectGithub, connectGitlab, connectionsQuery } from '@/lib/api'
import { useAppI18n } from '@/lib/app-i18n'
import { whyNot } from '@/lib/refusals'
import { Disconnect } from './disconnect'
import { GITLAB, hostOf, newTokenAddress, PLATFORM_NAMES } from './platforms'

/** The accounts whose repositories people can link to their projects. */
export function PlatformSettings({ platform }: { platform: Connection['platform'] }) {
  const { messages } = useAppI18n()
  const { settings: t } = messages
  const { data } = useSuspenseQuery(connectionsQuery)
  const connections = data.filter((one) => one.platform === platform)
  const queryClient = useQueryClient()
  const connecting = useMutation({
    mutationFn: ({ server, token }: { server: string; token: string }) =>
      platform === 'github' ? connectGithub(token) : connectGitlab(server, token),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: connectionsQuery.queryKey }),
  })
  const form = useAppForm({
    defaultValues: { server: connections[0]?.server ?? GITLAB, token: '' },
    validators: {
      onChange: z.object({
        server: z.url({ protocol: /^https?$/, error: t.serverWrong }),
        token: z.string().trim().min(1, t.tokenMissing),
      }),
    },
    onSubmit: async ({ value, formApi }) => {
      try {
        await connecting.mutateAsync(value)
        formApi.resetField('token')
      } catch {
        // Said below.
      }
    },
  })
  return (
    <SettingsSection
      title={PLATFORM_NAMES[platform]}
      description={t.platformsDescription}
      form={form}
      submitLabel={platform === 'github' && connections.length > 0 ? t.replaceToken : t.connect}
    >
      {connections.length > 0 && (
        <ul className="flex flex-col gap-2">
          {connections.map((connection) => (
            <li
              key={connection.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border py-2 pr-2 pl-3.5 text-[14px]"
            >
              <span className="wrap-anywhere">
                {t.connectedAs(connection.login)}
                {platform === 'gitlab' && (
                  <span className="text-muted-foreground"> · {hostOf(connection.server)}</span>
                )}
              </span>
              <Disconnect connection={connection} />
            </li>
          ))}
        </ul>
      )}
      {platform === 'gitlab' && (
        <form.AppField name="server">
          {(field) => (
            <field.TextField
              label={t.server}
              description={t.serverHint}
              type="url"
              autoComplete="off"
              spellCheck={false}
            />
          )}
        </form.AppField>
      )}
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
        <form.Subscribe selector={({ values }) => values.server}>
          {(server) => (
            <a
              href={newTokenAddress(platform, server.replace(/\/+$/, ''))}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-primary-text underline"
            >
              {t.createToken(PLATFORM_NAMES[platform])}
              <ExternalLinkIcon aria-hidden="true" className="size-3.5" />
            </a>
          )}
        </form.Subscribe>
        <br />
        {t.createTokenHint[platform]}
      </p>
      <FormError message={connecting.isError ? whyNot(connecting.error, messages) : null} />
    </SettingsSection>
  )
}
