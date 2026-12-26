# Coreloom Crew

Projects and tasks, for people and later for their teams of agents.

**Status: just started.** The app starts and installs, but holds nothing yet: accounts, projects, then
tasks come next. It will be installed from [Coreloom Hub](https://github.com/Eldenn/coreloom-hub).

## Develop

Needs Node 26.3.0, pnpm 11.5.2 (`mise install` brings both) and Docker.

```bash
pnpm install
pnpm db:up           # PostgreSQL, on port 5434
cp apps/api/.env.example apps/api/.env && (cd apps/api && node ace generate:key)
pnpm dev             # http://localhost:5177
```

| Command | What it does |
| --- | --- |
| `pnpm lint`, `pnpm check-types`, `pnpm test`, `pnpm build` | The usual checks. The tests need `pnpm db:up` |
| `pnpm codegen` | Writes the types of the API that the web app uses, after a change of the routes. `pnpm dev` does it too |
| `pnpm test:hub` | Builds the image, starts it with the files the Hub reads, and opens it in a browser |

## Release

Each pull request says what it changes for people, with `pnpm changeset`. From there, a "version
packages" pull request keeps itself up to date: merging it publishes the image and the release. See
[`.changeset`](.changeset/README.md).

## License

[MIT](LICENSE)
