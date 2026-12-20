
import Phaser from 'phaser';

import GridSystem from '../systems/GridSystem.js';
import RoadSystem from '../systems/RoadSystem.js';
import InfrastructureSystem from '../systems/InfrastructureSystem.js';
import TrafficSystem from '../systems/TrafficSystem.js';
import DrainageSystem from '../systems/DrainageSystem.js';
import WeatherSystem from '../systems/WeatherSystem.js';
import LevelMapLoader from '../systems/LevelMapLoader.js';
import ObjectiveSystem from '../systems/ObjectiveSystem.js';

import ConstructionToolbar from '../ui/ConstructionToolbar.js';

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

        this.objectives = null;
        this.lastObjectiveState = '';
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
        this.createTerrainTextures();
        this.drawTerrain();
        this.createTerrainDecorations();

        this.grid = new GridSystem(
            this,
            this.worldWidth,
            this.worldHeight,
            this.tileSize
        );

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

        this.createGrassDecorations();
        this.createTreeDecorations();
        this.createRockDecorations();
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

                    const size = 34 + random() * 8;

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
                        76 + random() * 16,
                        48 + random() * 8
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

        if (!isConstructionAvailable(this.simulatorConfig, type)) {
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
            this.traffic.setEnabled(enabled);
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
            0,
            this.worldWidth,
            this.worldHeight
        );

        camera.setZoom(this.cameraZoom);

        camera.centerOn(
            this.worldWidth / 2,
            this.worldHeight / 2
        );
    }

    // --------------------------------------------------
    // CURSOR AND STATUS
    // --------------------------------------------------

    createCursor() {
        this.cursorGraphics = this.add.graphics();

        this.cursorGraphics.setDepth(1000);
        this.cursorGraphics.setScrollFactor(0);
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

        const tile = this.getPointerTile(pointer);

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
            pointer.x - 16,
            pointer.y - 16,
            32,
            32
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

        const levels = getLevels(this.simulatorType) || [];

        const nextLevel = levels.find(level =>
            level.number === this.currentLevel.number + 1
        );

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

        this.completionButton.on('pointerover', () => {
            this.completionButton.setFillStyle(0x4d9c70);
        });

        this.completionButton.on('pointerout', () => {
            this.completionButton.setFillStyle(0x397b58);
        });

        this.completionButton.on('pointerup', () => {
            this.proceedAfterCompletion(nextLevel);
        });
    }

    proceedAfterCompletion(nextLevel) {
        if (this.isShuttingDown || this.isExiting) {
            return;
        }

        this.isExiting = true;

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
        this.toolbar = new ConstructionToolbar(
            this,
            type => this.selectConstruction(type),
            (simulation, enabled) => {
                this.toggleSimulation(simulation, enabled);
            },
            this.simulatorConfig
        );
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

        if (this.input) {
            this.input.enabled = false;
        }

        if (this.exitButton) {
            this.exitButton.disableInteractive();
        }

        this.time.delayedCall(0, () => {
            if (!this.isShuttingDown) {
                this.scene.start('SimulatorMenuScene');
            }
        });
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
    }

    handlePointerDown(pointer) {
        if (
            this.isExiting ||
            this.isShuttingDown ||
            this.completionShown
        ) {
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

        if (pointer.middleButtonDown()) {
            this.isPanning = true;

            this.lastPointerPosition = {
                x: pointer.x,
                y: pointer.y
            };

            return;
        }

        if (pointer.leftButtonDown()) {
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
            this.completionShown ||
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

        if (!isConstructionAvailable(
            this.simulatorConfig,
            this.selectedConstruction
        )) {
            return;
        }

        if (this.selectedConstruction === 'remove') {
            this.removeAt(tile);
            return;
        }

        const type = this.selectedConstruction;

        const roadTypes = [
            'road',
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

        if (
            (roadRemoved || infrastructureRemoved) &&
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
    // UPDATE
    // --------------------------------------------------

    update(time, delta) {
        if (this.isExiting || this.isShuttingDown) {
            return;
        }

        if (this.simulatorConfig.weatherEnabled && this.weather) {
            this.weather.update(delta);
        }

        if (
            isSystemEnabled(this.simulatorConfig, 'traffic') &&
            this.traffic
        ) {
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
            }
        }

        if (this.scale) {
            this.scale.off(
                'resize',
                this.positionExitButton,
                this
            );
        }

        if (this.toolbar) {
            this.toolbar.destroy();
            this.toolbar = null;
        }

        if (this.objectives) {
            this.objectives.destroy();
            this.objectives = null;
        }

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
