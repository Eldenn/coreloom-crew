import vine from '@vinejs/vine'

export const EVENTS_SHOWN = 10

export const listEventsInput = vine.create({
  /** How many of the last ones. */
  last: vine.number().withoutDecimals().positive().max(10_000).optional(),
})
