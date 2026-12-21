# Archiplex (Browser Edition)

Archiplex is a browser-based urban infrastructure simulator built with **Phaser 4** and **Vite**. Design road networks, manage AI traffic and incidents, build stormwater drainage and underground sewer systems, and test layouts across guided levels or free-build Sandbox mode.

## Prerequisites

- [Node.js](https://nodejs.org/) (v18+ recommended)
- `npm` (included with Node.js)

## Getting Started

1. Open a terminal inside the `Archiplex-browser` folder:
   ```bash
   cd Archiplex-main/Archiplex-browser
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Open the local URL shown in the terminal (by default `http://localhost:5173/`).

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts the Vite development server with hot reload |
| `npm run build` | Builds a production bundle into `dist/` |
| `npm run preview` | Previews the production build locally |

## Game Modes

- **Play → Traffic Simulator:** Guided levels focused on building connected roads, intersections, and safer streets with moving AI traffic.
- **Play → Drainage and Sewer Simulator:** Guided levels focused on stormwater collection, flood prevention, and underground sewer networks.
- **Sandbox:** Free-build mode with all roads, drainage, sewer, equipment, nature, and simulation tools unlocked.

## Controls

| Action | Control |
| :--- | :--- |
| Place selected item | Left-click on map |
| Remove item | Right-click (without dragging) or select **Remove** from the **TOOLS** tab |
| Pan camera | Hold Middle-click or Right-click and drag |
| Zoom camera | Mouse wheel |
| Rotate selected item / dragged road | `R` |
| Cycle weather (`clear`, `cloudy`, `light-rain`, `heavy-rain`) | `W` |
| Toggle AI vehicle movement | `V` |
| Configure equipment settings | Right-click an item in the bottom catalog dock |
| Drag existing road piece | Left-click and drag with a road tool selected |

## UI Features

- **Construction Catalog Dock (bottom):** Browse `ROADS`, `DRAINAGE`, `SEWER`, `MISC`, and `TOOLS`. Scroll horizontally using the mouse wheel or `‹` / `›` buttons.
- **Simulation Toggles (top-right):** Turn **TRAFFIC** and **WATER** simulations on/off.
- **AI Traffic Panel:** Start, pause, reset, spawn vehicles, adjust speed and spawn interval, and toggle individual traffic incident types.
- **Equipment Info Panel:** Search and filter all 41 catalog entries, inspect their behaviors, and equip them directly.
- **Settings Gear (top-right):** Adjust **Sounds (SFX)** and **Music** volume independently.
- **Pixel Radio (bottom-left):** Expandable in-game radio player.

## Project Structure

```text
Archiplex-browser/
├── index.html
├── package.json
├── vite.config.js
├── public/
│   ├── assets/          # Sprites, menu artwork, music, and SFX
│   └── pixel_radio_with_seven_songs.html
└── src/
    ├── main.js          # App entry point (Phaser game + overlays)
    ├── style.css
    └── game/
        ├── config.js
        ├── LevelConfig.js
        ├── LevelMapConfig.js
        ├── SimulatorConfig.js
        ├── scenes/      # Menu, Loading, Level Selection, and World scenes
        ├── systems/     # Grid, Roads, Traffic, Drainage, Infrastructure, Weather, Audio
        ├── ui/          # Toolbar, Equipment Details, Settings, Pixel Radio
        └── utilities/
```

## Notes

- Level progress and audio volume preferences are saved locally in your browser via `localStorage`.
- All assets are served from `public/assets/`.
