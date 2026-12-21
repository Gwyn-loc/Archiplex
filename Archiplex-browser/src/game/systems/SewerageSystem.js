import {
    SEWERAGE_CATALOG,
    isSewerageEquipmentType,
    isSewerWorkerType
} from './SewerageConfig.js';

export default class SewerageSystem {
    constructor(scene, tileSize, infrastructure = null, drainage = null, weather = null) {
        this.scene = scene;
        this.tileSize = tileSize;
        this.infrastructure = infrastructure;
        this.drainage = drainage;
        this.weather = weather;

        this.destroyed = false;

        // Independent overlay layers so equipment and personnel coexist cleanly
        // with underground pipes, manholes, drains, and roads.
        this.equipment = new Map();
        this.workers = new Map();

        // Per-structure health & diagnostic metadata keyed by "x,y".
        // Stores: condition, debris, sludge, crack, rootIntrusion, blocked, lined, inspected, lastIssue
        this.states = new Map();

        // Simulation tuning
        this.equipmentRadius = 3;
        this.workerRadius = 3;
        this.baseWearRate = 0.25; // condition points / sec
        this.rainDebrisRate = 1.6; // debris / sec during rain
        this.sludgeAccumulationRate = 0.5; // sludge / sec in sewer structures

        // Active visual links (e.g. bypass pump redirection lines)
        this.activeLinks = [];

        this.overlayGraphics = scene?.add?.graphics ? scene.add.graphics() : null;
        if (this.overlayGraphics) {
            this.overlayGraphics.setDepth(6.4);
        }

        this.trimmedTextureCache = new Map();
    }

    // --------------------------------------------------
    // BASIC HELPERS
    // --------------------------------------------------

    key(x, y) {
        return `${x},${y}`;
    }

    setInfrastructure(infrastructure) {
        this.infrastructure = infrastructure;
    }

    setDrainage(drainage) {
        this.drainage = drainage;
    }

    setWeather(weather) {
        this.weather = weather;
    }

    getStructures() {
        return this.infrastructure?.structures || new Map();
    }

    getEquipmentAt(x, y) {
        return this.equipment.get(this.key(x, y)) || null;
    }

    getWorkerAt(x, y) {
        return this.workers.get(this.key(x, y)) || null;
    }

    getState(key) {
        if (!this.states.has(key)) {
            this.states.set(key, {
                condition: 100,
                debris: 0,
                sludge: 0,
                crack: false,
                rootIntrusion: false,
                blocked: false,
                lined: false,
                inspected: false,
                lastIssue: null
            });
        }
        return this.states.get(key);
    }

    hasAnyAt(x, y) {
        return Boolean(this.getEquipmentAt(x, y) || this.getWorkerAt(x, y));
    }

    getFeaturesAt(x, y) {
        const key = this.key(x, y);
        return {
            structure: this.getStructures().get(key) || null,
            equipment: this.equipment.get(key) || null,
            worker: this.workers.get(key) || null,
            state: this.states.get(key) || null
        };
    }

    // --------------------------------------------------
    // TEXTURE RESOLUTION (TRIMMED SPRITES + SAFE FALLBACK)
    // --------------------------------------------------

    resolveTextureKey(sourceKey, fallbackType = null) {
        if (!this.scene?.textures) {
            return null;
        }

        if (sourceKey) {
            const cached = this.trimmedTextureCache.get(sourceKey);
            if (cached && this.scene.textures.exists(cached)) {
                return cached;
            }

            if (this.scene.textures.exists(sourceKey)) {
                this.trimmedTextureCache.set(sourceKey, sourceKey);
                return sourceKey;
            }
        }

        if (fallbackType) {
            return this.ensureFallbackTexture(fallbackType);
        }

        return null;
    }

