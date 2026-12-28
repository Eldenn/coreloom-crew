import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ExternalLinkIcon, PencilIcon, Trash2Icon } from 'lucide-react'
import { type ReactNode, useId, useState } from 'react'
import { FormError } from '@/components/form-error'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Markdown } from '@/components/ui/markdown'
import { RelativeTime } from '@/components/ui/relative-time'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import {
  addComment,
  type Comment,
  commentsQuery,
  deleteComment,
  editComment,
  type Task,
  taskQuery,
} from '@/lib/api'
import { useAppI18n } from '@/lib/app-i18n'
import { initials } from '@/lib/initials'
import { whyNot } from '@/lib/refusals'
import { PLATFORM_NAMES } from '@/platforms/platforms'

const MOST = 65_536
const AT_ONCE = 50

/** What people say about a task, here and on the platform of its issue. */
export function Comments({
  projectId,
  task: { number, issue },
}: {
  projectId: string
  task: Task
}) {
  const { tasks: t } = useAppI18n().messages
  const titleId = useId()
  const [last, setLast] = useState(AT_ONCE)
  const { data, isPending, isError } = useQuery({
    ...commentsQuery(projectId, number, last),
    placeholderData: keepPreviousData,
  })
  const platform = issue && PLATFORM_NAMES[issue.platform]
  const earlier = data ? data.total - data.comments.length : 0
  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-4">
      <h2 id={titleId} className="m-0 font-display text-[17px] font-semibold">
        {t.comments}
      </h2>
      {isPending && <Spinner />}
      <FormError message={isError ? t.commentsMissing : null} />
      {data?.total === 0 && <p className="m-0 text-[14px] text-muted-foreground">{t.noComment}</p>}
      {earlier > 0 && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="self-start"
          onClick={() => setLast(last + AT_ONCE)}
        >
          {t.earlierComments(earlier)}
        </Button>
      )}
      {data && data.total > 0 && (
        <ol className="m-0 flex list-none flex-col gap-6 p-0">
          {data.comments.map((comment) => (
            <li key={comment.id}>
              <CommentItem
                projectId={projectId}
                number={number}
                comment={comment}
                platform={platform}
              />
            </li>
          ))}
        </ol>
      )}
      <NewComment projectId={projectId} number={number} platform={platform} />
    </section>
  )
}

/** A change to the comments of a task, that are read again after it. */
function useCommentChange(
  projectId: string,
  number: number,
  mutationFn: (text: string) => Promise<unknown>,
  onSaved?: () => void,
) {
  const { messages } = useAppI18n()
  const queryClient = useQueryClient()
  const { mutate, isPending, error } = useMutation({
    mutationFn,
    onSuccess: async () => {
      const { queryKey } = taskQuery(projectId, String(number))
      await queryClient.invalidateQueries({ queryKey: [...queryKey, 'comments'] })
      onSaved?.()
    },
  })
  return { mutate, isPending, error: error && whyNot(error, messages) }
}

function NewComment({
  projectId,
  number,
  platform,
}: {
  projectId: string
  number: number
  platform: string | null
}) {
  const { tasks: t } = useAppI18n().messages
  // Another one empties the form.
  const [sent, setSent] = useState(0)
  const { mutate, isPending, error } = useCommentChange(
    projectId,
    number,
    (text) => addComment(projectId, number, text),
    () => setSent(sent + 1),
  )
  return (
    <CommentForm
      key={sent}
      label={t.newComment}
      hint={platform ? t.commentShared(platform) : t.commentHint}
      submit={t.addComment}
      focused={sent > 0}
      pending={isPending}
      error={error}
      onSubmit={mutate}
    />
  )
}

