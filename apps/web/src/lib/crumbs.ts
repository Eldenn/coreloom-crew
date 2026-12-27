import { type AnyRouteMatch, useRouterState } from '@tanstack/react-router'
import { z } from 'zod'
import { useAppI18n } from '@/lib/app-i18n'
import type { Messages } from '@/messages'

// A page named after its data, such as a project, gives its name in its loader.
const named = z.object({ crumb: z.string() })

function crumbOf({ staticData, loaderData }: AnyRouteMatch, messages: Messages) {
  return staticData.crumb?.(messages) ?? named.safeParse(loaderData).data?.crumb
}

/** The names of the pages that lead to this one, itself included. */
export function useCrumbs(): { label: string; href: string }[] {
  const { messages } = useAppI18n()
  return useRouterState({
    select: ({ matches }) =>
      matches.flatMap((match) => {
        const label = crumbOf(match, messages)
        return label === undefined ? [] : [{ label, href: match.pathname }]
      }),
  })
}
