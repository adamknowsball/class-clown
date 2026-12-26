# Class clown

A 3D open world school prank simulator for the browser, built with Three.js and Vite. Runs on computer and phone.

```
npm install
npm run dev      # local dev server
npm run build    # static build in dist/
```

Every push to `main` builds the game and puts it on GitHub Pages (`.github/workflows/pages.yml`). First time only: repository **Settings > Pages > Source > GitHub Actions**.

## Controls

- Computer: WASD move, mouse look, click throw, 1-8 or wheel pick an item, Q noise, F soundboard, E use, Shift sprint, Space jump, V first person, Esc menu
- Phone: left thumb moves (push it all the way to sprint), drag on the right to look, buttons for the rest

## How it plays

Lessons and breaks alternate with the bell. Adults have a view cone (shown on the minimap) and hear noise. Prank in view and they chase you; prank in earshot and they come to look. Break their line of sight, hide in a locker or sit at a free desk to lose them. There are 14 pranks to complete; progress is saved in the browser.

## Layout

| File | What it does |
| --- | --- |
| `src/main.js` | Player, scooter riding, camera, input, missions, HUD, main loop |
| `src/world.js` | School, grounds, town, textures, sun and sky |
| `src/people.js` | Character model and animation (instanced body parts) |
| `src/ai.js` | Students, teachers, townspeople: schedule, sight, hearing, chasing |
| `src/nav.js` | Grid A* pathfinding |
| `src/items.js` | Throwables, physics, splats, particles, stink clouds |
| `src/vehicles.js` | Cars and e-scooters |
| `src/audio.js` | Synth effects, sound clips, the player's own sounds |
| `src/quality.js`, `src/postfx.js` | Adaptive graphics quality and post-processing, from Powder Line |

Add `?quality=low|medium|high` to the URL to force a graphics tier.

## Sounds

The clips in `public/sounds/` were downloaded from MyInstants. Clips there are uploaded by its users and may be copyrighted, so check before publishing them. To ship another clip, add the MP3 there and a line to `CLIPS` in `src/audio.js`. In the game, **Sounds > Add your own** keeps clips in the browser.
