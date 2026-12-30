# Interview Prep Site Plan

Rebuild the system design checklist into a study site for front end system design interviews.
Every checklist topic gets its own cheatsheet page with examples, diagrams and animations, plus study tools.

## Decisions

- Depth: each topic is a one-screen cheatsheet, followed by a collapsed "Deep dive" section.
- Visuals: every topic page has a visual panel next to the cheatsheet with an animation, a diagram or a code example.
- Language: English and Vietnamese content are both required for every topic and section overview.
  The English-fallback notice used during Phase 6 was removed once every translation existed; a missing translation now fails the build.
- The full completion goal includes Vietnamese topic content and section overviews after the core phases.
- Case studies remain out of scope.
- Content is original. The GreatFrontEnd cheatsheet only provides the checklist structure and is credited as the source.

## Information architecture

All routes also exist under `/vi`.

| Route                 | Content                                                                    |
| --------------------- | -------------------------------------------------------------------------- |
| `/`                   | Dashboard: overall progress, the 14 sections, topics marked "review again" |
| `/sections/[section]` | Section overview, topic list, quick comparison table                       |
| `/topics/[topic]`     | Topic cheatsheet                                                           |
| `/framework`          | RADIO interview framework                                                  |
| `/flashcards`         | Quick review built from the interview questions of each topic              |

Topics listed in two sections (Optimistic updates, Heading hierarchy, Infinite scrolling, Event sourcing) get a single page that both sections link to.

## Topic page

On desktop the page has two columns.
The left column holds the cheatsheet and must fit one screen: TL;DR (max 3 sentences), key points (max 5), trade-offs table, interview questions.
The right column is a sticky visual panel with Animation, Diagram and Code tabs.
On mobile the visual panel sits below the TL;DR.
A collapsed "Deep dive" section at the bottom covers how it works in detail, edge cases, common mistakes and references.

Animations are used where motion explains timing or ordering, such as polling vs WebSocket, debounce vs throttle, retries with backoff, race conditions, loading waterfalls and list virtualization.
They have Play, Pause and Step controls with a caption per step, and they do not autoplay when the user prefers reduced motion.
Other topics use a static diagram or a code example, declared in the topic frontmatter.

## Technical approach

- Structure: `src/lib/topics/registry.ts` lists the 14 sections and their topic slugs in reading order. It is the single source of truth for navigation, progress and routes.
- Content: `content/topics/<slug>.mdx` in English and `content/topics/<slug>.vi.mdx` for a translation, with frontmatter (`description`, `visual`) validated by Zod.
- Topic and section titles live in the `Topics` and `Sections` messages, so navigation is translated even before content is.
- Content tests fail when a file does not match a registry topic, a translation has no English file, or frontmatter is invalid. A test that every topic has English content is added once Phase 3 is done.
- Progress store v2 keys progress by topic, with the states not started, learned and review again, and migrates v1 data.
- All pages are statically generated; only progress, search and flashcards run on the client.
- SEO: per-page metadata, `hreflang` alternates, `sitemap.ts`, JSON-LD and Open Graph images.
- Tests: Vitest and Testing Library for units, content tests for the content rules, Playwright for the main user flows, all in CI.

## Phases

| Phase                 | Work                                                                                                        | Done when                                                                       |
| --------------------- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| 0. Foundations        | Commit current work, this plan, Vitest and Playwright in CI, Fumadocs spike, one animation prototype (done) | Tests run in CI, content pipeline and visual approach decided                   |
| 1. Site skeleton      | Layout, routes, topic registry, progress store v2, dashboard (done)                                         | Every route renders with placeholder content and tests pass                     |
| 2. Template and pilot | Two-column topic layout, visual components, the full Real-time updates section (done)                       | The user reviews depth and tone before more content is written                  |
| 3. English content    | The remaining 13 sections, one or two sections per PR (done)                                                | All 14 sections are written                                                     |
| 4. Study tools        | RADIO guide, Cmd+K search, flashcards, "review again" filter (done)                                         | All study flows work in both UI locales with keyboard and mobile coverage       |
| 5. Polish             | Core Web Vitals, accessibility audit, production SEO and Open Graph images (done)                           | Documented performance/accessibility evidence and validated production metadata |
| 6. Vietnamese content | Vietnamese topic pages and section overviews (done)                                                         | All 81 topics and 14 overviews translated, with language and layout checks      |
| Later                 | Case studies                                                                                                | Outside the current completion goal                                             |

