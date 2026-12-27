import vine from '@vinejs/vine'

export const linkRepositoryInput = vine.create({
  connectionId: vine.number().withoutDecimals().positive().max(2_147_483_647),
  /** It goes in an address: `..` would lead elsewhere. */
  repository: vine
    .string()
    .regex(/^[\w-]{1,100}\/[\w.-]{1,100}$/)
    .notIn((field) => [
      `${String(field.value).split('/')[0]}/.`,
      `${String(field.value).split('/')[0]}/..`,
    ]),
})
