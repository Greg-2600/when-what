# Cosmic Timeline

**A scrollable, horizontal number-line of everything — from the Big Bang to the modern era — written so a 6-year-old gets lost in it, and a quantum physicist still learns something.**

🌐 **Live site:** [greg-2600.github.io/when-what/timeline.html](https://greg-2600.github.io/when-what/timeline.html) · **Repo:** [github.com/Greg-2600/when-what](https://github.com/Greg-2600/when-what)

Hover a dot. Open a panel. Read it like a bedtime story, then read it like a textbook. This is history, chemistry, biology, geology and physics woven into **one straight line**.

<p align="center">
  <img src="docs/screenshots/deep-time.jpg" width="720" alt="The full 13.8-billion-year timeline with the era-coloured spectrum line and a milestone detail panel open"/>
  <br/><em>Deep time: 428 milestones, each with its own colour, tiered labels and a detail panel.</em>
</p>

---

## Why this exists

Time scales lie to us. On a normal "history timeline" the Big Bang, the dinosaurs and ancient Egypt stand shoulder-to-shoulder as if they were neighbours. On a strict linear scale, all of human civilisation is a single pixel next to the age of the stars.

This project solves that with a **space that bends but never lies**:

- **Deep time view** — a logarithmic scale over 13.8 billion years, where *each event is spaced proportionally to its distance from the next* (logarithm of its age). The ancient universe clusters together because *that's when things were weird and fast*; the modern era spreads out because *that's when things got busy*.
- **Civilization view** — the same log trick applied to the last 12,000 years, so Writing, Rome, the Printing Press, Flight, the Moon and the Web each get room to breathe.
- **Powers view** — only the world's superpowers and their large events, on their own log window (5.1 kya → today).
- **Future view** — the next century (2026–2100), scaled to its own window.

The scale is **relative to the window** and stays calibrated as you scroll and zoom — the distance between any two moments never depends on where you happen to be looking.

## Quick start

```bash
# no install needed — just open the file
open timeline.html            # macOS
xdg-open timeline.html        # Linux

# or serve it (enables installable/offline PWA mode)
npm ci                        # install dependencies
npm start                     # runs scripts/serve.js → http://localhost:8765/timeline.html
```

No heavy build step. Core app architecture consists of `timeline.html` (markup, styles, and interaction glue), `timeline-core.js` (pure math, layout algorithms, data, and i18n logic), `sw.js` (service worker), `manifest.webmanifest`, and supporting assets.

## How to explore

| Action | What happens |
|---|---|
| **Scroll / swipe / drag** horizontally | Travel along the number line |
| **Hover a dot** | Detail panel opens — summary slides in with the event's colour |
| **Click a dot** | Panel pins open (stays while you move away) |
| **‹ › in the panel** | Step to the adjacent event; the viewport glides to follow |
| **← / → keys** | Move marker-by-marker (works on the timeline *and* inside the panel) |
| **Esc** | Close the panel |
| **Wheel / pinch / double-click** | Zoom in/out (0.35×–4×, cursor-anchored) |
| **Slider + ➖/➕** | Fine-grained zoom control; click the % readout to reset |
| **Search box** | Type "moon", "oxygen", "Rome"… click a result to teleport there |
| **Legend chips** | Click to jump to the era; hover for a two-sentence explainer; keyboard-activatable |
| **Deep time / Civilization / Powers / Future** | Switch scale modes (the whole chart re-lays-out) |
| **▶ Take the tour** | Auto-play the whole story, event by event, ~6 s each |
| **🧩 Riddles** | Hand-authored clue sets — guess the event from its clues |
| **🎓 Quiz** | "Which happened first?" / "Which is oldest?" generated from the data |
| **🔤 Glossary** | Every term a curious kid might ask about, from *banded iron* to *three-axis control* |
| **📘 Packs** | Multi-page printable worksheets per era |
| **🖨 Handout** | One-page printable handout for the selected event |
| **📖 Read** | Full-screen reading mode with large type |
| **🔊 Narrate** | Web Speech narration (en/it voices, rate slider, optional ElevenLabs cloud) |
| **⚙️ Settings** | Voice picker (auto-best), speed, cloud voice (ElevenLabs) |

<p align="center">
  <img src="docs/screenshots/civilization-mode.jpg" width="720" alt="Civilization mode: Agriculture, Writing, Rome and the modern world spread across the line"/>
  <br/><em>Civilization zoom: events from farming to the internet — the last 12,000 years finally legible.</em>
</p>

---

## The three reading levels

Every milestone is written at **three depths**, because nobody learns in one tempo:

| Level | Audience | Example — *Dinosaur Extinction* |
|---|---|---|
| 🌟 **For young explorers** | a 6-year-old | *"One very bad day, a giant space rock as big as a mountain smashed into Mexico…"* plus a 💡 **"Did you know?"** fun fact |
| 📖 **The bigger story** | general reader | the "what happened and why it matters", in plain language |
| 🎓 **Go deeper (nerd-level)** | students, adults, experts | 3–5 real facts: Chicxulub's 180 km crater, a billion Hiroshima bombs of energy, orogeny-grade geochemistry, open research questions |

Then each panel adds:

- **🖼 A real photograph or illustration** (77 local cached event images, sourced and credited via `scripts/image-manifest.json` and `docs/IMAGE-LICENSES.md`, lazy-loaded, graceful offline fallback, plus `credits.html`)
- **🔤 Words to know** — glossary terms found *in that event's text* become hover-chips with a one-line definition; a full glossary modal lists all definitions.
- **🔗 Read more** — one trusted Wikipedia article per milestone.
- **🔗 See also** — cross-references to related events.
- **A time chip tinted in the event's own colour**, so you always know *where* in the spectrum you are.
- **Progress badge** — tracks your journey through localStorage.

## Project structure

```
├── timeline.html            # the app: markup, styles, interaction glue
├── timeline-core.js         # pure data & logic — no DOM, fully unit-tested
│   ├── MILESTONES           #   428 events × { era, kid, fun, summary, deep, yearsAgo, coords, seeAlso, perspectives }
│   ├── EVENT_COLORS         #   per-event shades computed inside era hue families
│   ├── fracFor(ya, max)     #   log-scale position, mode-aware
│   ├── assignTiers(items,g) #   the label-cascade algorithm, as a pure function
│   └── ERA_INFO / LEARN_MORE / GLOSSARY / STRINGS (en+it)
├── sw.js                    # service worker (app shell + image runtime cache)
├── manifest.webmanifest     # install metadata
├── icon.svg                 # PWA icon (five coloured eras on the line)
├── credits.html             # central image credits audit page
├── img/                     # 77 event images (downloaded, resized, optimized locally via scripts/download-images.sh)
├── scripts/
│   ├── download-images.sh   # image pipeline script
│   ├── image-manifest.json  # image metadata and Wikimedia sources
│   └── serve.js             # zero-dep static server (node scripts/serve.js)
├── tests/
│   ├── unit/                # 82 Node unit tests (`npm run test:unit`)
│   ├── selenium.js          # desktop checks and visual regression (`npm run test:e2e`)
│   └── mobile.js            # phone-viewport checks (`npm run test:mobile`)
├── docs/
│   ├── CHECKS.md            # lint, check gates, security model, and CI documentation
│   ├── MOBILE.md            # mobile PWA design and Capacitor wrapping guide
│   ├── IMAGE-LICENSES.md    # licensing audit report for images
│   ├── ROADMAP.md           # version milestones and checkmarks
│   └── TECH-DEBT.md         # maintenance history and tech debt board
└── README.md
```

## Test it & Quality Gates

```bash
npm ci                        # pull dev dependencies (selenium-webdriver, eslint, etc.)
npm run check                 # runs lint + secrets + audit + all tests
npm test                      # unit tests + headless Chrome E2E + phone-viewport checks
npm run test:unit             # just the 82 Node unit tests (tests/unit/)
npm run test:e2e              # desktop checks and visual regression (tests/selenium.js)
npm run test:mobile           # mobile phone-viewport checks (tests/mobile.js)
npm run lint                  # ESLint, zero-tolerance (see docs/CHECKS.md)
npm run secrets               # scan for leaked credentials (scripts/scan-secrets.js)
npm run audit                 # npm audit failing only on high/critical vulnerabilities
```

## CI Checks (`.github/workflows/ci.yml`)

The GitHub Actions CI pipeline runs on pushes and pull requests to `main`:
- **Unit tests (`npm run test:unit`)**: runs all 82 unit tests (blocking).
- **Lint (`npm run lint`)**: ESLint over all JS files, zero warnings/errors allowed (blocking).
- **Secret scan (`npm run secrets`)**: runs `scripts/scan-secrets.js` to ensure no credentials are committed (blocking).
- **Dependency audit (`npm run audit`)**: checks for high/critical vulnerabilities (blocking).
- **End-to-end (`npm run test:e2e`)**: runs Selenium E2E desktop checks in headless Chrome (`continue-on-error: true`).
- **Mobile viewport (`npm run test:mobile`)**: runs phone-viewport checks (`continue-on-error: true`).
- **Artifacts & Lighthouse**: uploads screenshot artifacts and runs a Lighthouse budget check (`continue-on-error: true`).

## Deployment

Pushes to `main` (and manual triggers) run `.github/workflows/deploy.yml`:
1. Installs dependencies (`npm ci`) and runs unit tests (`npm run test:unit`) to gate deployment.
2. Builds the `_site` staging directory with app assets (`timeline.html`, `timeline-core.js`, `timeline.js`, `sw.js`, `manifest.webmanifest`, `icon.svg`, `credits.html`, `sitemap.xml`, `robots.txt`, `img/`, `docs/`) plus a `.nojekyll` file.
3. Deploys to **GitHub Pages**: [https://greg-2600.github.io/when-what/timeline.html](https://greg-2600.github.io/when-what/timeline.html).

## Image Tooling & Credits

- **Pipeline**: `scripts/download-images.sh` downloads, resizes (max 700px wide), and optimizes event images into `img/` based on `scripts/image-manifest.json`.
- **Auditing & Credits**: `docs/IMAGE-LICENSES.md` lists licensing audits for all 77 images, and `credits.html` presents full attributions for users within the app.

## Contributing an event

1. Add an entry to `MILESTONES` in `timeline-core.js` (unit tests enforce schema and content length).
2. Add a matching image entry in `scripts/image-manifest.json` / `EVENT_MEDIA` in `timeline.js` and a `LEARN_MORE` link.
3. Run `npm run check` to verify lint, secrets, audit, and all 82 unit tests. See `docs/CHECKS.md` for details.

---

**MIT licensed · images © their listed sources via Wikimedia Commons**