## Phase 0 findings

### Content pipeline: headless Fumadocs

Decision: use `fumadocs-core` 16 and `fumadocs-mdx` 15 through the macro API, without `fumadocs-ui`.

- Setup: `defineDocs` from `fumadocs-mdx/macro` in `src/lib/source.ts`, and `createMDX()` from `fumadocs-mdx/next` wrapping the Next config. No generated `.source` folder or tsconfig alias is needed.
- A spike verified a Next 16 Turbopack build with React Compiler and next-intl, static generation through `generateStaticParams`, and 404 for unknown slugs.
- The spike also verified that a Zod frontmatter extension is typed end to end, client components inside MDX hydrate, and GFM tables and Shiki highlighting (light and dark) work out of the box.
- Leave `macro.include` at its default. A narrow pattern such as `src/lib/source.ts` does not match Turbopack rule keys and the build fails.
- i18n uses `parser: 'dot'`: `websockets.mdx` is English and `websockets.vi.mdx` is Vietnamese.
- A missing translation falls back to English automatically, but `page.locale` still reports `vi`. Detect the fallback with `page.data !== source.getPage(slugs, 'en')?.data` to show the "not translated yet" notice.
- `fumadocs-ui` is not used because the two-column topic layout is custom and it brings its own design system; pages use shadcn/ui instead.
- Unit tests cannot import the macro directly, since it needs the bundler or the `fumadocs-mdx` Node loader. Phase 1 decides how content rule tests load files.
- `fumadocs-core` ships a static search server, to be evaluated for Cmd+K search in Phase 4.
- `fumadocs-mdx` depends on `esbuild`, which needs `esbuild: true` under `allowBuilds` in `pnpm-workspace.yaml`.

### Visuals: time-driven SVG without an animation library

Decision: animations are React SVG rendered from a pure model at a point in time, driven by a small `usePlayback` hook built on `requestAnimationFrame`.

- Every frame is deterministic, which makes Step, Restart, reduced motion and tests simple, so Motion is not needed.
- The prototype lives in `src/components/visuals/realtime-transport/` and compares short polling with WebSocket.
- It has Play, Pause, Step and Restart controls, captions in a polite live region, live stats, and a bar showing how long each update waits on the server.
- It autoplays once half of it is visible, except when the user prefers reduced motion.
- Static diagrams use the same SVG approach instead of Mermaid, so they share theme tokens and can be animated later.
- The neutral theme has no accent color; data-carrying messages use the foreground color and other messages the muted color. An accent token is revisited in Phase 2.
- `/lab` is a development-only playground that returns 404 in production; it is removed in Phase 2.

### Tooling

- pnpm 11 ignores settings in `.npmrc`, so `saveExact` and `strictPeerDependencies` now live in `pnpm-workspace.yaml`.
- Playwright runs against a production build on port 3100, so it never collides with `pnpm dev`.
- `tsconfig.json` excludes test output folders because `checkJs` would otherwise type-check generated reports during `next build`.

## Phase 1 findings

- Routes: `/`, `/sections/[section]`, `/topics/[topic]`, `/framework` and `/flashcards`, all statically generated for both locales with `dynamicParams = false`.
- Layout: the `(library)` route group adds the sections sidebar on wide screens; small screens get a drawer. Both scroll their own list so the current page stays visible without moving the page.
- A topic shared by two sections has one page and one progress status, and appears in both sections of the dashboard and sidebar.
- The frontmatter summary is named `description`. Fumadocs types `PageData` with only optional fields, and TypeScript's weak type check rejects a schema that shares none of them.
- A server component must not import plain constants from a `'use client'` module, since they arrive as client references. Shared constants live in `src/components/site/constants.ts`.
- The shadcn CLI (4.12, radix-nova style) writes `import { cn } from "cn"` and installs an unrelated `cn` package. After `shadcn add`, remove the package and point the import at `@/lib/utils`.
- The `Dialog` and `Sheet` primitives read their "Close" label from the `Common` messages instead of hard-coding English.
- Accessible names: a link that wraps a card reads its whole text, so section cards use a stretched link with only the title inside it.

