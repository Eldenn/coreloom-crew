import vine from '@vinejs/vine'
import { clean } from '#app/platforms/services/ask-platform'

/** What GitHub allows. */
const text = () => vine.string().trim().minLength(1).maxLength(65_536).transform(clean)

export const commentInput = vine.create({ text: text() })

export const COMMENTS_SHOWN = 50

export const listCommentsInput = vine.create({
  /** How many of the last ones. */
  last: vine.number().withoutDecimals().positive().max(10_000).optional(),
})
