import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, useNavigate, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { FormError } from '@/components/form-error'
import { DangerZone, SettingsSection } from '@/components/settings-section'
import { useAppForm } from '@/components/ui/form'
import { deleteProject, projectQuery, projectsQuery, updateProject } from '@/lib/api'
import { useAppI18n } from '@/lib/app-i18n'
import { projectSchema } from '@/projects/project-schema'
import { SourceSettings } from '@/sync/source-settings'

export const Route = createFileRoute('/_authed/projects/$id/_tabs/settings')({
  staticData: { crumb: (t) => t.project.settings },
  component: ProjectSettings,
})

function ProjectSettings() {
  const { id } = Route.useParams()
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <GeneralSettings />
      <SourceSettings projectId={id} />
      <DeleteProject />
    </div>
  )
}

function GeneralSettings() {
  const { messages } = useAppI18n()
  const { projects, project: t, save, saved, notSaved } = messages
  const { id } = Route.useParams()
  const { data: project } = useSuspenseQuery(projectQuery(id))
  const queryClient = useQueryClient()
  const router = useRouter()
  const saving = useMutation({
    mutationFn: (value: { name: string; description: string }) => updateProject(project.id, value),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: projectsQuery.queryKey })
      // The name is also in the breadcrumb.
      await router.invalidate()
    },
  })
  const form = useAppForm({
    defaultValues: { name: project.name, description: project.description ?? '' },
    validators: { onChange: projectSchema(messages).omit({ prefix: true }) },
    listeners: { onChange: () => saving.reset() },
    onSubmit: ({ value }) => saving.mutateAsync(value).catch(() => {}),
  })
  return (
    <SettingsSection
      title={t.general}
      form={form}
      submitLabel={save}
      footer={<span role="status">{saving.isSuccess && saved}</span>}
    >
      <form.AppField name="name">
        {(field) => <field.TextField label={projects.form.name} autoComplete="off" />}
      </form.AppField>
      <form.AppField name="description">
        {(field) => <field.TextareaField label={projects.form.description} />}
      </form.AppField>
      <p className="text-[13px] text-muted-foreground">
        {projects.form.prefix} <span className="font-mono text-foreground">{project.prefix}</span>.{' '}
        {projects.form.prefixFixed}
      </p>
      <FormError message={saving.isError ? notSaved : null} />
    </SettingsSection>
  )
}

function DeleteProject() {
  const { project: t } = useAppI18n().messages
  const { id } = Route.useParams()
  const { data: project } = useSuspenseQuery(projectQuery(id))
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [failure, setFailure] = useState(false)
  const { mutate, isPending } = useMutation({
    mutationFn: () => deleteProject(project.id),
    onMutate: () => setFailure(false),
    onError: () => setFailure(true),
    onSuccess: async () => {
      await navigate({ to: '/projects' })
      // After the page of the project is gone: it would ask for it again.
      queryClient.removeQueries({ queryKey: projectQuery(id).queryKey })
      await queryClient.invalidateQueries({ queryKey: projectsQuery.queryKey })
    },
  })
  return (
    <>
      <DangerZone
        description={t.deleteDescription}
        actionLabel={t.delete}
        confirmTitle={t.deleteTitle(project.name)}
        confirmDescription={t.deleteDescription}
        resourceName={project.name}
        pending={isPending}
        onConfirm={() => mutate()}
      />
      <FormError message={failure ? t.notDeleted : null} />
    </>
  )
}