## Phase 2 findings

- Topic template: TL;DR (at most 3 sentences), `<VisualPanel>` right after it, Key points (3 to 5), Trade-offs table, 2 to 4 `<InterviewQuestion>`s and a `<DeepDive>` with edge cases, common mistakes and references. Content tests enforce these rules.
- MDX components (`VisualPanel`, `VisualTab`, `InterviewQuestion`, `DeepDive`, visuals) are provided to MDX without imports, from `src/components/mdx/mdx-components.tsx`.
- The two-column layout is pure CSS: MDX hands its `wrapper` the whole document as a single element, so React cannot split out the panel. On `xl` screens `.topic-body:has(> .topic-visual)` becomes a grid with the panel sticky in the second column; on smaller screens the panel stays inline after the TL;DR.
- Prose spacing uses top margins only, because grid items do not collapse margins.
- `html, body { overflow-x: hidden }` from the starter made `body` a scroll container and silently broke every `position: sticky` (header, sidebar, panel). It is now `overflow-x: clip` on `body` only.
  Never set overflow on `html`: the browser then stops applying body's overflow to the viewport, so the scroll lock of an open menu or dialog makes `body` a scroll container and moves the sticky header, and the language menu anchored to it, off screen.
- Section overviews live in `content/sections/<section>.mdx` and render below the topic list, for example the "How to choose" table of Real-time updates.
- The transport animation covers short polling, long polling, SSE and WebSocket, with held requests, the open connection and client-to-server messages, so each topic opens on its own mode and can be compared with the others.
- Code examples in the 25rem panel scroll horizontally; code blocks are focusable so keyboard users can scroll them.
- The development-only `/lab` page is removed.

## Phase 3 progress

| Batch | Sections                        | Topics | Status |
| ----- | ------------------------------- | ------ | ------ |
| 1     | Architecture, State management  | 9      | Merged |
| 2     | Back end APIs, Component APIs   | 9      | Merged |
| 3     | Networking techniques           | 8      | Merged |
| 4     | Performance                     | 14     | Merged |
| 5     | Images, Accessibility           | 12     | Merged |
| 6     | SEO, User experience            | 10     | Merged |
| 7     | Security, i18n, Common patterns | 15     | Merged |

Topics already written in an earlier section are not counted again, such as Optimistic updates under Performance.

Batch 2 adds all five Back end APIs topics and all four Component APIs topics, with a comparison overview for each section.
There are now 81 English topic pages out of 81 unique topics.
Content tests require every registered topic and all fourteen section overviews to remain present.
The new topics reuse `FlowDiagram` and code panels because their main concepts are contracts, ownership and request structure rather than timing.
Batch 2 summaries are checked at a 1440 by 900 desktop viewport with answers and the deep dive collapsed.
From the TL;DR heading to the deep dive, the summary must fit within 820 pixels, leaving space for the sticky header when scrolled into view.
Detailed key points live under "Design details" in the deep dive; the visible bullets stay short enough for quick review.

Batch 3 adds all eight Networking techniques topics and a section overview that explains how their safeguards compose.
`RetryAnimation` compares immediate retries, exponential backoff and full jitter for three clients, using fixed jitter samples for repeatable playback.
`RaceAnimation` compares unguarded completions with a latest-generation guard while both requests finish out of order.
Both animations use the existing playback controls, localized captions and reduced-motion behavior.
Networking summaries use the same 820-pixel desktop height check as Batch 2, with desktop/mobile E2E coverage for navigation, code tabs, disclosures and English fallback.

Batch 4 adds the fourteen new Performance topics and a diagnostic overview; Optimistic updates reuses its Networking page.
`RateAnimation` compares trailing debounce with leading-only throttle on the same numbered input events.
`LoadingAnimation` compares serial resource discovery with resources known early enough to load in parallel, with illustrative task durations.
`VirtualizationAnimation` models a 1,000-item fixed-height list with five visible rows and two overscan rows per side.
The list drawing is a viewport sketch, and its mounted-row counts describe the model rather than a live DOM benchmark.
All three animations reuse deterministic playback, localized captions and reduced-motion behavior.
Performance content uses the same 820-pixel desktop summary check, locale fallback and mobile interaction coverage as earlier batches.

