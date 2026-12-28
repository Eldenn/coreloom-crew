import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useId, useState } from 'react'
import { FormError } from '@/components/form-error'
import { Button } from '@/components/ui/button'
import { RelativeTime } from '@/components/ui/relative-time'
import { Spinner } from '@/components/ui/spinner'
import { Timeline, TimelineItem } from '@/components/ui/timeline'
import { historyQuery, type TaskEvent } from '@/lib/api'
import { useAppI18n } from '@/lib/app-i18n'
import { PLATFORM_NAMES } from '@/platforms/platforms'
import { describeChange } from './describe-change'

const AT_FIRST = 10
const MORE = 50

/** What happened to a task, and who did it: someone here, or GitHub and GitLab. */
export function History({ projectId, number }: { projectId: string; number: number }) {
  const { tasks: t } = useAppI18n().messages
  const titleId = useId()
  const [last, setLast] = useState(AT_FIRST)
  const { data, isPending, isError } = useQuery({
    ...historyQuery(projectId, number, last),
    placeholderData: keepPreviousData,
  })
  const older = data ? data.total - data.events.length : 0
  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-4">
      <h2 id={titleId} className="m-0 font-display text-[17px] font-semibold">
        {t.history}
      </h2>
      {isPending && <Spinner />}
      <FormError message={isError ? t.historyMissing : null} />
      {data?.total === 0 && <p className="m-0 text-[14px] text-muted-foreground">{t.noHistory}</p>}
      {data && data.total > 0 && (
        <Timeline aria-labelledby={titleId}>
          {data.events.map((event) => (
            <Event key={event.id} event={event} />
          ))}
        </Timeline>
      )}
      {older > 0 && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="self-start"
          onClick={() => setLast(last + MORE)}
        >
          {t.olderEvents(older)}
        </Button>
      )}
    </section>
  )
}

function Event({ event: { author, platform, change, createdAt } }: { event: TaskEvent }) {
  const { tasks: t, nameless } = useAppI18n().messages
  const person = author ? (author.name ?? nameless) : t.nobody
  return (
    <TimelineItem
      className="wrap-anywhere"
      title={
        <>
          <strong className="font-semibold">{platform ? PLATFORM_NAMES[platform] : person}</strong>{' '}
          {describeChange(change, t).join(', ')}
        </>
      }
      time={createdAt && <RelativeTime date={createdAt} />}
    />
  )
}
