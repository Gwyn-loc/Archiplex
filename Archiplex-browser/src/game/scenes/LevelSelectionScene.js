
import Phaser from 'phaser';

import {
    getLevels,
    getHighestUnlockedLevel,
    isLevelUnlocked
} from '../LevelConfig.js';

export default class LevelSelectionScene extends Phaser.Scene {
    constructor() {
        super({ key: 'LevelSelectionScene' });

        this.simulatorType = 'traffic';
        this.levelObjects = [];
    }

    init(data) {
        this.simulatorType =
            data?.simulatorType === 'drainage'
                ? 'drainage'
                : 'traffic';
    }

    create() {
<<<<<<< Updated upstream
=======
        if (this.input) {
            this.input.enabled = true;
        }
>>>>>>> Stashed changes
        this.createBackground();
        this.createHeader();
        this.createLevelCards();
        this.createBackButton();

        this.scale.on(
            Phaser.Scale.Events.RESIZE,
            this.handleResize,
            this
        );

        this.events.once(
            Phaser.Scenes.Events.SHUTDOWN,
            this.shutdown,
            this
        );
    }

    createBackground() {
        this.add.rectangle(
            0,
            0,
            this.scale.width,
            this.scale.height,
            0x101b25
        ).setOrigin(0);
    }

    createHeader() {
        const title = this.simulatorType === 'traffic'
            ? 'TRAFFIC SIMULATOR'
            : 'DRAINAGE AND SEWER SIMULATOR';

        this.add.text(
            this.scale.width / 2,
            48,
            title,
            {
                fontFamily: 'Arial',
                fontSize: '25px',
                fontStyle: 'bold',
                color: '#ffffff'
            }
        ).setOrigin(0.5);

        this.add.text(
            this.scale.width / 2,
            82,
            'SELECT A LEVEL',
            {
                fontFamily: 'Arial',
                fontSize: '15px',
                color: '#9fb2c2',
                letterSpacing: 3
            }
        ).setOrigin(0.5);

        const highestUnlocked = getHighestUnlockedLevel(
            this.simulatorType
        );

        this.add.text(
            this.scale.width / 2,
            111,
            `${highestUnlocked} / 5 LEVELS UNLOCKED`,
            {
                fontFamily: 'Arial',
                fontSize: '12px',
                color: '#70c9a8'
            }
        ).setOrigin(0.5);
    }

    createLevelCards() {
        const levels = getLevels(this.simulatorType);

        const columns = this.scale.width < 620 ? 1 : 2;
        const cardWidth = Math.min(
            columns === 1 ? this.scale.width - 48 : 330,
            330
        );

        const cardHeight = 112;
        const gapX = 18;
        const gapY = 14;

        const totalWidth = columns * cardWidth +
            (columns - 1) * gapX;

        const startX = (this.scale.width - totalWidth) / 2 +
            cardWidth / 2;

        const startY = this.scale.height < 650 ? 190 : 205;

        levels.forEach((level, index) => {
            const column = index % columns;
            const row = Math.floor(index / columns);

            const x = startX + column * (cardWidth + gapX);
            const y = startY + row * (cardHeight + gapY);

            this.createLevelCard(
                level,
                x,
                y,
                cardWidth,
                cardHeight
            );
        });
    }

    createLevelCard(level, x, y, width, height) {
        const unlocked = isLevelUnlocked(
            this.simulatorType,
            level.number
        );

        const backgroundColor = unlocked
            ? 0x1c303d
            : 0x18232c;

        const borderColor = unlocked
            ? 0x477c91
            : 0x35414a;

        const card = this.add.rectangle(
            x,
            y,
            width,
            height,
            backgroundColor
        );

        card.setStrokeStyle(2, borderColor);

        const number = this.add.text(
            x - width / 2 + 18,
            y - 25,
            `LEVEL ${level.number}`,
            {
                fontFamily: 'Arial',
                fontSize: '11px',
                fontStyle: 'bold',
                color: unlocked ? '#75c9ed' : '#71808a'
            }
        );

        const title = this.add.text(
            x - width / 2 + 18,
            y - 5,
            level.name,
            {
                fontFamily: 'Arial',
                fontSize: '16px',
                fontStyle: 'bold',
                color: unlocked ? '#ffffff' : '#87939b',
                wordWrap: { width: width - 36 }
            }
        );

        const description = this.add.text(
            x - width / 2 + 18,
            y + 22,
            level.description,
            {
                fontFamily: 'Arial',
                fontSize: '11px',
                color: unlocked ? '#a9bdc9' : '#687780',
                wordWrap: { width: width - 36 },
                lineSpacing: 2
            }
        );

        const status = this.add.text(
            x + width / 2 - 16,
            y - height / 2 + 13,
            unlocked ? 'UNLOCKED' : 'LOCKED',
            {
                fontFamily: 'Arial',
                fontSize: '9px',
                fontStyle: 'bold',
                color: unlocked ? '#70c9a8' : '#89939a'
            }
        ).setOrigin(1, 0);

        this.levelObjects.push(
            card,
            number,
            title,
            description,
            status
        );

        if (unlocked) {
            card.setInteractive({ useHandCursor: true });

            card.on('pointerover', () => {
                card.setFillStyle(0x294657);
                card.setStrokeStyle(2, 0x75c9ed);
            });

            card.on('pointerout', () => {
                card.setFillStyle(backgroundColor);
                card.setStrokeStyle(2, borderColor);
            });

            card.on('pointerup', () => {
                this.launchLevel(level);
            });
        }
    }

    createBackButton() {
        const x = 85;
        const y = this.scale.height - 35;

        const background = this.add.rectangle(
            x,
            y,
            130,
            38,
            0x344955
        );

        background.setStrokeStyle(1, 0x66808e);
        background.setInteractive({ useHandCursor: true });

        const label = this.add.text(
            x,
            y,
            'BACK',
            {
                fontFamily: 'Arial',
                fontSize: '13px',
                fontStyle: 'bold',
                color: '#ffffff'
            }
        ).setOrigin(0.5);

        background.on('pointerover', () => {
            background.setFillStyle(0x476273);
        });

        background.on('pointerout', () => {
            background.setFillStyle(0x344955);
        });

        background.on('pointerup', () => {
            this.scene.start('SimulatorMenuScene');
        });

        this.backButton = background;
        this.backButtonLabel = label;
    }

    launchLevel(level) {
        if (!isLevelUnlocked(this.simulatorType, level.number)) {
            return;
        }

<<<<<<< Updated upstream
        this.scene.start('WorldScene', {
            simulatorType: this.simulatorType,
            levelId: level.id
=======
        this.scene.start('LoadingScene', {
            nextScene: 'WorldScene',
            nextData: {
                simulatorType: this.simulatorType,
                levelId: level.id
            }
>>>>>>> Stashed changes
        });
    }

    handleResize() {
        this.scene.restart({
            simulatorType: this.simulatorType
        });
    }

    shutdown() {
        this.scale.off(
            Phaser.Scale.Events.RESIZE,
            this.handleResize,
            this
        );

        this.levelObjects = [];
    }
}