Batch 5 adds all seven Images topics, all five Accessibility topics and an overview for each section.
The new content uses code examples and the existing `FlowDiagram` rather than introducing animations.
Heading hierarchy has one page shared by Accessibility and SEO.
Image examples distinguish source dimensions, CSS slots, art direction, loading priority, preload reuse and text alternatives.
Accessibility examples use native controls where possible and explain ARIA state, keyboard contracts, focus transitions and visual presentation separately.
E2E coverage includes all twelve reading flows and locale fallbacks, the 820-pixel desktop summary limit, keyboard tab/disclosure operation, mobile-drawer focus return and a narrow 320-pixel reading layout.

Batch 6 adds five new SEO topics, five User experience topics and both section overviews.
Heading hierarchy reuses its Accessibility page, and Infinite scrolling is shared with Common patterns at a single URL and progress state.
The new content reuses code panels and `FlowDiagram` for document contracts, request state and recovery decisions.
SEO examples distinguish discovery, indexing, metadata, structured-data eligibility and rendering rather than promising ranking outcomes.
User experience examples distinguish initial loading from refresh, ambiguous writes from confirmed failures, and incremental loading from virtualization.
E2E coverage includes all ten reading flows, delivered descriptions, locale fallbacks, the 820-pixel desktop summary limit, shared Infinite scrolling progress and 320-pixel reading layout.

Batch 7 completes Security, i18n and Common patterns with fifteen new topics and three overviews.
All registered English content is now mandatory, and the topic and section-list placeholder paths are removed.
Common patterns reuses Infinite scrolling and Event sourcing without duplicating their URLs or progress.
The new topics use code and diagrams to explain trust boundaries, language-sensitive presentation, state history, playback and concurrent writes.

### Visual building blocks

- `RealtimeTransportAnimation`: short polling, long polling, SSE and WebSocket.
- `RenderingTimelineAnimation`: CSR, SSR, SSG/ISR and streaming with Server Components, with a browser mock and server, network and browser lanes.
- `RetryAnimation` and `RaceAnimation`: retry scheduling across clients and accepting only the current search result, sharing a request timeline diagram.
- `RateAnimation`, `LoadingAnimation` and `VirtualizationAnimation`: input scheduling, resource discovery and moving list windows.
- `FlowDiagram`: a vertical chain of steps with an optional loop, for topics about structure rather than timing.
- `AnimationFrame` and `useTimelinePlayback` hold what every step-through animation shares, so a new animation only needs a model and a picture.
- The animations originally planned through the Performance batch are implemented.

## Phase 4 progress

- RADIO now has an original guide in both UI languages, with suggested practice pacing, concrete prompts and links to relevant lessons.
- Search evaluates and uses Fumadocs' built-in multilingual static index, exported at `/api/search` and loaded when the search dialog is used.
- The dialog supports the header trigger, Cmd/Ctrl+K, keyboard selection, Escape, focus return and a recoverable index-load failure.
- Flashcards are extracted from the authored `InterviewQuestion` MDX AST, preserving answer paragraphs, code, lists, emphasis and links without evaluating arbitrary expressions.
- Flashcards support section and review filters, answer reveal, previous/next navigation and the existing topic-level progress store.
- The dashboard also filters the checklist to review topics while preserving overall and full-section progress counts.
- Removing a reviewed topic moves focus to the next question, a recovery action or the checklist summary instead of leaving focus on the page body.
- Topic translations were left to Phase 6; until then flashcards kept the actual content language of each lesson.

Phase 4 validation uses a production preview on port 3101 because another worktree owns port 3100.
All 844 unit tests pass with 96.84% line coverage.
All 205 desktop/mobile E2E tests pass, with nine device-specific skips.
The keyboard flow covers section selection, review filtering, empty recovery, answer reveal and previous/next navigation.
Navigation clears the revealed answer even when returning to a previously viewed card.
Desktop and 320-pixel mobile layouts were checked in both themes, including search focus visibility and empty review states.
Standards and spec reviews have no unresolved findings.

