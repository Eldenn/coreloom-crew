// Everything one needs an account for: visitors go to /login, then back to where they were going.
import { useMutation, useQuery } from '@tanstack/react-query'
import { createFileRoute, Outlet, redirect, useLocation, useRouter } from '@tanstack/react-router'
import { FolderIcon, ListTodoIcon, SettingsIcon, TriangleAlert } from 'lucide-react'
import { useEffect } from 'react'
import { AppShell } from '@/components/app-shell'
import { CatMark } from '@/components/brand'
import { LanguageMenu } from '@/components/language-menu'
import { LoadError } from '@/components/load-error'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { projectsQuery, sessionQuery, signOut } from '@/lib/api'
import { useAppI18n } from '@/lib/app-i18n'
import { useCommands } from '@/lib/commands'
import { useCrumbs } from '@/lib/crumbs'
import { readLanding } from '@/lib/landing'

export const Route = createFileRoute('/_authed')({
  beforeLoad: async ({ context, location }) => {
    const { user } = await context.queryClient.ensureQueryData(sessionQuery)
    if (!user) {
      const search = readLanding(window.location.origin, location.href)
      throw redirect({ to: '/login', search, replace: true })
    }
    return { user }
  },
  component: AuthedLayout,
  errorComponent: LoadError,
})

function AuthedLayout() {
  const { messages: t } = useAppI18n()
  const { user } = Route.useRouteContext()
  const { pathname } = useLocation()
  const router = useRouter()
  const crumbs = useCrumbs()
  const leaving = useMutation({
    mutationFn: signOut,
    onSuccess: (address) => window.location.assign(address),
  })

  // Asked again when people come back to the tab: they may have signed out of another app.
  const { data: session } = useQuery(sessionQuery)
  const closed = session?.user === null && leaving.isIdle
  useEffect(() => {
    // Runs `beforeLoad` again, which knows where to send them.
    if (closed) void router.invalidate()
  }, [closed, router])

  const { data: projects = [] } = useQuery(projectsQuery)
  const { commands, onSearch } = useCommands(projects)
  const isActive = (path: string) => pathname === path || pathname.startsWith(`${path}/`)
  const name = user.name ?? user.email ?? t.nameless

  return (
    <AppShell
      workspaces={[{ name: t.brand, plan: t.tagline, logo: <CatMark className="size-full" /> }]}
      user={{ name, email: user.email ?? undefined }}
      onSignOut={() => leaving.mutate()}
      commands={commands}
      onSearch={onSearch}
      groups={[
        {
          label: t.menu,
          items: [
            {
              title: t.projects.title,
              url: '/projects',
              icon: FolderIcon,
              isActive: pathname === '/projects',
            },
            ...projects.map(({ id, name, prefix }) => ({
              // The prefix tells apart two projects of the same name.
              title: `${prefix} · ${name}`,
              url: `/projects/${id}`,
              icon: ListTodoIcon,
              isActive: isActive(`/projects/${id}`),
            })),
            {
              title: t.settings.title,
              url: '/settings',
              icon: SettingsIcon,
              isActive: pathname === '/settings',
            },
          ],
        },
      ]}
      role="navigation"
      aria-label={t.menu}
      breadcrumbs={crumbs}
      headerActions={<LanguageMenu />}
    >
      {leaving.isError && (
        <Alert variant="destructive">
          <TriangleAlert aria-hidden="true" />
          <AlertTitle>{t.signOutFailed.title}</AlertTitle>
          <AlertDescription>{t.signOutFailed.description}</AlertDescription>
        </Alert>
      )}
      <Outlet />
    </AppShell>
  )
}
