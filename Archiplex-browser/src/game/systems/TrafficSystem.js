
export default class TrafficSystem {
    constructor(scene, tileSize, roads) {
        this.scene = scene;
        this.tileSize = tileSize;
        this.roads = roads;

        this.enabled = false;
        this.destroyed = false;

        this.vehicles = [];

        this.maxVehicles = 18;
        this.spawnInterval = 2500;
        this.spawnTimer = 0;

        this.minimumSpeed = 42;
        this.maximumSpeed = 72;

        this.vehicleColors = [
            0xe6c65c,
            0xd65b4a,
            0x5d91c9,
            0xe4e4dc,
            0x444b50,
            0x75a66a
        ];

        this.graphics = scene.add.graphics();
        this.graphics.setDepth(5);
    }

    setEnabled(enabled) {
        this.enabled = Boolean(enabled);

        if (!this.enabled) {
            this.vehicles = [];
            this.spawnTimer = 0;
            this.graphics.clear();
        }
    }

    toggle() {
        this.setEnabled(!this.enabled);
        return this.enabled;
    }

    isDriveable(tile) {
        return Boolean(
            tile &&
            (tile.type === 'road' || tile.type === 'hump')
        );
    }

    getNeighbors(tileX, tileY) {
        const directions = [
            { x: 0, y: -1 },
            { x: 1, y: 0 },
            { x: 0, y: 1 },
            { x: -1, y: 0 }
        ];

        return directions
            .map(direction => {
                const x = tileX + direction.x;
                const y = tileY + direction.y;

                const tile = this.roads.roads.get(
                    `${x},${y}`
                );

                if (!this.isDriveable(tile)) {
                    return null;
                }

                return { x, y };
            })
            .filter(Boolean);
    }

    getSpawnCandidates() {
        if (!this.roads || !this.roads.roads) {
            return [];
        }

        const candidates = [];

        for (const tile of this.roads.roads.values()) {
            if (!this.isDriveable(tile)) {
                continue;
            }

            const neighbors = this.getNeighbors(
                tile.x,
                tile.y
            );

            if (neighbors.length > 0) {
                candidates.push(tile);
            }
        }

        return candidates;
    }

    spawnVehicle() {
        if (
            this.vehicles.length >= this.maxVehicles ||
            this.destroyed
        ) {
            return;
        }

        const candidates = this.getSpawnCandidates();

        if (candidates.length === 0) {
            return;
        }

        const tile = candidates[
            Math.floor(Math.random() * candidates.length)
        ];

        const neighbors = this.getNeighbors(
            tile.x,
            tile.y
        );

        if (neighbors.length === 0) {
            return;
        }

        const nextTile = neighbors[
            Math.floor(Math.random() * neighbors.length)
        ];

        const startX =
            tile.x * this.tileSize + this.tileSize / 2;

        const startY =
            tile.y * this.tileSize + this.tileSize / 2;

        const targetX =
            nextTile.x * this.tileSize + this.tileSize / 2;

        const targetY =
            nextTile.y * this.tileSize + this.tileSize / 2;

        const speed =
            this.minimumSpeed +
            Math.random() *
            (this.maximumSpeed - this.minimumSpeed);

        const color = this.vehicleColors[
            Math.floor(Math.random() * this.vehicleColors.length)
        ];

        this.vehicles.push({
            x: startX,
            y: startY,

            tileX: tile.x,
            tileY: tile.y,

            previousTile: null,

            targetX,
            targetY,

            nextTile,

            speed,
            color,

            angle: Math.atan2(
                targetY - startY,
                targetX - startX
            )
        });
    }

    chooseNextTile(vehicle) {
        let neighbors = this.getNeighbors(
            vehicle.tileX,
            vehicle.tileY
        );

        if (neighbors.length === 0) {
            return null;
        }

        const available = neighbors.filter(tile => {
            return !(
                vehicle.previousTile &&
                tile.x === vehicle.previousTile.x &&
                tile.y === vehicle.previousTile.y
            );
        });

        if (available.length > 0) {
            neighbors = available;
        }

        return neighbors[
            Math.floor(Math.random() * neighbors.length)
        ];
    }

    moveVehicle(vehicle, delta) {
        const dx = vehicle.targetX - vehicle.x;
        const dy = vehicle.targetY - vehicle.y;

        const distance = Math.sqrt(dx * dx + dy * dy);

        const movement = vehicle.speed * (delta / 1000);

        if (distance <= movement || distance === 0) {
            vehicle.x = vehicle.targetX;
            vehicle.y = vehicle.targetY;

            vehicle.previousTile = {
                x: vehicle.tileX,
                y: vehicle.tileY
            };

            vehicle.tileX = vehicle.nextTile.x;
            vehicle.tileY = vehicle.nextTile.y;

            const nextTile = this.chooseNextTile(vehicle);

            if (!nextTile) {
                return false;
            }

            vehicle.nextTile = nextTile;

            vehicle.targetX =
                nextTile.x * this.tileSize +
                this.tileSize / 2;

            vehicle.targetY =
                nextTile.y * this.tileSize +
                this.tileSize / 2;

            vehicle.angle = Math.atan2(
                vehicle.targetY - vehicle.y,
                vehicle.targetX - vehicle.x
            );

            return true;
        }

        vehicle.x += (dx / distance) * movement;
        vehicle.y += (dy / distance) * movement;

        vehicle.angle = Math.atan2(dy, dx);

        return true;
    }

    update(time, delta) {
        if (!this.enabled || this.destroyed) {
            return;
        }

        this.spawnTimer += delta;

        if (this.spawnTimer >= this.spawnInterval) {
            this.spawnTimer %= this.spawnInterval;
            this.spawnVehicle();
        }

        this.vehicles = this.vehicles.filter(vehicle => {
            return this.moveVehicle(vehicle, delta);
        });

        this.render();
    }

    render() {
        if (!this.graphics) {
            return;
        }

        this.graphics.clear();

        for (const vehicle of this.vehicles) {
            const cos = Math.cos(vehicle.angle);
            const sin = Math.sin(vehicle.angle);

            const transformPoint = (localX, localY) => ({
                x: vehicle.x + localX * cos - localY * sin,
                y: vehicle.y + localX * sin + localY * cos
            });

            const body = [
                transformPoint(-7, -4),
                transformPoint(7, -4),
                transformPoint(7, 4),
                transformPoint(-7, 4)
            ];

            this.graphics.fillStyle(vehicle.color, 1);
            this.graphics.fillPoints(body, true);

            const windshield = [
                transformPoint(1, -2.5),
                transformPoint(5, -2.5),
                transformPoint(5, 2.5),
                transformPoint(1, 2.5)
            ];

            this.graphics.fillStyle(0xffffff, 0.8);
            this.graphics.fillPoints(windshield, true);
        }
    }

    destroy() {
        if (this.destroyed) {
            return;
        }

        this.destroyed = true;
        this.vehicles = [];

        if (this.graphics) {
            this.graphics.destroy();
            this.graphics = null;
        }
    }
}
