
export default class GridSystem {
    constructor(scene, worldWidth, worldHeight, tileSize) {
        this.scene = scene;
        this.worldWidth = worldWidth;
        this.worldHeight = worldHeight;
        this.tileSize = tileSize;

        this.graphics = scene.add.graphics();
        this.graphics.setDepth(0);

        this.drawGrid();
    }

    drawGrid() {
        this.graphics.clear();

        this.graphics.lineStyle(1, 0x355a3c, 0.65);

        // Draw vertical grid lines
        for (let x = 0; x <= this.worldWidth; x += this.tileSize) {
            this.graphics.lineBetween(
                x, 0,
                x, this.worldHeight
            );
        }

        // Draw horizontal grid lines
        for (let y = 0; y <= this.worldHeight; y += this.tileSize) {
            this.graphics.lineBetween(
                0, y,
                this.worldWidth, y
            );
        }
    }
<<<<<<< Updated upstream
=======

    destroy() {
        if (this.graphics) {
            this.graphics.destroy();
            this.graphics = null;
        }
    }
>>>>>>> Stashed changes
}
