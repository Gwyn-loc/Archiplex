<<<<<<< Updated upstream

import Phaser from 'phaser';

import { SIMULATOR_TYPES } from '../SimulatorConfig.js';
import LevelSelectionScene from './LevelSelectionScene.js';
=======
// New artwork-based interactive Main Menu scene replacing the old Archiplex menu.
// Slides:
//   - 'home':     menu-home.jpg     (PLAY, SANDBOX, SETTINGS, ABOUT US, QUIT)
//   - 'play':     menu-play.jpg     (TRAFFIC -> ENTER SIMULATOR, DRAINAGE -> ENTER SIMULATOR, BACK)
//   - 'settings': menu-settings.jpg (Interactive SOUNDS & MUSIC 0%-100% sliders, BACK, ABOUT US, QUIT)
//   - 'about':    menu-about.jpg    (BACK, ABOUT US, QUIT)
// Uses exact aspect-ratio container so clickable hotspots stay aligned at every viewport size.

import Phaser from 'phaser';
import { SIMULATOR_TYPES } from '../SimulatorConfig.js';
import audioManager from '../systems/AudioManager.js';
>>>>>>> Stashed changes

export default class SimulatorMenuScene extends Phaser.Scene {
    constructor() {
        super({ key: 'SimulatorMenuScene' });
<<<<<<< Updated upstream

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
=======
        this.currentView = 'home';
        this.rootEl = null;
    }

    init(data) {
        if (data && data.view) {
            this.currentView = data.view;
        } else {
            this.currentView = 'home';
        }
    }

    create() {
        if (this.input) {
            this.input.enabled = true;
        }
        audioManager.setHudVisible(false);

        this.cameras.main.setBackgroundColor('#0c1720');
        this.buildMenuDOM();
>>>>>>> Stashed changes

        this.events.once(
            Phaser.Scenes.Events.SHUTDOWN,
            this.shutdown,
            this
        );
    }

<<<<<<< Updated upstream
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
=======
    buildMenuDOM() {
        this.destroyMenuDOM();

        const root = document.createElement('div');
        root.id = 'archiplex-main-menu';
        root.style.cssText = [
            'position: fixed',
            'inset: 0',
            'z-index: 9980',
            'background: #0c1720',
            'display: flex',
            'align-items: center',
            'justify-content: center',
            'overflow: hidden',
            'font-family: ui-monospace, Consolas, monospace',
            'user-select: none'
        ].join(';');

        ['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'wheel'].forEach(evt => {
            root.addEventListener(evt, e => e.stopPropagation());
        });

