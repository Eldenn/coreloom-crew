import { useNavigate, useParams } from '@tanstack/react-router'
import { FolderIcon, ListTodoIcon, PlusIcon, SettingsIcon } from 'lucide-react'
import type { CommandMenuGroup } from '@/components/command-menu'
import { type Project, searchTasks } from '@/lib/api'
import { useAppI18n } from '@/lib/app-i18n'

/** What the ⌘K palette offers: every page, what one can create, and the tasks as people type. */
export function useCommands(projects: Pick<Project, 'id' | 'name' | 'prefix'>[]) {
  const { messages: t } = useAppI18n()
  const navigate = useNavigate()
  const { id: current } = useParams({ strict: false })
  const named = projects.map(({ id, name, prefix }) => ({
    id: String(id),
    // The prefix tells apart two projects of the same name.
    label: `${prefix} · ${name}`,
  }))
  // A new task is most often for the project on the screen.
  const nearest = named.toSorted((one, other) => rank(one.id) - rank(other.id))
  function rank(id: string) {
    return id === current ? 0 : 1
  }

  const commands: CommandMenuGroup[] = [
    {
      heading: t.commands.create,
      items: [
        ...nearest.map(({ id, label }) => ({
          label: t.commands.newTask(label),
          icon: PlusIcon,
          onSelect: () =>
            void navigate({ to: '/projects/$id', params: { id }, search: { new: true } }),
        })),
        {
          label: t.projects.create,
          icon: PlusIcon,
          onSelect: () => void navigate({ to: '/projects', search: { new: true } }),
        },
      ],
    },
    {
      heading: t.commands.goTo,
      items: [
        {
          label: t.projects.title,
          icon: FolderIcon,
          onSelect: () => void navigate({ to: '/projects' }),
        },
        ...named.map(({ id, label }) => ({
          label,
          icon: ListTodoIcon,
          onSelect: () => void navigate({ to: '/projects/$id', params: { id } }),
        })),
        {
          label: t.settings.title,
          icon: SettingsIcon,
          onSelect: () => void navigate({ to: '/settings' }),
        },
      ],
    },
  ]

  async function onSearch(query: string): Promise<CommandMenuGroup[]> {
    const tasks = await searchTasks(query)
    if (tasks.length === 0) return []
    return [
      {
        heading: t.commands.tasks,
        items: tasks.map(({ projectId, prefix, number, title }) => ({
          label: `${prefix}-${number} ${title}`,
          icon: ListTodoIcon,
          onSelect: () =>
            void navigate({
              to: '/projects/$id/tasks/$number',
              params: { id: String(projectId), number: String(number) },
            }),
        })),
      },
    ]
  }

  return { commands, onSearch }
}
