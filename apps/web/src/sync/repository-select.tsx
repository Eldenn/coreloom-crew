import { useQueries, useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useId } from 'react'
import { FormError } from '@/components/form-error'
import { Field, FieldLabel } from '@/components/ui/field'
import {
  NativeSelect,
  NativeSelectOptGroup,
  NativeSelectOption,
} from '@/components/ui/native-select'
import { type Connection, connectionsQuery, type Repository, repositoriesQuery } from '@/lib/api'
import { useAppI18n } from '@/lib/app-i18n'
import { whyNot } from '@/lib/refusals'
import { hostOf, PLATFORM_NAMES } from '@/platforms/platforms'

export type Choice = { connectionId: number; repository: Repository }

type Props = {
  label: string
  value: Choice | null
  onChange: (choice: Choice | null) => void
}

/** The repositories of the accounts people connected, or how to connect one. */
export function RepositorySelect(props: Props) {
  const { data: connections } = useQuery(connectionsQuery)
  const { source: t } = useAppI18n().messages
  if (!connections) return null
  if (connections.length > 0) return <Repositories connections={connections} {...props} />
  return (
    <p className="m-0 text-[13px] text-muted-foreground">
      {t.noConnection}{' '}
      <Link to="/settings" className="text-primary-text underline">
        {t.openSettings}
      </Link>
    </p>
  )
}

const nameOf = ({ platform, server }: Connection) =>
  platform === 'github' ? PLATFORM_NAMES.github : `${PLATFORM_NAMES.gitlab} · ${hostOf(server)}`

const keyOf = ({ connectionId, repository }: Choice) => `${connectionId}/${repository.id}`

function Repositories({
  connections,
  label,
  value,
  onChange,
}: Props & { connections: Connection[] }) {
  const id = useId()
  const { messages } = useAppI18n()
  const lists = useQueries({ queries: connections.map((one) => repositoriesQuery(one.id)) })
  const groups = connections.map((connection, index) => ({
    connection,
    error: lists[index]?.error ?? null,
    choices: (lists[index]?.data ?? []).map((repository) => ({
      connectionId: connection.id,
      repository,
    })),
  }))
  return (
    <>
      <Field>
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        <NativeSelect
          id={id}
          aria-busy={lists.some(({ isPending }) => isPending)}
          value={value ? keyOf(value) : ''}
          onChange={(event) => {
            const choices = groups.flatMap((group) => group.choices)
            onChange(choices.find((choice) => keyOf(choice) === event.target.value) ?? null)
          }}
        >
          <NativeSelectOption value="">{messages.source.none}</NativeSelectOption>
          {groups.map(({ connection, choices }) => (
            <NativeSelectOptGroup key={connection.id} label={nameOf(connection)}>
              {choices.map((choice) => (
                <NativeSelectOption key={keyOf(choice)} value={keyOf(choice)}>
                  {choice.repository.name}
                </NativeSelectOption>
              ))}
            </NativeSelectOptGroup>
          ))}
        </NativeSelect>
      </Field>
      {groups.map(
        ({ connection, error }) =>
          error && (
            <FormError
              key={connection.id}
              message={`${nameOf(connection)}${messages.source.colon} ${whyNot(error, messages)}`}
            />
          ),
      )}
    </>
  )
}
