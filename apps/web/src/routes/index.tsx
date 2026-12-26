import { createFileRoute } from '@tanstack/react-router'
import { ListTodo } from 'lucide-react'
import { MessagePage } from '@/components/message-page'
import { useAppI18n } from '@/lib/app-i18n'

export const Route = createFileRoute('/')({ component: Home })

function Home() {
  const { home } = useAppI18n().messages
  return <MessagePage icon={ListTodo} title={home.title} description={home.description} />
}
