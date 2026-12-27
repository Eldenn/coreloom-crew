import { type RefusalCode, refusalOf } from '@/lib/api'
import type { Messages } from '@/messages'

/** A refusal in words, or that it failed when there is nothing more to say. */
export function refusalText(code: RefusalCode | undefined, messages: Messages): string {
  const texts: Partial<Record<RefusalCode, string>> = messages.refusals
  return (code && texts[code]) ?? messages.notSaved
}

export const whyNot = (error: unknown, messages: Messages) =>
  refusalText(refusalOf(error), messages)