A subsequent PR review reproduced skipped questions when a reviewed topic was marked learned from a later card.
The deck now adjusts its index for all removed cards, and browser regressions verify that the next topic starts at its first question.

## Phase 5 progress

- All 196 public pages and 196 Open Graph images now prerender, with `dynamic = 'error'` preventing a silent return to request-time rendering.
- Metadata, canonical URLs, reciprocal language alternatives, the sitemap and escaped JSON-LD share the registry and localized page information.
- Share images use a locally bundled font with Vietnamese glyphs and remain crawlable.
- Production requires a validated canonical origin at build time; explicit `SITE_URL` takes precedence, Vercel can provide its managed production domain, and Docker retains the explicit build argument.
- Accessibility checks cover representative templates and every animation family in both themes on desktop/mobile, plus search and revealed answers.
- Browser audits fixed search naming, text/syntax contrast, 200% text resizing and navigation visibility at responsive boundaries.
- The reproducible performance audit records three Lighthouse mobile lab runs on each of four routes and a separate browser interaction sample.

Detailed measurements, reproduction commands, release configuration and the limits of the lab/accessibility evidence live in [the Phase 5 audit](./PHASE_5_AUDIT.md).
The original Phase 5 validation used an explicit fixture domain; the final Vercel preview validation is recorded below.
No production field Core Web Vitals percentile is claimed.
At the end of Phase 5, the remaining implementation phase was all 81 Vietnamese topic translations and all 14 Vietnamese section overviews.
Phase 5 validation passes 853 unit tests with 94.48% line coverage and 222 E2E tests, with ten device-specific skips.
The final standards and spec reviews have no unresolved findings.

## Phase 6 progress

| Batch | Sections                        | New unique topics | Overviews | Status |
| ----- | ------------------------------- | ----------------- | --------- | ------ |
| 1     | Real-time updates               | 4                 | 1         | Merged |
| 2     | Architecture, State management  | 9                 | 2         | Merged |
| 3     | Back end APIs, Component APIs   | 9                 | 2         | Merged |
| 4     | Networking techniques           | 8                 | 1         | Merged |
| 5     | Performance                     | 14                | 1         | Merged |
| 6     | Images, Accessibility           | 12                | 2         | Merged |
| 7     | SEO, User experience            | 10                | 2         | Merged |
| 8     | Security, i18n, Common patterns | 15                | 3         | Merged |

Vietnamese coverage is now 81 of 81 unique topics and 14 of 14 section overviews on `main`.
Batches 3 and 4 first merged into stacked feature branches, so they reached `main` together with batches 5 to 8 in PR #17.
Shared topics reuse one translation, including Event sourcing under both State management and Common patterns.
Case studies remain outside the completion goal.

Batch 1 translates the four Real-time updates topics and the section overview, the same section that piloted the English template.
Vietnamese pages use fixed headings: Tóm tắt, Ý chính, Cân nhắc, Câu hỏi phỏng vấn and, inside the deep dive, Cơ chế hoạt động, Trường hợp biên, Lỗi thường gặp and Tài liệu tham khảo.
Established English terms such as polling, WebSocket, cursor, jitter and backoff stay in English; the surrounding explanation is Vietnamese.
Code comments and sample strings are translated, while identifiers, APIs and protocol fields stay unchanged.
Reference links keep their English URLs with Vietnamese link text.
Content tests require every lesson and overview in completed Vietnamese sections and check visual types, related topics, question counts, code-block languages, reference URLs and translated heading hierarchy.
Flashcard tests build cards from every topic file, including translations.

Batch 1 validation passed 892 unit tests with 94.48% line coverage and 225 E2E tests, with eleven device-specific skips.
Linux CI rendered text slightly taller than macOS, so a locally measured 819-pixel page failed the 820-pixel limit in CI.
Keep at least one line, about 25 pixels, of local headroom.
The merged Real-time translations retain that headroom.

