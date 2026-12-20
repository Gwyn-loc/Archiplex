
import Phaser from 'phaser';

import { SIMULATOR_TYPES } from '../SimulatorConfig.js';
import LevelSelectionScene from './LevelSelectionScene.js';

export default class SimulatorMenuScene extends Phaser.Scene {
    constructor() {
        super({ key: 'SimulatorMenuScene' });

        this.menuElements = [];
        this.cards = [];
    }

    create() {
        this.createBackground();
        this.createHeader();
        this.createSimulatorCards();
        this.createFooter();

        this.scale.on(
            'resize',
            this.handleResize,
            this
        );

        this.handleResize({
            width: this.scale.width,
            height: this.scale.height
        });

        this.events.once(
            Phaser.Scenes.Events.SHUTDOWN,
            this.shutdown,
            this
        );
    }

    createBackground() {
        this.background = this.add.graphics();

        this.background.fillGradientStyle(
            0x101b25,
            0x101b25,
            0x192d38,
            0x192d38,
            1
        );

        this.background.fillRect(
            0,
            0,
            this.scale.width,
            this.scale.height
        );
    }

    createHeader() {
        this.title = this.add.text(
            0,
            0,
            'ARCHIPLEX',
            {
                fontFamily: 'Arial',
                fontSize: '48px',
                fontStyle: 'bold',
                color: '#e8f2e9',
                letterSpacing: 5
            }
        );

        this.title.setOrigin(0.5);

        this.subtitle = this.add.text(
            0,
            0,
            'INFRASTRUCTURE DESIGN AND SIMULATION',
            {
                fontFamily: 'Arial',
                fontSize: '13px',
                color: '#9bb9a5',
                letterSpacing: 3,
                align: 'center'
            }
        );

        this.subtitle.setOrigin(0.5);

        this.menuHeading = this.add.text(
            0,
            0,
            'CHOOSE YOUR SIMULATOR',
            {
                fontFamily: 'Arial',
                fontSize: '23px',
                fontStyle: 'bold',
                color: '#ffffff'
            }
        );

        this.menuHeading.setOrigin(0.5);
    }

    createSimulatorCards() {
        this.createCard({
            id: SIMULATOR_TYPES.TRAFFIC,
            title: 'TRAFFIC',
            subtitle: 'Traffic Simulator',
            description:
                'Design roads and intersections, manage vehicle movement, and solve traffic problems.',
            accent: 0x65b6e8
        });

        this.createCard({
            id: SIMULATOR_TYPES.DRAINAGE,
            title: 'DRAINAGE',
            subtitle: 'Drainage and Sewer Simulator',
            description:
                'Construct drainage networks, sewer systems, and water infrastructure.',
            accent: 0x55c4b2
        });

        this.createCard({
            id: SIMULATOR_TYPES.COMBINED,
            title: 'DEVELOPMENT',
            subtitle: 'Development Mode',
            description:
                'Access all construction tools and simulation systems in one environment.',
            accent: 0xd4b56a
        });
    }

