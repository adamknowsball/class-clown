# Class clown

A 3D open world school prank simulator for the browser, built with Three.js and Vite. Runs on computer and phone.

```
npm install
npm run dev      # local dev server
npm run build    # writes the finished game to the top of the repository
```

The source is in `app/`. `npm run build` writes the finished game to the top of the repository (`index.html`, `assets/`, `sounds/`), and every push to `main` puts those files on GitHub Pages. It works with the Pages source set to either GitHub Actions or the `main` branch. After changing anything in `app/`, run the build and commit the result too.

## Controls

- Computer: WASD move, mouse look, click throw, 1-8 or wheel pick an item, Q noise, F soundboard, E use, R bonk, G drink a Fizz, Shift sprint, Space jump (hold for a wheelie on the G2), V first person, Esc menu
- Phone: left thumb moves (push it all the way to sprint), drag on the right to look, buttons for the rest

## How it plays

Lessons and breaks alternate with the bell. Adults have a view cone (shown on the minimap) and hear noise. Prank in view and they chase you; prank in earshot and they come to look. Break their line of sight, hide in a locker or sit at a free desk to lose them. There are 19 pranks to complete; progress is saved in the browser.

You start at home with a G2, which has working swing arm suspension: try the speed bumps. Buy Fizz (a fizzy drink banned at school) at the Snacks stand, sell it to students or drink it for a speed boost, and save up to unlock the G2 from 45 to 70 km/h.

## Layout

| File | What it does |
| --- | --- |
| `app/src/main.js` | Player, scooter riding, camera, input, missions, HUD, main loop |
| `app/src/world.js` | School, grounds, town, textures, sun and sky |
| `app/src/people.js` | Character model and animation (instanced body parts) |
| `app/src/ai.js` | Students, teachers, townspeople: schedule, sight, hearing, chasing |
| `app/src/nav.js` | Grid A* pathfinding |
| `app/src/items.js` | Throwables, physics, splats, particles, stink clouds |
| `app/src/vehicles.js` | Cars and e-scooters |
| `app/src/audio.js` | Synth effects, sound clips, the player's own sounds |
| `app/src/quality.js`, `app/src/postfx.js` | Adaptive graphics quality and post-processing, from Powder Line |

Add `?quality=low|medium|high` to the URL to force a graphics tier.

## Sounds

The clips in `app/public/sounds/` were downloaded from MyInstants. Clips there are uploaded by its users and may be copyrighted, so check before publishing them. To ship another clip, add the MP3 there and a line to `CLIPS` in `app/src/audio.js`. In the game, **Sounds > Add your own** keeps clips in the browser.
