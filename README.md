# Coreloom Crew

Projects and tasks, for people and later for their teams of agents.

**Status: just started.** People sign in with [Coreloom Auth](https://github.com/Eldenn/coreloom-auth) and
create their projects and tasks. The issues of a GitHub repository,
or of a GitLab project, become the tasks of a project, and follow each other. A board shows them by state. It will be installed from [Coreloom Hub](https://github.com/Eldenn/coreloom-hub).

## Develop

Needs Node 26.3.0, pnpm 11.5.2 (`mise install` brings both) and Docker.

```bash
pnpm install
pnpm db:up           # PostgreSQL, on port 5434
cp apps/api/.env.example apps/api/.env && (cd apps/api && node ace generate:key)
```

To sign in, run [Coreloom Auth](https://github.com/Eldenn/coreloom-auth) beside it, and copy to
`apps/api/.env` what `pnpm logto:credentials crew` prints there. Then:

```bash
cd apps/api && node ace migration:run && cd ../..
pnpm dev             # http://localhost:5174
```

| Command | What it does |
| --- | --- |
| `pnpm lint`, `pnpm check-types`, `pnpm test`, `pnpm build` | The usual checks. The tests need `pnpm db:up` |
| `pnpm codegen` | Writes the types of the API that the web app uses, after a change of the routes. `pnpm dev` does it too |
| `pnpm build && pnpm test:e2e` | Crew in a browser, on the test database, with a stand-in for Coreloom Auth |
| `pnpm test:hub` | Builds the image and starts it with the files the Hub reads |

## Release

Each pull request says what it changes for people, with `pnpm changeset`. From there, a "version
packages" pull request keeps itself up to date: merging it publishes the image and the release. See
[`.changeset`](.changeset/README.md).

## License

[MIT](LICENSE)
