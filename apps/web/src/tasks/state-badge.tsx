import { Badge, BadgeDot } from '@/components/ui/badge'
import { useAppI18n } from '@/lib/app-i18n'
import type { TaskState } from './states'

const VARIANTS = {
  draft: 'secondary',
  ready: 'default',
  in_progress: 'warning',
  in_review: 'warning',
  done: 'success',
  canceled: 'secondary',
} as const satisfies Record<TaskState, string>

export function StateBadge({ state }: { state: TaskState }) {
  const { tasks: t } = useAppI18n().messages
  return (
    <Badge variant={VARIANTS[state]}>
      <BadgeDot />
      {t.states[state]}
    </Badge>
  )
}
