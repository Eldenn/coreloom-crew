import vine from '@vinejs/vine'

// It goes in a header.
const token = () =>
  vine
    .string()
    .trim()
    .regex(/^[\x21-\x7e]{1,500}$/)

export const connectGithubInput = vine.create({ token: token() })

export const connectGitlabInput = vine.create({
  // The token travels to it. And without HTTPS, people could reach what only answers inside the
  // network, such as the other containers.
  server: vine
    .string()
    .trim()
    .maxLength(255)
    .regex(/^(https:\/\/[\w.-]+|http:\/\/localhost)(:(\d{1,4}|[1-5]\d{4}))?(\/[\w-]+)*\/?$/i)
    .transform((address) => {
      const { origin, pathname } = new URL(address)
      return `${origin}${pathname.replace(/\/$/, '')}`
    }),
  token: token(),
})