        this.rootEl = root;
        document.body.appendChild(root);
        this.renderView(this.currentView);
    }

    renderView(viewName) {
        this.currentView = viewName;
        if (!this.rootEl) return;
        this.rootEl.innerHTML = '';

        const viewMeta = {
            home:     { src: '/assets/menu/menu-home.jpg',     ratio: '1024 / 724' },
            play:     { src: '/assets/menu/menu-play.jpg',     ratio: '1024 / 576' },
            settings: { src: '/assets/menu/menu-settings.jpg', ratio: '1024 / 724' },
            about:    { src: '/assets/menu/menu-about.jpg',    ratio: '1024 / 724' }
        }[viewName] || { src: '/assets/menu/menu-home.jpg', ratio: '1024 / 724' };

        // Exact aspect-ratio stage that fills the viewport cleanly without scrolling
        const stage = document.createElement('div');
        stage.style.cssText = [
            'position: relative',
            `aspect-ratio: ${viewMeta.ratio}`,
            'max-width: 100vw',
            'max-height: 100vh',
            'width: 100%',
            'height: auto',
            'overflow: hidden',
            'box-shadow: 0 0 40px rgba(0,0,0,0.65)'
        ].join(';');

        // Ensure it fits vertically on wide/short screens too
        const [rw, rh] = viewMeta.ratio.split('/').map(Number);
        const fitStage = () => {
            const vw = window.innerWidth;
            const vh = window.innerHeight;
            if (vw / vh > rw / rh) {
                stage.style.width = `${Math.round(vh * (rw / rh))}px`;
                stage.style.height = `${vh}px`;
            } else {
                stage.style.width = `${vw}px`;
                stage.style.height = `${Math.round(vw * (rh / rw))}px`;
            }
        };
        fitStage();
        if (this.stageFitHandler) {
            window.removeEventListener('resize', this.stageFitHandler);
        }

        const bg = document.createElement('img');
        bg.src = viewMeta.src;
        bg.alt = `Archiplex ${viewName}`;
        bg.draggable = false;
        bg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:fill;image-rendering:pixelated;pointer-events:none;';
        stage.appendChild(bg);

        const mkHotspot = (label, left, top, width, height, onClick) => {
            const btn = document.createElement('button');
            btn.setAttribute('aria-label', label);
            btn.title = label;
            btn.style.cssText = [
                'position: absolute',
                `left: ${left}%`,
                `top: ${top}%`,
                `width: ${width}%`,
                `height: ${height}%`,
                'background: transparent',
                'border: 2px solid transparent',
                'border-radius: 6px',
                'cursor: pointer',
                'padding: 0',
                'transition: background 0.14s ease, box-shadow 0.14s ease, border-color 0.14s ease'
            ].join(';');
            btn.onmouseenter = () => {
                btn.style.background = 'rgba(255, 255, 255, 0.14)';
                btn.style.borderColor = 'rgba(255, 238, 150, 0.85)';
                btn.style.boxShadow = '0 0 14px rgba(255, 224, 110, 0.45)';
            };
            btn.onmouseleave = () => {
                btn.style.background = 'transparent';
                btn.style.borderColor = 'transparent';
                btn.style.boxShadow = 'none';
            };
            btn.onclick = onClick;
            stage.appendChild(btn);
            return btn;
        };

        const addCornerButtons = () => {
            mkHotspot('ABOUT US', 0.8, 83.2, 12.2, 9.8, () => {
                audioManager.playSfx('click', 0.6);
                this.renderView('about');
            });
            mkHotspot('QUIT', 87.2, 83.2, 12.0, 9.8, () => {
                audioManager.playSfx('click_return', 0.6);
                this.handleQuit();
            });
        };

        if (viewName === 'home') {
            mkHotspot('PLAY', 40.0, 33.8, 20.0, 15.2, () => {
                audioManager.playSfx('click', 0.65);
                this.renderView('play');
            });
            mkHotspot('SANDBOX', 40.0, 50.8, 20.0, 15.2, () => {
                audioManager.playSfx('click', 0.65);
                this.launchSandbox();
            });
            mkHotspot('SETTINGS', 40.0, 68.5, 20.0, 15.2, () => {
                audioManager.playSfx('click', 0.65);
                this.renderView('settings');
            });
            addCornerButtons();
        } else if (viewName === 'play') {
            mkHotspot('ENTER TRAFFIC SIMULATOR', 20.0, 68.0, 26.2, 10.6, () => {
                audioManager.playSfx('click', 0.65);
                this.scene.start('LevelSelectionScene', {
                    simulatorType: SIMULATOR_TYPES.TRAFFIC
                });
            });
            mkHotspot('ENTER DRAINAGE SIMULATOR', 53.8, 68.0, 26.2, 10.6, () => {
                audioManager.playSfx('click', 0.65);
                this.scene.start('LevelSelectionScene', {
                    simulatorType: SIMULATOR_TYPES.DRAINAGE
                });
            });

            // Clean pixel-styled BACK button in top-left corner of the Play slide
            const backBtn = document.createElement('button');
            backBtn.textContent = '‹ BACK';
            backBtn.style.cssText = [
                'position: absolute',
                'top: 3%',
                'left: 2%',
                'padding: 7px 16px',
                'background: #4f5f6d',
                'color: #ffffff',
                'border: 3px solid #1d262f',
                'border-radius: 5px',
                'font-family: ui-monospace, Consolas, monospace',
                'font-size: 13px',
                'font-weight: bold',
                'letter-spacing: 1px',
                'cursor: pointer',
                'box-shadow: 0 3px 0 #141a21'
            ].join(';');
            backBtn.onclick = () => {
                audioManager.playSfx('click_return', 0.6);
                this.renderView('home');
            };
            stage.appendChild(backBtn);
        } else if (viewName === 'settings') {
            // Interactive SOUNDS slider (SFX volume) aligned directly on the artwork's track
            this.addArtworkSlider(
                stage,
                36.8, 52.2, 26.9, 5.2,
                audioManager.sfxVolume,
                val => audioManager.setSfxVolume(val),
                val => { if (val > 0) audioManager.playSfx('click', 0.8); },
                'SOUNDS (SFX)'
            );
            // Interactive MUSIC slider (background music volume) aligned directly on the artwork's track
            this.addArtworkSlider(
                stage,
                36.8, 67.2, 26.9, 5.2,
                audioManager.musicMuted ? 0 : audioManager.musicVolume,
                val => audioManager.setMusicVolume(val),
                null,
                'MUSIC'
            );
            mkHotspot('BACK', 43.8, 76.2, 12.4, 9.4, () => {
                audioManager.playSfx('click_return', 0.6);
                this.renderView('home');
            });
            addCornerButtons();
        } else if (viewName === 'about') {
            mkHotspot('BACK', 43.8, 83.2, 12.4, 9.4, () => {
                audioManager.playSfx('click_return', 0.6);
                this.renderView('home');
            });
            addCornerButtons();
        }

        this.stageFitHandler = fitStage;
        window.addEventListener('resize', fitStage);
        this.rootEl.appendChild(stage);
    }

    addArtworkSlider(stage, left, top, width, height, initialVal, onChange, onRelease, label) {
        const wrap = document.createElement('div');
        wrap.title = `${label}: ${Math.round(initialVal * 100)}%`;
        wrap.style.cssText = [
            'position: absolute',
            `left: ${left}%`,
            `top: ${top}%`,
            `width: ${width}%`,
            `height: ${height}%`,
            'display: flex',
            'align-items: center',
            'background: #2f2822',
            'border: 2px solid #1a1511',
            'border-radius: 5px',
            'box-sizing: border-box',
            'overflow: visible'
        ].join(';');

        const pctStart = Math.round(initialVal * 100);
        const fill = document.createElement('div');
        fill.style.cssText = `height:100%;width:${pctStart}%;background:linear-gradient(90deg,#4ea8de 0%,#f08c2b 100%);border-radius:3px;pointer-events:none;`;
        wrap.appendChild(fill);

        const knob = document.createElement('div');
        knob.style.cssText = [
            'position: absolute',
            `left: ${pctStart}%`,
            'top: 50%',
            'width: 18px',
            'height: 125%',
            'transform: translate(-50%, -50%)',
            'background: linear-gradient(180deg, #ffba5a 0%, #c96818 100%)',
            'border: 2px solid #241910',
            'border-radius: 4px',
            'box-shadow: 0 2px 4px rgba(0,0,0,0.5)',
            'pointer-events: none'
        ].join(';');
        wrap.appendChild(knob);

        const badge = document.createElement('div');
        badge.textContent = `${pctStart}%`;
        badge.style.cssText = 'position:absolute;right:-42px;font-size:11px;font-weight:bold;color:#ffd166;text-shadow:0 1px 2px #000;pointer-events:none;';
        wrap.appendChild(badge);

        const input = document.createElement('input');
        input.type = 'range';
        input.min = '0';
        input.max = '100';
        input.step = '1';
        input.value = String(pctStart);
        input.setAttribute('aria-label', label);
        input.style.cssText = 'position:absolute;inset:-6px 0;width:100%;height:calc(100% + 12px);opacity:0;cursor:pointer;margin:0;z-index:2;';
        input.oninput = () => {
            const p = Number(input.value);
            fill.style.width = `${p}%`;
            knob.style.left = `${p}%`;
            badge.textContent = `${p}%`;
            wrap.title = `${label}: ${p}%`;
            onChange(p / 100);
        };
        input.onchange = () => {
            if (onRelease) onRelease(Number(input.value) / 100);
        };
        wrap.appendChild(input);

        stage.appendChild(wrap);
    }

    launchSandbox() {
        this.scene.start('LoadingScene', {
            nextScene: 'WorldScene',
            nextData: {
                simulatorType: SIMULATOR_TYPES.COMBINED
            }
        });
    }

    handleQuit() {
        const notice = document.createElement('div');
        notice.style.cssText = [
            'position: fixed',
            'inset: 0',
            'z-index: 10080',
            'background: rgba(8, 14, 18, 0.78)',
            'display: flex',
            'align-items: center',
            'justify-content: center',
            'font-family: ui-monospace, Consolas, monospace'
        ].join(';');
        const box = document.createElement('div');
        box.style.cssText = 'background:#4f443b;border:4px solid #241c17;border-radius:6px;padding:20px 26px;text-align:center;color:#fff;box-shadow:0 12px 32px rgba(0,0,0,0.7);';
        box.innerHTML = '<div style="font-size:15px;font-weight:bold;margin-bottom:8px;">THANKS FOR PLAYING ARCHIPLEX!</div><div style="font-size:11px;color:#dfd3c9;margin-bottom:14px;">You can safely close this browser tab, or return to the menu.</div>';
        const btn = document.createElement('button');
        btn.textContent = 'STAY IN GAME';
        btn.style.cssText = 'background:#3a7d56;color:#fff;border:2px solid #8ce0aa;padding:7px 16px;font-family:inherit;font-size:11px;font-weight:bold;cursor:pointer;border-radius:3px;';
        btn.onclick = () => {
            audioManager.playSfx('click', 0.5);
            notice.remove();
        };
        box.appendChild(btn);
        notice.appendChild(box);
        document.body.appendChild(notice);
    }

    destroyMenuDOM() {
        if (this.stageFitHandler) {
            window.removeEventListener('resize', this.stageFitHandler);
            this.stageFitHandler = null;
        }
        if (this.rootEl && this.rootEl.parentNode) {
            this.rootEl.parentNode.removeChild(this.rootEl);
        }
        this.rootEl = null;
    }

    shutdown() {
        this.destroyMenuDOM();
>>>>>>> Stashed changes
    }
}
