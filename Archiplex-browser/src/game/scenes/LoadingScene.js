import Phaser from 'phaser';

export default class LoadingScene extends Phaser.Scene {
    constructor() {
        super({ key: 'LoadingScene' });
    }

    init(data) {
        this.nextScene = (data && data.nextScene) ? data.nextScene : 'SimulatorMenuScene';
        this.nextData = (data && data.nextData) ? data.nextData : {};
    }

    preload() {
        const path = '/assets/ARCHIPLEX_ELMTS/';

        this.load.image('archiplex-logo', `${path}archiplex-logo.png`);

        // Preload world & environment templates so world generation is instant
        this.load.image('grass-flat', `${path}base%20grass_flat.png`);
        this.load.image('grass-low', `${path}grass%20low.png`);
        this.load.image('bunch-grass', `${path}bunch%20grass.png`);
        this.load.image('grass-tuft', `${path}grass%20tuft.png`);
        this.load.image('bush-source', `${path}bush.png`);
        this.load.image('flowers-source', `${path}flowers.png`);
        this.load.image('rock-source-1', `${path}rock.png`);
        this.load.image('rock-source-2', `${path}rock%202.png`);
        this.load.image('tree-source', `${path}tree.png`);
    }

    create() {
        const width = this.scale.width;
        const height = this.scale.height;
        const centerX = width / 2;
        const centerY = height / 2 - 20;

        this.cameras.main.setBackgroundColor('#101b25');

        const logoSize = Math.min(240, Math.min(width, height) * 0.42);

        // Base grayscale logo (dimmed)
        this.baseLogo = this.add.image(centerX, centerY, 'archiplex-logo');
        this.baseLogo.setDisplaySize(logoSize, logoSize);
        this.baseLogo.setAlpha(0.28);

        // Colored/illuminated logo that fills up from bottom to top
        this.colorLogo = this.add.image(centerX, centerY, 'archiplex-logo');
        this.colorLogo.setDisplaySize(logoSize, logoSize);
        this.colorLogo.setTint(0x52d681);

        const maskGraphics = this.make.graphics({ x: 0, y: 0, add: false });
        const mask = maskGraphics.createGeometryMask();
        this.colorLogo.setMask(mask);

        this.statusText = this.add.text(
            centerX,
            centerY + logoSize / 2 + 34,
            'INITIALIZING WORLD... 0%',
            {
                fontFamily: 'Arial',
                fontSize: '15px',
                fontStyle: 'bold',
                color: '#9bb9a5',
                letterSpacing: 2
            }
        ).setOrigin(0.5);

        this.progress = { value: 0 };

        this.tweens.add({
            targets: this.progress,
            value: 1,
            duration: 1400,
            ease: 'Cubic.easeInOut',
            onUpdate: () => {
                const p = this.progress.value;
                const fillHeight = logoSize * p;
                const left = centerX - logoSize / 2;
                const top = centerY + logoSize / 2 - fillHeight;

                maskGraphics.clear();
                maskGraphics.fillStyle(0xffffff, 1);
                maskGraphics.fillRect(left, top, logoSize, fillHeight);

                const pct = Math.round(p * 100);
                this.statusText.setText(
                    pct < 100
                        ? `GENERATING WORLD... ${pct}%`
                        : 'WORLD CREATION COMPLETE!'
                );
            },
            onComplete: () => {
                this.statusText.setColor('#79e8a0');
                this.time.delayedCall(450, () => {
                    this.scene.start(this.nextScene, this.nextData);
                });
            }
        });
    }
}
