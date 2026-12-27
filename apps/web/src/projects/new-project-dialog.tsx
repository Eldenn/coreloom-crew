import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { FormError } from '@/components/form-error'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useAppForm } from '@/components/ui/form'
import { createProject, linkRepository, projectsQuery, refusalOf } from '@/lib/api'
import { useAppI18n } from '@/lib/app-i18n'
import { type Choice, RepositorySelect } from '@/sync/repository-select'
import { suggestPrefix } from './prefix'
import { projectSchema } from './project-schema'

export function NewProjectDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { projects: t } = useAppI18n().messages
  return (
    <Dialog open={open} onOpenChange={(next) => next || onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t.create}</DialogTitle>
          <DialogDescription>{t.createDescription}</DialogDescription>
        </DialogHeader>
        <NewProjectForm />
      </DialogContent>
    </Dialog>
  )
}

function NewProjectForm() {
  const { messages } = useAppI18n()
  const { projects: t, source, cancel, notSaved } = messages
  const [choice, setChoice] = useState<Choice | null>(null)
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const creating = useMutation({
    mutationFn: createProject,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: projectsQuery.queryKey }),
  })
  const taken = refusalOf(creating.error) === 'prefix_taken'
  const form = useAppForm({
    defaultValues: { name: '', prefix: '', description: '' },
    validators: { onChange: projectSchema(messages) },
    onSubmit: async ({ value, formApi }) => {
      try {
        const project = await creating.mutateAsync(value)
        const params = { id: String(project.id) }
        const linked =
          choice && linkRepository(params.id, choice.connectionId, choice.repository.name)
        const failed = await linked?.then(
          () => false,
          () => true,
        )
        // Going back leads to the list, not to this dialog.
        await navigate({
          // Without its repository, the project is there all the same: its settings can link it.
          to: failed ? '/projects/$id/settings' : '/projects/$id',
          params,
          replace: true,
        })
      } catch (error) {
        if (refusalOf(error) !== 'prefix_taken') return
        formApi.setFieldMeta('prefix', (meta) => ({
          ...meta,
          errorMap: { ...meta.errorMap, onSubmit: t.form.prefixTaken },
        }))
      }
    },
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
      <RepositorySelect
        label={source.chooseOptional}
        value={choice}
        onChange={(next) => {
          setChoice(next)
          if (!next) return
          const { name, description } = next.repository
          const [, title = name] = name.split('/')
          form.setFieldValue('name', title)
          form.setFieldValue('description', description ?? '')
        }}
      />
      <form.AppField
        name="name"
        listeners={{
          onChange: ({ value }) => {
            // Until people choose their own.
            if (form.getFieldMeta('prefix')?.isBlurred) return
            form.setFieldValue('prefix', suggestPrefix(value), { dontUpdateMeta: true })
          },
        }}
      >
        {(field) => <field.TextField label={t.form.name} autoComplete="off" />}
      </form.AppField>
      <form.AppField name="prefix">
        {(field) => (
          <field.TextField
            label={t.form.prefix}
            description={t.form.prefixHint}
            autoComplete="off"
            spellCheck={false}
            maxLength={10}
            className="[&_input]:font-mono [&_input]:uppercase"
          />
        )}
      </form.AppField>
      <form.AppField name="description">
        {(field) => <field.TextareaField label={t.form.description} />}
      </form.AppField>
      <FormError message={creating.isError && !taken ? notSaved : null} />
      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="ghost">
            {cancel}
          </Button>
        </DialogClose>
        <form.AppForm>
          <form.SubmitButton>{t.createSubmit}</form.SubmitButton>
        </form.AppForm>
      </DialogFooter>
    </form>
  )
}
