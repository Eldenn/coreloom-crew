import { useQuery } from '@tanstack/react-query'
import { SearchIcon, XIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { labelsQuery } from '@/lib/api'
import { useAppI18n } from '@/lib/app-i18n'
import { PRIORITIES, STATES } from './states'
import { type ListSearch, SORTS, STATE_FILTERS } from './task-search'

/** Long enough to write a word. */
const PAUSE = 250

export function TaskFilters({
  projectId,
  search,
  onChange,
}: {
  projectId: string
  search: ListSearch
  /** What changed: the rest stays. */
  onChange: (change: ListSearch) => void
}) {
  const { tasks: t } = useAppI18n().messages
  const { data: labels = [] } = useQuery(labelsQuery(projectId))
  // The one of the address may have left the project since.
  const known = search.label && !labels.includes(search.label) ? [search.label, ...labels] : labels
  const filtered = search.search || search.state || search.priority || search.label
  return (
    <search className="flex flex-wrap items-center gap-2">
      <SearchBox
        value={search.search ?? ''}
        onChange={(text) => onChange({ search: text || undefined })}
      />
      <Filter
        label={t.state}
        value={search.state ?? 'open'}
        options={[
          ['open', t.stateFilters.open],
          ['blocked', t.stateFilters.blocked],
          ['closed', t.stateFilters.closed],
          ['all', t.stateFilters.all],
          ...STATES.map((value): Option => [value, t.states[value]]),
        ]}
        onChange={(value) => onChange({ state: STATE_FILTERS.find((one) => one === value) })}
      />
      <Filter
        label={t.priority}
        value={search.priority ?? ''}
        options={[
          ['', t.everyPriority],
          ...PRIORITIES.map((value): Option => [value, t.priorities[value]]),
        ]}
        onChange={(value) => onChange({ priority: PRIORITIES.find((one) => one === value) })}
      />
      {known.length > 0 && (
        <Filter
          label={t.labels}
          value={search.label ?? ''}
          options={[['', t.everyLabel], ...known.map((value): Option => [value, value])]}
          onChange={(value) => onChange({ label: value || undefined })}
        />
      )}
      <Filter
        label={t.sort}
        value={search.sort ?? 'newest'}
        options={SORTS.map((value) => [value, t.sorts[value]])}
        onChange={(value) => onChange({ sort: SORTS.find((one) => one === value) })}
      />
      {filtered && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() =>
            onChange({ search: undefined, state: undefined, priority: undefined, label: undefined })
          }
        >
          <XIcon aria-hidden="true" />
          {t.clearFilters}
        </Button>
      )}
    </search>
  )
}

type Option = [value: string, label: string]

function Filter({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: Option[]
  onChange: (value: string) => void
}) {
  return (
    <div className="max-w-52">
      <NativeSelect
        size="sm"
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map(([option, text]) => (
          <NativeSelectOption key={option} value={option}>
            {text}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </div>
  )
}

function SearchBox({ value, onChange }: { value: string; onChange: (text: string) => void }) {
  const { tasks: t } = useAppI18n().messages
  const [text, setText] = useState(value)
  const sent = useRef(value)
  // Changed elsewhere, by going back or clearing the filters.
  if (value !== sent.current && value !== text.trim()) {
    sent.current = value
    setText(value)
  }
  useEffect(() => {
    if (text.trim() === sent.current) return
    const timer = setTimeout(() => {
      sent.current = text.trim()
      onChange(sent.current)
    }, PAUSE)
    return () => clearTimeout(timer)
  }, [text, onChange])
  return (
    <div className="relative w-full sm:w-72">
      <SearchIcon
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        type="search"
        aria-label={t.search}
        placeholder={t.search}
        value={text}
        maxLength={200}
        className="h-9 pl-9"
        onChange={(event) => setText(event.target.value)}
      />
    </div>
  )
}
