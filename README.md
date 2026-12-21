# Archiplex (Browser Edition)

Archiplex is a browser-based urban infrastructure simulator built with **Phaser 4** and **Vite**. Design road networks, manage AI traffic and incidents, build stormwater drainage and underground sewer systems, and test layouts across guided levels or free-build Sandbox mode.

## Prerequisites

- [Node.js](https://nodejs.org/) (v18 or newer recommended)
- `npm` (included with Node.js)
- [Git](https://git-scm.com/) *(optional, if cloning the repository)*

## Download & Setup

### Option 1: Clone with Git
```bash
git clone <YOUR_REPO_URL>
cd <YOUR_REPO_FOLDER>/Archiplex-browser
```

### Option 2: Download as ZIP
1. Click the green **Code** button at the top of this repository.
2. Select **Download ZIP** and extract it to your computer.
3. Open a terminal inside the extracted `Archiplex-browser` folder.

## How to Run

1. Install the required dependencies:
   ```bash
   npm install
   ```
2. Start the local development server:
   ```bash
   npm run dev
   ```
3. Open the URL shown in your terminal (by default `http://localhost:5173/`).

## Available Commands

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts the Vite development server |
| `npm run build` | Builds a production version into `dist/` |
| `npm run preview` | Previews the production build locally |

## Game Modes

- **Play → Traffic Simulator:** Guided levels focused on building connected roads, intersections, and safer streets with moving AI traffic.
- **Play → Drainage and Sewer Simulator:** Guided levels focused on stormwater collection, flood prevention, and underground sewer networks.
- **Sandbox:** Free-build mode with all roads, drainage, sewer, equipment, nature, and simulation tools unlocked.

## Controls

| Action | Control |
| :--- | :--- |
| Place selected item | Left-click on map |
| Remove item | Right-click (without dragging) or select **Remove** in the **TOOLS** tab |
| Pan camera | Hold Middle-click or Right-click and drag |
| Zoom camera | Mouse wheel |
| Rotate selected item / dragged road | `R` |
| Cycle weather (`clear`, `cloudy`, `light-rain`, `heavy-rain`) | `W` |
| Toggle AI vehicle movement | `V` |
| Configure equipment settings | Right-click an item in the bottom catalog dock |
| Drag existing road piece | Left-click and drag with a road tool selected |

## Notes

- Level progress and audio volume preferences are saved locally in your browser via `localStorage`.
- `node_modules/` and `dist/` are intentionally not included in the repository; `npm install` and `npm run build` regenerate them locally.
