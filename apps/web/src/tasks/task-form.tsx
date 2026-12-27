import type { ReactNode } from 'react'
import { z } from 'zod'
import { FormError } from '@/components/form-error'
import { Button } from '@/components/ui/button'
import { DialogClose, DialogFooter } from '@/components/ui/dialog'
import { useAppForm } from '@/components/ui/form'
import { useAppI18n } from '@/lib/app-i18n'

type Values = { title: string; description: string }

/** What a task says, in a dialog. */
export function TaskForm({
  initial,
  submit,
  error,
  onSubmit,
}: {
  initial: Values
  submit: ReactNode
  error: string | null
  onSubmit: (values: Values) => Promise<unknown>
}) {
  const { tasks, cancel } = useAppI18n().messages
  const { form: t } = tasks
  const form = useAppForm({
    defaultValues: initial,
    validators: {
      onChange: z.object({
        title: z.string().trim().min(1, t.titleMissing).max(256, t.titleTooLong),
        description: z.string().trim().max(65_536, t.descriptionTooLong),
      }),
    },
    // The caller says why it failed.
    onSubmit: ({ value }) => onSubmit(value).catch(() => {}),
  })
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        void form.handleSubmit()
      }}
    >
      <form.AppField name="title">
        {(field) => <field.TextField label={t.title} autoComplete="off" />}
      </form.AppField>
      <form.AppField name="description">
        {(field) => (
          <field.TextareaField
            label={t.descriptionOptional}
            className="[&_textarea]:max-h-[40vh] [&_textarea]:min-h-32"
          />
        )}
      </form.AppField>
      <FormError message={error} />
      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="ghost">
            {cancel}
          </Button>
        </DialogClose>
        <form.AppForm>
          <form.SubmitButton>{submit}</form.SubmitButton>
        </form.AppForm>
      </DialogFooter>
    </form>
  )
}
