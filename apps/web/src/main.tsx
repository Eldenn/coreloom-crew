import './styles/globals.css'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createRouter, RouterProvider } from '@tanstack/react-router'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Loading } from '@/components/loading'
import { followTheme } from '@/lib/theme'
import type { Messages } from '@/messages'
import { routeTree } from './routeTree.gen'

const queryClient = new QueryClient({
  // The client of the API already asks again when nothing answers.
  defaultOptions: { queries: { retry: false } },
})
const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultPendingComponent: Loading,
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
  interface StaticDataRouteOption {
    /** The name of the page, in the breadcrumb and in the tab. */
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
