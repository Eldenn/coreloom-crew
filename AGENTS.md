# AGENTS.md

How to work on Coreloom Crew, for coding agents and people.

## What this is

Projects and tasks for one person, and later for their teams of agents. It is one image: an AdonisJS
API that also serves a React web app, with a PostgreSQL database. Coreloom Hub installs it.

## Map

| Path | What | State |
| --- | --- | --- |
| `apps/api` | AdonisJS 7, Lucid, PostgreSQL | here, without accounts or tasks |
| `apps/web` | Vite, React, TanStack and Coreloom UI: a single-page app, never rendered on the server | here |
| `hub/` | What Coreloom Hub reads to install Crew, and what the image runs | here |
| Accounts | Sign-in with Coreloom Auth, through `@coreloom-auth/adonis` | next |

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
- Test the API on a real PostgreSQL, never on a stand-in.
- Build interfaces with [Coreloom UI](https://github.com/Eldenn/coreloom-ui), and give every new
  string in English and French. `apps/web/src/components/ui` comes from there: change it there first.
  `src/lib/i18n.tsx` is cut down to the texts these components read.
- An installed Crew applies the migrations when it starts: never change one that was released.
- Comment only to explain why.

## Security

- The browser never receives a token: the session is in an `HttpOnly` cookie.
- `hub/compose.yaml` may only hold what the Hub allows: its CI job says what it refuses.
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

When `hub/`, `scripts/`, `apps/web` or the `Dockerfile` changes, also run `pnpm test:hub`.
