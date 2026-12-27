import vine from '@vinejs/vine'
import { PLATFORMS } from '#app/platforms/constants/platform'

export const connectInput = vine.create({
  platform: vine.enum(PLATFORMS),
  // It goes in a header.
  token: vine
    .string()
    .trim()
    .regex(/^[\x21-\x7e]{1,500}$/),
})