Batch 2 translates the six Architecture lessons, three State management lessons and both overviews.
Search, flashcards and JSON-LD consume the translated source directly.
Event sourcing remains one URL and one progress state across its two sections.
The text clarifies App Router cache invalidation versus regeneration, supported Server Function references, durable compensating events versus local undo previews, and cache-policy-dependent freshness.
These clarifications follow the linked Next.js, React and Azure primary references.

A browser audit found thirteen early English summaries above the 820-pixel budget.
Batch 2 compacts all thirteen while retaining their detailed key points inside the collapsed deep dive.
A registry-wide desktop E2E now checks every English topic, and the Vietnamese layout check covers all thirteen available translations.
Long code panels receive a viewport height limit only in the wide sticky layout, with keyboard scrolling verified through the tab panel.
Code-only panels have a localized accessible name even when no tab trigger is shown, and focused code panels show the existing semantic focus ring.
Inline mobile code retains its natural page layout.
All 24 distinct reference URLs used by the thirteen translated lessons return HTTP 200.

Batch 2 validation passes the production build, type-check, lint and formatting gates.
All 979 unit tests pass with 94.49% line coverage, and all 235 desktop/mobile E2E tests pass with thirteen device-specific skips.
All 81 English summaries and all 13 available Vietnamese summaries pass the desktop budget.
The newly compacted English summaries stay below 788 pixels locally, and the translated summaries stay below 795 pixels, preserving the Linux CI headroom.
Desktop light/dark and 320-pixel mobile screenshots were checked for code, diagrams and both translated overviews.
The standards review has no findings; the spec review's ISR call-site timing finding was corrected in both languages and rechecked with no unresolved findings.

Batch 3 translates all five Back end APIs lessons, all four Component APIs lessons and their two overviews.
It preserves the original API contracts, code languages and reference URLs while translating explanations, diagrams, example feedback and interview answers.
Identifiers, HTTP headers and GraphQL operation syntax remain intact.
Server-enforced permissions, cursor scope, idempotency and component state ownership retain their explicit boundaries.
Content tests make both translated sections mandatory, and reading tests verify Vietnamese content, schema language, diagrams, code and deep-dive references.
Search and flashcards use the translated authorization question and answer; the former component fallback test now expects actual Vietnamese content.
Desktop summary and 320-pixel reading checks cover all 22 available Vietnamese lessons.

Batch 3 validation passes the production build, type-check, lint and formatting gates.
All 1,066 unit tests pass with 94.49% line coverage, and all 239 desktop/mobile E2E tests pass with thirteen device-specific skips.
The nine new Vietnamese summaries measure at most 782 pixels locally, preserving the Linux CI headroom.
All 32 distinct reference URLs in this batch return HTTP 200.
Desktop light/dark and 320-pixel mobile screenshots were checked for API diagrams, code and both section overviews.
Standards and spec reviews report zero actionable findings.

Batch 4 translates all eight Networking lessons and the section overview.
Retry and race-condition examples reuse the existing localized animations.
The content distinguishes request cancellation from server rollback, debounce from result guards, per-attempt timeout from overall deadlines, and local persistence from server confirmation.
HTTP cache headers, retry budgets, generation counters and outbox identifiers retain the original contracts.
Optimistic updates reuses one translated URL and progress state in both Networking and Performance.
Content and browser tests require the translated section, and Vietnamese search and flashcards exercise the offline recovery material.

Batch 4 validation passes the production build, type-check, lint and formatting gates.
All 1,141 unit tests pass with 94.49% line coverage, and all 247 desktop/mobile E2E tests pass with thirteen device-specific skips.
The eight new Vietnamese summaries measure at most 782 pixels locally.
All 26 distinct reference URLs in this batch return HTTP 200.
Desktop light/dark and 320-pixel mobile screenshots were checked for both animations, offline flow, cache code and the overview.
The search regression now selects the named SSE result for an explicit query instead of assuming its rank in an expanding translated corpus.
Standards and spec reviews report zero actionable findings.

