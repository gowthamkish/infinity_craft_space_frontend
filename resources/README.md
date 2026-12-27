# App icon & splash source assets

Source artwork for the native app icons and splash screens. The generated
platform assets (Android `mipmap-*` / adaptive icon layers, iOS
`Assets.xcassets`) are produced from the files in this folder with
[`@capacitor/assets`](https://github.com/ionic-team/capacitor-assets)
(already in `devDependencies`) — **edit the sources here and regenerate;
never hand-edit the generated files** in `android/` or `ios/`, they'll be
overwritten on the next generation.

## Source files to place here

| File | Size | Notes |
| --- | --- | --- |
| `icon-only.png` | 1024×1024 | Full app icon, no transparency, no rounded corners (the OS masks it). Used for iOS and as the Android legacy icon |
| `icon-foreground.png` | 1024×1024 | Android adaptive-icon foreground layer: logo centred with generous padding (only the middle ~66% is guaranteed visible), transparent background |
| `icon-background.png` | 1024×1024 | Android adaptive-icon background layer: solid brand colour / simple pattern, no logo |
| `splash.png` | 2732×2732 | Splash screen, logo centred on the brand background (`#f7f4ee` per `capacitor.config.json`); edges get cropped on tall/wide screens, so keep the logo in the centre safe area |
| `splash-dark.png` | 2732×2732 | Optional dark-mode variant of the splash |

PNG only. Keep the master artwork (SVG/AI/Figma export) somewhere safe too —
these PNGs are exports, not the editable original.

## Regenerate platform assets

From the repo root, after adding/replacing any source file:

```bash
npx capacitor-assets generate --android --ios
npx cap sync
```

Then rebuild the apps and check the icon/splash on a real device (adaptive
icon masking varies by Android launcher — check circle and squircle masks).

## Store listing graphics (separate, not generated)

These are uploaded to the stores directly and are **not** produced by
`capacitor-assets`:

- Google Play: icon 512×512 PNG, feature graphic 1024×500, phone screenshots
- App Store: iPhone screenshots (6.9″/6.7″ sizes)

See the store checklists in `docs/mobile-app.md`.

## Designer refresh spec (Phase 2 note)

Current state: this folder holds only this README — no source PNGs are in
the repo, and binary assets cannot be pushed through the Muse GitHub App,
so a designer refresh is an upload step for Gowtham, not a code change.

Brief for the designer (brand tokens from `src/styles/designTokens.css`):

- Colours: primary `#c2432b`, secondary teal `#0c7a70`, cream background
  `#f7f4ee`, ink `#232420`. White text only on the primary/teal (WCAG AA).
- Icon: handmade/customisable gift motif (not craft supplies), legible at
  48px, no text smaller than ~1/6 of the canvas, logo inside the middle
  66% for the adaptive-icon foreground.
- Splash: logo centred on `#f7f4ee` (matches `capacitor.config.json`
  background + status bar, so there is no colour flash on launch);
  optional dark variant on `#232420`.
- Deliverables: the five PNGs in the table above, plus Play icon
  512×512, feature graphic 1024×500, and the held 1200×630 OG share
  image for `public/og-image.png` (wire `og:image` only once uploaded).

Upload steps (Gowtham): add the PNGs to this folder on GitHub (web upload
or local commit), run `npx capacitor-assets generate --android --ios`,
rebuild, and check circle/squircle masks + splash on a real device
before the next Play release.

Push notifications remain out of scope until Firebase
(`google-services.json`) and APNs are configured in the same change —
the plugin alone crashed the app on launch previously.
