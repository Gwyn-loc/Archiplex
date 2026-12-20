
export default class RoadSystem {
    constructor(scene, tileSize) {
        this.scene = scene;
        this.tileSize = tileSize;
        this.roads = new Map();

        this.DIRECTIONS = {
            NORTH: 1,
            EAST: 2,
            SOUTH: 4,
            WEST: 8
        };

        this.createRoadTextures();
    }

    createRoadTextures() {
        for (let mask = 0; mask < 16; mask++) {
            this.createTexture('road', mask);
            this.createTexture('pedestrian', mask);
            this.createTexture('hump', mask, 0);
            this.createTexture('hump', mask, 1);
        }
    }

    createTexture(type, mask, rotation = 0) {
        const key = type === 'hump'
            ? `road-hump-${mask}-${rotation}`
            : `road-${type}-${mask}`;

        if (this.scene.textures.exists(key)) return;

        const size = this.tileSize;
        const center = size / 2;

        const texture = this.scene.textures.createCanvas(
            key,
            size,
            size
        );

        if (!texture) {
            throw new Error(`Could not create road texture: ${key}`);
        }

        const context = texture.getContext();
        context.imageSmoothingEnabled = false;
        context.clearRect(0, 0, size, size);

        const width = Math.round(size * 0.62);

        context.fillStyle = type === 'pedestrian'
            ? '#686b63'
            : '#353b3b';

        this.drawShape(context, mask, width + 4, center);

        context.fillStyle = type === 'pedestrian'
            ? '#aaa99a'
            : '#555b5b';

        this.drawShape(context, mask, width, center);

        if (type === 'road') {
            this.drawAsphaltDetails(context, mask, size);
            this.drawRoadMarkings(context, mask, center, size);
        }

        if (type === 'pedestrian') {
            this.drawWalkwayDetails(context, size);
        }

        if (type === 'hump') {
            this.drawHumpDetails(context, center, width, rotation);
        }

        texture.refresh();
    }

    drawShape(context, mask, width, center) {
        const half = width / 2;
        const size = this.tileSize;

        context.fillRect(
            center - half,
            center - half,
            width,
            width
        );

        if (mask & this.DIRECTIONS.NORTH) {
            context.fillRect(center - half, 0, width, center);
        }

        if (mask & this.DIRECTIONS.EAST) {
            context.fillRect(center, center - half, center, width);
        }

        if (mask & this.DIRECTIONS.SOUTH) {
            context.fillRect(center - half, center, width, center);
        }

        if (mask & this.DIRECTIONS.WEST) {
            context.fillRect(0, center - half, center, width);
        }
    }

    drawAsphaltDetails(context, mask, size) {
        let seed = 92741 + mask * 173;

        const random = () => {
            seed = (seed * 16807) % 2147483647;
            return (seed - 1) / 2147483646;
        };

        for (let i = 0; i < 65; i++) {
            const x = Math.floor(random() * size);
            const y = Math.floor(random() * size);

            if (context.getImageData(x, y, 1, 1).data[3] === 0) {
                continue;
            }

            context.fillStyle = random() < 0.5
                ? '#484e4e'
                : '#686e6e';

            context.fillRect(x, y, 1, 1);
        }
    }

    drawRoadMarkings(context, mask, center, size) {
        const d = this.DIRECTIONS;

        context.save();
        context.strokeStyle = '#d7c77b';
        context.lineWidth = 1;
        context.setLineDash([3, 4]);

        if ((mask & d.EAST) && (mask & d.WEST)) {
            context.beginPath();
            context.moveTo(0, center);
            context.lineTo(size, center);
            context.stroke();
        }

        if ((mask & d.NORTH) && (mask & d.SOUTH)) {
            context.beginPath();
            context.moveTo(center, 0);
            context.lineTo(center, size);
            context.stroke();
        }

        context.restore();
    }

    drawWalkwayDetails(context, size) {
        context.save();
        context.strokeStyle = '#85877d';
        context.lineWidth = 1;

        for (let position = 4; position < size; position += 8) {
            context.beginPath();
            context.moveTo(0, position);
            context.lineTo(size, position);
            context.stroke();
        }

        context.restore();
    }

    drawHumpDetails(context, center, width, rotation) {
        context.save();

        const half = width / 2;

        if (rotation === 0) {
            context.fillStyle = '#333333';
            context.fillRect(center - 4, center - half, 8, width);

            for (let y = center - half; y < center + half; y += 8) {
                context.fillStyle = '#e0bd43';
                context.fillRect(center - 3, y, 6, 4);
            }
        } else {
            context.fillStyle = '#333333';
            context.fillRect(center - half, center - 4, width, 8);

            for (let x = center - half; x < center + half; x += 8) {
                context.fillStyle = '#e0bd43';
                context.fillRect(x, center - 3, 4, 6);
            }
        }

        context.restore();
    }

