'use client'

// Coreloom UI — Markdown, cut down to what Crew shows: descriptions and comments, often written on
// GitHub or GitLab. Without citations, diagrams, streaming nor footnotes of their own. Line breaks
// are kept, as these sites do, and images are links: loading them would tell their site who reads.
import { CheckIcon, CopyIcon } from 'lucide-react'
import * as React from 'react'
import ReactMarkdown, { type Components } from 'react-markdown'
import remarkBreaks from 'remark-breaks'
import remarkGfm from 'remark-gfm'

import { useCoreloomI18n } from '@/lib/i18n'
import { cn } from '@/lib/utils'

function CodeCopy({ code }: { code: string }) {
  const t = useCoreloomI18n().messages.ai.code
  const [copied, setCopied] = React.useState(false)
  React.useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => {
      setCopied(false)
    }, 1400)
    return () => {
      clearTimeout(timer)
    }
  }, [copied])
  return (
    <button
      type="button"
      aria-label={t.copy}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(code)
          setCopied(true)
        } catch {
          /* clipboard unavailable: nothing to confirm */
        }
      }}
      className="inline-flex size-7 cursor-pointer items-center justify-center rounded-sm text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring [&_svg]:size-3.5"
    >
      {copied ? <CheckIcon className="text-success" /> : <CopyIcon />}
    </button>
  )
}

/** The code itself. Long lines scroll sideways; only then does the block take focus, so keyboard users can scroll it. */
function CodeScroll({ code }: { code: string }) {
  const ref = React.useRef<HTMLPreElement>(null)
  const [overflows, setOverflows] = React.useState(false)
  const measure = React.useCallback(() => {
    const pre = ref.current
    if (pre) setOverflows(pre.scrollWidth > pre.clientWidth + 1)
  }, [])
  React.useLayoutEffect(measure, [code, measure])
  React.useEffect(() => {
    const pre = ref.current
    if (!pre) return
    const observer = new ResizeObserver(measure)
    observer.observe(pre)
    return () => {
      observer.disconnect()
    }
  }, [measure])
  return (
    <pre
      ref={ref}
      tabIndex={overflows ? 0 : undefined}
      className="m-0 overflow-x-auto px-3.5 py-3 font-mono text-[12.5px] leading-[1.65] text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring"
    >
      <code>{code}</code>
    </pre>
  )
}

/** A table. A wide one scrolls sideways; only then does its box take focus, with a name. */
function TableScroll(props: React.ComponentProps<'table'>) {
  const t = useCoreloomI18n().messages.dataTable
  const ref = React.useRef<HTMLDivElement>(null)
  const [overflows, setOverflows] = React.useState(false)
  React.useEffect(() => {
    const box = ref.current
    if (!box) return
    const observer = new ResizeObserver(() => {
      setOverflows(box.scrollWidth > box.clientWidth + 1)
    })
    observer.observe(box)
    // The table grows while the answer streams in, without the box changing size.
    if (box.firstElementChild) observer.observe(box.firstElementChild)
    return () => {
      observer.disconnect()
    }
  }, [])
  return (
    <div
      ref={ref}
      role={overflows ? 'group' : undefined}
      aria-label={overflows ? t.scrollable : undefined}
      tabIndex={overflows ? 0 : undefined}
      className="my-3 overflow-x-auto rounded-md border border-border-subtle outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <table className="w-full text-[13px]" {...props} />
    </div>
  )
}

/** A fenced block. */
function CodeBlock({ code, language }: { code: string; language: string | undefined }) {
  const t = useCoreloomI18n().messages.ai.code
  return (
    <figure
      data-slot="markdown-code"
      className="my-3 overflow-hidden rounded-md border border-border bg-inset"
    >
      <figcaption className="flex h-9 items-center justify-between border-b border-border-subtle pr-1 pl-3">
        <span className="font-mono text-[11.5px] text-muted-foreground">
          {language ? t.language(language) : ' '}
        </span>
        <CodeCopy code={code} />
      </figcaption>
      <CodeScroll code={code} />
    </figure>
  )
}

function textOf(node: React.ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join('')
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) return textOf(node.props.children)
  return ''
}

