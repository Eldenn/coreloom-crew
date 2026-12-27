import { keepPreviousData, useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { useCallback } from 'react'
import { FormError } from '@/components/form-error'
import { Loading } from '@/components/loading'
import { Button } from '@/components/ui/button'
import { listQuery, projectQuery } from '@/lib/api'
import { useAppI18n } from '@/lib/app-i18n'
import { whyNot } from '@/lib/refusals'
import { TaskFilters } from '@/tasks/task-filters'
import { TaskList } from '@/tasks/task-list'
import { type ListSearch, taskSearch } from '@/tasks/task-search'

export const Route = createFileRoute('/_authed/projects/$id/_tabs/_tasks/list')({
  staticData: { crumb: (t) => t.project.list },
  validateSearch: taskSearch,
  component: List,
})

function List() {
  const { messages } = useAppI18n()
  const { id } = Route.useParams()
  const { new: _, ...search } = Route.useSearch()
  const navigate = Route.useNavigate()
  const { data: project } = useSuspenseQuery(projectQuery(id))
  // The last results stay while the next ones come.
  const { data, error } = useQuery({
    ...listQuery(id, search),
    placeholderData: keepPreviousData,
  })
  const onChange = useCallback(
    (change: ListSearch) =>
      void navigate({
        search: (previous) => ({ ...previous, ...change, page: undefined }),
        // One step back leaves the list, not the last letter.
        replace: true,
      }),
    [navigate],
  )
  return (
    <>
      <TaskFilters projectId={id} search={search} onChange={onChange} />
      {error && <FormError message={whyNot(error, messages)} />}
      {!data && !error && <Loading />}
      {data && (
        <>
          <TaskList project={project} tasks={data.tasks} total={data.total} />
          <Pages page={search.page ?? 1} pages={data.pages} />
        </>
      )}
    </>
  )
}

function Pages({ page, pages }: { page: number; pages: number }) {
  const { tasks: t } = useAppI18n().messages
  if (pages < 2 && page === 1) return null
  const to = (target: number, label: string) =>
    target >= 1 && target <= pages ? (
      <Button asChild variant="outline" size="sm">
        <Link
          from={Route.fullPath}
          search={(previous) => ({ ...previous, page: target === 1 ? undefined : target })}
        >
          {label}
        </Link>
      </Button>
    ) : (
      <Button type="button" variant="outline" size="sm" disabled>
        {label}
      </Button>
    )
  return (
    <nav aria-label={t.pages} className="flex items-center justify-between gap-3">
      {to(Math.min(page - 1, pages), t.previousPage)}
      <span className="text-[13px] text-muted-foreground">{t.pageOf(page, pages)}</span>
      {to(page + 1, t.nextPage)}
    </nav>
  )
}
