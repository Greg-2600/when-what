# Cosmic Timeline — Mobile & Responsive Design

The app is a Progressive Web App (PWA) first (installable, offline-capable). 

## Mobile-web responsive layout (shipped)
The PWA is fully phone-friendly without any wrapper:
- **≤1099px**: Natural page scroll (timeline keeps 54vh), compact scrollable legend/subject rows, wrapping header controls, 20px touch markers.
- **Interaction**: Tap a marker or label to open the before/now/after story strip (bottom sheet stays closed); tapping `Details` on the current card opens the sheet; ✕ clears all selections.
- **Test coverage**: Covered by `tests/mobile.js` (`npm run test:mobile`), validating overflow handling, viewport height, touch marker sizing, tap-to-strip interaction, image display, bottom sheet behavior, and console cleanliness.

## Capacitor wrapping (Optional Native Wrapper)
If App Store or Google Play presence is desired, the app can be wrapped with Capacitor:

### Prerequisites
- Node 20+, Android Studio (for Android) and/or Xcode (for iOS)
- `@capacitor/cli` (`npm i -g @capacitor/cli` or via npx)

### Steps
1. `npm init -y` (if not already) and `npm i @capacitor/core @capacitor/cli`
2. `npx cap init "Cosmic Timeline" "com.example.cosmictimeline" --web-dir .`
3. `npx cap add android` (and/or `ios`)
4. Copy the static assets (`timeline.html`, `timeline-core.js`, `timeline.js`, `sw.js`, `manifest.webmanifest`, `icon.svg`, `img/`, `credits.html`) into the web directory.
5. `npx cap sync`
6. `npx cap open android` (or `ios`) and build/run from the IDE.

## Notes
- The service worker (`sw.js`) operates inside the WebView; offline caching applies normally.
- `navigator.language` is available in the WebView; language defaults work out of the box.
- For App Store review, ensure the privacy statement ("no cookies, no tracking") is reflected in store listings.

## Status
Capacitor native builds are documented as a guide; the primary mobile delivery channel is the fully responsive PWA tested via `npm run test:mobile`.