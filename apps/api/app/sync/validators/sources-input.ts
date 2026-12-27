import vine from '@vinejs/vine'

export const linkRepositoryInput = vine.create({
  connectionId: vine.number().withoutDecimals().positive().max(2_147_483_647),
  // Both go in an address: a part made of dots alone would lead elsewhere.
  repository: vine.object({
    id: vine.string().regex(/^\d{1,20}$/),
    name: vine
      .string()
      .maxLength(255)
      .regex(/^(?!\.+(\/|$))[\w.-]+(\/(?!\.+(\/|$))[\w.-]+)+$/),
  }),
})
