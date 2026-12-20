# Checks & Quality Gates (`npm run check`)

One command runs the whole gate (lint → secrets → audit → all tests):

```bash
npm run check
```

Individual gates and their CI status:

| Command | What it does | Blocking in CI (`.github/workflows/ci.yml`) |
|---|---|---|
| `npm run lint` | ESLint over every JS file, zero warnings/errors allowed | ✅ yes (blocking) |
| `npm run lint:fix` | Same, with safe autofixes applied | — |
| `npm run secrets` | `scripts/scan-secrets.js`: regex sweep for API keys, tokens, private keys | ✅ yes (blocking) |
| `npm run audit` | `npm audit` failing only on high/critical vulnerabilities | ✅ yes (high+, blocking) |
| `npm run test:unit` | 82 Node unit tests (`tests/unit/`) | ✅ yes (blocking) |
| `npm run test:e2e` | Selenium E2E desktop checks and visual regression (`tests/selenium.js`) | best-effort (`continue-on-error: true`), required locally |
| `npm run test:mobile` | Mobile phone-viewport checks (`tests/mobile.js`) | best-effort (`continue-on-error: true`), required locally |
| `npm test` | Runs unit tests + E2E + mobile | — |

## ESLint layout (`eslint.config.js`)

No single environment fits this repo, so each file group gets its own globals:

- **`timeline-core.js`, `scripts/**`, `tests/**`** — Node-ish (`require`, `process`, …) plus the core's public surface (`MILESTONES`, `LEARN_MORE`, …).
- **`timeline.js`** — browser only (`document`, `localStorage`, …). Shipped-code extras: `no-eval`, `no-new-func`, `no-implied-eval` are **errors** here. `new Function` appears only in `scripts/` dev tools that parse local build files — never on remote input.
- **`sw.js`** — service-worker env (`caches`, …). No DOM globals on purpose: if the worker ever touches `document`, lint fails.
- Ignored: `node_modules/**`, `img/**`, `h4k/**`, `tests/screenshots/**` (generated/vendor).

Style rules are strict on purpose: `semi`, `no-var`, `prefer-const`, `no-unused-vars` are all errors. Dead code is deleted, not commented.

## Security model

- **No backend, no cookies, no tracking.** Analytics was explicitly rejected. The only network hosts ever touched are same-origin plus `wikimedia.org`/`wikipedia.org` (images, runtime-cached).
- **No secrets in the repo.** The ElevenLabs voice key is typed by the user into the browser and lives only in their `localStorage`. `npm run secrets` enforces this in CI.
- **Service worker discipline** (`sw.js`): cache-first only for the app shell + Wikimedia; `resp.ok` is checked before caching (poisoned/429 responses never persist); activate purges only past-version caches.
- **XSS discipline**: dynamic text goes through `textContent`/DOM nodes (search results, quiz options, map dots, panel body). External links use `target="_blank"` + `rel="noopener"`.
- **Inline script**: there is none. All app JS lives in `timeline-core.js` / `timeline.js`. `?reset=1` can unregister workers + clear caches for a pinned-build rescue.
- **Dependencies**: runtime has zero npm dependencies (static files + CDN-free). Dev dependencies are scanned by `npm audit`.

## CI Pipeline (`.github/workflows/ci.yml`)

Push and pull request events to `main` execute:
1. `npm ci`
2. `npm run test:unit` (82 tests)
3. `npm run lint` (ESLint)
4. `npm run secrets` (secret scan)
5. `node tests/selenium.js` (`test:e2e`, continue-on-error)
6. `npm run audit` (dependency audit)
7. `node tests/mobile.js` (`test:mobile`, continue-on-error)
8. Visual regression artifact upload & Lighthouse budget check (continue-on-error).

Deployment to GitHub Pages (`.github/workflows/deploy.yml`) runs on push to `main` after unit tests pass successfully.
