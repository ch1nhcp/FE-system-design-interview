# Front End System Design Interview Prep

A bilingual study site for front end system design interviews, with 81 topic cheatsheets across 14 sections in English and Vietnamese.

## Study tools

| English route         | Vietnamese route         | What you can do                                                    |
| --------------------- | ------------------------ | ------------------------------------------------------------------ |
| `/`                   | `/vi`                    | Track what you've learned and see which topics to review again.    |
| `/sections/[section]` | `/vi/sections/[section]` | Read a section overview and browse its topics.                     |
| `/topics/[topic]`     | `/vi/topics/[topic]`     | Study a cheatsheet with visuals, interview questions and examples. |
| `/framework`          | `/vi/framework`          | Plan an interview answer with the RADIO framework.                 |
| `/flashcards`         | `/vi/flashcards`         | Practice interview questions by section or review status.          |

Use the Search button or Cmd/Ctrl+K to find topics in the current language.
Progress is saved in the current browser and shared between both languages, so switching languages keeps your checklist.
Use the language switcher to choose English or Vietnamese.

## Run locally

Use Node.js 24 (see [`.nvmrc`](./.nvmrc)) and pnpm 11.9.0 (pinned in [`package.json`](./package.json)).

```bash
pnpm install
pnpm dev
```

Open [the English dashboard](http://localhost:3000) or [the Vietnamese dashboard](http://localhost:3000/vi).
Development defaults to `http://localhost:3000` for the canonical origin.

## Edit study content

1. Register new topic and section slugs in [the topic registry](./src/lib/topics/registry.ts), which sets section membership and reading order.
2. Write English MDX in [`content/topics/`](./content/topics) or [`content/sections/`](./content/sections) and add the Vietnamese version alongside it as `<slug>.vi.mdx`.
3. Add or update topic titles and section titles and descriptions in both [message files](./src/messages).
4. For topics, set `description` and `visual` in frontmatter and use `related` for optional links to other registered topics.
5. Give each topic two to four `InterviewQuestion` blocks with literal question strings and Markdown answers.

The production build requires both languages for every registered topic and section.
Fumadocs compiles the MDX and builds a search index for each language, and the flashcard deck uses the interview questions from the same MDX.
See [WebSockets](./content/topics/websockets.mdx) for a complete topic example and [the implementation plan](./docs/PLAN.md) for the content conventions.

## Checks

| Command                  | What it runs                                              |
| ------------------------ | --------------------------------------------------------- |
| `pnpm type-check`        | Next.js type generation and the TypeScript checker.       |
| `pnpm lint`              | Type-aware Oxlint.                                        |
| `pnpm lint:fix`          | Type-aware Oxlint with automatic fixes.                   |
| `pnpm format:check`      | Oxfmt without writing changes.                            |
| `pnpm format`            | Oxfmt with changes written to disk.                       |
| `pnpm test`              | Vitest unit, component and content tests.                 |
| `pnpm test:watch`        | Vitest in watch mode.                                     |
| `pnpm test:coverage`     | Vitest with coverage.                                     |
| `pnpm test:e2e`          | Playwright on desktop and mobile Chromium, including axe. |
| `pnpm audit:performance` | Lighthouse against a running production server.           |

For browser tests, install Chromium once and supply the canonical origin for the production build.
Playwright builds and starts the app at `http://localhost:3100` unless it reuses a server already running there.

```bash
pnpm exec playwright install chromium
SITE_URL=https://study.example.org pnpm test:e2e
```

The performance audit defaults to `http://localhost:3101` and writes reports to `artifacts/performance/`.
Use `AUDIT_BASE_URL` or `AUDIT_OUTPUT_DIR` to override those defaults.
See [the performance and accessibility audit](./docs/PHASE_5_AUDIT.md) for the audit procedure and historical results.

## Production

Set `SITE_URL` to the canonical HTTP(S) origin without a path, credentials, query or fragment.
T3 Env and Zod validate the setting at build time.
See [`.env.example`](./.env.example) for local configuration.

```bash
SITE_URL=https://your-domain.example pnpm build
SITE_URL=https://your-domain.example pnpm start
```

On Vercel, the app uses HTTPS and the managed `VERCEL_PROJECT_PRODUCTION_URL` when `SITE_URL` is unset, including in preview builds.
Outside Vercel, production requires an explicit `SITE_URL`.
The origin is baked into the prerendered metadata, sitemap, structured data and share image URLs, so changes require a rebuild.

### Docker

The [Dockerfile](./Dockerfile) packages Next.js standalone output and retains the build-time `SITE_URL`.
Create an empty `public/` directory on a fresh checkout because the Dockerfile copies it into the runtime image.

```bash
mkdir -p public
docker build --build-arg SITE_URL=https://your-domain.example -t fe-system-design-interview .
docker run --rm -p 3000:3000 fe-system-design-interview
```

## Code map

The site uses Next.js 16 App Router, React 19 with the React Compiler, TypeScript, Tailwind CSS 4 and shadcn/ui with Radix.

- [`src/app/`](./src/app) contains the localized pages, static search index, sitemap and share image routes.
- [`src/lib/content/`](./src/lib/content) loads and validates MDX and derives the study catalog.
- [`src/i18n/`](./src/i18n) configures next-intl routing, with unprefixed English and Vietnamese under `/vi`.
- [`src/stores/`](./src/stores) persists topic progress with Zustand and browser local storage.
- [`src/components/mdx/`](./src/components/mdx) and [`src/components/visuals/`](./src/components/visuals) render cheatsheets, code examples, diagrams and animations.

## License

[MIT](./LICENSE.md).
