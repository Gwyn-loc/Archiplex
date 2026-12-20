
export default class DrainageSystem {
    constructor(scene, tileSize, infrastructure, weather) {
        this.scene = scene;
        this.tileSize = tileSize;
        this.infrastructure = infrastructure;
        this.weather = weather;

        this.enabled = false;
        this.destroyed = false;

        this.water = new Map();

        this.maximumWater = 100;
        this.collectionRate = 18;
        this.flowRate = 12;

        this.graphics = scene.add.graphics();
        this.graphics.setDepth(4);
    }

    setEnabled(enabled) {
        this.enabled = Boolean(enabled);

        if (!this.enabled && this.graphics) {
            this.graphics.clear();
        }
    }

    toggle() {
        this.setEnabled(!this.enabled);
        return this.enabled;
    }

    getStructures() {
        return this.infrastructure?.structures || new Map();
    }

    getStructureType(structure) {
        return structure?.type || null;
    }

    isPipe(type) {
        return (
            type === 'storm-pipe' ||
            type === 'sewer-pipe' ||
            type === 'sewer-branch'
        );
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
        const directions = [
            { x: 0, y: -1 },
            { x: 1, y: 0 },
            { x: 0, y: 1 },
            { x: -1, y: 0 }
        ];

        const structures = this.getStructures();

        return directions
            .map(direction => {
                const tileX = x + direction.x;
                const tileY = y + direction.y;

                const key = `${tileX},${tileY}`;
                const structure = structures.get(key);

                if (!structure) {
                    return null;
                }

                return {
                    x: tileX,
                    y: tileY,
                    key,
                    structure
                };
            })
            .filter(Boolean);
    }

    getCompatibleNeighbors(x, y, family) {
        return this.getNeighbors(x, y).filter(neighbor => {
            const type = this.getStructureType(
                neighbor.structure
            );

            return (
                this.isPipe(type) &&
                this.getPipeFamily(type) === family
            );
        });
    }

    getWater(key) {
        return this.water.get(key) || 0;
    }

    setWater(key, amount) {
        const value = Math.max(
            0,
            Math.min(this.maximumWater, amount)
        );

        if (value <= 0.001) {
            this.water.delete(key);
            return;
        }

        this.water.set(key, value);
    }

    collectRainwater(deltaSeconds) {
        const rainfall = this.weather
            ? this.weather.getRainfall()
            : 0;

        if (rainfall <= 0) {
            return;
        }

        const structures = this.getStructures();

        for (const [key, structure] of structures) {
            const type = this.getStructureType(structure);

            if (
                type !== 'drain' &&
                type !== 'catch-basin'
            ) {
                continue;
            }

            const neighbors = this.getNeighbors(
                structure.x,
                structure.y
            );

            for (const neighbor of neighbors) {
                const neighborType = this.getStructureType(
                    neighbor.structure
                );

                if (neighborType !== 'storm-pipe') {
                    continue;
                }

                const current = this.getWater(neighbor.key);

                this.setWater(
                    neighbor.key,
                    current +
                    rainfall *
                    this.collectionRate *
                    deltaSeconds
                );
            }
        }
    }

    generateWastewater(deltaSeconds) {
        const structures = this.getStructures();

        for (const [key, structure] of structures) {
            if (
                this.getStructureType(structure) !==
                'sewer-branch'
            ) {
                continue;
            }

            this.setWater(
                key,
                this.getWater(key) +
                this.collectionRate * deltaSeconds
            );
        }
    }

    transferWater(deltaSeconds) {
        const structures = this.getStructures();
        const changes = new Map();

        for (const [key, amount] of this.water) {
            changes.set(key, amount);
        }

        for (const [key, structure] of structures) {
            const type = this.getStructureType(structure);

            if (!this.isPipe(type)) {
                continue;
            }

            const family = this.getPipeFamily(type);
            const current = this.water.get(key) || 0;

            if (current <= 0) {
                continue;
            }

            const neighbors = this.getCompatibleNeighbors(
                structure.x,
                structure.y,
                family
            );

            if (neighbors.length === 0) {
                continue;
            }

            const available = neighbors
                .map(neighbor => ({
                    ...neighbor,
                    amount: this.water.get(neighbor.key) || 0
                }))
                .filter(neighbor => {
                    return neighbor.amount < current;
                })
                .sort((a, b) => a.amount - b.amount);

            if (available.length === 0) {
                continue;
            }

            const target = available[0];

            const difference = current - target.amount;

            const transferAmount = Math.min(
                difference / 2,
                this.flowRate * deltaSeconds,
                current
            );

            if (transferAmount <= 0) {
                continue;
            }

            changes.set(
                key,
                (changes.get(key) ?? current) - transferAmount
            );

            changes.set(
                target.key,
                (changes.get(target.key) ?? target.amount) +
                transferAmount
            );
        }

        for (const [key, amount] of changes) {
            this.setWater(key, amount);
        }
    }

    removeInvalidWater() {
        const structures = this.getStructures();

        for (const key of this.water.keys()) {
            const structure = structures.get(key);

            if (
                !structure ||
                !this.isPipe(this.getStructureType(structure))
            ) {
                this.water.delete(key);
            }
        }
    }

    update(time, delta) {
        if (!this.enabled || this.destroyed) {
            return;
        }

        const deltaSeconds = Math.min(delta / 1000, 0.1);

        this.removeInvalidWater();
        this.collectRainwater(deltaSeconds);
        this.generateWastewater(deltaSeconds);
        this.transferWater(deltaSeconds);

        this.render();
    }

    render() {
        if (!this.graphics) {
            return;
        }

        this.graphics.clear();

        const structures = this.getStructures();

        for (const [key, amount] of this.water) {
            const structure = structures.get(key);

            if (!structure) {
                continue;
            }

            const type = this.getStructureType(structure);

            if (!this.isPipe(type)) {
                continue;
            }

            const level = Math.max(
                0,
                Math.min(1, amount / this.maximumWater)
            );

            if (level <= 0) {
                continue;
            }

            const x = structure.x * this.tileSize;
            const y = structure.y * this.tileSize;

            const inset = 5;
            const availableSize = this.tileSize - inset * 2;

            const height = availableSize * level;

            this.graphics.fillStyle(
                type === 'storm-pipe' ? 0x35a9e8 : 0x8b704d,
                0.8
            );

            this.graphics.fillRect(
                x + inset,
                y + this.tileSize - inset - height,
                availableSize,
                height
            );
        }
    }

    getWaterLevel(tileX, tileY) {
        return this.getWater(`${tileX},${tileY}`);
    }

    destroy() {
        if (this.destroyed) {
            return;
        }

        this.destroyed = true;
        this.water.clear();

        if (this.graphics) {
            this.graphics.destroy();
            this.graphics = null;
        }
    }
}
