import { useMutation, useQueryClient } from '@tanstack/react-query'
import { RefreshCwIcon } from 'lucide-react'
import { FormError } from '@/components/form-error'
import { Button } from '@/components/ui/button'
import { type Source, sourceQuery, syncNow } from '@/lib/api'
import { useAppI18n } from '@/lib/app-i18n'
import { refusalText, whyNot } from '@/lib/refusals'
import { cn } from '@/lib/utils'
import { PLATFORM_NAMES } from '@/platforms/platforms'
import { ago } from './ago'

/** Where the tasks of a project come from, and since when. */
export function SourceStatus({ projectId, source }: { projectId: string; source: Source }) {
  const { locale, messages } = useAppI18n()
  const { source: t } = messages
  const queryClient = useQueryClient()
  const syncing = useMutation({
    mutationFn: () => syncNow(projectId),
    onSuccess: async (next) => {
      const { queryKey } = sourceQuery(projectId)
      // One asked before would put back what it was.
      await queryClient.cancelQueries({ queryKey })
      queryClient.setQueryData(queryKey, next)
    },
  })
  const busy = source.syncing || syncing.isPending
  const when = source.syncedAt === null ? null : ago(source.syncedAt, Date.now(), locale)
  const problem = syncing.isError
    ? whyNot(syncing.error, messages)
    : source.error && refusalText(source.error, messages)
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted-foreground">
        <a
          href={source.url}
          target="_blank"
          rel="noreferrer"
          className="wrap-anywhere text-foreground underline"
        >
          {PLATFORM_NAMES[source.platform]} · {source.repository}
        </a>
        <span role="status">
          {busy ? t.syncing : when === null ? t.neverSynced : t.synced(when)}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-disabled={busy}
          onClick={() => busy || syncing.mutate()}
        >
          <RefreshCwIcon aria-hidden="true" className={cn(busy && 'motion-safe:animate-spin')} />
          {t.sync}
        </Button>
      </div>
      {!busy && <FormError message={problem && `${t.problem} ${problem}`} />}
    </div>
  )
}
