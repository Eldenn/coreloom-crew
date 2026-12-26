import type Project from '#app/projects/models/project'

export function serializeProject({ id, name, prefix, description }: Project) {
  return { id, name, prefix, description }
}
