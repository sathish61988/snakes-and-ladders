# Snakes & Ladders: Jungle Quest

A vibrant, mobile-first HTML5 Telegram Mini App game built with vanilla ES modules, SVG/CSS 3D visuals, Web Audio API sound effects, Telegram WebApp SDK integration, and Monetag Rewarded Ads.

## Features

- **Royal Jungle & Wooden 10x10 Board**: Classic 1–100 zig-zag board with animated wooden ladders, colorful coiled snakes, glossy 3D pawns, and confetti victory celebrations.
- **Web Audio API Synthesizer**: Procedural sound effects for dice rolls, step hops, ladder climbs, snake slides, shield activation, and victory fanfare with a persistent mute toggle.
- **Game Modes**:
  - **VS Smart Bot**: 1v1 Duel or 4P Jungle.
  - **Pass & Play**: 2P, 3P, or 4P on the same device.
- **Telegram Mini App Integration**: Automatic Telegram user name and avatar display via `telegram-web-app.js`, haptic feedback, and a **Challenge Friends** share button using `Telegram.WebApp.openTelegramLink`.
- **Monetag Rewarded Ads (Zone `12401858`)**:
  - **Snake Shield (Watch Ad to Escape)** popup when a human player lands on a snake head (once per match).
  - **Lucky Re-Roll** bonus button calling `window.show_12401858()` with graceful fallback when blocked or offline.

## Local Preview

Serve the folder with any static HTTP server (required for ES modules):

```bash
npx serve .
```

## Deploy to Vercel

1. Push this repository to GitHub (`sathish61988/snakes-and-ladders`).
2. Import the repository in Vercel (Framework Preset: **Other** / Static, Root Directory: `./`).
3. Deploy — `vercel.json` is preconfigured.
4. Register the Vercel HTTPS URL as your Mini App URL in `@BotFather`.
