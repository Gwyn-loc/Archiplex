import {
    ROAD_SAFETY_CATALOG,
    PEDESTRIAN_ASSETS,
    CROSSWALK_TYPE,
    isRoadSignType,
    isCrosswalkType,
    isTrafficWorkerType,
    normalizeRotation,
    getDirectionVector,
    rotateDirectionLeft,
    rotateDirectionRight,
    reverseDirection
} from './RoadSafetyConfig.js';

export default class RoadSafetySystem {
    constructor(scene, tileSize, roads = null, weather = null) {
        this.scene = scene;
        this.tileSize = tileSize;
        this.roads = roads;
        this.weather = weather;

        this.destroyed = false;

        // Independent tile-keyed layers so signs and workers can coexist cleanly
        // with roads and crosswalks without clobbering one another.
        this.signs = new Map();
        this.crosswalks = new Map();
        this.workers = new Map();

        // Active pedestrians crossing at placed crosswalks.
        this.pedestrians = [];
        this.maxPedestrians = 12;
        this.pedestrianSpawnInterval = 2400;
        this.pedestrianSpawnTimer = 0;

        // Equipment maintenance & weathering parameters.
        this.baseWearRate = 0.8; // condition points lost per second
        this.rainWearMultiplier = 2.0;
        this.heavyRainWearMultiplier = 3.2;
        this.maintenanceRepairRate = 18; // condition points restored per second
        this.maintenanceRadius = 3;

        // Traffic enforcer signal phasing.
        this.enforcerPhaseDuration = 4000; // ms per axis

        // Dynamic overlay graphics (enforcer axis signals, maintenance rings, pedestrian fallback).
        this.overlayGraphics = scene?.add?.graphics ? scene.add.graphics() : null;
        if (this.overlayGraphics) {
            this.overlayGraphics.setDepth(6.2);
        }

        // Crosswalk markings sit above road asphalt (depth 2) and below vehicles (depth 5).
        this.crosswalkGraphics = scene?.add?.graphics ? scene.add.graphics() : null;
        if (this.crosswalkGraphics) {
            this.crosswalkGraphics.setDepth(2.6);
        }

        this.trimmedTextureCache = new Map();
    }

    // --------------------------------------------------
    // BASIC HELPERS
    // --------------------------------------------------

    key(x, y) {
        return `${x},${y}`;
    }

    setWeather(weather) {
        this.weather = weather;
    }

    setRoads(roads) {
        this.roads = roads;
    }

    getRoadTile(x, y) {
        return this.roads?.roads?.get(this.key(x, y)) || null;
    }

    isDriveableRoad(x, y) {
        const tile = this.getRoadTile(x, y);
        return Boolean(tile && (tile.type === 'road' || tile.type === 'hump'));
    }

    getSignAt(x, y) {
        return this.signs.get(this.key(x, y)) || null;
    }

    getCrosswalkAt(x, y) {
        return this.crosswalks.get(this.key(x, y)) || null;
    }

    getWorkerAt(x, y) {
        return this.workers.get(this.key(x, y)) || null;
    }

    getTrafficFeaturesAt(x, y) {
        return {
            sign: this.getSignAt(x, y),
            crosswalk: this.getCrosswalkAt(x, y),
            worker: this.getWorkerAt(x, y),
            road: this.getRoadTile(x, y)
        };
    }

    hasAnyAt(x, y) {
        return Boolean(
            this.getSignAt(x, y) ||
            this.getCrosswalkAt(x, y) ||
            this.getWorkerAt(x, y)
        );
    }

    // --------------------------------------------------
    // TEXTURE RESOLUTION (TRIMMED SPRITES + SAFE FALLBACK)
    // --------------------------------------------------

    resolveTextureKey(sourceKey, fallbackType = null) {
        if (!this.scene?.textures) {
            return null;
        }

        const cached = this.trimmedTextureCache.get(sourceKey);
        if (cached && this.scene.textures.exists(cached)) {
            return cached;
        }

        if (this.scene.textures.exists(sourceKey)) {
            const trimmedKey = this.createTrimmedTexture(sourceKey);
            if (trimmedKey) {
                this.trimmedTextureCache.set(sourceKey, trimmedKey);
                return trimmedKey;
            }
            return sourceKey;
        }

        if (fallbackType) {
            const fallbackKey = this.ensureFallbackTexture(fallbackType);
            if (fallbackKey) {
                return fallbackKey;
            }
        }

        return null;
    }

