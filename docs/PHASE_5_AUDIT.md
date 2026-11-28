# Phase 5 audit

Recorded on 2026-11-28 against a Next.js 16.2.9 production build, served on port 3101 because another worktree owns port 3100.
The Phase 5 baseline included all 81 English topics and 14 section overviews, with Vietnamese UI and the documented content fallback.
The Phase 6 revalidation below covers the completed Vietnamese corpus and the removal of that fallback.

## Static delivery

The baseline build listed locale pages as dynamic and returned `Cache-Control: private, no-cache, no-store`.
Only four entries existed in the prerender manifest.
Nested layouts now set the validated request locale before rendering translated server components.
The locale root uses `dynamic = 'error'`, so accidental request-only data access fails the build instead of silently switching pages to dynamic rendering.
The build now prerenders all 196 public pages and all 196 share images with no runtime fallback.
The E2E suite checks `x-nextjs-cache: HIT` on representative pages in both locales and requests every URL published in the sitemap.
The locale setup follows [next-intl's static rendering guidance](https://next-intl.dev/docs/routing/setup#static-rendering).

## Performance

Run a production preview, then execute `pnpm audit:performance`.
Use `AUDIT_BASE_URL` to select another preview and `AUDIT_OUTPUT_DIR` to choose the report folder.
The script writes full Lighthouse HTML/JSON reports and a compact summary under the ignored `artifacts/performance/` directory.
It runs three cold navigations per route using Lighthouse 13.6.0's default simulated mobile throttling and Playwright Chromium 159.0.8154.6 on Node.js 24.15.0.

| Route                | Performance score, all three runs | Median LCP | Median CLS | Median TBT |
| -------------------- | --------------------------------- | ---------- | ---------- | ---------- |
| `/`                  | 100                               | 905 ms     | 0          | 8.5 ms     |
| `/topics/websockets` | 100                               | 905 ms     | 0          | 10.5 ms    |
| `/vi/framework`      | 100                               | 905 ms     | 0          | 8 ms       |
| `/flashcards`        | 100                               | 1054 ms    | 0          | 10 ms      |

Across all twelve runs, LCP ranges from 904 to 1056 ms, CLS remains zero and TBT ranges from 7 to 14.5 ms.
An additional unthrottled desktop interaction walkthrough reveals an answer, moves cards, marks a topic for review and types into search.
Its Event Timing observer records 43 event entries at or above the 16 ms observation threshold, with a maximum duration of 48 ms.
This is a laboratory interaction sample, not a field INP measurement.
TBT is a navigation diagnostic, not a replacement for INP.

The [Core Web Vitals targets](https://web.dev/articles/vitals) are LCP at most 2.5 seconds, INP at most 200 ms and CLS at most 0.1 at the 75th percentile of real visits, split by device class.
These local reports establish a reproducible lab baseline and do not establish a production field percentile.
After deployment and sufficient traffic, evaluate the deployed origin through CrUX/PageSpeed Insights or a real-user measurement service.

## Accessibility

`e2e/accessibility.spec.ts` uses axe-core 4.14.1 through Playwright, including WCAG 2 A/AA, 2.1 A/AA, 2.2 AA and best-practice rules.
The matrix covers 13 representative routes in light and dark themes on desktop and mobile, plus expanded flashcards and populated search results.
It includes the dashboard, Vietnamese UI, RADIO, section lists, code panels, diagrams and every animation family.

The initial browser audit reproduced these defects:

- Search displayed a shortcut that was missing from its accessible name.
- Muted text on muted surfaces fell below 4.5:1 contrast.
- Inline code in navigation inherited the insufficient muted contrast.
- The default syntax theme included orange tokens with only 3.48:1 contrast on white.

Search now includes the displayed text in its name and declares its keyboard shortcuts.
The light muted-foreground token is darker, selected search breadcrumbs follow the selected foreground and inline code uses the foreground token.
Shiki now uses its bundled high-contrast GitHub themes in both modes.
No axe violations remain in the checked matrix.

Keyboard walkthroughs cover the skip link, section selection, filter selection, answer reveal, previous/next cards, empty-state recovery, search selection, Escape and focus return.
Existing topic tests also check keyboard-operable disclosures and visual tabs, reduced-motion animation behavior and mobile navigation.
Visual checks cover 320-pixel reflow, desktop reading, visible focus and English/Vietnamese share images, including long titles and Vietnamese diacritics.
Text-only enlargement to 200% exposed clipped header controls and an oversized visual column.
Named container queries now adapt the header, section navigation and reading columns to the available space and root font size.
Regression coverage checks both UI languages at 200% text and the drawer/sidebar transition boundaries at normal and doubled text size.
Automated checks and visual/keyboard walkthroughs do not constitute a complete assistive-technology conformance assessment, as [W3C's evaluation guidance](https://www.w3.org/WAI/test-evaluate/tools/) explains.

## Discovery and release configuration

`SITE_URL` is the canonical origin used by metadata, JSON-LD, the sitemap, robots and share image URLs.
Explicit values reject credentials, paths, queries and fragments.
Outside Vercel, production builds require `SITE_URL`.
On Vercel, an unset `SITE_URL` resolves to HTTPS plus the managed `VERCEL_PROJECT_PRODUCTION_URL`, with the same validation.
This stable production hostname is available even in preview builds, as documented in [Vercel system environment variables](https://vercel.com/docs/environment-variables/system-environment-variables#vercel_project_production_url).
Development defaults to `http://localhost:3000`.
The production validation build uses `https://study.example.org` as an explicit test fixture, not as a claimed deployment domain.
The Vercel project currently uses `https://fe-system-design-interview.vercel.app`.
Set an explicit override before building if a different canonical origin is required; changing only a runtime variable cannot rewrite prerendered metadata.
The Docker builder accepts `--build-arg SITE_URL=https://your-domain.example` for the same reason.

All public pages expose a canonical URL, reciprocal English/Vietnamese alternatives, an English `x-default`, Open Graph metadata and a Twitter large-image card.
The sitemap lists 196 unique canonical URLs with reciprocal language alternatives and no redundant `/en` URLs.
JSON-LD describes a page, section collection or learning resource and its parent website, escaping `<` before embedding authored text.
The Phase 5 topic schemas preserved the actual content language while translations were pending.
With Phase 6 complete, every topic and section overview has authored content in its requested locale.
Share images are static 1200 by 630 PNGs, use a locally bundled OFL-licensed IBM Plex Sans font and remain crawlable through robots rules.
The E2E suite verifies image responses, dimensions, unknown-image 404s, delivered metadata and sitemap destinations.

## Standards

The review found duplicated site-name copy outside the locale messages and a responsive navigation gap caused by differently sized containers.
Both are fixed, and the final standards review has no unresolved findings.

## Spec

The review found that robots rules blocked the share images and confirmed the responsive navigation gap.
Both are fixed with browser regressions, and the final spec review has no unresolved findings.

## Verification

The production build, type-check, lint and formatting pass.
All 853 unit tests pass with 94.48% line coverage.
All 222 desktop/mobile E2E tests pass, with ten device-specific skips.

## Phase 6 revalidation

Recorded on 2026-11-29 in Asia/Ho_Chi_Minh against the completed English and Vietnamese corpus, using a production preview on port 3102.
The audit now measures six routes and separate English/Vietnamese interaction sessions.
Reproduce it with `AUDIT_BASE_URL=http://localhost:3102 pnpm audit:performance` after building and starting the production preview with the validated `SITE_URL`.
Lighthouse 13.6.0, Chromium 159.0.8154.6 and Node.js 24.15.0 match the baseline toolchain.

| Route                             | Performance scores | Median LCP | Median CLS | Median TBT |
| --------------------------------- | ------------------ | ---------- | ---------- | ---------- |
| `/`                               | 100, 100, 100      | 904 ms     | 0          | 9.5 ms     |
| `/topics/websockets`              | 100, 100, 100      | 904 ms     | 0          | 8.5 ms     |
| `/vi/framework`                   | 100, 100, 100      | 904 ms     | 0          | 7 ms       |
| `/flashcards`                     | 100, 100, 100      | 1054 ms    | 0          | 9 ms       |
| `/vi/topics/input-method-editors` | 100, 100, 100      | 904 ms     | 0          | 8.5 ms     |
| `/vi/flashcards`                  | 100, 100, 100      | 1054 ms    | 0          | 8.5 ms     |

Across eighteen runs, LCP ranges from 904 to 1055 ms, CLS remains zero and TBT ranges from 6.5 to 14.5 ms.
The unthrottled English interaction session records 41 entries at or above the 16 ms threshold, with a maximum of 56 ms.
The Vietnamese session records 43 such entries, with a maximum of 48 ms.
These remain lab samples rather than production field INP or percentile claims.

A complete HTTP audit checks all 196 public pages and all 196 Open Graph images.
Every page returns a prerender cache hit, the requested HTML and JSON-LD language, canonical URL, reciprocal language alternatives and share metadata.
All 162 topic pages deliver their authored description and localized summary heading, with no English language wrapper on Vietnamese pages.
All 196 images return 1200 by 630 PNGs, and the prerender manifest contains every page and image route.

The full desktop/mobile E2E suite passes 266 tests with fourteen device-specific skips.
It checks every English and Vietnamese summary, every Vietnamese lesson at 320 pixels, all translated section overviews, study flows and the expanded accessibility matrix in both themes.
The CSP system-font regression first reproduces an 827.75-pixel summary against the 820-pixel limit; compacted copy and table cells pass the same browser path.
The Linux CI failure that prompted it measured 847.75 pixels before the fix.

All 1,628 unit tests pass with 94.49% line coverage.
Removing a Vietnamese overview previously allowed a production build and delivered English below a Vietnamese URL; the shared translation guard now rejects the same build with the missing file path.
All 214 distinct reference URLs across the 81 Vietnamese lessons return HTTP 200.
The final standards and spec reviews have no unresolved findings.

The Vercel preview originally rejected an absent `SITE_URL` before Next.js could compile.
A matching local production build reproduced that failure with the platform hostname present.
The managed-origin fallback now builds successfully in that environment while preserving explicit configuration and invalid-origin rejection.
