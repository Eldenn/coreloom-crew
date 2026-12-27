import { createFileRoute } from '@tanstack/react-router'
import { PageHeader } from '@/components/app-shell'
import { connectionsQuery } from '@/lib/api'
import { useAppI18n } from '@/lib/app-i18n'
import { PlatformSettings } from '@/platforms/platform-settings'

export const Route = createFileRoute('/_authed/settings')({
  staticData: { crumb: (t) => t.settings.title },
  loader: ({ context }) => context.queryClient.ensureQueryData(connectionsQuery),
  component: Settings,
})

function Settings() {
  const { settings: t } = useAppI18n().messages
  return (
    <>
      <PageHeader title={t.title} />
      <div className="flex max-w-2xl flex-col gap-6">
        <PlatformSettings platform="github" />
        <PlatformSettings platform="gitlab" />
      </div>
    </>
  )
}
