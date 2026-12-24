# Christmas Wonderland 3D

A customizable **3D Christmas Wonderland** interactive gift website and live studio editor built with **React, Vite, TypeScript, Tailwind CSS, Three.js**, and **Netlify Functions + Netlify Blobs** for short shareable gift links.

**Live Site:** https://christmas-wonderland-gift.netlify.app

## Features
- **Live Customizer Studio**: Edit names, coat colors, cover title/tagline, countdown date, 8 story captions, 13 Museum of Us photo frames, Santa's letter, Mistletoe Kiss message, music, and 4 aurora night themes with live preview.
- **Interactive 3D Wonderland**:
  - Aurora borealis sky shader, twinkling stars, falling snow, snow-capped mountains, glowing pine trees, log cottages with chimney smoke, Ferris wheel with self-leveling gondolas, bobbing carousel, steam-puffing Christmas train, Santa helicopter fly-in, and reindeer sleigh with stardust trail.
  - **8 Interactive Waypoint Stops**: Santa's Landing, Photo Booth (instant downloadable Polaroid PNG), Heart & Starburst Fireworks, Mistletoe Kissing Spot (animated lean-in kiss + full-screen floating hearts + `"At least we did it virtually"` popup), Wish Lanterns, Museum of Us (Ice Palace gallery with 13 frames), Festive Carousel, and Santa's Letter.
  - Graceful animated 2D Canvas fallback when WebGL is unavailable.
- **Audio Engine**: Procedural Web Audio API music-box soundtrack, festive chimes, fireworks, camera shutter, and custom audio upload (`.mp3` / `.wav` / `.ogg`).
- **Shareable Gift Links**: Save customized gifts (including uploaded photos) via Netlify Blobs at `/api/gifts` and share clean `/g/<slug>` links that open straight into fullscreen recipient mode.

## Local Development
```bash
npm install
npm run dev
npm run build
```
