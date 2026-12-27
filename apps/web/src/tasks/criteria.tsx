import { PencilIcon, PlusIcon, Trash2Icon } from 'lucide-react'
import { useId, useState } from 'react'
import { FormError } from '@/components/form-error'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import type { Task } from '@/lib/api'
import { useAppI18n } from '@/lib/app-i18n'

type Criterion = Task['criteria'][number]

/** How to know that the task is done. Each change saves the whole list. */
export function Criteria({
  criteria,
  pending,
  error,
  onChange,
}: {
  criteria: Criterion[]
  pending: boolean
  error: string | null
  onChange: (criteria: Criterion[], onSaved?: () => void) => void
}) {
  const { tasks: t } = useAppI18n().messages
  const titleId = useId()
  const [editing, setEditing] = useState<number | null>(null)
  // Gives the focus back to the pencil that opened the form.
  const [edited, setEdited] = useState<number | null>(null)
  const replace = (index: number, criterion: Criterion, onSaved?: () => void) =>
    onChange(criteria.with(index, criterion), onSaved)
  const close = () => {
    setEdited(editing)
    setEditing(null)
  }
  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-3">
      <div>
        <h2 id={titleId} className="m-0 font-display text-[17px] font-semibold">
          {t.criteria}
        </h2>
        <p className="m-0 text-[13px] text-muted-foreground">{t.criteriaHint}</p>
      </div>
      {criteria.length > 0 && (
        <ul className="flex flex-col" aria-busy={pending}>
          {criteria.map((criterion, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: two criteria may say the same thing.
            <li key={index} className="flex items-start gap-3 border-b border-border-subtle py-2">
              {editing === index ? (
                <CriterionForm
                  label={t.editCriterion(criterion.text)}
                  submit={t.saveCriterion}
                  initial={criterion.text}
                  onCancel={close}
                  onSubmit={(text) => replace(index, { ...criterion, text }, close)}
                />
              ) : (
                <CriterionLine
                  criterion={criterion}
                  justEdited={edited === index}
                  onToggle={(checked) => replace(index, { ...criterion, checked })}
                  onEdit={() => setEditing(index)}
                  onRemove={() => onChange(criteria.toSpliced(index, 1))}
                />
              )}
            </li>
          ))}
        </ul>
      )}
      <FormError message={error} />
      <CriterionForm
        label={t.newCriterion}
        submit={t.addCriterion}
        onSubmit={(text, clear) => onChange([...criteria, { text, checked: false }], clear)}
      />
    </section>
  )
}

function CriterionLine({
  criterion: { text, checked },
  justEdited,
  onToggle,
  onEdit,
  onRemove,
}: {
  criterion: Criterion
  justEdited: boolean
  onToggle: (checked: boolean) => void
  onEdit: () => void
  onRemove: () => void
}) {
  const { tasks: t } = useAppI18n().messages
  const id = useId()
  return (
    <>
      <Checkbox
        id={id}
        className="mt-1.5"
        checked={checked}
        onCheckedChange={(next) => onToggle(next === true)}
      />
      <label
        htmlFor={id}
        className="min-w-0 flex-1 cursor-pointer py-1 text-[14px] leading-[1.6] wrap-anywhere"
      >
        {text}
      </label>
      <span className="flex">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t.editCriterion(text)}
          autoFocus={justEdited}
          onClick={onEdit}
        >
          <PencilIcon aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t.removeCriterion(text)}
          onClick={onRemove}
        >
          <Trash2Icon aria-hidden="true" />
        </Button>
      </span>
    </>
  )
}

function CriterionForm({
  label,
  submit,
  initial = '',
  onSubmit,
  onCancel,
}: {
  label: string
  submit: string
  initial?: string
  onSubmit: (text: string, clear: () => void) => void
  onCancel?: () => void
}) {
  const { cancel } = useAppI18n().messages
  const [text, setText] = useState(initial)
  return (
    <form
      className="flex flex-1 flex-wrap gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        if (text.trim() !== '') onSubmit(text.trim(), () => setText(''))
      }}
    >
      <Input
        aria-label={label}
        placeholder={onCancel ? undefined : label}
        value={text}
        maxLength={500}
        autoComplete="off"
        // Asked for by the person, who pressed the pencil.
        autoFocus={onCancel !== undefined}
        className="min-w-0 flex-1 basis-48"
        onChange={(event) => setText(event.target.value)}
      />
      <Button type="submit" variant="outline" size="lg">
        {!onCancel && <PlusIcon aria-hidden="true" />}
        {submit}
      </Button>
      {onCancel && (
        <Button type="button" variant="ghost" size="lg" onClick={onCancel}>
          {cancel}
        </Button>
      )}
    </form>
  )
}
