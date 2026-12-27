import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { FormError } from '@/components/form-error'
import { SettingsSection } from '@/components/settings-section'
import { Button } from '@/components/ui/button'
import { linkRepository, sourceQuery, unlinkRepository } from '@/lib/api'
import { useAppI18n } from '@/lib/app-i18n'
import { whyNot } from '@/lib/refusals'
import { type Choice, RepositorySelect } from './repository-select'
import { SourceStatus } from './source-status'
import { useSource } from './use-source'

/** Links a project to a repository, whose issues become its tasks. */
export function SourceSettings({ projectId }: { projectId: string }) {
  const { messages } = useAppI18n()
  const { source: t } = messages
  const source = useSource(projectId)
  const queryClient = useQueryClient()
  const [choice, setChoice] = useState<Choice | null>(null)
  const { queryKey } = sourceQuery(projectId)
  const linking = useMutation({
    mutationFn: ({ connectionId, repository }: Choice) =>
      linkRepository(projectId, connectionId, repository.name),
    onSuccess: async (linked) => {
      await queryClient.cancelQueries({ queryKey })
      queryClient.setQueryData(queryKey, linked)
    },
  })
  const unlinking = useMutation({
    mutationFn: () => unlinkRepository(projectId),
    onSuccess: () => {
      setChoice(null)
      return queryClient.invalidateQueries({ queryKey })
    },
  })
  const error = linking.error ?? unlinking.error
  if (source === undefined) return null
  return (
    <SettingsSection title={t.title} description={t.description}>
      {source ? (
        <>
          <SourceStatus projectId={projectId} source={source} />
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="outline"
              disabled={unlinking.isPending}
              onClick={() => unlinking.mutate()}
            >
              {t.unlink}
            </Button>
            <span className="text-[13px] text-muted-foreground">{t.unlinkHint}</span>
          </div>
        </>
      ) : (
        <>
          <RepositorySelect label={t.choose} value={choice} onChange={setChoice} />
          {choice && (
            <div>
              <Button
                type="button"
                disabled={linking.isPending}
                onClick={() => linking.mutate(choice)}
              >
                {t.link}
              </Button>
            </div>
          )}
        </>
      )}
      <FormError message={error && whyNot(error, messages)} />
    </SettingsSection>
  )
}
