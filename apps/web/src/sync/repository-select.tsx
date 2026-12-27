import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useId } from 'react'
import { FormError } from '@/components/form-error'
import { Field, FieldLabel } from '@/components/ui/field'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { connectionsQuery, type Repository, repositoriesQuery } from '@/lib/api'
import { useAppI18n } from '@/lib/app-i18n'
import { whyNot } from '@/lib/refusals'

export type Choice = { connectionId: number; repository: Repository }

/** The repositories of the account people connected, or how to connect it. */
export function RepositorySelect({
  label,
  value,
  onChange,
}: {
  label: string
  value: Choice | null
  onChange: (choice: Choice | null) => void
}) {
  const { data: connections } = useQuery(connectionsQuery)
  const { source: t } = useAppI18n().messages
  const connection = connections?.[0]
  if (connection) {
    return (
      <Repositories connectionId={connection.id} label={label} value={value} onChange={onChange} />
    )
  }
  if (!connections) return null
  return (
    <p className="m-0 text-[13px] text-muted-foreground">
      {t.noConnection}{' '}
      <Link to="/settings" className="text-primary-text underline">
        {t.openSettings}
      </Link>
    </p>
  )
}

function Repositories({
  connectionId,
  label,
  value,
  onChange,
}: {
  connectionId: number
  label: string
  value: Choice | null
  onChange: (choice: Choice | null) => void
}) {
  const id = useId()
  const { messages } = useAppI18n()
  const { data: repositories = [], isPending, error } = useQuery(repositoriesQuery(connectionId))
  if (error) return <FormError message={whyNot(error, messages)} />
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <NativeSelect
        id={id}
        aria-busy={isPending}
        value={value?.repository.id ?? ''}
        onChange={(event) => {
          const repository = repositories.find((one) => one.id === event.target.value)
          onChange(repository ? { connectionId, repository } : null)
        }}
      >
        <NativeSelectOption value="">{messages.source.none}</NativeSelectOption>
        {repositories.map((repository) => (
          <NativeSelectOption key={repository.id} value={repository.id}>
            {repository.name}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </Field>
  )
}
