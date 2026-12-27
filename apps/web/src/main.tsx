import './styles/globals.css'
import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createRouter, RouterProvider } from '@tanstack/react-router'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { LoadError } from '@/components/load-error'
import { Loading } from '@/components/loading'
import { refusalOf, sessionQuery } from '@/lib/api'
import { followTheme } from '@/lib/theme'
import type { Messages } from '@/messages'
import { routeTree } from './routeTree.gen'

/** An answer that says the session has ended: the page then finds out, and leaves. */
function noticeSignOut(error: Error) {
  if (refusalOf(error) === 'signed_out') {
    void queryClient.invalidateQueries({ queryKey: sessionQuery.queryKey })
  }
}

const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: noticeSignOut }),
  mutationCache: new MutationCache({ onError: noticeSignOut }),
  // The client of the API already asks again when nothing answers.
  defaultOptions: { queries: { retry: false } },
})
const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultPendingComponent: Loading,
  defaultErrorComponent: LoadError,
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
  interface StaticDataRouteOption {
    /** The name of the page, in the breadcrumb and in the tab. See lib/crumbs.ts. */
    crumb?: (messages: Messages) => string
  }
}

followTheme()

const root = document.getElementById('root')
if (!root) throw new Error('index.html has no #root')
createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
)
