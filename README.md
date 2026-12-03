# Snakes & Ladders: Jungle Quest

A vibrant, mobile-first HTML5 Telegram Mini App game built with zero-dependency procedural 3D Canvas/CSS visuals, 60fps snake & ladder animations, Web Audio API music & SFX, PeerJS P2P online multiplayer, Telegram WebApp SDK integration, and Monetag Rewarded Ads. Works directly via `file://` as well as hosted on Vercel/HTTPS.

## Features

- **3D Royal Jungle & Carved Wood Design**: Sculpted 3D mahogany-and-gold board, true 3D tumbling cube dice, glossy 3D royal pawns with hop physics, sunlit jungle fireflies, and confetti victory celebrations.
- **60fps Canvas Snake & Ladder Animations**: Sinusoidal breathing snakes, periodic eye blinks, forked tongue flicks, danger proximity aura, bite/hiss/swallow-bulge sequence, and shimmering bamboo-gold ladders.
- **Procedural Web Audio API Synthesizer**: Multi-layered Royal Jungle background music (~104 BPM marimba, djembe/shaker groove, ambient pad) and layered 3D sound effects with independent **Music (BGM)** and **Sound FX** controls.
- **Game Modes**:
  - **Online Multiplayer (`LIVE P2P`)**: Zero-backend PeerJS rooms (`2P`, `3P`, `4P`) with 5-letter room codes (`tapzone-sl-<CODE>`), Waiting Lobby, and one-tap Telegram deep-link invites (`?startapp=<CODE>`).
  - **VS Smart Bot**: `1v1 Duel` vs King Leo or `4P Jungle` vs 3 Bots.
  - **Pass & Play (`2P`, `3P`, `4P`)**: Player Name & 3D Pawn Color customization modal before match start.
- **Telegram Mini App & Mobile Haptics**: Automatic Telegram user name/avatar display, cross-platform `HapticFeedback` + `navigator.vibrate()` fallback, and **Challenge Friends** via `Telegram.WebApp.openTelegramLink`.
- **Monetag Rewarded Ads (Zone `12401858`)**:
  - **Snake Shield (Watch Ad to Escape)** popup when a human player lands on a snake head (once per match).
  - **Lucky Re-Roll** bonus button calling `window.show_12401858()` with graceful offline/`file://` fallback.

## Local Preview

Open `index.html` directly in a browser (`file://`), or serve locally:

```bash
npx serve .
```

## Deploy to Vercel

1. Push this repository to GitHub (`sathish61988/snakes-and-ladders`).
2. Import the repository in Vercel (Framework Preset: **Other** / Static, Root Directory: `./`).
3. Deploy — `vercel.json` is preconfigured.
4. Register the Vercel HTTPS URL as your Mini App URL in `@BotFather`.