function useComponents(): Components {
  const t = useCoreloomI18n().messages.ai.code
  return React.useMemo<Components>(
    () => ({
      h1: ({ node: _n, ...p }) => (
        <h3
          className="mt-5 mb-2 font-display text-[19px] font-semibold tracking-[-0.015em] text-foreground first:mt-0"
          {...p}
        />
      ),
      h2: ({ node: _n, ...p }) => (
        <h4
          className="mt-5 mb-2 font-display text-[17px] font-semibold text-foreground first:mt-0"
          {...p}
        />
      ),
      h3: ({ node: _n, ...p }) => (
        <h5 className="mt-4 mb-1.5 text-[15px] font-semibold text-foreground first:mt-0" {...p} />
      ),
      h4: ({ node: _n, ...p }) => (
        <h6 className="mt-4 mb-1.5 text-[14px] font-semibold text-foreground first:mt-0" {...p} />
      ),
      p: ({ node: _n, ...p }) => <p className="my-2.5 first:mt-0 last:mb-0" {...p} />,
      ul: ({ node: _n, className, ...p }) => (
        <ul
          className={cn(
            'my-2.5 list-disc space-y-1 pl-5 marker:text-muted-foreground',
            className?.includes('contains-task-list') && 'list-none pl-1',
          )}
          {...p}
        />
      ),
      ol: ({ node: _n, ...p }) => (
        <ol className="my-2.5 list-decimal space-y-1 pl-5 marker:text-muted-foreground" {...p} />
      ),
      li: ({ node: _n, ...p }) => (
        <li className="pl-1 [&>input]:mr-2 [&>input]:align-middle" {...p} />
      ),
      // Task list boxes: read-only, named for screen readers.
      input: ({ node: _n, type, checked, ...p }) =>
        type === 'checkbox' ? (
          <input
            type="checkbox"
            checked={checked}
            readOnly
            aria-label={checked ? t.done : t.todo}
            className="accent-primary"
            {...p}
          />
        ) : (
          <input type={type} {...p} />
        ),
      // Links leave in a new tab; jumps within the answer (footnotes) stay here.
      a: ({ node: _n, href, ...p }) =>
        href?.startsWith('#') ? (
          <a
            href={href}
            className="text-primary-text underline underline-offset-4 hover:no-underline"
            {...p}
          />
        ) : (
          <a
            href={href}
            target="_blank"
            rel="noreferrer noopener"
            className="text-primary-text underline underline-offset-4 hover:no-underline"
            {...p}
          />
        ),
      section: ({ node: _n, className, ...p }) => (
        <section
          className={cn(
            className?.includes('footnotes') &&
              'mt-4 border-t border-border-subtle pt-3 text-[13px] [&_ol]:my-1',
            className,
          )}
          {...p}
        />
      ),
      blockquote: ({ node: _n, ...p }) => (
        <blockquote
          className="my-3 border-l-2 border-border-strong pl-4 text-muted-foreground"
          {...p}
        />
      ),
      hr: () => <hr className="my-4 border-border-subtle" />,
      strong: ({ node: _n, ...p }) => <strong className="font-semibold text-foreground" {...p} />,
      img: ({ node: _n, src, alt }) => (
        <a
          href={typeof src === 'string' ? src : undefined}
          target="_blank"
          rel="noreferrer noopener"
          className="text-primary-text underline underline-offset-4 hover:no-underline"
        >
          {alt || t.image}
        </a>
      ),
      table: ({ node: _n, ...p }) => <TableScroll {...p} />,
      thead: ({ node: _n, ...p }) => <thead className="bg-secondary" {...p} />,
      th: ({ node: _n, ...p }) => (
        <th
          className="border-b border-border-subtle px-3 py-2 text-left font-semibold text-foreground"
          {...p}
        />
      ),
      td: ({ node: _n, ...p }) => (
        <td
          className="border-b border-border-subtle px-3 py-2 align-top [tr:last-child_&]:border-0"
          {...p}
        />
      ),
      // Fenced blocks arrive as <pre><code class="language-x">; inline code as <code> alone.
      pre: ({ node: _n, children }) => {
        const child = React.Children.only(children) as React.ReactElement<{
          className?: string
          children?: React.ReactNode
        }>
        const lang = /language-([\w-]+)/.exec(child.props.className ?? '')?.[1]
        const code = textOf(child.props.children).replace(/\n$/, '')
        return <CodeBlock code={code} language={lang} />
      },
      code: ({ node: _n, className, ...p }) => (
        <code
          className={cn(
            'rounded-[5px] bg-secondary px-1.5 py-0.5 font-mono text-[0.88em] text-foreground',
            className,
          )}
          {...p}
        />
      ),
    }),
    [t],
  )
}

const remarkPlugins = [remarkGfm, remarkBreaks]

function Markdown({ children, className }: { children: string; className?: string }) {
  const components = useComponents()
  // Two texts on one page may both have a first footnote.
  const clobberPrefix = `${React.useId()}-`
  return (
    <div
      data-slot="markdown"
      className={cn('text-[15px] leading-[1.6] wrap-anywhere text-foreground', className)}
    >
      <ReactMarkdown
        remarkPlugins={remarkPlugins}
        remarkRehypeOptions={{ clobberPrefix }}
        components={components}
        skipHtml
      >
        {children}
      </ReactMarkdown>
    </div>
  )
}

export { Markdown }
