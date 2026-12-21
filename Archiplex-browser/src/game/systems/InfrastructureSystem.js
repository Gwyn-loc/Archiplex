
export default class InfrastructureSystem {
    constructor(scene, tileSize, roads) {
        this.scene = scene;
        this.tileSize = tileSize;
        this.roads = roads;

        // Independent infrastructure storage.
        this.structures = new Map();

        this.destroyed = false;

        // Infrastructure rendering.
        this.graphics = this.scene.add.graphics();
        this.graphics.setDepth(3);
    }

    // --------------------------------------------------
    // BASIC HELPERS
    // --------------------------------------------------

    key(x, y) {
        return `${x},${y}`;
    }

    getStructure(x, y) {
        return this.structures.get(this.key(x, y));
    }

    isValidType(type) {
        return [
            'drain',
            'catch-basin',
            'drainage-channel',
            'storm-pipe',
            'sewer-pipe',
            'sewer-branch',
            'manhole',
            'inspection-chamber',
            'outfall',
            'sewer-outfall'
        ].includes(type);
    }

    isPipe(type) {
        return [
            'storm-pipe',
            'sewer-pipe',
            'sewer-branch'
        ].includes(type);
    }

    getPipeFamily(type) {
        if (type === 'storm-pipe') {
            return 'stormwater';
        }

        if (
            type === 'sewer-pipe' ||
            type === 'sewer-branch'
        ) {
            return 'sewer';
        }

        return null;
    }

    getNeighbors(x, y) {
        return [
            { x, y: y - 1 },
            { x: x + 1, y },
            { x, y: y + 1 },
            { x: x - 1, y }
        ];
    }

    // --------------------------------------------------
    // CONNECTION MANAGEMENT
    // --------------------------------------------------

    getCompatiblePipeNeighbors(structure) {
        if (!structure || !this.isPipe(structure.type)) {
            return [];
        }

        const family = this.getPipeFamily(structure.type);

        return this.getNeighbors(structure.x, structure.y)
            .map(position => {
                return this.getStructure(
                    position.x,
                    position.y
                );
            })
            .filter(neighbor => {
                return (
                    neighbor &&
                    this.isPipe(neighbor.type) &&
                    this.getPipeFamily(neighbor.type) === family
                );
            });
    }

    isStormwater(type) {
        return [
            'drain',
            'catch-basin',
            'drainage-channel',
            'storm-pipe',
            'outfall'
        ].includes(type);
    }

    isSewer(type) {
        return [
            'sewer-pipe',
            'sewer-branch',
            'manhole',
            'inspection-chamber',
            'sewer-outfall'
        ].includes(type);
    }

    canConnect(first, second) {
        if (!first || !second) {
            return false;
        }

        if (
            !this.isPipe(first.type) ||
            !this.isPipe(second.type)
        ) {
            return false;
        }

        return (
            this.getPipeFamily(first.type) ===
            this.getPipeFamily(second.type)
        );
    }

    refreshConnections() {
        for (const structure of this.structures.values()) {
            structure.connected =
                this.getCompatiblePipeNeighbors(structure).length > 0;
        }
    }

