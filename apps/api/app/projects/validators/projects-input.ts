import vine from '@vinejs/vine'

const name = () => vine.string().trim().minLength(1).maxLength(80)
const description = () => vine.string().trim().maxLength(2000).nullable().optional()

export const createProjectInput = vine.create({
  name: name(),
  /** What the tasks are called by, such as CREW in CREW-12. */
  prefix: vine
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z][A-Z0-9]{1,9}$/),
  description: description(),
})

/** Without the prefix: links written elsewhere, such as in a commit, would lead nowhere. */
export const updateProjectInput = vine.create({
  name: name().optional(),
  description: description(),
})
