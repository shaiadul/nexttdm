# NextTDM — 3D Tactical Team Deathmatch

A modern browser-based 3D Team Deathmatch (TDM) first-person shooter built with **Three.js**, **React Three Fiber**, **Rapier Physics**, and **Yuka Game AI** on **Next.js 16**.

**Live Demo:** [https://nexttdm.vercel.app/](https://nexttdm.vercel.app/)

![NextTDM Gameplay — Compound 07 Daylight Arena](./public/preview.jpg)

---

## Features

- **Daylight Tactical Arena (`Compound 07`)**
  - Procedural PBR asphalt courtyard, poured concrete perimeter walls, corrugated shipping containers, timber supply crates, diamond-plate steel bridge & ramps, perimeter watchtowers, and sunlit sky lighting.
  - Respawning **First-Aid Medkit** and **Ammo** supply crates.
- **Two Game Modes**
  - **Bot Skirmish (`2v2` to `5v5`)**: Offline-ready squad TDM powered by **Yuka AI** (`YUKA.Graph` + `A*` pathfinding, `FollowPathBehavior`, `ObstacleAvoidanceBehavior`, `SeparationBehavior`, and a 4-state FSM: `PATROL`, `ENGAGE`, `HUNT`, `COVER`) across `Recruit`, `Tactical`, and `Veteran` tiers.
  - **Multiplayer TDM**: WebSocket room-based matches (`/ws`) with 5-character room codes, team switching (`Alpha` vs `Omega`), score limits, match timer, and optional host-simulated Yuka AI bot backfill.
- **Tactical Arsenal & Combat Physics**
  - **4 Firearms**: `M4A1 Tactical Carbine`, `MP5-SD Suppressed SMG`, `M870 Combat Shotgun`, and `MK14 Precision DMR` with Aim Down Sights (ADS), recoil recovery, and Rapier hitscan raycasting with headshots.
  - **Frag Grenades (`G`)**: Dynamic Rapier physics throw & bounce, 2.1s fuse, line-of-sight-checked radial splash damage, multi-stage fireball/smoke/shrapnel VFX, and proximity camera shake.
- **Tactical HUD & Persistent Settings**
  - Winged Alpha/Omega score progress bar, live radar minimap, kill feed, elimination banners, `Tab` scoreboard, and zero-asset Web Audio procedural sound effects.
  - Full **Settings Interface** (Controls, Graphics/FOV/DPR/Shadows/FPS, Audio, Crosshair & HUD) persisted to `localStorage`.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| 3D Engine & React Renderer | [Three.js](https://threejs.org/) + [React Three Fiber](https://r3f.docs.pmnd.rs/) + `@react-three/drei` |
| Physics & Raycast Combat | [Rapier Physics](https://rapier.rs/) (`@react-three/rapier`) |
| Game AI & Navigation | [Yuka AI](https://mugen87.github.io/yuka/) (`yuka`) |
| Framework & Styling | Next.js 16 (App Router + Turbopack), React 19, Tailwind CSS v4 |
| State & Multiplayer | Zustand, Node `http` + `ws` WebSocket server |

---

## Controls

| Input | Action |
| --- | --- |
| `W A S D` | Move |
| `Shift` | Sprint |
| `Space` | Jump |
| `C` / `Ctrl` | Crouch |
| `Left Click` | Fire Weapon |
| `Right Click` | Aim Down Sights (ADS) |
| `R` | Reload |
| `G` | Throw Frag Grenade |
| `1` – `4` / `Scroll` | Switch Primary Weapon |
| `Tab` | Hold for Scoreboard |
| `Esc` | Pause / Unlock Cursor / Settings |

---

## Project Structure

```text
├── server.mjs                         # Custom Next.js HTTP + WebSocket (/ws) TDM room server
├── app/
│   ├── globals.css                    # Chamfered tactical HUD utilities & Tailwind v4
│   ├── layout.tsx                     # Root metadata & layout
│   └── page.tsx                       # Entry page mounting client-only GameRoot
└── src/
    ├── components/
    │   ├── GameRoot.tsx               # Client-only dynamic boundary (ssr: false) & settings hydration
    │   ├── game/
    │   │   ├── GameCanvas.tsx         # R3F Canvas, Rapier Physics world & LobbyCameraRig
    │   │   ├── GameWorld.tsx          # Match loop, Yuka AI orchestration & scoreboard sync
    │   │   ├── ArenaScene.tsx         # Compound 07 daylight geometry, sky & pickups
    │   │   ├── LocalPlayerController.tsx  # FPS capsule controller, ADS, hitscan & grenade throw
    │   │   ├── WeaponViewmodel.tsx    # First-person realistic firearm meshes & animations
    │   │   ├── CombatantModel.tsx     # Articulated tactical operator character models
    │   │   ├── RemotePlayers.tsx      # Interpolated multiplayer combatants & hitboxes
    │   │   ├── GrenadeManager.tsx     # Rapier dynamic frag grenades & splash damage
    │   │   └── EffectsManager.tsx     # Pooled tracers, impacts & multi-stage explosions
    │   └── hud/
    │       ├── MainMenu.tsx           # Tactical lobby, squad setup & loadout bar
    │       ├── GameHUD.tsx            # Scoreboard, crosshair, killfeed, vitals & pause menu
    │       ├── TacticalMinimap.tsx    # Canvas radar with FOV cone & firing enemy blips
    │       └── SettingsModal.tsx      # Controls, Graphics, Audio & HUD/Crosshair settings
    └── game/
        ├── types.ts                   # Shared TypeScript contracts
        ├── config/
        │   ├── arena.ts               # Compound 07 boxes, ramps, spawns & AI waypoints
        │   └── weapons.ts             # Firearm stats & ballistic profiles
        ├── ai/YukaManager.ts          # Yuka A* navigation, steering & FSM combat agents
        ├── physics/CombatPhysics.ts   # Rapier raycasts, LOS checks & floor height sampling
        ├── net/NetworkManager.ts      # WebSocket client & room state sync
        ├── audio/SoundEngine.ts       # Procedural Web Audio synthesizer
        ├── graphics/ProceduralTextures.ts # Canvas PBR albedo & bump texture generator
        └── state/useGameStore.ts      # Zustand UI store + 60fps mutable worldRuntime
```

---

## Getting Started

### Prerequisites
- **Node.js** `>= 20` (tested on Node `v22`)

### Run Locally (with Multiplayer WebSocket Server)

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. `npm run dev` launches `server.mjs`, serving both the Next.js app and the `/ws` WebSocket multiplayer relay on port `3000`.

### Production Build & Start

```bash
npm run build
npm run start
```

### Deployment Notes (Vercel)
- **Bot Skirmish** runs 100% client-side in the browser and works out of the box on [https://nexttdm.vercel.app/](https://nexttdm.vercel.app/).
- For **Multiplayer TDM** on serverless platforms that do not host persistent WebSocket servers, deploy `server.mjs` (or a standalone `ws` relay) on a WebSocket-capable Node host and set `NEXT_PUBLIC_WS_URL=wss://your-ws-host/ws`.
