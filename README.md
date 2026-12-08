# Manila 3D: Iskolar Run

An open-world **HD-Pixel 3D** Metro Manila driving & Filipino student survival RPG built with **React, TypeScript, Tailwind CSS, and Three.js**.

## Highlights

- **HD-Pixel 3D Metro Manila (NCR)**: Explore España Blvd, Sampaloc Dorm, U-Belt State University, Recto Ave, Quiapo, Divisoria, Intramuros, Rizal Park (Luneta), Manila Baywalk, Taft Ave + elevated LRT-1 viaduct, Makati CBD, EDSA, BGC, Cubao, and UP Diliman.
- **Arcade Driving & 3D Physics**: Drive Sarao jeepneys, TODA tricycles, taxis, UV Express vans, and motorbikes with handbrake drifting (`Space`), lateral tire grip, dynamic 3D suspension pitch/roll/bounce, elastic momentum collisions, and on-foot jump/gravity physics.
- **Switchable 3D Cameras**: Toggle anytime between Third-Person **3D Chase Cam** and **3D Isometric GTA Cam** (`C`).
- **Filipino Student Survival RPG**: Customize your student appearance, economic background, and college course. Balance cash (₱), energy, Philippine GWA (1.00–5.00), tuition clearance, rent deadlines, part-time jobs, campus romance, dynamic typhoon floods, and 2 AM enrollment queues from Grade 12 to College Graduation.
- **Live Chiptune FM Radio & Dynamic Atmosphere**: 4 procedural Web Audio FM radio stations, 24-hour Metro Manila day-night cycle (including Manila Bay sunset), Habagat rain, Typhoon #3 lightning, and España/Taft floodwater slowdown.

## Controls

| Action | Keyboard | Mobile / Touch |
| --- | --- | --- |
| Move / Drive | `W A S D` / Arrow Keys | On-screen D-Pad |
| Jump (On Foot) / Handbrake Drift (Driving) | `Space` | `JUMP` / `DRIFT` button |
| Enter Vehicle / Interact | `E` | `ACT` / `EXIT` button |
| Jeepney Horn | `H` | `HORN` button |
| Toggle 3D Chase / Isometric Camera | `C` | `CAM` toggle |
| NCR Transit Map (Jeepney / LRT-1 / TODA) | `M` | `Map` button |
| Student Survival Portal | `Tab` | `Portal` button |
| Switch Chiptune FM Radio | `R` | Tap FM ticker |
| Mute Audio / Pause | `U` / `Esc` | Top-right HUD buttons |

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

### Scripts

- `npm run dev` — Start Vite dev server on port 3000
- `npm run build` — Production build to `dist/`
- `npm run lint` — TypeScript typecheck (`tsc --noEmit`)
- `npm test` — Run decoupled simulation & 3D physics unit tests

## Deploying to Vercel

This project includes a ready-to-use `vercel.json` configuration and requires **no server-side API keys or environment variables**.

1. Push this repository to **GitHub**.
2. Go to [vercel.com/new](https://vercel.com/new) and import your GitHub repository.
3. Keep the detected **Vite** preset (`npm run build`, output directory `dist`) and click **Deploy**.

## Installing as an Offline App (Chrome Android WebAPK & iOS)

Manila 3D is a full **Progressive Web App (PWA)** with a Workbox offline service worker that precaches the entire 3D engine, textures, audio synthesizer, and save system.

- **Android (Chrome WebAPK)**: Open your deployed Vercel HTTPS URL in Chrome and tap **Install App (Offline)** in the game menu (or Chrome's `⋮` menu → **Install app**). Chrome automatically installs it as a standalone Android WebAPK with its own app icon that runs completely offline.
- **iPhone / iPad (Safari)**: Tap the **Share** button → **Add to Home Screen**.
- **Desktop (Chrome / Edge)**: Click the **Install App** button on the title screen or in the address bar.