    getConnectionGroup(type) {
        if (type === 'road' || type === 'hump') return 'road';
        if (type === 'pedestrian') return 'pedestrian';
        return null;
    }

    canConnect(first, second) {
        if (!first || !second) return false;

        const firstGroup = this.getConnectionGroup(first.type);
        const secondGroup = this.getConnectionGroup(second.type);

        return firstGroup !== null && firstGroup === secondGroup;
    }

    getConnectionMask(tileX, tileY) {
        const current = this.roads.get(`${tileX},${tileY}`);

        if (!current) return 0;

        const neighbors = [
            { x: tileX, y: tileY - 1, direction: this.DIRECTIONS.NORTH },
            { x: tileX + 1, y: tileY, direction: this.DIRECTIONS.EAST },
            { x: tileX, y: tileY + 1, direction: this.DIRECTIONS.SOUTH },
            { x: tileX - 1, y: tileY, direction: this.DIRECTIONS.WEST }
        ];

        let mask = 0;

        for (const neighbor of neighbors) {
            const adjacent = this.roads.get(`${neighbor.x},${neighbor.y}`);

            if (this.canConnect(current, adjacent)) {
                mask |= neighbor.direction;
            }
        }

        return mask;
    }

    getRoadType(mask) {
        const directions = Object.values(this.DIRECTIONS);
        const count = directions.filter(direction => mask & direction).length;

        if (count === 0) return 'isolated';
        if (count === 1) return 'dead-end';

        if (count === 2) {
            return mask === 5 || mask === 10
                ? 'straight'
                : 'corner';
        }

        if (count === 3) return 't-junction';
        if (count === 4) return 'four-way';

        return 'isolated';
    }

    getTextureKey(road) {
        if (road.type === 'hump') {
            return `road-hump-${road.mask}-${road.rotation}`;
        }

        return `road-${road.type}-${road.mask}`;
    }

    placeAt(tileX, tileY, type = 'road', rotation = 0) {
        if (!['road', 'pedestrian', 'hump'].includes(type)) {
            return false;
        }

        const key = `${tileX},${tileY}`;
        const existing = this.roads.get(key);
        const normalizedRotation = type === 'hump'
            ? Math.abs(rotation) % 2
            : 0;

        if (
            existing &&
            existing.type === type &&
            existing.rotation === normalizedRotation
        ) {
            return false;
        }

        if (existing?.sprite) {
            existing.sprite.destroy();
        }

        this.roads.set(key, {
            x: tileX,
            y: tileY,
            type,
            rotation: normalizedRotation,
            mask: 0,
            connectionType: 'isolated',
            sprite: null
        });

        this.updateRoadsAround(tileX, tileY);
        return true;
    }

    removeAt(tileX, tileY) {
        const key = `${tileX},${tileY}`;
        const road = this.roads.get(key);

        if (!road) return false;

        if (road.sprite) road.sprite.destroy();

        this.roads.delete(key);
        this.updateRoadsAround(tileX, tileY);

        return true;
    }

    rotateAt(tileX, tileY) {
        const road = this.roads.get(`${tileX},${tileY}`);

        if (!road || road.type !== 'hump') return false;

        road.rotation = road.rotation === 0 ? 1 : 0;
        this.updateRoadsAround(tileX, tileY);

        return true;
    }

    updateRoadsAround(tileX, tileY) {
        const positions = [
            [tileX, tileY],
            [tileX, tileY - 1],
            [tileX + 1, tileY],
            [tileX, tileY + 1],
            [tileX - 1, tileY]
        ];

        for (const [x, y] of positions) {
            const road = this.roads.get(`${x},${y}`);
            if (!road) continue;

            road.mask = this.getConnectionMask(x, y);
            road.connectionType = this.getRoadType(road.mask);

            if (road.sprite) road.sprite.destroy();

            road.sprite = this.scene.add.image(
                x * this.tileSize + this.tileSize / 2,
                y * this.tileSize + this.tileSize / 2,
                this.getTextureKey(road)
            );

            road.sprite
                .setDisplaySize(this.tileSize, this.tileSize)
                .setOrigin(0.5)
                .setDepth(2);
        }
    }

    getDriveableRoadTiles() {
        return Array.from(this.roads.values())
            .filter(road => road.type === 'road' || road.type === 'hump')
            .map(road => ({
                x: road.x,
                y: road.y,
                key: `${road.x},${road.y}`
            }));
    }

    destroy() {
        for (const road of this.roads.values()) {
            if (road.sprite) road.sprite.destroy();
        }

        this.roads.clear();
    }
}