    // --------------------------------------------------
    // PLACEMENT
    // --------------------------------------------------

<<<<<<< Updated upstream
    placeAt(x, y, type, rotation = 0) {
=======
    placeAt(x, y, type, rotation = 0, hasSpriteOverlay = false) {
>>>>>>> Stashed changes
        if (this.destroyed || !this.isValidType(type)) {
            return false;
        }

        const key = this.key(x, y);

        if (this.structures.has(key)) {
<<<<<<< Updated upstream
=======
            const existing = this.structures.get(key);
            if (hasSpriteOverlay) {
                existing.hasSpriteOverlay = true;
                this.draw();
            }
>>>>>>> Stashed changes
            return false;
        }

        const structure = {
            x,
            y,
            type,
            rotation: ((rotation % 4) + 4) % 4,
            connected: false,
<<<<<<< Updated upstream
            blocked: false
=======
            blocked: false,
            hasSpriteOverlay: Boolean(hasSpriteOverlay)
>>>>>>> Stashed changes
        };

        this.structures.set(key, structure);

        this.refreshConnections();
        this.draw();

        return true;
    }

    // --------------------------------------------------
    // REMOVAL
    // --------------------------------------------------

    removeAt(x, y) {
        if (this.destroyed) {
            return false;
        }

        const key = this.key(x, y);

        if (!this.structures.has(key)) {
            return false;
        }

        this.structures.delete(key);

        this.refreshConnections();
        this.draw();

        return true;
    }

    // --------------------------------------------------
    // ROTATION
    // --------------------------------------------------

    rotateAt(x, y) {
        if (this.destroyed) {
            return false;
        }

        const structure = this.getStructure(x, y);

        if (!structure) {
            return false;
        }

        structure.rotation =
            (structure.rotation + 1) % 4;

        this.draw();

        return true;
    }

    // --------------------------------------------------
    // INFRASTRUCTURE RENDERING
    // --------------------------------------------------

    draw() {
        if (!this.graphics || this.destroyed) {
            return;
        }

        this.graphics.clear();

        for (const structure of this.structures.values()) {
<<<<<<< Updated upstream
=======
            // Skip primitive geometric drawing when a real PNG sprite covers this tile
            // (eliminates the blue pipe bar sticking out behind catch basins)
            if (structure.hasSpriteOverlay) {
                continue;
            }

>>>>>>> Stashed changes
            const x = structure.x * this.tileSize;
            const y = structure.y * this.tileSize;

            const size = this.tileSize;

            const centerX = x + size / 2;
            const centerY = y + size / 2;

            const stormwaterColor = 0x43a7d8;
            const sewerColor = 0x9b7653;

            const color = this.isSewer(structure.type)
                ? sewerColor
                : stormwaterColor;

            // Catch basin.
            if (structure.type === 'catch-basin') {
                this.graphics.fillStyle(0x34495e, 1);

                this.graphics.fillRect(
                    x + 5,
                    y + 5,
                    22,
                    22
                );

                this.graphics.lineStyle(
                    2,
                    0xb7c7d6,
                    1
                );

                for (let i = 0; i < 4; i++) {
                    this.graphics.lineBetween(
                        x + 8 + i * 5,
                        y + 8,
                        x + 8 + i * 5,
                        y + 24
                    );
                }

                continue;
            }

            // Manholes and inspection chambers.
            if (
                structure.type === 'manhole' ||
                structure.type === 'inspection-chamber'
            ) {
                this.graphics.fillStyle(color, 1);

                this.graphics.fillCircle(
                    centerX,
                    centerY,
                    11
                );

                this.graphics.lineStyle(
                    2,
                    0xffffff,
                    0.8
                );

                this.graphics.strokeCircle(
                    centerX,
                    centerY,
                    11
                );

                continue;
            }

            // Outfalls.
            if (
                structure.type === 'outfall' ||
                structure.type === 'sewer-outfall'
            ) {
                this.graphics.fillStyle(color, 1);

                this.graphics.fillTriangle(
                    x + 5,
                    y + 27,
                    x + 27,
                    y + 27,
                    x + 16,
                    y + 5
                );

                continue;
            }

            // Pipes, drains and channels.
            const lineWidth =
                structure.type === 'drainage-channel'
                    ? 8
                    : 5;

            this.graphics.lineStyle(
                lineWidth,
                color,
                1
            );

            if (structure.rotation % 2 === 0) {
                this.graphics.lineBetween(
                    x,
                    centerY,
                    x + size,
                    centerY
                );
            } else {
                this.graphics.lineBetween(
                    centerX,
                    y,
                    centerX,
                    y + size
                );
            }

            // Connected pipe indicator.
            if (structure.connected) {
                this.graphics.fillStyle(
                    0xffffff,
                    0.9
                );

                this.graphics.fillCircle(
                    centerX,
                    centerY,
                    2
                );
            }
        }
    }

    // --------------------------------------------------
    // SYSTEM ACCESS
    // --------------------------------------------------

    getAllStructures() {
        return Array.from(this.structures.values());
    }

    getStructureCount() {
        return this.structures.size;
    }

    getStructuresByType(type) {
        return Array.from(this.structures.values())
            .filter(structure => structure.type === type);
    }

    // --------------------------------------------------
    // UPDATE
    // --------------------------------------------------

    update(time, delta) {
        // Infrastructure does not run simulations.
        // TrafficSystem and DrainageSystem handle those tasks.
    }

    // --------------------------------------------------
    // CLEANUP
    // --------------------------------------------------

    destroy() {
        if (this.destroyed) {
            return;
        }

        this.destroyed = true;

        this.structures.clear();

        if (this.graphics) {
            this.graphics.destroy();
            this.graphics = null;
        }
    }
}