    createTrimmedTexture(sourceKey) {
        const targetKey = `${sourceKey}-trimmed`;
        if (this.scene.textures.exists(targetKey)) {
            return targetKey;
        }

        try {
            if (typeof document === 'undefined' || !this.scene.textures.createCanvas) {
                return sourceKey;
            }

            const tex = this.scene.textures.get(sourceKey);
            const img = tex?.getSourceImage?.();
            if (!img || !img.width || !img.height) {
                return sourceKey;
            }

            const w = img.width;
            const h = img.height;
            const tempCanvas = document.createElement('canvas');
            tempCanvas.width = w;
            tempCanvas.height = h;
            const tempCtx = tempCanvas.getContext('2d');
            if (!tempCtx) {
                return sourceKey;
            }

            tempCtx.drawImage(img, 0, 0);
            const data = tempCtx.getImageData(0, 0, w, h).data;

            let minX = w;
            let minY = h;
            let maxX = 0;
            let maxY = 0;
            let found = false;

            for (let y = 0; y < h; y += 2) {
                for (let x = 0; x < w; x += 2) {
                    if (data[(y * w + x) * 4 + 3] > 16) {
                        found = true;
                        if (x < minX) minX = x;
                        if (x > maxX) maxX = x;
                        if (y < minY) minY = y;
                        if (y > maxY) maxY = y;
                    }
                }
            }

            if (!found) {
                return sourceKey;
            }

            const cropW = Math.max(1, maxX - minX + 2);
            const cropH = Math.max(1, maxY - minY + 2);
            const outSize = 64;
            const scale = Math.min(outSize / cropW, outSize / cropH);
            const drawW = Math.max(1, Math.round(cropW * scale));
            const drawH = Math.max(1, Math.round(cropH * scale));

            const out = this.scene.textures.createCanvas(targetKey, drawW, drawH);
            if (!out) {
                return sourceKey;
            }

            const outCtx = out.getContext();
            outCtx.clearRect(0, 0, drawW, drawH);
            outCtx.imageSmoothingEnabled = false;
            outCtx.drawImage(img, minX, minY, cropW, cropH, 0, 0, drawW, drawH);
            out.refresh();
            return targetKey;
        } catch {
            return sourceKey;
        }
    }

