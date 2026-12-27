import { useQuery } from '@tanstack/react-query'
import { PlusIcon } from 'lucide-react'
import { useId } from 'react'
import { Button } from '@/components/ui/button'
import { Field, FieldLabel } from '@/components/ui/field'
import { TagsInput } from '@/components/ui/tags-input'
import { labelsQuery } from '@/lib/api'
import { useAppI18n } from '@/lib/app-i18n'

const SUGGESTIONS = 6
/** What GitHub allows. */
const LONGEST = 50

/** The labels of a task. The ones of the project are one press away. */
export function Labels({
  projectId,
  labels,
  onChange,
}: {
  projectId: string
  labels: string[]
  onChange: (change: { added: string[]; removed: string[] }) => void
}) {
  const { tasks: t } = useAppI18n().messages
  const id = useId()
  const { data: known = [] } = useQuery(labelsQuery(projectId))
  const others = known.filter((label) => !labels.includes(label)).slice(0, SUGGESTIONS)
  return (
    <Field>
      <FieldLabel htmlFor={id}>{t.labels}</FieldLabel>
      <TagsInput
        id={id}
        value={labels}
        placeholder={t.addLabel}
        transform={(label) => label.trim().slice(0, LONGEST)}
        onValueChange={(next) =>
          onChange({
            added: next.filter((label) => !labels.includes(label)),
            removed: labels.filter((label) => !next.includes(label)),
          })
        }
      />
      {others.length > 0 && (
        <ul aria-label={t.otherLabels} className="flex flex-wrap gap-1">
          {others.map((label) => (
            <li key={label} className="max-w-full">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="max-w-full"
                onClick={() => onChange({ added: [label], removed: [] })}
              >
                <PlusIcon aria-hidden="true" />
                <span className="truncate">{label}</span>
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Field>
  )
}
