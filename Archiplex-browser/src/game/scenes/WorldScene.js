
import Phaser from 'phaser';

import GridSystem from '../systems/GridSystem.js';
import RoadSystem from '../systems/RoadSystem.js';
import InfrastructureSystem from '../systems/InfrastructureSystem.js';
import TrafficSystem from '../systems/TrafficSystem.js';
<<<<<<< Updated upstream
=======
import TrafficProblemController from '../systems/TrafficProblemController.js';
import TrafficSimulationToggleController from '../systems/TrafficSimulationToggleController.js';
>>>>>>> Stashed changes
import DrainageSystem from '../systems/DrainageSystem.js';
import WeatherSystem from '../systems/WeatherSystem.js';
import LevelMapLoader from '../systems/LevelMapLoader.js';
import ObjectiveSystem from '../systems/ObjectiveSystem.js';

import ConstructionToolbar from '../ui/ConstructionToolbar.js';
<<<<<<< Updated upstream
=======
import EquipmentDetailsPanel from '../ui/EquipmentDetailsPanel.js';
import { CATALOG_ITEMS, getCatalogItem } from '../systems/EquipmentRegistry.js';
import equipmentSettings from '../systems/EquipmentSettingsManager.js';
import audioManager from '../systems/AudioManager.js';
>>>>>>> Stashed changes

import {
    worldToTile,
    isWithinWorld
} from '../utilities/Coordinates.js';

import {
    SIMULATOR_TYPES,
    getSimulatorConfig,
    isSystemEnabled,
    isConstructionAvailable,
    isSimulationAvailable
} from '../SimulatorConfig.js';

import {
    getLevel,
    getLevels,
    completeLevel
} from '../LevelConfig.js';

export default class WorldScene extends Phaser.Scene {
    constructor() {
        super({ key: 'WorldScene' });

        this.tileSize = 32;
        this.worldWidth = 1600;
        this.worldHeight = 1216;
        this.terrainTileSize = 128;

        this.simulatorType = SIMULATOR_TYPES.COMBINED;
        this.simulatorConfig = getSimulatorConfig(
            SIMULATOR_TYPES.COMBINED
        );
        this.baseSimulatorConfig = this.simulatorConfig;

        this.levelId = null;
        this.currentLevel = null;
        this.levelMapLoader = null;

        this.grid = null;
        this.roads = null;
        this.infrastructure = null;
        this.traffic = null;
        this.drainage = null;
        this.weather = null;
        this.toolbar = null;
        this.objectives = null;

        this.exitButton = null;
        this.exitButtonText = null;

        // Objective display
        this.objectivePanel = null;
        this.objectiveTitle = null;
        this.objectiveDescription = null;
        this.objectiveProgressText = null;
        this.objectiveProgressBackground = null;
        this.objectiveProgressFill = null;
        this.objectiveRequirementsText = null;

        // Completion display
        this.completionOverlay = null;
        this.completionTitle = null;
        this.completionDescription = null;
        this.completionButton = null;
        this.completionButtonText = null;

        this.completionShown = false;
        this.levelCompletionRecorded = false;

        this.isExiting = false;
        this.isShuttingDown = false;

        this.selectedConstruction =
            this.simulatorConfig.defaultConstruction;

        this.rotation = 0;

        this.cursorGraphics = null;
        this.statusText = null;

        this.isPanning = false;

        this.lastPointerPosition = {
            x: 0,
            y: 0
        };

        this.cameraZoom = 1;
        this.environmentReservations = [];

        this.lastObjectiveState = '';
    }

    // --------------------------------------------------
    // INITIALIZATION
    // --------------------------------------------------

    init(data = {}) {
        const requestedType = data.simulatorType;
        const validTypes = Object.values(SIMULATOR_TYPES);

        this.simulatorType = validTypes.includes(requestedType)
            ? requestedType
            : SIMULATOR_TYPES.COMBINED;

        this.baseSimulatorConfig = getSimulatorConfig(
            this.simulatorType
        );

        this.levelId = data.levelId || null;

        this.currentLevel = this.levelId
            ? getLevel(this.simulatorType, this.levelId)
            : null;

        if (this.levelId && !this.currentLevel) {
            console.warn(
                `Archiplex: Level "${this.levelId}" was not found.`
            );

            this.levelId = null;
        }

        this.simulatorConfig = this.currentLevel
            ? {
                ...this.baseSimulatorConfig,
                constructionTypes: [
                    ...this.currentLevel.availableTools
                ]
            }
            : this.baseSimulatorConfig;

        const availableTools = this.currentLevel
            ? this.currentLevel.availableTools
            : this.simulatorConfig.constructionTypes;

        const preferredConstruction =
            this.simulatorConfig.defaultConstruction;

        this.selectedConstruction =
            availableTools.includes(preferredConstruction)
                ? preferredConstruction
                : availableTools.find(
                    type => type !== 'remove'
                ) || 'remove';

        this.rotation = 0;

        this.isExiting = false;
        this.isShuttingDown = false;
        this.isPanning = false;

        this.cameraZoom = 1;
        this.environmentReservations = [];

        this.completionShown = false;
        this.levelCompletionRecorded = false;
<<<<<<< Updated upstream

        this.objectives = null;
        this.lastObjectiveState = '';
=======
        this.nextLevelRef = null;

        this.draggingRoad = null;
        this.dragPreviewSprites = [];
        this.destructibleDecorations = [];
        this.placedEquipment = new Map();

        this.objectives = null;
        this.lastObjectiveState = '';
        this.uiObjects = new Set();

        if (this.input) {
            this.input.enabled = true;
        }
    }

    registerUI(obj) {
        if (!obj) {
            return obj;
        }
        if (!this.uiObjects) {
            this.uiObjects = new Set();
        }
        this.uiObjects.add(obj);
        if (this.cameras && this.cameras.main) {
            this.cameras.main.ignore(obj);
        }
        return obj;
>>>>>>> Stashed changes
    }

    // --------------------------------------------------
    // ASSETS
    // --------------------------------------------------

    preload() {
        const path = '/assets/ARCHIPLEX_ELMTS/';

        this.load.image(
            'grass-flat',
            `${path}base%20grass_flat.png`
        );

        this.load.image(
            'grass-low',
            `${path}grass%20low.png`
        );

        this.load.image(
            'bunch-grass',
            `${path}bunch%20grass.png`
        );

        this.load.image(
<<<<<<< Updated upstream
=======
            'grass-tuft',
            `${path}grass%20tuft.png`
        );

        this.load.image(
            'bush-source',
            `${path}bush.png`
        );

        this.load.image(
            'flowers-source',
            `${path}flowers.png`
        );

        this.load.image(
            'dirt-plain',
            `${path}dirt-plain.png`
        );

        this.load.image(
            'dirt-grass',
            `${path}dirt-grass.png`
        );

        this.load.image(
            'dirt-rock',
            `${path}dirt-rock.png`
        );

        this.load.image(
            'dirt-grass-rock',
            `${path}dirt-grass-rock.png`
        );

        this.load.image('sky-bg', `${path}sky.png`);
        this.load.image('cloud-1', `${path}cloud-1.png`);
        this.load.image('cloud-2', `${path}cloud-2.png`);
        this.load.image('cloud-3', `${path}cloud-3.png`);
        this.load.image('cloud-4', `${path}cloud-4.png`);
        this.load.image('mountain-1', `${path}mountain.png`);
        this.load.image('mountain-2', `${path}mountain%202.png`);

        this.load.image('road-straight', `${path}straight%20road.png`);
        this.load.image('road-turn', `${path}turn%20road.png`);
        this.load.image('road-t-intersection', `${path}T-intersection.png`);
        this.load.image('road-intersection', `${path}intersection.png`);
        this.load.image('barrier-source', `${path}metal%20crash%20barrier.png`);

        this.load.audio('sfx-road-destroy', `${path}road-destroy.wav`);
        this.load.audio('sfx-road-place', `${path}road-place.wav`);

        // Preload all catalog equipment PNG/WEBP sprites
        for (const item of CATALOG_ITEMS) {
            if (item.image && !item.isRoadNetwork && !this.textures.exists(`eqtex-${item.id}`)) {
                this.load.image(`eqtex-${item.id}`, item.image);
            }
        }

        this.load.image(
>>>>>>> Stashed changes
            'rock-source-1',
            `${path}rock.png`
        );

        this.load.image(
            'rock-source-2',
            `${path}rock%202.png`
        );

        this.load.image(
            'tree-source',
            `${path}tree.png`
        );
    }

    // --------------------------------------------------
    // SCENE CREATION
    // --------------------------------------------------