    ensureFallbackTexture(type) {
        const key = `roadsafety-fallback-${type}`;
        if (!this.scene?.textures?.createCanvas) {
            return null;
        }
        if (this.scene.textures.exists(key)) {
            return key;
        }

        try {
            const size = 32;
            const texture = this.scene.textures.createCanvas(key, size, size);
            if (!texture) {
                return null;
            }

            const ctx = texture.getContext();
            ctx.clearRect(0, 0, size, size);

            const entry = ROAD_SAFETY_CATALOG[type];
            const hex = entry
                ? `#${entry.color.toString(16).padStart(6, '0')}`
                : '#cccccc';

            if (isTrafficWorkerType(type)) {
                // Worker silhouette
                ctx.fillStyle = '#181818';
                ctx.fillRect(10, 6, 12, 22);
                ctx.fillStyle = type === 'traffic-enforcer' ? '#244d8f' : '#d96b27';
                ctx.fillRect(11, 13, 10, 14);
                ctx.fillStyle = '#f2d0b4';
                ctx.fillRect(12, 7, 8, 6);
                ctx.fillStyle = type === 'traffic-enforcer' ? '#b8f03e' : '#f2d84b';
                ctx.fillRect(11, 17, 10, 3);
            } else {
                // Sign post + colored badge
                ctx.fillStyle = '#333333';
                ctx.fillRect(14, 16, 4, 14);
                ctx.fillStyle = hex;
                ctx.beginPath();
                ctx.arc(16, 11, 9, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 1.5;
                ctx.stroke();
            }

            texture.refresh();
            return key;
        } catch {
            return null;
        }
    }

    // --------------------------------------------------
    // ORIENTATION HELPERS
    // --------------------------------------------------

    getAutoCrosswalkRotation(tileX, tileY) {
        const north = this.isDriveableRoad(tileX, tileY - 1);
        const south = this.isDriveableRoad(tileX, tileY + 1);
        const east = this.isDriveableRoad(tileX + 1, tileY);
        const west = this.isDriveableRoad(tileX - 1, tileY);

        const vertical = north || south;
        const horizontal = east || west;

        // If road runs East-West, zebra stripes run North-South (90°).
        if (horizontal && !vertical) {
            return 90;
        }

        // Default: zebra stripes stacked horizontally across a North-South road (0°).
        return 0;
    }

    // --------------------------------------------------
    // PLACEMENT, ROTATION, REMOVAL
    // --------------------------------------------------

    placeAt(tileX, tileY, type, rotation = 0) {
        if (this.destroyed || !ROAD_SAFETY_CATALOG[type]) {
            return false;
        }

        if (isRoadSignType(type)) {
            return this.placeSignAt(tileX, tileY, type, rotation);
        }

        if (isCrosswalkType(type)) {
            return this.placeCrosswalkAt(tileX, tileY, rotation);
        }

        if (isTrafficWorkerType(type)) {
            return this.placeWorkerAt(tileX, tileY, type, rotation);
        }

        return false;
    }

    placeSignAt(tileX, tileY, type, rotation = 0) {
        const key = this.key(tileX, tileY);
        const normalizedRotation = normalizeRotation(rotation);
        const existing = this.signs.get(key);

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

        const sign = {
            x: tileX,
            y: tileY,
            type,
            rotation: normalizedRotation,
            condition: 100,
            sprite: null,
            lastActionTime: 0
        };

        this.createSignSprite(sign);
        this.signs.set(key, sign);
        return true;
    }

    placeCrosswalkAt(tileX, tileY, rotation = null) {
        const key = this.key(tileX, tileY);
        const resolvedRotation = (rotation === null || rotation === undefined)
            ? this.getAutoCrosswalkRotation(tileX, tileY)
            : normalizeRotation(rotation) % 180;

        const existing = this.crosswalks.get(key);
        if (existing && existing.rotation === resolvedRotation) {
            return false;
        }

        if (existing?.sprite) {
            existing.sprite.destroy();
        }

        const crosswalk = {
            x: tileX,
            y: tileY,
            type: CROSSWALK_TYPE,
            rotation: resolvedRotation,
            condition: 100,
            sprite: null
        };

        this.crosswalks.set(key, crosswalk);
        this.redrawCrosswalks();
        return true;
    }

    placeWorkerAt(tileX, tileY, type, rotation = 0) {
        const key = this.key(tileX, tileY);
        const normalizedRotation = normalizeRotation(rotation);
        const existing = this.workers.get(key);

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

        const worker = {
            x: tileX,
            y: tileY,
            type,
            rotation: normalizedRotation,
            sprite: null,
            phase: 'ns',
            phaseTimer: 0,
            activeTargetKey: null,
            repairing: false,
            servicedCount: 0,
            bobOffset: Math.random() * Math.PI * 2
        };

        this.createWorkerSprite(worker);
        this.workers.set(key, worker);
        return true;
    }

    rotateAt(tileX, tileY, layer = null) {
        if (this.destroyed) {
            return false;
        }

        const key = this.key(tileX, tileY);

        if ((layer === null || layer === 'sign') && this.signs.has(key)) {
            const sign = this.signs.get(key);
            sign.rotation = (sign.rotation + 90) % 360;
            this.refreshSignSprite(sign);
            return true;
        }

        if ((layer === null || layer === 'surface') && this.crosswalks.has(key)) {
            const cw = this.crosswalks.get(key);
            cw.rotation = cw.rotation === 0 ? 90 : 0;
            this.redrawCrosswalks();
            return true;
        }

        if ((layer === null || layer === 'worker') && this.workers.has(key)) {
            const worker = this.workers.get(key);
            worker.rotation = (worker.rotation + 90) % 360;
            if (worker.type === 'traffic-enforcer') {
                worker.phase = worker.phase === 'ns' ? 'ew' : 'ns';
                worker.phaseTimer = 0;
            }
            return true;
        }

        return false;
    }

    removeAt(tileX, tileY, layer = null) {
        if (this.destroyed) {
            return false;
        }

        const key = this.key(tileX, tileY);

        // Peel off top-most overlay first unless a specific layer is given.
        if ((layer === null || layer === 'worker') && this.workers.has(key)) {
            const worker = this.workers.get(key);
            if (worker.sprite) worker.sprite.destroy();
            this.workers.delete(key);
            return true;
        }

        if ((layer === null || layer === 'sign') && this.signs.has(key)) {
            const sign = this.signs.get(key);
            if (sign.sprite) sign.sprite.destroy();
            this.signs.delete(key);
            return true;
        }

        if ((layer === null || layer === 'surface') && this.crosswalks.has(key)) {
            const cw = this.crosswalks.get(key);
            if (cw.sprite) cw.sprite.destroy();
            this.crosswalks.delete(key);
            this.removePedestriansForCrosswalk(key);
            this.redrawCrosswalks();
            return true;
        }

        return false;
    }

    removeAllAt(tileX, tileY) {
        if (this.destroyed) {
            return false;
        }

        let removed = false;
        while (this.removeAt(tileX, tileY)) {
            removed = true;
        }
        return removed;
    }

    removePedestriansForCrosswalk(crosswalkKey) {
        this.pedestrians = this.pedestrians.filter(ped => {
            if (ped.crosswalkKey === crosswalkKey) {
                if (ped.sprite) ped.sprite.destroy();
                return false;
            }
            return true;
        });
    }

    // --------------------------------------------------
    // SPRITE CREATION & VISUALS
    // --------------------------------------------------

    createSignSprite(sign) {
        if (!this.scene?.add?.image) {
            return;
        }

        const entry = ROAD_SAFETY_CATALOG[sign.type];
        const textureKey = this.resolveTextureKey(entry.textureKey, sign.type);
        if (!textureKey) {
            return;
        }

        // Offset slightly toward the right-hand shoulder when placed directly on a road tile
        // so vehicles remain clearly visible passing next to the sign.
        const onRoad = this.isDriveableRoad(sign.x, sign.y);
        const cx = sign.x * this.tileSize + this.tileSize / 2 + (onRoad ? this.tileSize * 0.32 : 0);
        const cy = sign.y * this.tileSize + this.tileSize * (onRoad ? 0.85 : 0.92);

        const sprite = this.scene.add.image(cx, cy, textureKey);
        const targetHeight = onRoad ? 30 : 36;
        const aspect = sprite.width && sprite.height ? sprite.width / sprite.height : 0.65;
        sprite.setDisplaySize(Math.max(16, Math.round(targetHeight * aspect)), targetHeight);
        sprite.setOrigin(0.5, 1);
        sprite.setDepth(7.5 + (sign.y * 0.001));
        sign.sprite = sprite;
    }

    refreshSignSprite(sign) {
        if (sign.sprite) {
            sign.sprite.destroy();
            sign.sprite = null;
        }
        this.createSignSprite(sign);
    }

    createWorkerSprite(worker) {
        if (!this.scene?.add?.image) {
            return;
        }

        const entry = ROAD_SAFETY_CATALOG[worker.type];
        const textureKey = this.resolveTextureKey(entry.textureKey, worker.type);
        if (!textureKey) {
            return;
        }

        const onRoad = this.isDriveableRoad(worker.x, worker.y);
        // Enforcer stands closer to corner/edge of intersection; maintenance worker beside road edge.
        const offsetX = onRoad ? -this.tileSize * 0.30 : 0;
        const cx = worker.x * this.tileSize + this.tileSize / 2 + offsetX;
        const cy = worker.y * this.tileSize + this.tileSize * 0.90;

        const sprite = this.scene.add.image(cx, cy, textureKey);
        const targetHeight = 32;
        const aspect = sprite.width && sprite.height ? sprite.width / sprite.height : 0.55;
        sprite.setDisplaySize(Math.max(15, Math.round(targetHeight * aspect)), targetHeight);
        sprite.setOrigin(0.5, 1);
        sprite.setDepth(8.0 + (worker.y * 0.001));
        worker.sprite = sprite;
    }

    redrawCrosswalks() {
        if (!this.crosswalkGraphics || this.destroyed) {
            return;
        }

        this.crosswalkGraphics.clear();

        const size = this.tileSize;
        const roadWidth = Math.round(size * 0.62);
        const halfRoad = roadWidth / 2;

        for (const cw of this.crosswalks.values()) {
            const x = cw.x * size;
            const y = cw.y * size;
            const cx = x + size / 2;
            const cy = y + size / 2;
            const hasRoadUnder = this.isDriveableRoad(cw.x, cw.y);

            // If placed standalone (no road beneath), draw a clean asphalt crosswalk base.
            if (!hasRoadUnder) {
                this.crosswalkGraphics.fillStyle(0x353b3b, 1);
                this.crosswalkGraphics.fillRect(x + 2, y + 2, size - 4, size - 4);
                this.crosswalkGraphics.fillStyle(0x555b5b, 1);
                this.crosswalkGraphics.fillRect(x + 4, y + 4, size - 8, size - 8);
            }

            // Fade slightly when heavily weathered (< 50% condition).
            const conditionAlpha = Math.max(0.45, Math.min(1, cw.condition / 100));

            // Subtle dark curb backing so white zebra stripes stay super legible.
            this.crosswalkGraphics.fillStyle(0x2d3232, 0.45);
            if (cw.rotation === 0) {
                this.crosswalkGraphics.fillRect(cx - halfRoad, cy - 10, roadWidth, 20);
            } else {
                this.crosswalkGraphics.fillRect(cx - 10, cy - halfRoad, 20, roadWidth);
            }

            // Crisp white zebra stripes (5 high-contrast bars).
            this.crosswalkGraphics.fillStyle(0xf5f7f2, conditionAlpha);
            const stripeCount = 5;

            if (cw.rotation === 0) {
                // Stripes arranged horizontally across a vertical (North-South) road
                const span = roadWidth - 4;
                const step = span / stripeCount;
                const stripeW = Math.max(2, step * 0.56);
                for (let i = 0; i < stripeCount; i++) {
                    const sx = cx - span / 2 + i * step + (step - stripeW) / 2;
                    this.crosswalkGraphics.fillRect(sx, cy - 9, stripeW, 18);
                }
            } else {
                // Stripes arranged vertically across a horizontal (East-West) road
                const span = roadWidth - 4;
                const step = span / stripeCount;
                const stripeH = Math.max(2, step * 0.56);
                for (let i = 0; i < stripeCount; i++) {
                    const sy = cy - span / 2 + i * step + (step - stripeH) / 2;
                    this.crosswalkGraphics.fillRect(cx - 9, sy, 18, stripeH);
                }
            }

            // Subtle yellow stop bars just outside the zebra stripes.
            this.crosswalkGraphics.fillStyle(0xe5c84c, conditionAlpha * 0.85);
            if (cw.rotation === 0) {
                this.crosswalkGraphics.fillRect(cx - halfRoad + 1, cy - 12, roadWidth - 2, 1.5);
                this.crosswalkGraphics.fillRect(cx - halfRoad + 1, cy + 10.5, roadWidth - 2, 1.5);
            } else {
                this.crosswalkGraphics.fillRect(cx - 12, cy - halfRoad + 1, 1.5, roadWidth - 2);
                this.crosswalkGraphics.fillRect(cx + 10.5, cy - halfRoad + 1, 1.5, roadWidth - 2);
            }
        }
    }

    // --------------------------------------------------
    // TRAFFIC QUERY API (USED BY TrafficSystem)
    // --------------------------------------------------

    hasPedestrianWarningNear(tileX, tileY, radius = 2) {
        for (const sign of this.signs.values()) {
            if (sign.type !== 'pedestrian-crossing-sign') {
                continue;
            }
            const dist = Math.abs(sign.x - tileX) + Math.abs(sign.y - tileY);
            if (dist <= radius) {
                return sign;
            }
        }
        return null;
    }

    hasNoParkingZone(tileX, tileY, radius = 1) {
        for (const sign of this.signs.values()) {
            if (sign.type !== 'no-parking-sign') {
                continue;
            }
            const dist = Math.abs(sign.x - tileX) + Math.abs(sign.y - tileY);
            if (dist <= radius) {
                return true;
            }
        }
        return false;
    }

    isTwoWayTrafficZone(tileX, tileY, radius = 3) {
        for (const sign of this.signs.values()) {
            if (sign.type !== 'two-way-traffic-sign') {
                continue;
            }
            const dist = Math.abs(sign.x - tileX) + Math.abs(sign.y - tileY);
            if (dist <= radius) {
                return true;
            }
        }
        return false;
    }

    hasActivePedestrianCrossing(tileX, tileY) {
        const key = this.key(tileX, tileY);
        for (const ped of this.pedestrians) {
            if (ped.crosswalkKey === key) {
                return true;
            }
        }
        return false;
    }

    getEnforcerSignalForApproach(tileX, tileY, approachDx = 0, approachDy = 0) {
        // Check enforcer on the target tile or immediately adjacent to it.
        let enforcer = this.getWorkerAt(tileX, tileY);
        if (!enforcer || enforcer.type !== 'traffic-enforcer') {
            enforcer = null;
            for (const worker of this.workers.values()) {
                if (worker.type !== 'traffic-enforcer') continue;
                const dist = Math.abs(worker.x - tileX) + Math.abs(worker.y - tileY);
                if (dist <= 1) {
                    enforcer = worker;
                    break;
                }
            }
        }

        if (!enforcer) {
            return 'none';
        }

        // Hold traffic if a pedestrian is actively crossing nearby.
        for (const ped of this.pedestrians) {
            const dist = Math.abs(ped.tileX - enforcer.x) + Math.abs(ped.tileY - enforcer.y);
            if (dist <= 1) {
                return 'stop';
            }
        }

        const isHorizontal = Math.abs(approachDx) > Math.abs(approachDy);
        if (enforcer.phase === 'ew') {
            return isHorizontal ? 'go' : 'stop';
        }
        return isHorizontal ? 'stop' : 'go';
    }

    getRoadSpeedModifier(tileX, tileY, nextTile = null) {
        let speedFactor = 1.0;
        let reason = 'normal';

        const road = this.getRoadTile(tileX, tileY);
        const nextRoad = nextTile ? this.getRoadTile(nextTile.x, nextTile.y) : null;

        // Road bump (speed hump) strongly reduces vehicle speed.
        if (road && road.type === 'hump') {
            const cond = road.condition ?? 100;
            const bumpFactor = cond >= 40 ? 0.42 : 0.55;
            if (bumpFactor < speedFactor) {
                speedFactor = bumpFactor;
                reason = 'road-bump';
            }
        } else if (nextRoad && nextRoad.type === 'hump') {
            if (0.68 < speedFactor) {
                speedFactor = 0.68;
                reason = 'approaching-bump';
            }
        }

        // Active pedestrian crossing requires full yield stop.
        if (
            this.hasActivePedestrianCrossing(tileX, tileY) ||
            (nextTile && this.hasActivePedestrianCrossing(nextTile.x, nextTile.y))
        ) {
            return { speedFactor: 0, reason: 'pedestrian-crossing' };
        }

        // Unoccupied crosswalk gently moderates speed.
        if (this.getCrosswalkAt(tileX, tileY) || (nextTile && this.getCrosswalkAt(nextTile.x, nextTile.y))) {
            if (0.85 < speedFactor) {
                speedFactor = 0.85;
                reason = 'crosswalk';
            }
        }

        // Pedestrian crossing warning sign lowers approach speed.
        if (this.hasPedestrianWarningNear(tileX, tileY, 2)) {
            if (0.68 < speedFactor) {
                speedFactor = 0.68;
                reason = 'pedestrian-warning';
            }
        }

        // Two-way traffic sign moderates speed slightly for safety.
        if (this.isTwoWayTrafficZone(tileX, tileY, 3)) {
            if (0.86 < speedFactor) {
                speedFactor = 0.86;
                reason = 'two-way-traffic';
            }
        }

        // Weather affects traction & speed gently.
        const condition = this.weather?.getCondition?.() || 'clear';
        if (condition === 'light-rain') {
            speedFactor *= 0.90;
        } else if (condition === 'heavy-rain') {
            speedFactor *= 0.78;
        }

        return { speedFactor, reason };
    }

    /**
     * Applies road sign rules at (tileX, tileY) when choosing the vehicle's next tile.
     * Always falls back safely to an available driveable neighbor if the requested turn
     * does not connect to a road tile, preventing vehicles from getting stuck or vanishing.
     */
    resolveDirectionalTurn(tileX, tileY, currentDir, previousTile, allNeighbors) {
        if (!allNeighbors || allNeighbors.length === 0) {
            return {
                nextTile: null,
                mustStop: false,
                stopDuration: 0,
                appliedSignType: null
            };
        }

        const sign = this.getSignAt(tileX, tileY);
        const nonReverseNeighbors = allNeighbors.filter(n => !(
            previousTile &&
            n.x === previousTile.x &&
            n.y === previousTile.y
        ));
        const defaultPool = nonReverseNeighbors.length > 0 ? nonReverseNeighbors : allNeighbors;

        const pickMatching = (pool, dir) => {
            if (!dir) return null;
            return pool.find(n => (n.x - tileX) === dir.x && (n.y - tileY) === dir.y) || null;
        };

        if (!sign) {
            return {
                nextTile: null,
                mustStop: false,
                stopDuration: 0,
                appliedSignType: null
            };
        }

        sign.lastActionTime = Date.now();

        if (sign.type === 'stop-sign') {
            const cond = sign.condition ?? 100;
            return {
                nextTile: null,
                mustStop: true,
                stopDuration: cond >= 30 ? 1.6 : 1.0,
                appliedSignType: 'stop-sign'
            };
        }

        if (sign.type === 'left-turn-sign') {
            const relativeLeft = pickMatching(defaultPool, rotateDirectionLeft(currentDir));
            const explicitFacing = pickMatching(defaultPool, getDirectionVector(sign.rotation));
            return {
                nextTile: relativeLeft || explicitFacing || null,
                mustStop: false,
                stopDuration: 0,
                appliedSignType: 'left-turn-sign'
            };
        }

        if (sign.type === 'right-turn-sign') {
            const relativeRight = pickMatching(defaultPool, rotateDirectionRight(currentDir));
            const explicitFacing = pickMatching(defaultPool, getDirectionVector(sign.rotation));
            return {
                nextTile: relativeRight || explicitFacing || null,
                mustStop: false,
                stopDuration: 0,
                appliedSignType: 'right-turn-sign'
            };
        }

        if (sign.type === 'straight-ahead-sign') {
            const straight = pickMatching(defaultPool, currentDir);
            const explicitFacing = pickMatching(defaultPool, getDirectionVector(sign.rotation));
            return {
                nextTile: straight || explicitFacing || null,
                mustStop: false,
                stopDuration: 0,
                appliedSignType: 'straight-ahead-sign'
            };
        }

        if (sign.type === 'u-turn-sign') {
            const reverseTarget = pickMatching(allNeighbors, reverseDirection(currentDir));
            return {
                nextTile: reverseTarget || null,
                mustStop: false,
                stopDuration: 0,
                appliedSignType: 'u-turn-sign'
            };
        }

        return {
            nextTile: null,
            mustStop: false,
            stopDuration: 0,
            appliedSignType: sign.type
        };
    }

    // --------------------------------------------------
    // PEDESTRIAN CROSSWALK SIMULATION
    // --------------------------------------------------

    spawnPedestrianOnCrosswalk() {
        if (this.crosswalks.size === 0 || this.pedestrians.length >= this.maxPedestrians) {
            return false;
        }

        const crosswalkList = Array.from(this.crosswalks.values());
        const cw = crosswalkList[Math.floor(Math.random() * crosswalkList.length)];
        const cwKey = this.key(cw.x, cw.y);

        // Keep crossings natural (at most 2 pedestrians per crosswalk at once).
        const alreadyThere = this.pedestrians.filter(p => p.crosswalkKey === cwKey).length;
        if (alreadyThere >= 2) {
            return false;
        }

        const size = this.tileSize;
        const cx = cw.x * size + size / 2;
        const cy = cw.y * size + size / 2;
        const span = size * 0.46;
        const forward = Math.random() < 0.5 ? 1 : -1;

        let startX = cx;
        let startY = cy;
        let endX = cx;
        let endY = cy;

        if (cw.rotation === 0) {
            // Walk horizontally across a vertical (North-South) road
            startX = cx - span * forward;
            endX = cx + span * forward;
            startY = cy + (Math.random() - 0.5) * 6;
            endY = startY;
        } else {
            // Walk vertically across a horizontal (East-West) road
            startY = cy - span * forward;
            endY = cy + span * forward;
            startX = cx + (Math.random() - 0.5) * 6;
            endX = startX;
        }

        const assetChoice = PEDESTRIAN_ASSETS[Math.floor(Math.random() * PEDESTRIAN_ASSETS.length)];
        let sprite = null;
        if (this.scene?.add?.image) {
            const textureKey = this.resolveTextureKey(assetChoice.key);
            if (textureKey) {
                sprite = this.scene.add.image(startX, startY, textureKey);
                const h = assetChoice.key === 'pedestrian-child' ? 14 : 18;
                const aspect = sprite.width && sprite.height ? sprite.width / sprite.height : 0.55;
                sprite.setDisplaySize(Math.max(8, Math.round(h * aspect)), h);
                sprite.setOrigin(0.5, 0.9);
                sprite.setFlipX(endX < startX);
                sprite.setDepth(6.8 + (cw.y * 0.001));
            }
        }

        this.pedestrians.push({
            crosswalkKey: cwKey,
            tileX: cw.x,
            tileY: cw.y,
            x: startX,
            y: startY,
            endX,
            endY,
            speed: 14 + Math.random() * 8,
            progress: 0,
            totalDist: Math.max(1, Math.hypot(endX - startX, endY - startY)),
            sprite
        });

        return true;
    }

    updatePedestrians(deltaSeconds) {
        this.pedestrians = this.pedestrians.filter(ped => {
            if (!this.crosswalks.has(ped.crosswalkKey)) {
                if (ped.sprite) ped.sprite.destroy();
                return false;
            }

            const dx = ped.endX - ped.x;
            const dy = ped.endY - ped.y;
            const dist = Math.hypot(dx, dy);
            const step = ped.speed * deltaSeconds;

            if (dist <= step || dist === 0) {
                if (ped.sprite) ped.sprite.destroy();
                return false;
            }

            ped.x += (dx / dist) * step;
            ped.y += (dy / dist) * step;

            if (ped.sprite) {
                ped.sprite.setPosition(ped.x, ped.y);
            }

            return true;
        });
    }

    // --------------------------------------------------
    // WEATHERING, MAINTENANCE WORKER & ENFORCER SIMULATION
    // --------------------------------------------------

    getWearMultiplier() {
        const condition = this.weather?.getCondition?.() || 'clear';
        if (condition === 'heavy-rain') return this.heavyRainWearMultiplier;
        if (condition === 'light-rain') return this.rainWearMultiplier;
        return 1.0;
    }

    updateMaintenanceAndWear(deltaSeconds) {
        const wear = this.baseWearRate * this.getWearMultiplier() * deltaSeconds;
        let crosswalkChanged = false;

        // Gentle wear on signs, crosswalks, and road bumps (floors at 25% so nothing vanishes).
        for (const sign of this.signs.values()) {
            sign.condition = Math.max(25, (sign.condition ?? 100) - wear);
        }

        for (const cw of this.crosswalks.values()) {
            const prev = Math.round(cw.condition / 10);
            cw.condition = Math.max(25, (cw.condition ?? 100) - wear);
            if (Math.round(cw.condition / 10) !== prev) {
                crosswalkChanged = true;
            }
        }

        if (this.roads?.roads) {
            for (const road of this.roads.roads.values()) {
                if (road.type === 'hump') {
                    road.condition = Math.max(25, (road.condition ?? 100) - wear * 0.7);
                }
            }
        }

        // Road Maintenance Workers restore nearby equipment.
        for (const worker of this.workers.values()) {
            if (worker.type !== 'road-maintenance-worker') {
                continue;
            }

            worker.repairing = false;
            worker.activeTargetKey = null;

            const targets = [];

            for (const sign of this.signs.values()) {
                const dist = Math.abs(sign.x - worker.x) + Math.abs(sign.y - worker.y);
                if (dist <= this.maintenanceRadius && sign.condition < 99.5) {
                    targets.push({ kind: 'sign', ref: sign, dist });
                }
            }

            for (const cw of this.crosswalks.values()) {
                const dist = Math.abs(cw.x - worker.x) + Math.abs(cw.y - worker.y);
                if (dist <= this.maintenanceRadius && cw.condition < 99.5) {
                    targets.push({ kind: 'crosswalk', ref: cw, dist });
                }
            }

            if (this.roads?.roads) {
                for (const road of this.roads.roads.values()) {
                    if (road.type !== 'hump') continue;
                    const cond = road.condition ?? 100;
                    const dist = Math.abs(road.x - worker.x) + Math.abs(road.y - worker.y);
                    if (dist <= this.maintenanceRadius && cond < 99.5) {
                        targets.push({ kind: 'hump', ref: road, dist });
                    }
                }
            }

            if (targets.length > 0) {
                targets.sort((a, b) => (a.ref.condition ?? 100) - (b.ref.condition ?? 100));
                const target = targets[0];
                const before = target.ref.condition ?? 100;
                const after = Math.min(100, before + this.maintenanceRepairRate * deltaSeconds);
                target.ref.condition = after;
                worker.repairing = true;
                worker.activeTargetKey = this.key(target.ref.x, target.ref.y);

                if (target.kind === 'crosswalk' && Math.round(after / 10) !== Math.round(before / 10)) {
                    crosswalkChanged = true;
                }
                if (after >= 100 && before < 100) {
                    worker.servicedCount += 1;
                }
            }
        }

        if (crosswalkChanged) {
            this.redrawCrosswalks();
        }
    }

    updateEnforcers(delta) {
        for (const worker of this.workers.values()) {
            if (worker.type !== 'traffic-enforcer') {
                continue;
            }
            worker.phaseTimer += delta;
            if (worker.phaseTimer >= this.enforcerPhaseDuration) {
                worker.phaseTimer %= this.enforcerPhaseDuration;
                worker.phase = worker.phase === 'ns' ? 'ew' : 'ns';
            }
        }
    }

    // --------------------------------------------------
    // MAIN UPDATE & OVERLAY RENDER
    // --------------------------------------------------

    update(time, delta) {
        if (this.destroyed) {
            return;
        }

        const safeDelta = Number.isFinite(delta) ? Math.max(0, Math.min(delta, 250)) : 16.67;
        const deltaSeconds = safeDelta / 1000;

        this.updateEnforcers(safeDelta);
        this.updateMaintenanceAndWear(deltaSeconds);

        this.pedestrianSpawnTimer += safeDelta;
        if (this.pedestrianSpawnTimer >= this.pedestrianSpawnInterval) {
            this.pedestrianSpawnTimer %= this.pedestrianSpawnInterval;
            this.spawnPedestrianOnCrosswalk();
        }

        this.updatePedestrians(deltaSeconds);
        this.renderOverlays(time || 0);
    }

    renderOverlays(time = 0) {
        if (!this.overlayGraphics || this.destroyed) {
            return;
        }

        this.overlayGraphics.clear();

        const size = this.tileSize;
        const pulse = 0.5 + 0.5 * Math.sin(time * 0.006);

        // Traffic Enforcer signal indicators & Road Maintenance Worker activity ring.
        for (const worker of this.workers.values()) {
            const cx = worker.x * size + size / 2;
            const cy = worker.y * size + size / 2;

            if (worker.type === 'traffic-enforcer') {
                const isNS = worker.phase === 'ns';
                // Green bar shows active GO axis, red dots mark held axis.
                this.overlayGraphics.fillStyle(0x4be07d, 0.72 + pulse * 0.22);
                if (isNS) {
                    this.overlayGraphics.fillRect(cx - 2, cy - size * 0.44, 4, 6);
                    this.overlayGraphics.fillRect(cx - 2, cy + size * 0.44 - 6, 4, 6);
                    this.overlayGraphics.fillStyle(0xeb4d4b, 0.85);
                    this.overlayGraphics.fillCircle(cx - size * 0.40, cy, 2.5);
                    this.overlayGraphics.fillCircle(cx + size * 0.40, cy, 2.5);
                } else {
                    this.overlayGraphics.fillRect(cx - size * 0.44, cy - 2, 6, 4);
                    this.overlayGraphics.fillRect(cx + size * 0.44 - 6, cy - 2, 6, 4);
                    this.overlayGraphics.fillStyle(0xeb4d4b, 0.85);
                    this.overlayGraphics.fillCircle(cx, cy - size * 0.40, 2.5);
                    this.overlayGraphics.fillCircle(cx, cy + size * 0.40, 2.5);
                }
            } else if (worker.type === 'road-maintenance-worker' && worker.repairing && worker.activeTargetKey) {
                const [tx, ty] = worker.activeTargetKey.split(',').map(Number);
                const targetCx = tx * size + size / 2;
                const targetCy = ty * size + size / 2;
                this.overlayGraphics.lineStyle(1.5, 0x72e088, 0.45 + pulse * 0.35);
                this.overlayGraphics.lineBetween(cx, cy, targetCx, targetCy);
                this.overlayGraphics.strokeCircle(targetCx, targetCy, 8 + pulse * 3);
            }

            // Subtle idle bob on worker sprites so they feel alive.
            if (worker.sprite) {
                const bob = Math.sin(time * 0.004 + worker.bobOffset) * 1.2;
                const onRoad = this.isDriveableRoad(worker.x, worker.y);
                const baseCy = worker.y * size + size * 0.90;
                const offsetX = onRoad ? -size * 0.30 : 0;
                worker.sprite.setPosition(cx + offsetX, baseCy + bob);
            }
        }

        // Low-condition warning pip on heavily weathered signs (< 55%).
        for (const sign of this.signs.values()) {
            const cond = sign.condition ?? 100;
            if (cond < 55) {
                const sx = sign.x * size + size - 6;
                const sy = sign.y * size + 6;
                this.overlayGraphics.fillStyle(0xf5a623, 0.85);
                this.overlayGraphics.fillCircle(sx, sy, 3);
            }
        }

        // Fallback pedestrian circles if textures didn't load.
        for (const ped of this.pedestrians) {
            if (!ped.sprite) {
                this.overlayGraphics.fillStyle(0xf5e6cc, 1);
                this.overlayGraphics.fillCircle(ped.x, ped.y, 3);
                this.overlayGraphics.lineStyle(1, 0x222222, 1);
                this.overlayGraphics.strokeCircle(ped.x, ped.y, 3);
            }
        }
    }

    // --------------------------------------------------
    // STATS & CLEANUP
    // --------------------------------------------------

    getStats() {
        const signsByType = {};
        let conditionSum = 0;
        let conditionCount = 0;

        for (const sign of this.signs.values()) {
            signsByType[sign.type] = (signsByType[sign.type] || 0) + 1;
            conditionSum += sign.condition ?? 100;
            conditionCount += 1;
        }

        for (const cw of this.crosswalks.values()) {
            conditionSum += cw.condition ?? 100;
            conditionCount += 1;
        }

        const workersByType = {};
        for (const worker of this.workers.values()) {
            workersByType[worker.type] = (workersByType[worker.type] || 0) + 1;
        }

        return {
            totalSigns: this.signs.size,
            signsByType,
            crosswalks: this.crosswalks.size,
            totalWorkers: this.workers.size,
            workersByType,
            activePedestrians: this.pedestrians.length,
            averageCondition: conditionCount > 0 ? Math.round(conditionSum / conditionCount) : 100
        };
    }

    destroy() {
        if (this.destroyed) {
            return;
        }

        this.destroyed = true;

        for (const sign of this.signs.values()) {
            if (sign.sprite) sign.sprite.destroy();
        }
        this.signs.clear();

        for (const cw of this.crosswalks.values()) {
            if (cw.sprite) cw.sprite.destroy();
        }
        this.crosswalks.clear();

        for (const worker of this.workers.values()) {
            if (worker.sprite) worker.sprite.destroy();
        }
        this.workers.clear();

        for (const ped of this.pedestrians) {
            if (ped.sprite) ped.sprite.destroy();
        }
        this.pedestrians = [];

        if (this.crosswalkGraphics) {
            this.crosswalkGraphics.destroy();
            this.crosswalkGraphics = null;
        }

        if (this.overlayGraphics) {
            this.overlayGraphics.destroy();
            this.overlayGraphics = null;
        }

        this.trimmedTextureCache.clear();
        this.roads = null;
        this.weather = null;
        this.scene = null;
    }
}
