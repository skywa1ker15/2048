# 2048: UNLOCKED

A premium, neon-arcade take on 2048 — React + TypeScript + Vite, installable as a PWA and as an Android APK. No accounts, no backend, no API keys: everything runs and saves locally and works offline.

## Features
- **Core game**: 4×4 board, swipe / arrow keys / WASD, smooth slide + merge + spawn animations, undo (Z), pause (P / Esc), new game, win at 2048 with *Keep Playing*, game-over detection.
- **6 modes**, each with its own stats: Classic, Time Attack (3 min), Move Limit (256 in 160 moves), Endless, Daily Challenge (seeded per day, rotating objective), Sprint (512 or 1024 in fewest moves).
- **Progression**: XP & levels (level-up coin rewards), coins, 7-day daily reward streak, 3 rotating daily missions + 11 lifetime missions, 21 achievements with animated unlocks.
- **10 themes** (Midnight Neon, Cyberpunk, Arctic, Inferno, Emerald, Galaxy, Synthwave, Gold Rush, Minimal, Holographic) — each with its own background, ambient animation, board, tile palette, glow and particles. Coin prices plus level/achievement locks, previews, confirm-before-buy.
- **Effects shop**: 4 tile styles (Solid, Glass, Neon, Candy 3D) and 9 merge effects (Particle Explosion, Neon Glow, Lightning, Fire, Shockwave, Rainbow, Glitch, Cosmic, Golden). Particle intensity, background FX, glow, screen shake and reduced-motion controls.
- **Game feel**: combo multiplier (+10% per chained merging move, max +50%), score / XP popups, screen shake on big merges, celebrations for records and 2048, haptics.
- **Audio**: fully synthesized with the Web Audio API (original, no asset licensing), generative ambient music, master / SFX / music volume, mute.
- **Persistence**: versioned, sanitized `localStorage` save with automatic backup copy; in-progress games resume after refresh.

## Develop
```bash
npm install
npm run dev
```

## Test & build
```bash
npm test             # engine, session, progression, shop, daily streak, save-repair tests
npm run build        # typecheck + production build into dist/
node scripts/e2e.mjs http://localhost:4173/ shots   # browser playtest (needs `npm run preview` and Playwright)
```

## Deploy
- **Cloudflare Pages**: build command `npm run build`, output directory `dist`.
- **Android APK**: `.github/workflows/android.yml` wraps the web build with Capacitor and publishes `2048-unlocked.apk` to GitHub Releases on every push to the default branch (other branches get a workflow artifact only).
  - Signing: by default one debug key is reused across builds (GitHub Actions cache), so updates install over the previous version. For a permanent release key, add repo secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`; the workflow then builds a signed release APK.
