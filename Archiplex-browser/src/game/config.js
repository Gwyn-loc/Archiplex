
import Phaser from 'phaser';

import SimulatorMenuScene from './scenes/SimulatorMenuScene.js';
import WorldScene from './scenes/WorldScene.js';
import LevelSelectionScene from './scenes/LevelSelectionScene.js';

const config = {
    type: Phaser.AUTO,

    parent: 'game-container',

    width: 800,
    height: 600,

    backgroundColor: '#101b25',

    pixelArt: true,
    antialias: false,
    roundPixels: true,

    scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH
    },

    scene: [
    SimulatorMenuScene,
    LevelSelectionScene,
    WorldScene
]
};

export default config;