function CommentItem({
  projectId,
  number,
  comment: { id, author, mine, text, createdAt, editedAt, url },
  platform,
}: {
  projectId: string
  number: number
  comment: Comment
  platform: string | null
}) {
  const { tasks: t, nameless } = useAppI18n().messages
  const authorId = useId()
  const [editing, setEditing] = useState(false)
  const [edited, setEdited] = useState(false)
  const close = () => {
    setEditing(false)
    setEdited(true)
  }
  const { mutate, isPending, error } = useCommentChange(
    projectId,
    number,
    (next) => editComment(projectId, number, id, next),
    close,
  )
  const name = author ?? (mine ? nameless : t.nobody)
  return (
    <article aria-labelledby={authorId} className="flex gap-3">
      <Avatar aria-hidden="true">
        <AvatarFallback>{initials(name)}</AvatarFallback>
      </Avatar>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex min-h-8 flex-wrap items-center gap-x-2 text-[13px] text-muted-foreground">
          <span id={authorId} className="font-semibold wrap-anywhere text-foreground">
            {name}
          </span>
          {createdAt && <RelativeTime date={createdAt} />}
          {editedAt && <span>· {t.edited}</span>}
          <span className="ml-auto flex">
            {url && platform && (
              <Button asChild variant="ghost" size="icon-sm">
                <a href={url} target="_blank" rel="noreferrer" aria-label={t.seeComment(platform)}>
                  <ExternalLinkIcon aria-hidden="true" />
                </a>
              </Button>
            )}
            {mine && !editing && (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t.editComment}
                  // Gives the focus back once the form is closed.
                  autoFocus={edited}
                  onClick={() => setEditing(true)}
                >
                  <PencilIcon aria-hidden="true" />
                </Button>
                <DeleteComment
                  projectId={projectId}
                  number={number}
                  id={id}
                  description={
                    url && platform ? t.deleteSharedComment(platform) : t.deleteCommentDescription
                  }
                >
                  <Button type="button" variant="ghost" size="icon-sm" aria-label={t.deleteComment}>
                    <Trash2Icon aria-hidden="true" />
                  </Button>
                </DeleteComment>
              </>
            )}
          </span>
        </div>
        {editing ? (
          <CommentForm
            label={t.editComment}
            initial={text}
            submit={t.saveCriterion}
            focused
            pending={isPending}
            error={error}
            onSubmit={mutate}
            onCancel={close}
          />
        ) : (
          <Markdown className="text-[14px]">{text}</Markdown>
        )}
      </div>
    </article>
  )
}

function DeleteComment({
  projectId,
  number,
  id,
  description,
  children,
}: {
  projectId: string
  number: number
  id: number
  description: string
  children: ReactNode
}) {
  const { tasks: t, cancel } = useAppI18n().messages
  const { mutate, isPending, error } = useCommentChange(projectId, number, () =>
    deleteComment(projectId, number, id),
  )
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>{children}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t.deleteCommentTitle}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <FormError message={error} />
        <AlertDialogFooter>
          <AlertDialogCancel>{cancel}</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={isPending}
            onClick={(event) => {
              // Stays open until it is done, to say so when it is not.
              event.preventDefault()
              mutate('')
            }}
          >
            {t.delete}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

function CommentForm({
  label,
  hint,
  submit,
  initial = '',
  focused = false,
  pending,
  error,
  onSubmit,
  onCancel,
}: {
  label: string
  hint?: string
  submit: string
  initial?: string
  focused?: boolean
  pending: boolean
  error: string | null
  onSubmit: (text: string) => void
  onCancel?: () => void
}) {
  const { tasks: t, cancel } = useAppI18n().messages
  const hintId = useId()
  const [text, setText] = useState(initial)
  const tooLong = text.trim().length > MOST
  const send = () => {
    if (!pending && !tooLong && text.trim() !== '') onSubmit(text.trim())
  }
  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        send()
      }}
    >
      <Textarea
        aria-label={label}
        placeholder={label}
        value={text}
        rows={2}
        aria-invalid={tooLong}
        aria-describedby={hint || tooLong ? hintId : undefined}
        // Asked for by the person, who pressed the pencil or has just sent a comment.
        autoFocus={focused}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
            event.preventDefault()
            send()
          }
        }}
      />
      <FormError message={error} />
      <div className="flex flex-wrap items-center gap-2">
        {(hint || tooLong) && (
          <p
            id={hintId}
            className={
              tooLong ? 'm-0 text-[13px] text-destructive' : 'm-0 text-[13px] text-muted-foreground'
            }
          >
            {tooLong ? t.commentTooLong : hint}
          </p>
        )}
        <span className="ml-auto flex gap-2">
          {onCancel && (
            <Button type="button" variant="ghost" onClick={onCancel}>
              {cancel}
            </Button>
          )}
          <Button type="submit" variant="outline" aria-disabled={pending}>
            {pending && <Spinner />}
            {submit}
          </Button>
        </span>
      </div>
    </form>
  )
}