    createCard(config) {
        const container = this.add.container(0, 0);

        const shadow = this.add.rectangle(
            4,
            6,
            230,
            250,
            0x000000,
            0.25
        );

        const panel = this.add.rectangle(
            0,
            0,
            230,
            250,
            0x20313b,
            1
        );

        panel.setStrokeStyle(
            2,
            0x40545e,
            1
        );

        const accent = this.add.rectangle(
            0,
            -119,
            230,
            5,
            config.accent
        );

        const heading = this.add.text(
            0,
            -77,
            config.title,
            {
                fontFamily: 'Arial',
                fontSize: '22px',
                fontStyle: 'bold',
                color: '#ffffff',
                align: 'center'
            }
        );

        heading.setOrigin(0.5);

        const subtitle = this.add.text(
            0,
            -40,
            config.subtitle,
            {
                fontFamily: 'Arial',
                fontSize: '13px',
                fontStyle: 'bold',
                color: '#a9d4c1',
                align: 'center',
                wordWrap: {
                    width: 200
                }
            }
        );

        subtitle.setOrigin(0.5);

        const description = this.add.text(
            0,
            25,
            config.description,
            {
                fontFamily: 'Arial',
                fontSize: '12px',
                color: '#c2d0d3',
                align: 'center',
                lineSpacing: 5,
                wordWrap: {
                    width: 190
                }
            }
        );

        description.setOrigin(0.5);

        const button = this.add.rectangle(
            0,
            100,
            175,
            36,
            config.accent
        );

        button.setInteractive({
            useHandCursor: true
        });

        const buttonText = this.add.text(
            0,
            100,
            'ENTER SIMULATOR',
            {
                fontFamily: 'Arial',
                fontSize: '12px',
                fontStyle: 'bold',
                color: '#142129'
            }
        );

        buttonText.setOrigin(0.5);

        container.add([
            shadow,
            panel,
            accent,
            heading,
            subtitle,
            description,
            button,
            buttonText
        ]);

        button.on('pointerover', () => {
            button.setAlpha(0.8);
            panel.setStrokeStyle(
                2,
                config.accent,
                1
            );
        });

        button.on('pointerout', () => {
            button.setAlpha(1);
            panel.setStrokeStyle(
                2,
                0x40545e,
                1
            );
        });

        button.on('pointerdown', () => {
            this.launchSimulator(config.id);
        });

        this.cards.push({
            container,
            config
        });
    }

    createFooter() {
        this.footer = this.add.text(
            0,
            0,
            'ARCHIPLEX | INFRASTRUCTURE DEVELOPMENT ENVIRONMENT',
            {
                fontFamily: 'Arial',
                fontSize: '10px',
                color: '#718b91',
                letterSpacing: 2,
                align: 'center'
            }
        );

        this.footer.setOrigin(0.5);
    }

    launchSimulator(simulatorType) {
    if (
        simulatorType === SIMULATOR_TYPES.TRAFFIC ||
        simulatorType === SIMULATOR_TYPES.DRAINAGE
    ) {
        this.scene.start('LevelSelectionScene', {
            simulatorType
        });

        return;
    }

    // Development Mode continues directly to the existing sandbox.
    this.scene.start('WorldScene', {
        simulatorType
    });
}

    handleResize(gameSize) {
        const width = gameSize.width;
        const height = gameSize.height;

        this.background.clear();

        this.background.fillGradientStyle(
            0x101b25,
            0x101b25,
            0x192d38,
            0x192d38,
            1
        );

        this.background.fillRect(
            0,
            0,
            width,
            height
        );

        this.title.setPosition(
            width / 2,
            height * 0.13
        );

        this.subtitle.setPosition(
            width / 2,
            height * 0.20
        );

        this.menuHeading.setPosition(
            width / 2,
            height * 0.32
        );

        this.footer.setPosition(
            width / 2,
            height - 24
        );

        const cardWidth = Math.min(
            230,
            (width - 60) / 3
        );

        const cardSpacing = 20;

        const totalWidth =
            cardWidth * 3 + cardSpacing * 2;

        const startX =
            (width - totalWidth) / 2 + cardWidth / 2;

        this.cards.forEach((card, index) => {
            card.container.setPosition(
                startX + index * (cardWidth + cardSpacing),
                height * 0.64
            );

            card.container.setScale(
                cardWidth / 230
            );
        });

        if (width < 600) {
            const verticalSpacing = Math.min(
                165,
                (height - 250) / 3
            );

            this.menuHeading.setPosition(
                width / 2,
                85
            );

            this.title.setPosition(
                width / 2,
                30
            );

            this.subtitle.setPosition(
                width / 2,
                60
            );

            this.cards.forEach((card, index) => {
                card.container.setScale(0.58);

                card.container.setPosition(
                    width / 2,
                    150 + index * verticalSpacing
                );
            });
        }
    }

    shutdown() {
        this.scale.off(
            'resize',
            this.handleResize,
            this
        );

        this.cards = [];
        this.menuElements = [];
    }
}