Batch 5 translates the fourteen new Performance lessons and its diagnostic overview.
Optimistic updates reuses the existing Networking translation.
The text preserves distinctions between transferred bytes and execution, resource discovery and priority, cache retention and correctness, and field measurements and lab diagnostics.
Code, diagram explanations, interview answers and reference labels are translated while technical identifiers and API behavior remain intact.
The three Performance animation families retain their existing Vietnamese captions and gain localized step and restart coverage.
Content and reading tests require all Performance translations; search and flashcards exercise the translated Core Web Vitals material.

Batches 6 to 8 translate the remaining 37 lessons and seven overviews: Images, Accessibility, SEO, User experience, Security, i18n and Common patterns.
Heading hierarchy, Infinite scrolling and Event sourcing keep one shared translation and one progress state.
Code samples translate visible strings and comments; the i18n samples also show Vietnamese conventions, such as a plural message with only the `other` category and VND having no minor unit.
Overview text uses the section names shown in the Vietnamese navigation, such as Accessibility and Pattern thường gặp.

With every translation present, the fallback path was removed rather than left untested.
`getTopicContent` throws when a non-default locale would silently receive English, so the build fails instead of publishing English under a Vietnamese URL.
The `translationMissing` message, the fallback notice and the `lang="en"` wrappers on the topic page are gone, and search, flashcards and JSON-LD always report the requested locale.
Content tests now require a translation of every registered lesson and overview for every non-default locale.
The Vietnamese E2E suite derives its topic lists from the registry, checks all 81 summaries against the desktop budget and the 320-pixel layout, and reads every section with translated examples and overviews.

Summary height was checked with a production build at 1440 by 900 before E2E.
Translated TL;DR paragraphs wrap more than English, so several were shortened to two lines; two trade-off tables were shortened where cells wrapped.
All 81 Vietnamese summaries stayed at or below 795 pixels locally, but the CSP summary still exceeded the budget on Linux; the fix is recorded below.
All 111 distinct reference URLs in the new translations return HTTP 200.

### Completion verification

All planned implementation is on `main`: 81 English lessons, 81 Vietnamese lessons and 14 section overviews per locale.
PR #17 merged on 2026-11-29 (Asia/Ho_Chi_Minh) with the type-check, lint, unit, E2E and Vercel checks passing.
Case studies remain outside scope.
The final standards and spec reviews have no unresolved findings.
The overview fallback gap found in review now shares the topic translation guard.
A missing Vietnamese overview was reproduced as an English heading under a Vietnamese URL; removing the same file now fails the production build with its path.

A Linux CI failure exposed a CSP summary above the 820-pixel budget.
The compacted summary preserves the detailed explanation and answers, and a system-font browser regression passes after first reproducing the failure.
The maximum height across all 81 Vietnamese summaries is now 794.375 pixels locally.
Desktop light/dark and 320-pixel visual checks cover CSP, RTL, locale formatting, IME and the i18n overview in addition to the earlier content groups.

The production build, type-check, lint and formatting gates pass.
All 1,628 unit tests pass with 94.49% line coverage, and all 266 desktop/mobile E2E tests pass with fourteen device-specific skips.
A complete HTTP and prerender-manifest audit verifies all 196 public pages and all 196 1200 by 630 Open Graph images, including language, canonical URLs, reciprocal alternatives and authored topic descriptions.
All 214 distinct reference URLs across the Vietnamese lessons return HTTP 200.

The final performance audit runs three cold Lighthouse navigations on six routes, including Vietnamese lesson and flashcard pages, plus separate interaction sessions for each locale.
All eighteen runs score 100, with LCP from 904 to 1055 ms, CLS zero and TBT from 6.5 to 14.5 ms.
The English interaction sample peaks at 56 ms and the Vietnamese sample at 48 ms; these are lab samples rather than field INP measurements.
The [Phase 5 audit](./PHASE_5_AUDIT.md#phase-6-revalidation) records the final corpus measurements and their limits.
Vercel preview builds initially failed because `SITE_URL` was configured only for production.
When it is absent on Vercel, the validated canonical origin now uses `https://` plus `VERCEL_PROJECT_PRODUCTION_URL`; explicit `SITE_URL` still wins and other production platforms still require it.
A production build with the observed Vercel hostname and no `SITE_URL` passes, and environment tests cover the managed origin, explicit precedence, non-Vercel rejection and invalid managed values.
No production field percentile is claimed.