    create() {
<<<<<<< Updated upstream
        this.createTerrainTextures();
        this.drawTerrain();
=======
        this.worldWidth = 3500;
        this.worldHeight = 3500;
        this.terrainTileSize = 32;
        this.worldSeed = (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
        audioManager.setHudVisible(true);

        this.createTerrainTextures();
        this.drawSkyAndClouds();
        this.drawTerrain();
        if (this.input && this.input.mouse) {
            this.input.mouse.disableContextMenu();
        }
>>>>>>> Stashed changes
        this.createTerrainDecorations();

        this.grid = new GridSystem(
            this,
            this.worldWidth,
            this.worldHeight,
            this.tileSize
        );
<<<<<<< Updated upstream
=======
        if (this.grid && this.grid.graphics) {
            this.grid.graphics.setVisible(false);
        }
>>>>>>> Stashed changes

        this.roads = new RoadSystem(
            this,
            this.tileSize
        );

        this.infrastructure = new InfrastructureSystem(
            this,
            this.tileSize,
            this.roads
        );

        this.loadSelectedLevelMap();

        this.weather = new WeatherSystem(this);

        this.traffic = new TrafficSystem(
            this,
            this.tileSize,
            this.roads
        );

<<<<<<< Updated upstream
=======
        this.trafficSignalTimer = 0;
        this.trafficSignalPhase = 'green'; // 'green' (6s) -> 'yellow' (2s) -> 'red' (5s)
        this.trafficSignalGraphics = this.add.graphics();
        this.trafficSignalGraphics.setDepth(8);

        this.traffic.setEquipmentQuery((vx, vy, tx, ty) => {
            return this.evaluateEquipmentForVehicle(vx, vy, tx, ty);
        });

        this.trafficProblems = new TrafficProblemController(
            () => this.traffic?.vehicles || []
        );

        this.traffic.onVehicleStepped = (agent, dt, movedMeters) => {
            if (this.trafficProblems) {
                this.trafficProblems.accumulateExposure(dt, movedMeters);
            }
        };

        this.trafficController = isSystemEnabled(this.simulatorConfig, 'traffic')
            ? new TrafficSimulationToggleController(this.traffic, this.trafficProblems)
            : null;

>>>>>>> Stashed changes
        this.drainage = new DrainageSystem(
            this,
            this.tileSize,
            this.infrastructure,
            this.weather
        );

        this.configureSimulatorSystems();

        // Start objective tracking after loading the map.
        if (this.currentLevel) {
            this.objectives = new ObjectiveSystem(
                this,
                this.currentLevel,
                this.roads,
                this.infrastructure,
                this.traffic,
                this.drainage
            );
        }

        this.configureCamera();

        this.createCursor();
        this.createStatusText();
        this.createObjectiveDisplay();
        this.createToolbar();
        this.createExitButton();

        this.configureInput();

        this.events.once(
            Phaser.Scenes.Events.SHUTDOWN,
            this.shutdown,
            this
        );

        this.updateConstructionStatus();
        this.updateObjectiveDisplay();
    }

    // --------------------------------------------------
    // LEVEL MAP LOADING
    // --------------------------------------------------

    loadSelectedLevelMap() {
        if (!this.currentLevel) {
            this.levelMapLoader = null;
            return;
        }

        this.levelMapLoader = new LevelMapLoader(
            this.roads,
            this.infrastructure
        );

        const loaded = this.levelMapLoader.load(
            this.currentLevel.mapId
        );

        if (!loaded) {
            console.error(
                `Archiplex: Failed to load map "${this.currentLevel.mapId}".`
            );

            this.levelId = null;
            this.currentLevel = null;

            this.simulatorConfig = this.baseSimulatorConfig;

            this.selectedConstruction =
                this.simulatorConfig.defaultConstruction;

            this.levelMapLoader = null;
        }
    }

    // --------------------------------------------------
    // TERRAIN TEXTURES
    // --------------------------------------------------

    createTerrainTextures() {
        this.createCroppedTexture(
            'grass-tile',
            'grass-flat',
            400,
            400,
            1200,
            1200,
            128,
            128
        );

        this.createCroppedTexture(
            'rock-texture-1',
            'rock-source-1',
            280,
            480,
            1480,
            1080,
            48,
            35
        );

        this.createCroppedTexture(
            'rock-texture-2',
            'rock-source-2',
            280,
            533,
            1493,
            1014,
            48,
            33
        );

        this.createCroppedTexture(
            'tree-texture',
            'tree-source',
            200,
            67,
            1600,
            1786,
            64,
            72
        );
    }

    createCroppedTexture(
        key,
        sourceKey,
        sourceX,
        sourceY,
        sourceWidth,
        sourceHeight,
        outputWidth,
        outputHeight
    ) {
        if (
            !this.textures.exists(sourceKey) ||
            this.textures.exists(key)
        ) {
            return;
        }

        const source = this.textures
            .get(sourceKey)
            .getSourceImage();

        if (!source) {
            return;
        }

        const texture = this.textures.createCanvas(
            key,
            outputWidth,
            outputHeight
        );

        const context = texture.getContext();

        context.clearRect(
            0,
            0,
            outputWidth,
            outputHeight
        );

        context.imageSmoothingEnabled = false;

        context.drawImage(
            source,
            sourceX,
            sourceY,
            sourceWidth,
            sourceHeight,
            0,
            0,
            outputWidth,
            outputHeight
        );

        texture.refresh();
    }

    // --------------------------------------------------
    // TERRAIN
    // --------------------------------------------------

<<<<<<< Updated upstream
    drawTerrain() {
        for (
            let y = 0;
            y < this.worldHeight;
            y += this.terrainTileSize
        ) {
            for (
                let x = 0;
                x < this.worldWidth;
                x += this.terrainTileSize
            ) {
                const grass = this.add.image(
                    x,
                    y,
                    'grass-tile'
                );

                grass.setOrigin(0, 0);
                grass.setDepth(-10);
=======
    trimTileTexture(sourceKey, targetKey) {
        if (this.textures.exists(targetKey)) {
            return targetKey;
        }
        const tex = this.textures.get(sourceKey);
        const img = tex.getSourceImage();
        const w = img.width;
        const h = img.height;

        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = w;
        tempCanvas.height = h;
        const ctx = tempCanvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        const data = ctx.getImageData(0, 0, w, h).data;

        let minX = w, minY = h, maxX = 0, maxY = 0;
        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                if (data[(y * w + x) * 4 + 3] > 10) {
                    if (x < minX) minX = x;
                    if (x > maxX) maxX = x;
                    if (y < minY) minY = y;
                    if (y > maxY) maxY = y;
                }
            }
        }

        const cropW = Math.max(1, maxX - minX + 1);
        const cropH = Math.max(1, maxY - minY + 1);
        const out = this.textures.createCanvas(targetKey, this.terrainTileSize, this.terrainTileSize);
        const outCtx = out.getContext();
        outCtx.imageSmoothingEnabled = false;
        outCtx.drawImage(img, minX, minY, cropW, cropH, 0, 0, this.terrainTileSize, this.terrainTileSize);
        out.refresh();
        return targetKey;
    }

    drawSkyAndClouds() {
        const skyHeight = 480;
        const sky = this.add.tileSprite(0, -skyHeight, this.worldWidth, skyHeight, 'sky-bg');
        sky.setOrigin(0, 0);
        sky.setDepth(-20);

        const cloudKeys = ['cloud-1', 'cloud-2', 'cloud-3', 'cloud-4'];
        const random = this.createRandomGenerator(551234);
        const placedClouds = [];

        for (let i = 0; i < 18; i++) {
            const key = cloudKeys[i % cloudKeys.length];
            const cw = 130 + random() * 90;
            const ch = 65 + random() * 45;
            const cx = 80 + random() * (this.worldWidth - 160);
            const cy = -skyHeight + 60 + random() * (skyHeight - 130);

            const overlaps = placedClouds.some(c =>
                Math.abs(c.x - cx) < (c.w + cw) * 0.55 &&
                Math.abs(c.y - cy) < (c.h + ch) * 0.55
            );
            if (overlaps) continue;

            placedClouds.push({ x: cx, y: cy, w: cw, h: ch });
            const cloud = this.add.image(cx, cy, key);
            cloud.setDisplaySize(cw, ch);
            cloud.setOrigin(0.5, 0.5);
            cloud.setDepth(-19);
        }

        // Mountain horizon barrier along y = 0 (far transparent layer + alternating foreground)
        const m1 = this.trimTileTexture('mountain-1', 'mountain-1-clean');
        const m2 = this.trimTileTexture('mountain-2', 'mountain-2-clean');
        const mountainKeys = [m1, m2];

        // 2-layer mountain range: far (0.45 alpha) and near (1.0 alpha), varied big to small & wide to slim
        const mountainLayers = [
            { step: 145, minW: 150, maxW: 210, minH: 80, maxH: 115, alpha: 0.45, depth: -19.0, offset: 0 },
            { step: 120, minW: 130, maxW: 185, minH: 60, maxH: 95, alpha: 1.0, depth: -18.5, offset: 45 }
        ];

        for (const layer of mountainLayers) {
            for (let mx = layer.offset, idx = 0; mx < this.worldWidth + 140; mx += layer.step, idx++) {
                const mKey = mountainKeys[(idx + Math.floor(random() * 2)) % 2];
                const mw = layer.minW + random() * (layer.maxW - layer.minW);
                const mh = layer.minH + random() * (layer.maxH - layer.minH);
                const mountain = this.add.image(mx + (random() - 0.5) * 30, 4, mKey);
                mountain.setDisplaySize(mw, mh);
                mountain.setOrigin(0.5, 1);
                mountain.setAlpha(layer.alpha);
                mountain.setDepth(layer.depth);
            }
        }

        // Dense, very small trees, bushes, grasses, and rocks grounded along y = 2..6 (never levitating)
        for (let hx = 6; hx < this.worldWidth - 6; hx += 10) {
            const hy = 2 + random() * 4;
            const roll = random();
            if (roll < 0.25) {
                const g = this.add.image(hx, hy, random() < 0.5 ? 'grass-low' : 'grass-tuft');
                const s = 8 + random() * 4;
                g.setDisplaySize(s, s);
                g.setOrigin(0.5, 1);
                g.setDepth(-17);
            } else if (roll < 0.48) {
                const b = this.add.image(hx, hy, 'bush-source');
                b.setDisplaySize(12 + random() * 6, 9 + random() * 4);
                b.setOrigin(0.5, 1);
                b.setDepth(-17);
            } else if (roll < 0.62) {
                const r = this.add.image(hx, hy, random() < 0.5 ? 'rock-source-1' : 'rock-source-2');
                const s = 9 + random() * 5;
                r.setDisplaySize(s, s);
                r.setOrigin(0.5, 1);
                r.setDepth(-17);
            } else {
                const t = this.add.image(hx, hy, 'tree-source');
                t.setDisplaySize(16 + random() * 8, 18 + random() * 10);
                t.setOrigin(0.5, 1);
                t.setDepth(-17);
            }
        }
    }

    drawTerrain() {
        const dirtPlainKey = this.trimTileTexture('dirt-plain', 'dirt-plain-clean');
        const dirtGrassKey = this.trimTileTexture('dirt-grass', 'dirt-grass-clean');
        const dirtRockKey = this.trimTileTexture('dirt-rock', 'dirt-rock-clean');
        const dirtGrassRockKey = this.trimTileTexture('dirt-grass-rock', 'dirt-grass-rock-clean');

        const cols = Math.ceil(this.worldWidth / this.terrainTileSize);
        const rows = Math.ceil(this.worldHeight / this.terrainTileSize);

        const seedOffsetA = ((this.worldSeed || 1) % 1000) * 0.01;
        const seedOffsetB = (((this.worldSeed || 1) >> 10) % 1000) * 0.01;

        for (let row = 0; row < rows; row++) {
            for (let col = 0; col < cols; col++) {
                const x = col * this.terrainTileSize;
                const y = row * this.terrainTileSize;

                // Smooth, cohesive biome waves so flooring looks clean and not scattered
                const wave =
                    Math.sin(col * 0.14 + 0.7 + seedOffsetA) * 0.5 +
                    Math.cos(row * 0.12 + 1.3 + seedOffsetB) * 0.5 +
                    Math.sin((col + row) * 0.08 + seedOffsetA) * 0.35;

                let tileKey = 'grass-tile';
                if (wave < -0.55) {
                    tileKey = dirtPlainKey;
                } else if (wave < -0.25) {
                    tileKey = dirtRockKey;
                } else if (wave < 0.05) {
                    tileKey = dirtGrassRockKey;
                } else if (wave < 0.32) {
                    tileKey = dirtGrassKey;
                }

                const tile = this.add.image(x, y, tileKey);
                tile.setDisplaySize(this.terrainTileSize, this.terrainTileSize);
                tile.setOrigin(0, 0);
                tile.setDepth(-10);
>>>>>>> Stashed changes
            }
        }
    }

    // --------------------------------------------------
    // DETERMINISTIC RANDOM GENERATOR
    // --------------------------------------------------

    createRandomGenerator(seed) {
        return () => {
            seed = (
                seed * 1664525 + 1013904223
            ) >>> 0;

            return seed / 4294967296;
        };
    }

    // --------------------------------------------------
    // ENVIRONMENT RESERVATIONS
    // --------------------------------------------------

    isEnvironmentAreaClear(x, y, radius) {
        for (const position of this.environmentReservations) {
            const distance = Phaser.Math.Distance.Between(
                x,
                y,
                position.x,
                position.y
            );

            if (distance < radius + position.radius) {
                return false;
            }
        }

        return true;
    }

    reserveEnvironmentArea(x, y, radius) {
        this.environmentReservations.push({
            x,
            y,
            radius
        });
    }

    // --------------------------------------------------
    // TERRAIN DECORATIONS
    // --------------------------------------------------

    createTerrainDecorations() {
        this.environmentReservations = [];
<<<<<<< Updated upstream

        this.createGrassDecorations();
        this.createTreeDecorations();
        this.createRockDecorations();
=======
        const startCount = this.children.list.length;

        this.createTreeDecorations();
        this.createBushDecorations();
        this.createRockDecorations();
        this.createGrassDecorations();
        this.createFlowerDecorations();

        this.destructibleDecorations = this.children.list.slice(startCount);
    }

    createBushDecorations() {
        const random = this.createRandomGenerator(448291);

        for (let y = 60; y < this.worldHeight - 60; y += 110) {
            for (let x = 60; x < this.worldWidth - 60; x += 110) {
                if (random() > 0.35) {
                    continue;
                }

                const bx = x + (random() - 0.5) * 60;
                const by = y + (random() - 0.5) * 60;

                if (!this.isEnvironmentAreaClear(bx, by, 24)) {
                    continue;
                }

                this.reserveEnvironmentArea(bx, by, 24);

                const bush = this.add.image(bx, by, 'bush-source');
                const w = 44 + random() * 14;
                const h = 32 + random() * 10;
                bush.setDisplaySize(w, h);
                bush.setOrigin(0.5, 0.85);
                bush.setDepth(-4);
            }
        }
    }

    createFlowerDecorations() {
        const random = this.createRandomGenerator(918273);

        for (let y = 32; y < this.worldHeight - 32; y += 64) {
            for (let x = 32; x < this.worldWidth - 32; x += 64) {
                if (random() > 0.22) {
                    continue;
                }

                const fx = x + (random() - 0.5) * 40;
                const fy = y + (random() - 0.5) * 40;

                if (!this.isEnvironmentAreaClear(fx, fy, 12)) {
                    continue;
                }

                const flower = this.add.image(fx, fy, 'flowers-source');
                const size = 18 + random() * 8;
                flower.setDisplaySize(size, size);
                flower.setOrigin(0.5, 0.5);
                flower.setDepth(-5);
            }
        }
>>>>>>> Stashed changes
    }

    createGrassDecorations() {
        const random = this.createRandomGenerator(20261220);

        for (
            let y = 0;
            y < this.worldHeight;
            y += this.tileSize
        ) {
            for (
                let x = 0;
                x < this.worldWidth;
                x += this.tileSize
            ) {
                const centerX = x + 16;
                const centerY = y + 16;

                if (random() < 0.075) {
                    const grass = this.add.image(
                        centerX + (random() - 0.5) * 14,
                        centerY + (random() - 0.5) * 14,
                        'grass-low'
                    );

<<<<<<< Updated upstream
                    const size = 34 + random() * 8;
=======
                    const size = 14 + random() * 6;
>>>>>>> Stashed changes

                    grass.setDisplaySize(size, size);
                    grass.setOrigin(0.5, 0.5);
                    grass.setAngle((random() - 0.5) * 20);
                    grass.setDepth(-5);
                }

                if (random() < 0.027) {
                    const grass = this.add.image(
                        centerX + (random() - 0.5) * 12,
                        centerY + (random() - 0.5) * 12,
                        'bunch-grass'
                    );

                    grass.setDisplaySize(
<<<<<<< Updated upstream
                        76 + random() * 16,
                        48 + random() * 8
=======
                        26 + random() * 8,
                        18 + random() * 6
>>>>>>> Stashed changes
                    );

                    grass.setOrigin(0.5, 0.5);
                    grass.setAngle((random() - 0.5) * 12);
                    grass.setDepth(-5);
                }
            }
        }
    }

    createTreeDecorations() {
        const random = this.createRandomGenerator(739182);

        for (
            let y = 100;
            y < this.worldHeight - 60;
            y += 180
        ) {
            for (
                let x = 100;
                x < this.worldWidth - 60;
                x += 180
            ) {
                if (random() > 0.42) {
                    continue;
                }

                const treeX = Phaser.Math.Clamp(
                    x + (random() - 0.5) * 100,
                    45,
                    this.worldWidth - 45
                );

                const treeY = Phaser.Math.Clamp(
                    y + (random() - 0.5) * 90,
                    75,
                    this.worldHeight - 25
                );

                if (!this.isEnvironmentAreaClear(treeX, treeY, 62)) {
                    continue;
                }

                this.reserveEnvironmentArea(treeX, treeY, 62);

                const tree = this.add.image(
                    treeX,
                    treeY,
                    'tree-texture'
                );

                tree.setOrigin(0.5, 1);
                tree.setScale(0.85 + random() * 0.3);
                tree.setFlipX(random() > 0.5);

                tree.setDepth(
                    -4 + (treeY / this.worldHeight) * 0.8
                );
            }
        }
    }

    createRockDecorations() {
        const random = this.createRandomGenerator(834721);

        const rockTypes = [
            'rock-texture-1',
            'rock-texture-2'
        ];

        for (
            let y = 80;
            y < this.worldHeight - 80;
            y += 160
        ) {
            for (
                let x = 80;
                x < this.worldWidth - 80;
                x += 160
            ) {
                if (random() > 0.35) {
                    continue;
                }

                const centerX = Phaser.Math.Clamp(
                    x + (random() - 0.5) * 80,
                    24,
                    this.worldWidth - 24
                );

                const centerY = Phaser.Math.Clamp(
                    y + (random() - 0.5) * 80,
                    24,
                    this.worldHeight - 24
                );

                if (!this.isEnvironmentAreaClear(centerX, centerY, 42)) {
                    continue;
                }

                const clusterSize = 2 + Math.floor(random() * 3);

                for (let i = 0; i < clusterSize; i++) {
                    const rockX = Phaser.Math.Clamp(
                        centerX + (random() - 0.5) * 65,
                        24,
                        this.worldWidth - 24
                    );

                    const rockY = Phaser.Math.Clamp(
                        centerY + (random() - 0.5) * 45,
                        24,
                        this.worldHeight - 24
                    );

                    if (!this.isEnvironmentAreaClear(rockX, rockY, 42)) {
                        continue;
                    }

                    this.reserveEnvironmentArea(rockX, rockY, 42);

                    const texture = rockTypes[
                        Math.floor(random() * rockTypes.length)
                    ];

                    const rock = this.add.image(
                        rockX,
                        rockY,
                        texture
                    );

                    rock.setOrigin(0.5, 1);
                    rock.setAngle(0);
                    rock.setScale(0.75 + random() * 0.35);

                    rock.setDepth(
                        -4 + (rockY / this.worldHeight) * 0.8
                    );
                }
            }
        }
    }

    // --------------------------------------------------
    // SIMULATOR CONFIGURATION
    // --------------------------------------------------

    configureSimulatorSystems() {
        this.traffic?.setEnabled(false);
        this.drainage?.setEnabled(false);
    }

    selectConstruction(type) {
        if (
            this.isExiting ||
            this.isShuttingDown ||
            this.completionShown
        ) {
            return;
        }

<<<<<<< Updated upstream
        if (!isConstructionAvailable(this.simulatorConfig, type)) {
=======
        if (!getCatalogItem(type) && !isConstructionAvailable(this.simulatorConfig, type)) {
>>>>>>> Stashed changes
            return;
        }

        this.selectedConstruction = type;
        this.rotation = 0;

        this.updateConstructionStatus();
    }

    toggleSimulation(simulation, enabled) {
        if (
            this.isExiting ||
            this.isShuttingDown ||
            this.completionShown
        ) {
            return;
        }

        if (!isSimulationAvailable(this.simulatorConfig, simulation)) {
            return;
        }

        if (simulation === 'traffic' && this.traffic) {
<<<<<<< Updated upstream
            this.traffic.setEnabled(enabled);
=======
            if (this.trafficController) {
                this.trafficController.setMasterEnabled(enabled);
            } else {
                this.traffic.setEnabled(enabled);
            }
>>>>>>> Stashed changes
        }

        if (simulation === 'water' && this.drainage) {
            this.drainage.setEnabled(enabled);
        }

        this.updateConstructionStatus();
        this.updateObjectiveDisplay();
    }

    // --------------------------------------------------
    // CAMERA
    // --------------------------------------------------

    configureCamera() {
        const camera = this.cameras.main;

        camera.setBounds(
            0,
<<<<<<< Updated upstream
            0,
            this.worldWidth,
            this.worldHeight
=======
            -480,
            this.worldWidth,
            this.worldHeight + 480
>>>>>>> Stashed changes
        );

        camera.setZoom(this.cameraZoom);

        camera.centerOn(
            this.worldWidth / 2,
            this.worldHeight / 2
        );
<<<<<<< Updated upstream
=======

        this.uiCamera = this.cameras.add(0, 0, this.scale.width, this.scale.height);
        this.uiCamera.setScroll(0, 0);
        this.uiCamera.setZoom(1);
        this.uiCamera.setRoundPixels(true);

        this.handleWorldResize = (gameSize) => {
            if (this.uiCamera && gameSize) {
                this.uiCamera.setSize(gameSize.width, gameSize.height);
            }
            if (this.completionShown && this.completionOverlay) {
                const cx = gameSize.width / 2;
                const cy = gameSize.height / 2;
                this.completionOverlay.setPosition(cx, cy).setSize(gameSize.width, gameSize.height);
                if (this.completionTitle) this.completionTitle.setPosition(cx, cy - 85);
                if (this.completionDescription) this.completionDescription.setPosition(cx, cy - 35);
                if (this.completionButton) this.completionButton.setPosition(cx, cy + 55);
                if (this.completionButtonText) this.completionButtonText.setPosition(cx, cy + 55);
            }
        };
        this.scale.on('resize', this.handleWorldResize, this);
>>>>>>> Stashed changes
    }

    // --------------------------------------------------
    // CURSOR AND STATUS
    // --------------------------------------------------

    createCursor() {
        this.cursorGraphics = this.add.graphics();

        this.cursorGraphics.setDepth(1000);
<<<<<<< Updated upstream
        this.cursorGraphics.setScrollFactor(0);
=======
        this.cursorGraphics.setScrollFactor(1);
>>>>>>> Stashed changes
    }

    createStatusText() {
        this.statusText = this.add.text(
            12,
            12,
            '',
            {
                fontFamily: 'Arial',
                fontSize: '13px',
                color: '#ffffff',
                backgroundColor: '#17251dcc',
                padding: {
                    x: 8,
                    y: 6
                }
            }
        );

        this.statusText.setScrollFactor(0);
        this.statusText.setDepth(2000);
<<<<<<< Updated upstream
=======
        this.registerUI(this.statusText);
>>>>>>> Stashed changes
    }

    updateConstructionStatus() {
        if (!this.statusText || this.isShuttingDown) {
            return;
        }

        const weatherCondition = this.weather
            ? this.weather.getCondition()
            : 'clear';

        const modeLabel = this.currentLevel
            ? `Level ${this.currentLevel.number}: ${this.currentLevel.name}`
            : this.simulatorConfig.title;

        this.statusText.setText(
            `${modeLabel}` +
            ` | Selected: ${this.selectedConstruction}` +
            ` | Rotation: ${this.rotation}°` +
            ` | Weather: ${weatherCondition}`
        );
    }

    updateCursor(pointer) {
        if (
            !this.cursorGraphics ||
            !pointer ||
            this.isExiting ||
            this.isShuttingDown ||
            this.completionShown
        ) {
            return;
        }

        this.cursorGraphics.clear();

        if (
            this.toolbar &&
            this.toolbar.isPointerOver(pointer)
        ) {
            return;
        }

        if (
            this.exitButton &&
            this.exitButton.getBounds().contains(pointer.x, pointer.y)
        ) {
            return;
        }

<<<<<<< Updated upstream
        const tile = this.getPointerTile(pointer);
=======
        const worldPoint = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
        const tile = {
            x: Math.floor(worldPoint.x / this.tileSize),
            y: Math.floor(worldPoint.y / this.tileSize)
        };
>>>>>>> Stashed changes

        if (!isWithinWorld(
            tile.x,
            tile.y,
            this.worldWidth,
            this.worldHeight,
            this.tileSize
        )) {
            return;
        }

        const color = this.selectedConstruction === 'remove'
            ? 0xff5555
            : 0xffffff;

        this.cursorGraphics.lineStyle(2, color, 0.9);

        this.cursorGraphics.strokeRect(
<<<<<<< Updated upstream
            pointer.x - 16,
            pointer.y - 16,
            32,
            32
=======
            tile.x * this.tileSize,
            tile.y * this.tileSize,
            this.tileSize,
            this.tileSize
>>>>>>> Stashed changes
        );
    }

    // --------------------------------------------------
    // OBJECTIVE DISPLAY
    // --------------------------------------------------

    createObjectiveDisplay() {
        if (!this.currentLevel || !this.objectives) {
            return;
        }

        const panelWidth = 370;
        const panelHeight = 205;

        this.objectivePanel = this.add.rectangle(
            197,
            64 + panelHeight / 2,
            panelWidth,
            panelHeight,
            0x17251e,
            0.94
        );

        this.objectivePanel.setOrigin(0.5);
        this.objectivePanel.setStrokeStyle(1, 0x64816d);
        this.objectivePanel.setScrollFactor(0);
<<<<<<< Updated upstream
=======
        this.registerUI(this.objectivePanel);
>>>>>>> Stashed changes
        this.objectivePanel.setDepth(2000);

        this.objectiveTitle = this.add.text(
            22,
            77,
            'LEVEL OBJECTIVE',
            {
                fontFamily: 'Arial',
                fontSize: '14px',
                fontStyle: 'bold',
                color: '#a8d6b5'
            }
        );

        this.objectiveTitle.setScrollFactor(0);
<<<<<<< Updated upstream
=======
        this.registerUI(this.objectiveTitle);
>>>>>>> Stashed changes
        this.objectiveTitle.setDepth(2001);

        this.objectiveDescription = this.add.text(
            22,
            101,
            '',
            {
                fontFamily: 'Arial',
                fontSize: '12px',
                color: '#ffffff',
                wordWrap: {
                    width: 340
                },
                lineSpacing: 3
            }
        );

        this.objectiveDescription.setScrollFactor(0);
<<<<<<< Updated upstream
=======
        this.registerUI(this.objectiveDescription);
>>>>>>> Stashed changes
        this.objectiveDescription.setDepth(2001);

        this.objectiveProgressText = this.add.text(
            22,
            148,
            '',
            {
                fontFamily: 'Arial',
                fontSize: '12px',
                fontStyle: 'bold',
                color: '#ffffff'
            }
        );

        this.objectiveProgressText.setScrollFactor(0);
<<<<<<< Updated upstream
=======
        this.registerUI(this.objectiveProgressText);
>>>>>>> Stashed changes
        this.objectiveProgressText.setDepth(2001);

        this.objectiveProgressBackground = this.add.rectangle(
            22,
            174,
            340,
            10,
            0x35453a,
            1
        );

        this.objectiveProgressBackground.setOrigin(0, 0.5);
        this.objectiveProgressBackground.setScrollFactor(0);
<<<<<<< Updated upstream
=======
        this.registerUI(this.objectiveProgressBackground);
>>>>>>> Stashed changes
        this.objectiveProgressBackground.setDepth(2001);

        this.objectiveProgressFill = this.add.rectangle(
            22,
            174,
            0,
            10,
            0x54bd79,
            1
        );

        this.objectiveProgressFill.setOrigin(0, 0.5);
        this.objectiveProgressFill.setScrollFactor(0);
<<<<<<< Updated upstream
=======
        this.registerUI(this.objectiveProgressFill);
>>>>>>> Stashed changes
        this.objectiveProgressFill.setDepth(2002);

        this.objectiveRequirementsText = this.add.text(
            22,
            190,
            '',
            {
                fontFamily: 'Arial',
                fontSize: '11px',
                color: '#e2e9e3',
                lineSpacing: 5,
                wordWrap: {
                    width: 340
                }
            }
        );

        this.objectiveRequirementsText.setScrollFactor(0);
<<<<<<< Updated upstream
=======
        this.registerUI(this.objectiveRequirementsText);
>>>>>>> Stashed changes
        this.objectiveRequirementsText.setDepth(2001);

        this.updateObjectiveDisplay();
    }

    updateObjectiveDisplay() {
        if (
            !this.objectives ||
            !this.objectivePanel ||
            !this.objectiveProgressFill
        ) {
            return;
        }

        const state = this.objectives.getState();

        const progress = Phaser.Math.Clamp(
            state.progress || 0,
            0,
            100
        );

        const completed = state.completedRequirements || 0;
        const total = state.totalRequirements || 0;

        this.objectiveDescription.setText(
            state.objective || 'Complete the level objective.'
        );

        this.objectiveProgressText.setText(
            `PROGRESS: ${progress}%  |  ${completed}/${total} REQUIREMENTS`
        );

        this.objectiveProgressFill.setSize(
            340 * (progress / 100),
            10
        );

        this.objectiveProgressFill.setFillStyle(
            progress >= 100 ? 0x54bd79 : 0x70b8e8
        );

        const requirementLines = state.requirements.map(
            requirement => {
                const symbol = requirement.completed ? '[✓]' : '[ ]';

                return `${symbol} ${requirement.label}`;
            }
        );

        this.objectiveRequirementsText.setText(
            requirementLines.length > 0
                ? requirementLines.join('\n')
                : 'No requirements available.'
        );

        this.objectiveProgressText.setColor(
            state.completed ? '#8de5a8' : '#ffffff'
        );

        this.lastObjectiveState = JSON.stringify(state);
    }

    // --------------------------------------------------
    // LEVEL COMPLETION
    // --------------------------------------------------

    checkLevelCompletion() {
        if (
            !this.objectives ||
            this.completionShown ||
            this.isExiting ||
            this.isShuttingDown
        ) {
            return;
        }

        const completed = this.objectives.evaluate();

        this.updateObjectiveDisplay();

        if (!completed) {
            return;
        }

        this.handleLevelCompletion();
    }

    handleLevelCompletion() {
        if (
            this.completionShown ||
            !this.currentLevel
        ) {
            return;
        }

        this.completionShown = true;

        if (!this.levelCompletionRecorded) {
            completeLevel(
                this.simulatorType,
                this.currentLevel.id
            );

            this.levelCompletionRecorded = true;
        }

        this.updateObjectiveDisplay();
        this.createCompletionOverlay();
    }

    createCompletionOverlay() {
        const centerX = this.scale.width / 2;
        const centerY = this.scale.height / 2;

        this.completionOverlay = this.add.rectangle(
            centerX,
            centerY,
            this.scale.width,
            this.scale.height,
            0x000000,
            0.78
        );

        this.completionOverlay.setScrollFactor(0);
        this.completionOverlay.setDepth(4000);
        this.completionOverlay.setInteractive();
<<<<<<< Updated upstream
=======
        this.registerUI(this.completionOverlay);
>>>>>>> Stashed changes

        this.completionTitle = this.add.text(
            centerX,
            centerY - 85,
            'LEVEL COMPLETED!',
            {
                fontFamily: 'Arial',
                fontSize: '30px',
                fontStyle: 'bold',
                color: '#ffffff'
            }
        );

        this.completionTitle.setOrigin(0.5);
        this.completionTitle.setScrollFactor(0);
        this.completionTitle.setDepth(4001);
<<<<<<< Updated upstream
=======
        this.registerUI(this.completionTitle);
>>>>>>> Stashed changes

        this.completionDescription = this.add.text(
            centerX,
            centerY - 35,
            `${this.currentLevel.name}\nObjective successfully completed.`,
            {
                fontFamily: 'Arial',
                fontSize: '15px',
                color: '#dddddd',
                align: 'center',
                lineSpacing: 8
            }
        );

        this.completionDescription.setOrigin(0.5);
        this.completionDescription.setScrollFactor(0);
        this.completionDescription.setDepth(4001);
<<<<<<< Updated upstream
=======
        this.registerUI(this.completionDescription);
>>>>>>> Stashed changes

        const levels = getLevels(this.simulatorType) || [];

        const nextLevel = levels.find(level =>
            level.number === this.currentLevel.number + 1
        );
<<<<<<< Updated upstream
=======
        this.nextLevelRef = nextLevel;
>>>>>>> Stashed changes

        const buttonLabel = nextLevel
            ? 'NEXT LEVEL'
            : 'BACK TO LEVELS';

        this.completionButton = this.add.rectangle(
            centerX,
            centerY + 55,
            190,
            46,
            0x397b58,
            1
        );

        this.completionButton.setStrokeStyle(2, 0x79b78e);
        this.completionButton.setScrollFactor(0);
        this.completionButton.setDepth(4002);
<<<<<<< Updated upstream
=======
        this.registerUI(this.completionButton);
>>>>>>> Stashed changes

        this.completionButton.setInteractive({
            useHandCursor: true
        });

        this.completionButtonText = this.add.text(
            centerX,
            centerY + 55,
            buttonLabel,
            {
                fontFamily: 'Arial',
                fontSize: '14px',
                fontStyle: 'bold',
                color: '#ffffff'
            }
        );

        this.completionButtonText.setOrigin(0.5);
        this.completionButtonText.setScrollFactor(0);
        this.completionButtonText.setDepth(4003);
<<<<<<< Updated upstream
=======
        this.registerUI(this.completionButtonText);
>>>>>>> Stashed changes

        this.completionButton.on('pointerover', () => {
            this.completionButton.setFillStyle(0x4d9c70);
        });

        this.completionButton.on('pointerout', () => {
            this.completionButton.setFillStyle(0x397b58);
        });

<<<<<<< Updated upstream
        this.completionButton.on('pointerup', () => {
=======
        this.completionButton.on('pointerdown', (pointer, localX, localY, event) => {
            if (event) {
                event.stopPropagation();
            }
>>>>>>> Stashed changes
            this.proceedAfterCompletion(nextLevel);
        });
    }

    proceedAfterCompletion(nextLevel) {
        if (this.isShuttingDown || this.isExiting) {
            return;
        }

        this.isExiting = true;
<<<<<<< Updated upstream
=======
        audioManager.playSfx('click', 0.65);
>>>>>>> Stashed changes

        if (nextLevel) {
            this.scene.start('WorldScene', {
                simulatorType: this.simulatorType,
                levelId: nextLevel.id
            });

            return;
        }

        this.scene.start('LevelSelectionScene', {
            simulatorType: this.simulatorType
        });
    }

    // --------------------------------------------------
    // CONSTRUCTION TOOLBAR
    // --------------------------------------------------

    createToolbar() {
<<<<<<< Updated upstream
=======
        if (this.selectedConstruction === 'road') {
            this.selectedConstruction = 'road-straight';
            this.updateConstructionStatus();
        }

>>>>>>> Stashed changes
        this.toolbar = new ConstructionToolbar(
            this,
            type => this.selectConstruction(type),
            (simulation, enabled) => {
                this.toggleSimulation(simulation, enabled);
            },
            this.simulatorConfig
        );
<<<<<<< Updated upstream
=======

        this.equipmentDetailsPanel = new EquipmentDetailsPanel(catalogId => {
            if (this.toolbar && catalogId) {
                const item = getCatalogItem(catalogId);
                if (item && this.toolbar.activeCategories.includes(item.category)) {
                    this.toolbar.selectedCategory = item.category;
                }
                this.toolbar.select(catalogId);
            }
        });
>>>>>>> Stashed changes
    }

    // --------------------------------------------------
    // EXIT BUTTON
    // --------------------------------------------------

    createExitButton() {
        this.exitButton = this.add.rectangle(
            0,
            0,
            130,
            38,
            0x8f3944,
            1
        );

        this.exitButton.setStrokeStyle(2, 0xd46b75, 1);
        this.exitButton.setOrigin(0.5);
        this.exitButton.setScrollFactor(0);
        this.exitButton.setDepth(3000);
<<<<<<< Updated upstream
=======
        this.registerUI(this.exitButton);
>>>>>>> Stashed changes

        this.exitButton.setInteractive({
            useHandCursor: true
        });

        this.exitButtonText = this.add.text(
            0,
            0,
            'EXIT TO MENU',
            {
                fontFamily: 'Arial',
                fontSize: '12px',
                fontStyle: 'bold',
                color: '#ffffff'
            }
        );

        this.exitButtonText.setOrigin(0.5);
        this.exitButtonText.setScrollFactor(0);
        this.exitButtonText.setDepth(3001);
<<<<<<< Updated upstream
=======
        this.registerUI(this.exitButtonText);
>>>>>>> Stashed changes

        this.exitButton.on('pointerover', () => {
            if (!this.isExiting) {
                this.exitButton.setFillStyle(0xb94b58);
            }
        });

        this.exitButton.on('pointerout', () => {
            if (!this.isExiting) {
                this.exitButton.setFillStyle(0x8f3944);
            }
        });

        this.exitButton.on('pointerup', (pointer, localX, localY, event) => {
            if (event) {
                event.stopPropagation();
            }

            this.returnToSimulatorMenu();
        });

        this.positionExitButton();

        this.scale.on(
            'resize',
            this.positionExitButton,
            this
        );
    }

    positionExitButton() {
        if (!this.exitButton || !this.exitButtonText) {
            return;
        }

        const x = this.scale.width - 85;
        const y = this.scale.height - 185;

        this.exitButton.setPosition(x, y);
        this.exitButtonText.setPosition(x, y);
    }

    returnToSimulatorMenu() {
        if (this.isExiting || this.isShuttingDown) {
            return;
        }

        this.isExiting = true;
        this.isPanning = false;
<<<<<<< Updated upstream

        if (this.input) {
            this.input.enabled = false;
        }
=======
        this.clearDragPreview();
        this.draggingRoad = null;
>>>>>>> Stashed changes

        if (this.exitButton) {
            this.exitButton.disableInteractive();
        }

<<<<<<< Updated upstream
        this.time.delayedCall(0, () => {
            if (!this.isShuttingDown) {
                this.scene.start('SimulatorMenuScene');
            }
        });
=======
        audioManager.playSfx('click_return', 0.65);
        this.scene.start('SimulatorMenuScene');
>>>>>>> Stashed changes
    }

    // --------------------------------------------------
    // INPUT
    // --------------------------------------------------

    configureInput() {
        this.input.mouse.disableContextMenu();

        this.input.on('pointerdown', this.handlePointerDown, this);
        this.input.on('pointerup', this.handlePointerUp, this);
        this.input.on('pointermove', this.handlePointerMove, this);
        this.input.on('wheel', this.handleMouseWheel, this);

        this.input.keyboard.on(
            'keydown-W',
            this.handleWeatherKey,
            this
        );

        this.input.keyboard.on(
            'keydown-R',
            this.handleRotationKey,
            this
        );
<<<<<<< Updated upstream
    }

    handlePointerDown(pointer) {
        if (
            this.isExiting ||
            this.isShuttingDown ||
            this.completionShown
        ) {
=======

        this.input.keyboard.on(
            'keydown-V',
            this.handleToggleMovementKey,
            this
        );
    }

    handleToggleMovementKey() {
        if (this.isExiting || this.isShuttingDown || this.completionShown) {
            return;
        }
        if (this.trafficController) {
            this.trafficController.toggleAIVehicleMovement();
        }
    }

    handlePointerDown(pointer) {
        if (this.isExiting || this.isShuttingDown) {
            return;
        }

        if (this.completionShown) {
            if (
                this.completionButton &&
                this.completionButton.getBounds().contains(pointer.x, pointer.y)
            ) {
                this.proceedAfterCompletion(this.nextLevelRef);
            }
>>>>>>> Stashed changes
            return;
        }

        if (
            this.exitButton &&
            this.exitButton.getBounds().contains(pointer.x, pointer.y)
        ) {
            return;
        }

        if (this.toolbar && this.toolbar.isPointerOver(pointer)) {
            return;
        }

<<<<<<< Updated upstream
        if (pointer.middleButtonDown()) {
            this.isPanning = true;
=======
        if (pointer.middleButtonDown() || pointer.rightButtonDown()) {
            this.isPanning = true;
            this.panMoved = false;
            this.panButton = pointer.button;
>>>>>>> Stashed changes

            this.lastPointerPosition = {
                x: pointer.x,
                y: pointer.y
            };

            return;
        }

        if (pointer.leftButtonDown()) {
<<<<<<< Updated upstream
            this.constructAtPointer(pointer);
            return;
        }

        if (pointer.rightButtonDown()) {
            this.removeAtPointer(pointer);
        }
    }

    handlePointerUp() {
        this.isPanning = false;
    }

    handlePointerMove(pointer) {
=======
            const tile = this.getPointerTile(pointer);
            const isRoadTool =
                this.selectedConstruction === 'road' ||
                (this.selectedConstruction && this.selectedConstruction.startsWith('road-'));
            const existingRoad = this.roads && this.roads.roads.get(`${tile.x},${tile.y}`);

            // Only pick up and drag an existing road when a road tool is selected;
            // non-road equipment (traffic lights, signs, humps, crosswalks, catch basins,
            // barriers, workers, etc.) places directly ON TOP of roads!
            if (isRoadTool && existingRoad) {
                const removed = this.roads.removeGroupAt(tile.x, tile.y);
                if (removed) {
                    if (this.objectives && removed.removedTiles) {
                        for (const rt of removed.removedTiles) {
                            this.objectives.recordRemoval(rt.x, rt.y);
                        }
                    }
                    this.draggingRoad = {
                        type: removed.type,
                        rotation: (removed.rotation || 0) * 90,
                        originX: removed.anchorX,
                        originY: removed.anchorY,
                        lastTile: tile
                    };
                    this.updateDragPreview(pointer);
                }
                return;
            }
            this.constructAtPointer(pointer);
            return;
        }
    }

    handlePointerUp(pointer) {
        if (this.draggingRoad && pointer) {
            this.clearDragPreview();
            const overUI =
                (this.toolbar && this.toolbar.isPointerOver(pointer)) ||
                (this.exitButton && this.exitButton.getBounds().contains(pointer.x, pointer.y));
            const rawTile = this.getPointerTile(pointer);
            const validDrop = !overUI && isWithinWorld(
                rawTile.x,
                rawTile.y,
                this.worldWidth,
                this.worldHeight,
                this.tileSize
            );
            const dropX = validDrop ? rawTile.x : this.draggingRoad.originX;
            const dropY = validDrop ? rawTile.y : this.draggingRoad.originY;

            const placed = this.roads.placeAt(
                dropX,
                dropY,
                this.draggingRoad.type,
                this.draggingRoad.rotation,
                true
            );
            if (placed) {
                if (validDrop) {
                    audioManager.playSfx('road_place', 0.65);
                }
                if (this.objectives) {
                    this.objectives.recordPlacement(dropX, dropY, this.draggingRoad.type);
                    this.checkLevelCompletion();
                }
            }
            this.draggingRoad = null;
        }
        if (this.isPanning && this.panButton === 2 && !this.panMoved && pointer) {
            this.removeAtPointer(pointer);
        }
        this.isPanning = false;
        this.panMoved = false;
        this.panButton = null;
    }

    clearDragPreview() {
        if (this.dragPreviewSprites) {
            for (const s of this.dragPreviewSprites) {
                if (s) s.destroy();
            }
        }
        this.dragPreviewSprites = [];
    }

    updateDragPreview(pointer) {
        this.clearDragPreview();
        if (!this.draggingRoad || !pointer || !this.roads) return;

        const tile = this.getPointerTile(pointer);
        const stamp = this.roads.getStampForPlacement(
            this.draggingRoad.type,
            this.draggingRoad.rotation || 0
        );
        const size = this.tileSize * 2;
        const previews = [];

        for (const item of stamp.tiles) {
            const tx = tile.x + item.ox;
            const ty = tile.y + item.oy;
            const cx = tx * this.tileSize + this.tileSize / 2;
            const cy = ty * this.tileSize + this.tileSize / 2;

            const visual = this.roads.getAutoRoadVisual({
                type: this.draggingRoad.type,
                rotation: stamp.normalizedRotation,
                mask: 0,
                fixedMask: item.fixedMask
            });

            if (visual.curbKey) {
                previews.push(
                    this.add.image(cx, cy, visual.curbKey)
                        .setDisplaySize(size, size).setOrigin(0.5).setAlpha(0.75).setDepth(10.1)
                );
            }
            if (visual.whiteKey) {
                previews.push(
                    this.add.image(cx, cy, visual.whiteKey)
                        .setDisplaySize(size, size).setOrigin(0.5).setAlpha(0.75).setDepth(10.2)
                );
            }
            if (visual.roadKey) {
                previews.push(
                    this.add.image(cx, cy, visual.roadKey)
                        .setDisplaySize(size, size).setOrigin(0.5).setAlpha(0.75).setDepth(10.3)
                );
            }
            if (visual.crosswalkKey) {
                previews.push(
                    this.add.image(cx, cy, visual.crosswalkKey)
                        .setDisplaySize(size, size).setOrigin(0.5).setAlpha(0.75).setDepth(10.4)
                );
            }
        }

        this.dragPreviewSprites = previews;
    }

    handlePointerMove(pointer) {
        if (this.draggingRoad) {
            this.updateDragPreview(pointer);
            return;
        }

>>>>>>> Stashed changes
        if (
            this.isExiting ||
            this.isShuttingDown ||
            !this.isPanning
        ) {
            return;
        }

        const camera = this.cameras.main;

        const deltaX = pointer.x - this.lastPointerPosition.x;
        const deltaY = pointer.y - this.lastPointerPosition.y;

<<<<<<< Updated upstream
=======
        if (Math.abs(deltaX) > 2 || Math.abs(deltaY) > 2) {
            this.panMoved = true;
        }

>>>>>>> Stashed changes
        camera.scrollX -= deltaX / camera.zoom;
        camera.scrollY -= deltaY / camera.zoom;

        this.lastPointerPosition = {
            x: pointer.x,
            y: pointer.y
        };
    }

    handleMouseWheel(pointer, gameObjects, deltaX, deltaY) {
        if (this.isExiting || this.isShuttingDown) {
            return;
        }

        const camera = this.cameras.main;

        const zoomChange = deltaY > 0 ? -0.1 : 0.1;

        this.cameraZoom = Phaser.Math.Clamp(
            this.cameraZoom + zoomChange,
            0.5,
            2.5
        );

        camera.setZoom(this.cameraZoom);
    }

    handleWeatherKey() {
        if (
            this.isExiting ||
            this.isShuttingDown ||
            this.completionShown ||
            !this.simulatorConfig.weatherEnabled ||
            !this.weather
        ) {
            return;
        }

        this.weather.cycleWeather();
        this.updateConstructionStatus();
    }

    handleRotationKey() {
        if (
            this.isExiting ||
            this.isShuttingDown ||
<<<<<<< Updated upstream
            this.completionShown ||
=======
            this.completionShown
        ) {
            return;
        }

        if (this.draggingRoad) {
            this.draggingRoad.rotation = (this.draggingRoad.rotation + 90) % 360;
            this.rotation = this.draggingRoad.rotation;
            this.updateConstructionStatus();
            this.updateDragPreview(this.input.activePointer);
            return;
        }

        if (
>>>>>>> Stashed changes
            this.selectedConstruction === 'remove' ||
            this.selectedConstruction === 'road' ||
            this.selectedConstruction === 'pedestrian'
        ) {
            return;
        }

        this.rotation = (this.rotation + 90) % 360;

        this.updateConstructionStatus();
    }

    // --------------------------------------------------
    // WORLD COORDINATES
    // --------------------------------------------------

    getPointerTile(pointer) {
        const worldPoint = this.cameras.main.getWorldPoint(
            pointer.x,
            pointer.y
        );

        return worldToTile(
            worldPoint.x,
            worldPoint.y,
            this.tileSize
        );
    }

    constructAtPointer(pointer) {
        if (
            this.isExiting ||
            this.isShuttingDown ||
            this.completionShown
        ) {
            return;
        }

        this.constructAt(this.getPointerTile(pointer));
    }

    removeAtPointer(pointer) {
        if (
            this.isExiting ||
            this.isShuttingDown ||
            this.completionShown
        ) {
            return;
        }

        this.removeAt(this.getPointerTile(pointer));
    }

    // --------------------------------------------------
    // CONSTRUCTION
    // --------------------------------------------------

    constructAt(tile) {
        if (
            this.isExiting ||
            this.isShuttingDown ||
            this.completionShown
        ) {
            return;
        }

        if (!isWithinWorld(
            tile.x,
            tile.y,
            this.worldWidth,
            this.worldHeight,
            this.tileSize
        )) {
            return;
        }

<<<<<<< Updated upstream
        if (!isConstructionAvailable(
            this.simulatorConfig,
            this.selectedConstruction
        )) {
=======
        if (
            !getCatalogItem(this.selectedConstruction) &&
            !isConstructionAvailable(
                this.simulatorConfig,
                this.selectedConstruction
            )
        ) {
>>>>>>> Stashed changes
            return;
        }

        if (this.selectedConstruction === 'remove') {
            this.removeAt(tile);
            return;
        }

        const type = this.selectedConstruction;

        const roadTypes = [
            'road',
<<<<<<< Updated upstream
=======
            'road-straight',
            'road-turn',
            'road-t-intersection',
            'road-intersection',
>>>>>>> Stashed changes
            'pedestrian',
            'hump'
        ];

        let placed = false;

        if (roadTypes.includes(type)) {
            placed = this.roads.placeAt(
                tile.x,
                tile.y,
                type,
                this.rotation
            );
<<<<<<< Updated upstream
        } else {
            placed = this.infrastructure.placeAt(
                tile.x,
                tile.y,
                type,
                this.rotation
            );
        }

        if (placed && this.objectives) {
            this.objectives.recordPlacement(
                tile.x,
                tile.y,
                type
=======
            if (placed) {
                audioManager.playSfx('road_place', 0.65);
            }
        } else {
            const item = getCatalogItem(type);
            if (item && item.image && this.textures.exists(`eqtex-${item.id}`)) {
                const layer = item.layer || 'prop';
                // Layered storage allows catch basins/manholes ('surface') to stand cleanly ON TOP of underground 'pipe's!
                const eqKey = `${tile.x},${tile.y}:${layer}`;
                const existing = this.placedEquipment.get(eqKey);
                if (existing) {
                    existing.sprite.destroy();
                    this.placedEquipment.delete(eqKey);
                }
                const cx = tile.x * this.tileSize + this.tileSize / 2;
                const cy = tile.y * this.tileSize + this.tileSize / 2;
                const cfg = equipmentSettings.get(item);
                const scaleMult = (cfg.scalePct != null ? cfg.scalePct : 100) / 100;
                const sprite = this.add.image(cx, cy, `eqtex-${item.id}`);
                sprite.setDisplaySize(
                    (item.scaleW || 1) * this.tileSize * scaleMult,
                    (item.scaleH || 1) * this.tileSize * scaleMult
                );
                // Tall props (traffic lights, signs, trees, houses, buildings, people) sit grounded nicely
                if (item.scaleH && item.scaleH >= 1.6 && layer === 'prop') {
                    sprite.setOrigin(0.5, 0.78);
                } else {
                    sprite.setOrigin(0.5, 0.5);
                }
                sprite.setAngle(this.rotation);
                sprite.setDepth(item.depth != null ? item.depth : 4);
                this.placedEquipment.set(eqKey, {
                    sprite,
                    item,
                    tileX: tile.x,
                    tileY: tile.y,
                    layer,
                    x: cx,
                    y: cy
                });
                audioManager.playSfx(item.sfxPlace || 'click', 0.65);
                placed = true;

                // Forward drainage/sewer objective types to InfrastructureSystem with sprite overlay flag
                // so primitive geometric blue lines never render behind PNG sprites!
                if (item.objectiveType && this.infrastructure) {
                    try {
                        this.infrastructure.placeAt(
                            tile.x,
                            tile.y,
                            item.objectiveType,
                            this.rotation,
                            true
                        );
                    } catch {
                        // Visual sprite still placed cleanly
                    }
                }
            } else {
                placed = this.infrastructure.placeAt(
                    tile.x,
                    tile.y,
                    type,
                    this.rotation
                );
                if (placed) {
                    audioManager.playSfx('pipe_place', 0.65);
                }
            }
        }

        if (placed && this.objectives) {
            const objItem = getCatalogItem(type);
            this.objectives.recordPlacement(
                tile.x,
                tile.y,
                objItem?.objectiveType || type
>>>>>>> Stashed changes
            );

            this.checkLevelCompletion();
        }
    }

    removeAt(tile) {
        if (
            this.isExiting ||
            this.isShuttingDown ||
            this.completionShown
        ) {
            return;
        }

        if (!isWithinWorld(
            tile.x,
            tile.y,
            this.worldWidth,
            this.worldHeight,
            this.tileSize
        )) {
            return;
        }

        const roadRemoved = this.roads.removeAt(
            tile.x,
            tile.y
        );

        const infrastructureRemoved = this.infrastructure.removeAt(
            tile.x,
            tile.y
        );

<<<<<<< Updated upstream
        if (
            (roadRemoved || infrastructureRemoved) &&
=======
        let equipmentRemoved = false;
        let eqDeleteSfx = 'pipe_delete';
        if (this.placedEquipment) {
            // Remove top-most layer first so deleting a catch basin leaves the pipe underneath intact!
            const layerOrder = ['prop', 'surface', 'pipe', 'ground'];
            for (const layer of layerOrder) {
                const eqKey = `${tile.x},${tile.y}:${layer}`;
                const eq = this.placedEquipment.get(eqKey);
                if (eq) {
                    eqDeleteSfx = eq.item?.sfxDelete || 'road_delete';
                    if (eq.sprite) eq.sprite.destroy();
                    this.placedEquipment.delete(eqKey);
                    equipmentRemoved = true;
                    break;
                }
            }
        }

        let decorationRemoved = false;
        if (this.destructibleDecorations && this.destructibleDecorations.length > 0) {
            const cx = tile.x * this.tileSize + this.tileSize / 2;
            const cy = tile.y * this.tileSize + this.tileSize / 2;
            for (let i = this.destructibleDecorations.length - 1; i >= 0; i--) {
                const dec = this.destructibleDecorations[i];
                if (!dec || !dec.active) {
                    this.destructibleDecorations.splice(i, 1);
                    continue;
                }
                const dist = Phaser.Math.Distance.Between(cx, cy, dec.x, dec.y);
                if (dist <= 28) {
                    dec.destroy();
                    this.destructibleDecorations.splice(i, 1);
                    decorationRemoved = true;
                }
            }
        }

        if (roadRemoved || decorationRemoved) {
            audioManager.playSfx('road_delete', 0.65);
        } else if (equipmentRemoved) {
            audioManager.playSfx(eqDeleteSfx, 0.65);
        } else if (infrastructureRemoved) {
            audioManager.playSfx('pipe_delete', 0.65);
        }

        if (
            (roadRemoved || infrastructureRemoved || equipmentRemoved) &&
>>>>>>> Stashed changes
            this.objectives
        ) {
            this.objectives.recordRemoval(
                tile.x,
                tile.y
            );

            this.checkLevelCompletion();
        }
    }

    // --------------------------------------------------
<<<<<<< Updated upstream
=======
    // EQUIPMENT BEHAVIORS (TRAFFIC LIGHTS, SIGNS, BARRIERS, HUMPS)
    // --------------------------------------------------

    updateTrafficSignals(delta) {
        const lightCfg = equipmentSettings.get(getCatalogItem('eq-traffic-light'));
        const enabled = lightCfg.enabled !== false;
        const gDur = Math.max(0, Number(lightCfg.greenDuration != null ? lightCfg.greenDuration : 6));
        const yDur = Math.max(0, Number(lightCfg.yellowDuration != null ? lightCfg.yellowDuration : 2));
        const rDur = Math.max(0, Number(lightCfg.redDuration != null ? lightCfg.redDuration : 5));
        const total = Math.max(0.5, gDur + yDur + rDur);

        if (enabled) {
            this.trafficSignalTimer = (this.trafficSignalTimer || 0) + (delta / 1000);
            const cycle = this.trafficSignalTimer % total;
            if (cycle < gDur) this.trafficSignalPhase = 'green';
            else if (cycle < gDur + yDur) this.trafficSignalPhase = 'yellow';
            else this.trafficSignalPhase = 'red';
        } else {
            this.trafficSignalPhase = 'off';
        }
        equipmentSettings.trafficLightPhase = this.trafficSignalPhase;

        if (!this.trafficSignalGraphics || !this.placedEquipment) return;
        this.trafficSignalGraphics.clear();

        if (!enabled) return;

        const lightColor =
            this.trafficSignalPhase === 'red' ? 0xff3b30 :
            this.trafficSignalPhase === 'yellow' ? 0xffcc00 :
            0x34c759;

        for (const eq of this.placedEquipment.values()) {
            if (eq.item?.behavior === 'traffic-light' && eq.sprite?.active) {
                const lx = eq.x;
                const h = (eq.item.scaleH || 2.8) * this.tileSize;
                const offsetFactor =
                    this.trafficSignalPhase === 'red' ? 0.64 :
                    this.trafficSignalPhase === 'yellow' ? 0.56 :
                    0.48;
                const ly = eq.y - h * offsetFactor;
                this.trafficSignalGraphics.fillStyle(lightColor, 0.30);
                this.trafficSignalGraphics.fillCircle(lx, ly, 16);
                this.trafficSignalGraphics.fillStyle(lightColor, 0.65);
                this.trafficSignalGraphics.fillCircle(lx, ly, 9);
                this.trafficSignalGraphics.fillStyle(lightColor, 1);
                this.trafficSignalGraphics.fillCircle(lx, ly, 4.5);
            }
        }
    }

    evaluateEquipmentForVehicle(vx, vy, tx, ty) {
        if (!this.placedEquipment || this.placedEquipment.size === 0) return null;

        let blocked = false;
        let stopSign = false;
        let stopDuration = 1.2;
        let stopKey = null;
        let speedFactor = 1.0;

        for (const eq of this.placedEquipment.values()) {
            const beh = eq.item?.behavior;
            if (!beh) continue;
            const cfg = equipmentSettings.get(eq.item);
            if (cfg.enabled === false) continue;

            const dist = Math.hypot(vx - eq.x, vy - eq.y);
            if (beh === 'block' && dist < 34) {
                blocked = true;
            } else if (beh === 'traffic-light' && dist < 64) {
                if (this.trafficSignalPhase === 'red') {
                    blocked = true;
                } else if (this.trafficSignalPhase === 'yellow') {
                    speedFactor = Math.min(speedFactor, 0.45);
                }
            } else if (beh === 'stop-sign' && dist < 48) {
                stopSign = true;
                stopDuration = Math.max(0, Number(cfg.stopDuration != null ? cfg.stopDuration : 1.2));
                stopKey = `${eq.tileX},${eq.tileY}`;
            } else if (beh === 'slow-zone' && dist < 46) {
                const pct = cfg.speedFactorPct != null ? cfg.speedFactorPct : (eq.item.speedFactor || 0.65) * 100;
                speedFactor = Math.min(speedFactor, Math.max(0, pct / 100));
            }
        }

        if (!blocked && !stopSign && speedFactor >= 1.0) return null;
        return { blocked, stopSign, stopDuration, stopKey, speedFactor };
    }

    // --------------------------------------------------
>>>>>>> Stashed changes
    // UPDATE
    // --------------------------------------------------

    update(time, delta) {
        if (this.isExiting || this.isShuttingDown) {
            return;
        }

        if (this.simulatorConfig.weatherEnabled && this.weather) {
            this.weather.update(delta);
        }

<<<<<<< Updated upstream
=======
        // Live traffic light signal cycle (Green 6s -> Yellow 2s -> Red 5s)
        this.updateTrafficSignals(delta);

>>>>>>> Stashed changes
        if (
            isSystemEnabled(this.simulatorConfig, 'traffic') &&
            this.traffic
        ) {
<<<<<<< Updated upstream
=======
            if (this.trafficController) {
                this.trafficController.update(Math.min(0.05, delta / 1000));
            }
>>>>>>> Stashed changes
            this.traffic.update(time, delta);
        }

        if (
            isSystemEnabled(this.simulatorConfig, 'drainage') &&
            this.drainage
        ) {
            this.drainage.update(time, delta);
        }

        if (
            isSystemEnabled(this.simulatorConfig, 'infrastructure') &&
            this.infrastructure
        ) {
            this.infrastructure.update(time, delta);
        }

        if (this.objectives && !this.completionShown) {
            this.checkLevelCompletion();
        }

        this.updateCursor(this.input.activePointer);
<<<<<<< Updated upstream
=======

        if (this.uiCamera) {
            const uiCamId = this.uiCamera.id;
            for (const child of this.children.list) {
                if (
                    child !== this.cursorGraphics &&
                    child.scrollFactorX === 0 &&
                    child.scrollFactorY === 0 &&
                    !this.uiObjects.has(child)
                ) {
                    this.registerUI(child);
                }
                if (!this.uiObjects.has(child) && !(child.cameraFilter & uiCamId)) {
                    child.cameraFilter |= uiCamId;
                }
            }
        }
>>>>>>> Stashed changes
    }

    // --------------------------------------------------
    // CLEANUP
    // --------------------------------------------------

    shutdown() {
        if (this.isShuttingDown) {
            return;
        }

        this.isShuttingDown = true;
        this.isExiting = true;
        this.isPanning = false;
<<<<<<< Updated upstream
=======
        audioManager.setHudVisible(false);
        this.clearDragPreview();
        this.draggingRoad = null;
        this.destructibleDecorations = [];
        if (this.placedEquipment) {
            for (const eq of this.placedEquipment.values()) {
                if (eq.sprite) eq.sprite.destroy();
            }
            this.placedEquipment.clear();
        }

        try {
            if (this.uiCamera && this.cameras) {
                this.cameras.remove(this.uiCamera, true);
                this.uiCamera = null;
            }
            if (this.uiObjects) {
                this.uiObjects.clear();
            }
        } catch (err) {
            console.error('Error during WorldScene shutdown:', err);
        }
>>>>>>> Stashed changes

        if (this.input) {
            this.input.off('pointerdown', this.handlePointerDown, this);
            this.input.off('pointerup', this.handlePointerUp, this);
            this.input.off('pointermove', this.handlePointerMove, this);
            this.input.off('wheel', this.handleMouseWheel, this);

            if (this.input.keyboard) {
                this.input.keyboard.off(
                    'keydown-W',
                    this.handleWeatherKey,
                    this
                );

                this.input.keyboard.off(
                    'keydown-R',
                    this.handleRotationKey,
                    this
                );
<<<<<<< Updated upstream
=======

                this.input.keyboard.off(
                    'keydown-V',
                    this.handleToggleMovementKey,
                    this
                );
>>>>>>> Stashed changes
            }
        }

        if (this.scale) {
            this.scale.off(
                'resize',
                this.positionExitButton,
                this
            );
<<<<<<< Updated upstream
=======
            if (this.handleWorldResize) {
                this.scale.off('resize', this.handleWorldResize, this);
                this.handleWorldResize = null;
            }
>>>>>>> Stashed changes
        }

        if (this.toolbar) {
            this.toolbar.destroy();
            this.toolbar = null;
        }

<<<<<<< Updated upstream
=======
        if (this.equipmentDetailsPanel) {
            this.equipmentDetailsPanel.destroy();
            this.equipmentDetailsPanel = null;
        }

        if (this.trafficSignalGraphics) {
            this.trafficSignalGraphics.destroy();
            this.trafficSignalGraphics = null;
        }

>>>>>>> Stashed changes
        if (this.objectives) {
            this.objectives.destroy();
            this.objectives = null;
        }

<<<<<<< Updated upstream
=======
        if (this.trafficController) {
            this.trafficController.destroy();
            this.trafficController = null;
        }

        if (this.trafficProblems) {
            this.trafficProblems.destroy();
            this.trafficProblems = null;
        }

>>>>>>> Stashed changes
        if (this.traffic) {
            this.traffic.destroy();
            this.traffic = null;
        }

        if (this.drainage) {
            this.drainage.destroy();
            this.drainage = null;
        }

        if (this.infrastructure) {
            this.infrastructure.destroy();
            this.infrastructure = null;
        }

        if (this.roads) {
            this.roads.destroy();
            this.roads = null;
        }

        if (this.grid) {
            this.grid.destroy();
            this.grid = null;
        }

        const displayObjects = [
            'exitButton',
            'exitButtonText',
            'objectivePanel',
            'objectiveTitle',
            'objectiveDescription',
            'objectiveProgressText',
            'objectiveProgressBackground',
            'objectiveProgressFill',
            'objectiveRequirementsText',
            'completionOverlay',
            'completionTitle',
            'completionDescription',
            'completionButton',
            'completionButtonText',
            'cursorGraphics',
            'statusText'
        ];

        for (const property of displayObjects) {
            if (this[property]) {
                this[property].destroy();
                this[property] = null;
            }
        }

        this.weather = null;
        this.levelMapLoader = null;
        this.currentLevel = null;
        this.levelId = null;

        this.environmentReservations = [];
        this.lastObjectiveState = '';
    }
}
