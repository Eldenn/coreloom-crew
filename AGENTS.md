# AGENTS.md

How to work on Coreloom Crew, for coding agents and people.

## What this is

Projects and tasks for one person, and later for their teams of agents. It is one image: an AdonisJS
API that also serves a React web app, with a PostgreSQL database. Coreloom Hub installs it.

## Map

| Path | What | State |
| --- | --- | --- |
| `apps/api` | AdonisJS 7, Lucid, PostgreSQL | here: accounts, projects, tasks and their link with GitHub and GitLab |
| `apps/web` | Vite, React, TanStack and Coreloom UI: a single-page app, never rendered on the server | here |
| `hub/` | What Coreloom Hub reads to install Crew, and what the image runs | here |

## Rules

- Write code, comments, messages and commits in English, whatever the conversation's language.
- Pin exact versions everywhere: no `latest`, `^` or `~`.
- TypeScript is `strict`: no `any`, no `@ts-ignore`, no `!`, and no `as` to silence the compiler.
- Use named exports, except where a framework requires a default one.
- In `apps/api`, name files in kebab-case, and organize `app/` by domain, then by type:
  `app/health/controllers/health-controller.ts`. What several domains share goes in `app/shared/`.
- In `apps/api`, import a class that is injected as a value, not with `import type`.
- Give each route a name, and call the API through `apps/web/src/lib/api.ts`. Its types come from
  `apps/api/.adonisjs`, written from the routes by `pnpm dev` or `pnpm codegen`: commit it, never edit
  it.
- After a migration, `node ace migration:run` writes `database/schema.ts`, that the models extend:
  commit it, never edit it.
- Test the API on a real PostgreSQL, never on a stand-in. Coreloom Auth has one, in
  `@coreloom-auth/adonis/testing`.
- Build interfaces with [Coreloom UI](https://github.com/Eldenn/coreloom-ui), and give every new
  string in English and French. `apps/web/src/components/ui`, the `app-*`, `command-menu`, `kanban`, `nav-user`,
  `settings-section` and `theme-toggle` blocks, `src/hooks` and `src/lib/{icon,initials,link}` come from there: change them there first.
  `src/lib/i18n.tsx`, `ui/form.tsx` and `ui/markdown.tsx` are cut down to what Crew uses.
- A synchronization can stop anywhere: `task_issues` holds what the platform said last, and the next
  one sends or takes what differs. `issue_comments` does the same for the comments. Never create an
  issue unless people ask for it, and delete a comment there only when someone deleted that comment.
- Every change to a task goes in its history, in the same transaction (`app/history`). An event is never
  changed, nor removed before its task. `app/events` would belong to AdonisJS.
- Texts from GitHub and GitLab are written by anyone: show them with `ui/markdown.tsx` only, which drops
  the HTML and never loads an image.
- An installed Crew applies the migrations when it starts: never change one that was released.
- Comment only to explain why.

## Security

- The browser never receives a token: the session is in an `HttpOnly` cookie, and its content in the
  database, so that signing out of another app closes it.
- An account is known by its id at Coreloom Auth, never by its email.
- Another app is on the same site as Crew: keep `SameOriginMiddleware` on every route.
- What belongs to someone else answers 404, never 403.
- `hub/compose.yaml` may only hold what the Hub allows: its CI job says what it refuses.
- The token of a platform is encrypted in the database. It never goes back to the browser, and only
  to the address of its platform.
- People give the address of their GitLab: only over HTTPS, and never follow where it redirects. Without
  that, Crew would ask what only answers inside its network.
- Never commit a secret or a `.env` file, and never write a secret in a log.

## Git

- Work on a branch, one subject per pull request, and never push to `main`.
- Write Conventional Commits: `type(scope): summary`.
- Never rewrite pushed history.
- Add a changeset to every pull request: see `.changeset/README.md`. Never raise a version by hand.

## Before a pull request

```bash
pnpm lint && pnpm check-types && pnpm test && pnpm build
```

Then `pnpm test:e2e`, on what was built. When `hub/`, `scripts/`, the migrations or the `Dockerfile`
change, also run `pnpm test:hub`. `pnpm test:installed` does the whole journey, with the published Hub
and Coreloom Auth: the CI runs it.