    ensureFallbackTexture(type) {
        const key = `sewerage-fallback-${type}`;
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

            const entry = SEWERAGE_CATALOG[type];
            const hex = entry
                ? `#${entry.color.toString(16).padStart(6, '0')}`
                : '#7a8a8e';

            if (isSewerWorkerType(type)) {
                // Worker silhouette (distinct from equipment)
                ctx.fillStyle = '#182022';
                ctx.fillRect(10, 6, 12, 22);
                ctx.fillStyle = hex;
                ctx.fillRect(11, 13, 10, 14);
                // Hard hat
                ctx.fillStyle = type === 'sewer-maintenance-worker' ? '#4ad48a' : '#f0943a';
                ctx.fillRect(11, 5, 10, 5);
                // Face
                ctx.fillStyle = '#f2d0b4';
                ctx.fillRect(12, 10, 8, 4);
                // Reflective vest stripe
                ctx.fillStyle = '#f4f07a';
                ctx.fillRect(11, 18, 10, 2);
            } else if (type === 'hydro-jetting-truck' || type === 'sewer-vacuum-truck') {
                // Service truck icon
                ctx.fillStyle = '#202629';
                ctx.fillRect(3, 12, 26, 13);
                ctx.fillStyle = hex;
                ctx.fillRect(4, 13, 18, 10);
                ctx.fillStyle = '#d7e3ea';
                ctx.fillRect(22, 15, 6, 7);
                ctx.fillStyle = '#111111';
                ctx.beginPath();
                ctx.arc(9, 25, 3, 0, Math.PI * 2);
                ctx.arc(23, 25, 3, 0, Math.PI * 2);
                ctx.fill();
            } else if (type === 'sewer-inspection-camera') {
                ctx.fillStyle = '#1e282d';
                ctx.fillRect(7, 10, 18, 12);
                ctx.fillStyle = hex;
                ctx.fillRect(8, 11, 16, 10);
                ctx.fillStyle = '#8ef5ff';
                ctx.beginPath();
                ctx.arc(16, 16, 4, 0, Math.PI * 2);
                ctx.fill();
            } else {
                // Pipe lining equipment / bypass pump
                ctx.fillStyle = '#22282a';
                ctx.fillRect(6, 9, 20, 14);
                ctx.fillStyle = hex;
                ctx.fillRect(7, 10, 18, 12);
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 1.5;
                ctx.strokeRect(7, 10, 18, 12);
            }

            texture.refresh();
            return key;
        } catch {
            return null;
        }
    }

    // --------------------------------------------------
    // PLACEMENT, ROTATION, REMOVAL
    // --------------------------------------------------

    placeAt(tileX, tileY, type, rotation = 0) {
        if (this.destroyed || !SEWERAGE_CATALOG[type]) {
            return false;
        }

        if (isSewerageEquipmentType(type)) {
            return this.placeEquipmentAt(tileX, tileY, type, rotation);
        }

        if (isSewerWorkerType(type)) {
            return this.placeWorkerAt(tileX, tileY, type, rotation);
        }

        return false;
    }

    placeEquipmentAt(tileX, tileY, type, rotation = 0) {
        const key = this.key(tileX, tileY);
        const existing = this.equipment.get(key);
        const normalizedRot = ((rotation % 360) + 360) % 360;

        if (existing && existing.type === type && existing.rotation === normalizedRot) {
            return false;
        }

        if (existing?.sprite) {
            existing.sprite.destroy();
        }

        const item = {
            x: tileX,
            y: tileY,
            type,
            rotation: normalizedRot,
            condition: 100,
            active: false,
            servicedCount: 0,
            sprite: null
        };

        this.createSprite(item, 'equipment');
        this.equipment.set(key, item);
        return true;
    }

    placeWorkerAt(tileX, tileY, type, rotation = 0) {
        const key = this.key(tileX, tileY);
        const existing = this.workers.get(key);
        const normalizedRot = ((rotation % 360) + 360) % 360;

        if (existing && existing.type === type && existing.rotation === normalizedRot) {
            return false;
        }

        if (existing?.sprite) {
            existing.sprite.destroy();
        }

        const worker = {
            x: tileX,
            y: tileY,
            type,
            rotation: normalizedRot,
            active: false,
            servicedCount: 0,
            sprite: null
        };

        this.createSprite(worker, 'worker');
        this.workers.set(key, worker);
        return true;
    }

    removeAt(tileX, tileY, layer = null) {
        if (this.destroyed) {
            return false;
        }

        const key = this.key(tileX, tileY);

        if ((layer === null || layer === 'worker') && this.workers.has(key)) {
            const worker = this.workers.get(key);
            if (worker.sprite) worker.sprite.destroy();
            this.workers.delete(key);
            return true;
        }

        if ((layer === null || layer === 'equipment') && this.equipment.has(key)) {
            const item = this.equipment.get(key);
            if (item.sprite) item.sprite.destroy();
            this.equipment.delete(key);
            return true;
        }

        return false;
    }

    createSprite(entity, kind) {
        if (!this.scene?.add?.image) {
            return;
        }

        const entry = SEWERAGE_CATALOG[entity.type];
        const textureKey = this.resolveTextureKey(entry?.textureKey, entity.type);
        if (!textureKey) {
            return;
        }

        const cx = entity.x * this.tileSize + this.tileSize / 2;
        const cy = entity.y * this.tileSize + this.tileSize * (kind === 'worker' ? 0.9 : 0.85);
        const sprite = this.scene.add.image(cx, cy, textureKey);
        const targetHeight = kind === 'worker' ? 30 : 28;
        const aspect = sprite.width && sprite.height ? sprite.width / sprite.height : 1;
        sprite.setDisplaySize(Math.max(16, Math.round(targetHeight * aspect)), targetHeight);
        sprite.setOrigin(0.5, 1);
        sprite.setDepth((kind === 'worker' ? 8.2 : 7.8) + entity.y * 0.001);
        entity.sprite = sprite;
    }

    // --------------------------------------------------
    // SIMULATION LOGIC
    // --------------------------------------------------

    getNearbyStructures(tileX, tileY, radius = 3) {
        const results = [];
        for (const [key, structure] of this.getStructures()) {
            const dist = Math.abs(structure.x - tileX) + Math.abs(structure.y - tileY);
            if (dist <= radius) {
                results.push({ key, structure, dist });
            }
        }
        return results.sort((a, b) => a.dist - b.dist);
    }

    updateStructureConditions(deltaSeconds) {
        const rainfall = this.weather?.getRainfall ? this.weather.getRainfall() : 0;
        const structures = this.getStructures();

        // Drop state entries for removed structures
        for (const key of this.states.keys()) {
            if (!structures.has(key)) {
                this.states.delete(key);
            }
        }

        for (const [key, structure] of structures) {
            const state = this.getState(key);
            const wearMultiplier = state.lined ? 0.35 : 1;
            const rainFactor = rainfall > 0 ? 1 + rainfall * 0.8 : 1;

            state.condition = Math.max(
                0,
                state.condition - this.baseWearRate * wearMultiplier * rainFactor * deltaSeconds
            );

            // Accumulate debris during rain or in catch basins / grates
            if (rainfall > 0 && (structure.type === 'drain' || structure.type === 'drainage-grate' || structure.type === 'catch-basin' || structure.type === 'storm-pipe')) {
                state.debris = Math.min(100, state.debris + this.rainDebrisRate * rainfall * deltaSeconds);
            }

            // Accumulate sludge in sewer pipes, manholes, cleanouts
            if (structure.type === 'sewer-pipe' || structure.type === 'sewer-branch' || structure.type === 'manhole' || structure.type === 'sewer-cleanout') {
                state.sludge = Math.min(100, state.sludge + this.sludgeAccumulationRate * deltaSeconds);
            }

            if (state.condition < 45 && !state.lined) {
                state.crack = true;
            }
            if (state.debris > 75 || state.sludge > 80 || state.rootIntrusion) {
                state.blocked = true;
                structure.blocked = true;
            } else {
                state.blocked = false;
                structure.blocked = false;
            }
        }
    }

    runEquipment(deltaSeconds) {
        this.activeLinks = [];

        for (const item of this.equipment.values()) {
            item.active = false;
            const nearby = this.getNearbyStructures(item.x, item.y, this.equipmentRadius);
            if (nearby.length === 0) continue;

            if (item.type === 'sewer-inspection-camera') {
                // Detects cracks, blockages, and root intrusion inside pipes
                for (const target of nearby) {
                    const st = this.getState(target.key);
                    st.inspected = true;
                    if (st.crack) st.lastIssue = 'crack';
                    else if (st.rootIntrusion) st.lastIssue = 'root-intrusion';
                    else if (st.blocked) st.lastIssue = 'blockage';
                    else st.lastIssue = 'ok';
                    item.active = true;
                }
            } else if (item.type === 'hydro-jetting-truck') {
                // Uses high-pressure water to remove accumulated debris and blockages
                for (const target of nearby) {
                    const st = this.getState(target.key);
                    if (st.debris > 0 || st.rootIntrusion || st.blocked) {
                        st.debris = Math.max(0, st.debris - 35 * deltaSeconds);
                        if (st.debris < 25) {
                            st.rootIntrusion = false;
                            st.blocked = false;
                            target.structure.blocked = false;
                        }
                        item.active = true;
                        item.servicedCount++;
                        break;
                    }
                }
            } else if (item.type === 'sewer-vacuum-truck') {
                // Removes sludge, debris, and excess wastewater from drains and manholes
                for (const target of nearby) {
                    const st = this.getState(target.key);
                    const waterLevel = this.drainage?.getWater ? this.drainage.getWater(target.key) : 0;
                    if (st.sludge > 0 || st.debris > 0 || waterLevel > 70) {
                        st.sludge = Math.max(0, st.sludge - 32 * deltaSeconds);
                        st.debris = Math.max(0, st.debris - 20 * deltaSeconds);
                        if (this.drainage?.setWater && waterLevel > 50) {
                            this.drainage.setWater(target.key, waterLevel - 22 * deltaSeconds);
                        }
                        item.active = true;
                        item.servicedCount++;
                        break;
                    }
                }
            } else if (item.type === 'pipe-lining-equipment') {
                // Repairs damaged pipes by installing a reinforced liner inside existing pipes
                for (const target of nearby) {
                    const st = this.getState(target.key);
                    const isPipe = target.structure.type === 'sewer-pipe' ||
                        target.structure.type === 'sewer-branch' ||
                        target.structure.type === 'storm-pipe';
                    if (isPipe && (!st.lined || st.crack || st.condition < 85)) {
                        st.condition = Math.min(100, st.condition + 28 * deltaSeconds);
                        if (st.condition >= 95) {
                            st.crack = false;
                            st.lined = true;
                        }
                        item.active = true;
                        item.servicedCount++;
                        break;
                    }
                }
            } else if (item.type === 'bypass-pump') {
                // Temporarily redirects wastewater around damaged or blocked sewer sections
                const blockedTarget = nearby.find(t => this.getState(t.key).blocked || this.getState(t.key).crack);
                const healthyTarget = nearby.find(t => !this.getState(t.key).blocked && (!blockedTarget || t.key !== blockedTarget.key));
                if (blockedTarget && healthyTarget && this.drainage?.getWater && this.drainage?.setWater) {
                    const available = this.drainage.getWater(blockedTarget.key);
                    if (available > 0) {
                        const transfer = Math.min(available, 20 * deltaSeconds);
                        this.drainage.setWater(blockedTarget.key, available - transfer);
                        this.drainage.setWater(healthyTarget.key, this.drainage.getWater(healthyTarget.key) + transfer);
                    }
                    this.activeLinks.push({
                        fromX: blockedTarget.structure.x,
                        fromY: blockedTarget.structure.y,
                        toX: healthyTarget.structure.x,
                        toY: healthyTarget.structure.y
                    });
                    item.active = true;
                }
            }
        }
    }

    runWorkers(deltaSeconds) {
        for (const worker of this.workers.values()) {
            worker.active = false;
            const nearby = this.getNearbyStructures(worker.x, worker.y, this.workerRadius);

            if (worker.type === 'sewer-maintenance-worker') {
                // Handles cleaning, inspections, and routine maintenance
                for (const target of nearby) {
                    const st = this.getState(target.key);
                    st.inspected = true;
                    if (st.debris > 0 || st.sludge > 0 || st.condition < 90) {
                        st.debris = Math.max(0, st.debris - 14 * deltaSeconds);
                        st.sludge = Math.max(0, st.sludge - 14 * deltaSeconds);
                        st.condition = Math.min(100, st.condition + 6 * deltaSeconds);
                        worker.active = true;
                        worker.servicedCount++;
                        break;
                    }
                }
            } else if (worker.type === 'sewer-repair-worker') {
                // Handles damaged pipes, structural repairs, and equipment replacement
                for (const target of nearby) {
                    const st = this.getState(target.key);
                    if (st.condition < 95 || st.crack || st.rootIntrusion) {
                        st.condition = Math.min(100, st.condition + 22 * deltaSeconds);
                        if (st.condition >= 60) {
                            st.crack = false;
                            st.rootIntrusion = false;
                        }
                        worker.active = true;
                        worker.servicedCount++;
                        break;
                    }
                }

                // Also repair nearby equipment
                for (const eq of this.equipment.values()) {
                    const dist = Math.abs(eq.x - worker.x) + Math.abs(eq.y - worker.y);
                    if (dist <= this.workerRadius && eq.condition < 100) {
                        eq.condition = Math.min(100, eq.condition + 20 * deltaSeconds);
                        worker.active = true;
                    }
                }
            }
        }
    }

    update(time, delta) {
        if (this.destroyed) {
            return;
        }

        const deltaSeconds = Math.min((delta || 16) / 1000, 0.1);
        this.updateStructureConditions(deltaSeconds);
        this.runEquipment(deltaSeconds);
        this.runWorkers(deltaSeconds);
        this.renderOverlays();
    }

    renderOverlays() {
        if (!this.overlayGraphics || this.destroyed) {
            return;
        }

        this.overlayGraphics.clear();
        const size = this.tileSize;

        // Draw bypass pump redirection lines
        if (this.activeLinks.length > 0) {
            this.overlayGraphics.lineStyle(2.5, 0xf2b632, 0.9);
            for (const link of this.activeLinks) {
                this.overlayGraphics.lineBetween(
                    link.fromX * size + size / 2,
                    link.fromY * size + size / 2,
                    link.toX * size + size / 2,
                    link.toY * size + size / 2
                );
            }
        }

        // Draw subtle status dots on blocked / cracked / lined structures
        for (const [key, state] of this.states) {
            const structure = this.getStructures().get(key);
            if (!structure) continue;
            const cx = structure.x * size + size - 6;
            const cy = structure.y * size + 6;

            if (state.blocked) {
                this.overlayGraphics.fillStyle(0xe74c3c, 0.95);
                this.overlayGraphics.fillCircle(cx, cy, 4);
            } else if (state.crack) {
                this.overlayGraphics.fillStyle(0xf39c12, 0.95);
                this.overlayGraphics.fillCircle(cx, cy, 3.5);
            } else if (state.lined) {
                this.overlayGraphics.fillStyle(0x2ecc71, 0.9);
                this.overlayGraphics.fillCircle(cx, cy, 3);
            }
        }

        // Draw subtle activity rings under active equipment/workers
        for (const item of this.equipment.values()) {
            if (!item.active) continue;
            this.overlayGraphics.lineStyle(1.5, 0x4fd1c5, 0.75);
            this.overlayGraphics.strokeCircle(
                item.x * size + size / 2,
                item.y * size + size / 2,
                size * 0.42
            );
        }

        for (const worker of this.workers.values()) {
            if (!worker.active) continue;
            const ringColor = worker.type === 'sewer-maintenance-worker' ? 0x48bb78 : 0xed8936;
            this.overlayGraphics.lineStyle(1.5, ringColor, 0.8);
            this.overlayGraphics.strokeCircle(
                worker.x * size + size / 2,
                worker.y * size + size / 2,
                size * 0.4
            );
        }
    }

    getSummary() {
        let blocked = 0;
        let cracked = 0;
        let lined = 0;
        let inspected = 0;
        for (const st of this.states.values()) {
            if (st.blocked) blocked++;
            if (st.crack) cracked++;
            if (st.lined) lined++;
            if (st.inspected) inspected++;
        }
        return {
            equipmentCount: this.equipment.size,
            workerCount: this.workers.size,
            blocked,
            cracked,
            lined,
            inspected
        };
    }

    destroy() {
        if (this.destroyed) {
            return;
        }
        this.destroyed = true;

        for (const item of this.equipment.values()) {
            if (item.sprite) item.sprite.destroy();
        }
        this.equipment.clear();

        for (const worker of this.workers.values()) {
            if (worker.sprite) worker.sprite.destroy();
        }
        this.workers.clear();

        this.states.clear();
        this.activeLinks = [];

        if (this.overlayGraphics) {
            this.overlayGraphics.destroy();
            this.overlayGraphics = null;
        }
    }
}
