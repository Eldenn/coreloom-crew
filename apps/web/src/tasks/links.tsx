import { ExternalLinkIcon, PlusIcon, XIcon } from 'lucide-react'
import { useId, useState } from 'react'
import { FormError } from '@/components/form-error'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { Task } from '@/lib/api'
import { useAppI18n } from '@/lib/app-i18n'

type TaskLink = Task['links'][number]

/** Pages that say more about a task. */
export function Links({
  links,
  error,
  onChange,
}: {
  links: TaskLink[]
  error: string | null
  onChange: (change: { added?: TaskLink; removed?: number }, onSaved?: () => void) => void
}) {
  const { tasks: t } = useAppI18n().messages
  const titleId = useId()
  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-3">
      <h2 id={titleId} className="m-0 font-display text-[17px] font-semibold">
        {t.links}
      </h2>
      {links.length > 0 && (
        <ul className="flex flex-col">
          {links.map(({ url, label }, index) => (
            <li
              // biome-ignore lint/suspicious/noArrayIndexKey: the same page may be there twice.
              key={index}
              className="flex items-center gap-3 border-b border-border-subtle py-2"
            >
              <a
                href={url}
                target="_blank"
                rel="noreferrer"
                className="min-w-0 flex-1 text-[14px] wrap-anywhere text-primary-text underline"
              >
                {label ?? url}
                <ExternalLinkIcon aria-hidden="true" className="ml-1 inline size-3.5" />
              </a>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={t.removeLink(label ?? url)}
                onClick={() => onChange({ removed: index })}
              >
                <XIcon aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <FormError message={error} />
      <NewLink onAdd={(added, onSaved) => onChange({ added }, onSaved)} />
    </section>
  )
}

function NewLink({ onAdd }: { onAdd: (link: TaskLink, onSaved: () => void) => void }) {
  const { tasks: t } = useAppI18n().messages
  const errorId = useId()
  const [url, setUrl] = useState('')
  const [label, setLabel] = useState('')
  const [wrong, setWrong] = useState(false)
  return (
    <form
      noValidate
      className="flex flex-wrap gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        const parsed = URL.parse(url.trim())
        const safe = parsed?.protocol === 'https:' && parsed.hostname.includes('.')
        setWrong(!safe)
        if (!safe) return
        onAdd({ url: parsed.href, label: label.trim() || null }, () => {
          setUrl('')
          setLabel('')
        })
      }}
    >
      <Input
        type="url"
        aria-label={t.linkAddress}
        placeholder={t.linkAddress}
        aria-invalid={wrong}
        aria-describedby={wrong ? errorId : undefined}
        value={url}
        maxLength={2048}
        autoComplete="off"
        className="min-w-0 flex-2 basis-48"
        onChange={(event) => {
          setUrl(event.target.value)
          setWrong(false)
        }}
      />
      <Input
        aria-label={t.linkLabel}
        placeholder={t.linkLabel}
        value={label}
        maxLength={100}
        autoComplete="off"
        className="min-w-0 flex-1 basis-32"
        onChange={(event) => setLabel(event.target.value)}
      />
      <Button type="submit" variant="outline" size="lg">
        <PlusIcon aria-hidden="true" />
        {t.addLink}
      </Button>
      {wrong && (
        <p id={errorId} role="alert" className="m-0 basis-full text-[13px] text-destructive">
          {t.linkWrong}
        </p>
      )}
    </form>
  )
}
