<<<<<<< Updated upstream
=======
// Upgraded from og files/AIVehicleAgent.cs and og files/TrafficDemo.cs
// Features:
// - 4 vehicle classes (Motorcycle, Car, Bus, Truck) with distinct sprites & physics
// - Right-hand-lane waypoint navigation with smooth quadratic Bezier curves on turns
// - Weighted turn decision: 60% chance to go straight, 40% chance to turn
// - Following distance & obstruction braking with dual-tone horn request callback
// - Hazard blinker lights when stopped or affected by TrafficProblemController incidents
// - Less frequent auto-spawning (default 10s interval, max 10 vehicles)

import audioManager from './AudioManager.js';

export const VEHICLE_CLASSES = {
    MOTORCYCLE: 'Motorcycle',
    CAR: 'Car',
    BUS: 'Bus',
    TRUCK: 'Truck'
};

export const VEHICLE_DIMENSIONS = {
    [VEHICLE_CLASSES.MOTORCYCLE]: {
        width: 5.5,
        length: 11,
        speedMultiplier: 1.08,
        acceleration: 70,
        braking: 120,
        colors: [0xf28c1f, 0xe03c31, 0x2a9d8f, 0xf4d35e]
    },
    [VEHICLE_CLASSES.CAR]: {
        width: 9.5,
        length: 17,
        speedMultiplier: 1.0,
        acceleration: 52,
        braking: 98,
        colors: [0xe6c65c, 0xd65b4a, 0x5d91c9, 0xe4e4dc, 0x4b5563, 0x75a66a]
    },
    [VEHICLE_CLASSES.BUS]: {
        width: 11,
        length: 26,
        speedMultiplier: 0.86,
        acceleration: 30,
        braking: 76,
        colors: [0x2eaee8, 0x3b9a66, 0xe9b44c]
    },
    [VEHICLE_CLASSES.TRUCK]: {
        width: 11.5,
        length: 28,
        speedMultiplier: 0.82,
        acceleration: 26,
        braking: 70,
        colors: [0xd64f3d, 0x6b7280, 0x457b9d, 0xc97b36]
    }
};

function pickRandomVehicleClass() {
    const r = Math.random();
    if (r < 0.30) return VEHICLE_CLASSES.MOTORCYCLE;
    if (r < 0.70) return VEHICLE_CLASSES.CAR;
    if (r < 0.85) return VEHICLE_CLASSES.BUS;
    return VEHICLE_CLASSES.TRUCK;
}

function evalQuadBezier(p0, p1, p2, t) {
    const u = 1 - t;
    return {
        x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x,
        y: u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y
    };
}

function evalQuadBezierTangent(p0, p1, p2, t) {
    return {
        x: 2 * (1 - t) * (p1.x - p0.x) + 2 * t * (p2.x - p1.x),
        y: 2 * (1 - t) * (p1.y - p0.y) + 2 * t * (p2.y - p1.y)
    };
}

function dist(a, b) {
    return Math.hypot(b.x - a.x, b.y - a.y);
}

class VehicleAgent {
    constructor(opts) {
        this.vehicleClass = opts.vehicleClass;
        this.dims = VEHICLE_DIMENSIONS[opts.vehicleClass] || VEHICLE_DIMENSIONS[VEHICLE_CLASSES.CAR];
        this.color = opts.color;
        this.isHeavyVehicle =
            this.vehicleClass === VEHICLE_CLASSES.BUS ||
            this.vehicleClass === VEHICLE_CLASSES.TRUCK;

        this.tileX = opts.tileX;
        this.tileY = opts.tileY;
        this.previousTile = null;
        this.inDir = opts.inDir; // unit vector entering current tile
        this.outDir = opts.outDir; // unit vector exiting current tile
        this.nextTile = opts.nextTile;

        this.p0 = opts.p0;
        this.p1 = opts.p1;
        this.p2 = opts.p2;
        this.isTurn = opts.isTurn;
        this.segmentLength = Math.max(4, opts.segmentLength);
        this.progress = 0;

        this.x = opts.p0.x;
        this.y = opts.p0.y;
        this.angle = Math.atan2(opts.inDir.y, opts.inDir.x);

        this.currentSpeed = 0;
        this.hasStartedMoving = false;
        this.stoppedSeconds = 0;
        this.beepCooldown = 0;
        this.removed = false;
        this.skidTimer = 0;

        // Overrides controlled by TrafficProblemController
        this.externalSpeedFactor = 1;
        this.externalAccelFactor = 1;
        this.externalFollowingGapFactor = 1;
        this.isExternallyHeld = false;
        this.isExternallyContacted = false;
    }

    get isStopped() {
        return this.currentSpeed < 2;
    }

    get isBlinking() {
        return (this.hasStartedMoving && this.isStopped) || this.isExternallyContacted;
    }

    setDrivingOverrides(speedFactor, accelFactor, gapFactor, holdStopped, contacted = true) {
        this.externalSpeedFactor = Math.max(0, Math.min(1.5, speedFactor));
        this.externalAccelFactor = Math.max(0.05, Math.min(1.5, accelFactor));
        this.externalFollowingGapFactor = Math.max(0.35, Math.min(2.5, gapFactor));
        this.isExternallyHeld = Boolean(holdStopped);
        this.isExternallyContacted = Boolean(contacted);
        if (holdStopped) {
            this.currentSpeed = 0;
        }
    }

    resetDrivingOverrides() {
        this.externalSpeedFactor = 1;
        this.externalAccelFactor = 1;
        this.externalFollowingGapFactor = 1;
        this.isExternallyHeld = false;
        this.isExternallyContacted = false;
    }

    applyImmediateBrake(speedRatio) {
        this.currentSpeed *= Math.max(0, Math.min(1, speedRatio));
    }
}
>>>>>>> Stashed changes

export default class TrafficSystem {
    constructor(scene, tileSize, roads) {
        this.scene = scene;
        this.tileSize = tileSize;
        this.roads = roads;

        this.enabled = false;
<<<<<<< Updated upstream
=======
        this.globalMovementEnabled = true;
        this.globalSpeedLimitMps = 14; // scaled to px/sec inside update
>>>>>>> Stashed changes
        this.destroyed = false;

        this.vehicles = [];

<<<<<<< Updated upstream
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
=======
        this.maxVehicles = 10; // Calm, readable traffic density
        this.spawnInterval = 10000; // Spawn less frequently (10s default)
        this.spawnTimer = 0;

        this.onVehicleStepped = null;
        this.onHornRequested = null;
        this.equipmentQuery = null; // returns array of nearby equipment entries from WorldScene
>>>>>>> Stashed changes

        this.graphics = scene.add.graphics();
        this.graphics.setDepth(5);
    }

<<<<<<< Updated upstream
=======
    setEquipmentQuery(fn) {
        this.equipmentQuery = typeof fn === 'function' ? fn : null;
    }

>>>>>>> Stashed changes
    setEnabled(enabled) {
        this.enabled = Boolean(enabled);

        if (!this.enabled) {
<<<<<<< Updated upstream
            this.vehicles = [];
            this.spawnTimer = 0;
            this.graphics.clear();
        }
    }

=======
            this.clearVehicles();
        }
    }

    clearVehicles() {
        for (const v of this.vehicles) v.removed = true;
        this.vehicles = [];
        this.spawnTimer = 0;
        if (this.graphics) this.graphics.clear();
    }

    setGlobalMovementEnabled(enabled) {
        this.globalMovementEnabled = Boolean(enabled);
    }

    setGlobalSpeedLimit(mps) {
        this.globalSpeedLimitMps = Math.max(0, Math.min(100, mps));
    }

    setSpawnInterval(ms) {
        this.spawnInterval = Math.max(1500, ms);
    }

>>>>>>> Stashed changes
    toggle() {
        this.setEnabled(!this.enabled);
        return this.enabled;
    }

    isDriveable(tile) {
        return Boolean(
<<<<<<< Updated upstream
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
=======
            tile && (
                tile.type === 'road' ||
                tile.type === 'hump' ||
                (tile.type && tile.type.startsWith('road-'))
            )
        );
    }

    // Right-hand side of travel direction in screen coords (Y points down)
    getRightLanePoint(tileX, tileY, dirX, dirY, edgeOffset = 0) {
        const cx = tileX * this.tileSize + this.tileSize / 2;
        const cy = tileY * this.tileSize + this.tileSize / 2;
        const rightX = -dirY;
        const rightY = dirX;
        const laneOffset = this.tileSize * 0.28; // ~9px on the 2-grid-wide road
        return {
            x: cx + dirX * edgeOffset + rightX * laneOffset,
            y: cy + dirY * edgeOffset + rightY * laneOffset
        };
    }

    getTileConnectionMask(tile) {
        if (!tile) return 0;
        if (tile.fixedMask != null) return tile.fixedMask;
        if (tile.type === 'road-straight') {
            return (tile.rotation || 0) % 2 === 0 ? (2 | 8) : (1 | 4);
        }
        return tile.mask || 0;
    }

    getNeighbors(tileX, tileY) {
        const current = this.roads.roads.get(`${tileX},${tileY}`);
        const currentMask = this.getTileConnectionMask(current);

        const directions = [
            { x: 0, y: -1, bit: 1, opp: 4 },
            { x: 1, y: 0, bit: 2, opp: 8 },
            { x: 0, y: 1, bit: 4, opp: 1 },
            { x: -1, y: 0, bit: 8, opp: 2 }
        ];

        const connected = [];
        const fallback = [];

        for (const d of directions) {
            const x = tileX + d.x;
            const y = tileY + d.y;
            const tile = this.roads.roads.get(`${x},${y}`);
            if (!this.isDriveable(tile)) continue;

            fallback.push({ x, y, dir: { x: d.x, y: d.y } });

            const neighborMask = this.getTileConnectionMask(tile);
            if (
                currentMask === 0 ||
                neighborMask === 0 ||
                ((currentMask & d.bit) && (neighborMask & d.opp))
            ) {
                connected.push({ x, y, dir: { x: d.x, y: d.y } });
            }
        }

        return connected.length > 0 ? connected : fallback;
    }

    getSpawnCandidates() {
        if (!this.roads || !this.roads.roads) return [];
        const candidates = [];
        for (const tile of this.roads.roads.values()) {
            if (!this.isDriveable(tile)) continue;
            const neighbors = this.getNeighbors(tile.x, tile.y);
            if (neighbors.length > 0) candidates.push({ tile, neighbors });
        }
        return candidates;
    }

    buildWaypointsForMove(tileX, tileY, inDir, outDir) {
        const half = this.tileSize / 2;
        const entryPt = this.getRightLanePoint(tileX, tileY, inDir.x, inDir.y, -half);
        const exitPt = this.getRightLanePoint(tileX, tileY, outDir.x, outDir.y, half);
        const dot = inDir.x * outDir.x + inDir.y * outDir.y;
        const isTurn = dot < 0.5 && dot > -0.5;

        if (isTurn) {
            // Control point where the incoming right-lane ray meets the outgoing right-lane ray
            const cx = tileX * this.tileSize + half;
            const cy = tileY * this.tileSize + half;
            const laneOffset = this.tileSize * 0.28;
            const inRightX = -inDir.y, inRightY = inDir.x;
            const outRightX = -outDir.y, outRightY = outDir.x;
            const ctrlPt = {
                x: cx + (inRightX + outRightX) * laneOffset * 0.9,
                y: cy + (inRightY + outRightY) * laneOffset * 0.9
            };
            const segLen = (dist(entryPt, ctrlPt) + dist(ctrlPt, exitPt)) * 0.85;
            return { p0: entryPt, p1: ctrlPt, p2: exitPt, isTurn: true, segmentLength: segLen };
        }

        const mid = { x: (entryPt.x + exitPt.x) / 2, y: (entryPt.y + exitPt.y) / 2 };
        return { p0: entryPt, p1: mid, p2: exitPt, isTurn: false, segmentLength: dist(entryPt, exitPt) };
    }

    // SAT 2D Oriented Bounding Box (edge collider) overlap test ported from AIVehicleAgent.cs
    isSeparatedOnAxis(dx, dy, ax, ay, fAx, fAy, hlA, rAx, rAy, hwA, fBx, fBy, hlB, rBx, rBy, hwB) {
        const d = Math.abs(dx * ax + dy * ay);
        const projA = Math.abs(fAx * ax + fAy * ay) * hlA + Math.abs(rAx * ax + rAy * ay) * hwA;
        const projB = Math.abs(fBx * ax + fBy * ay) * hlB + Math.abs(rBx * ax + rBy * ay) * hwB;
        return d > projA + projB;
    }

    hasVehicleOverlap(x, y, angle, width, length, safeMargin = 2.0, ignoreVehicle = null) {
        const fAx = Math.cos(angle), fAy = Math.sin(angle);
        const rAx = -fAy, rAy = fAx;
        const hlA = length * 0.5 + safeMargin;
        const hwA = width * 0.5 + safeMargin;

        for (const other of this.vehicles) {
            if (other === ignoreVehicle || other.removed) continue;
            const dx = other.x - x;
            const dy = other.y - y;
            const maxBound = (length + other.dims.length) * 0.65 + safeMargin;
            if (dx * dx + dy * dy > maxBound * maxBound) continue;

            const fBx = Math.cos(other.angle), fBy = Math.sin(other.angle);
            const rBx = -fBy, rBy = fBx;
            const hlB = other.dims.length * 0.5 + safeMargin;
            const hwB = other.dims.width * 0.5 + safeMargin;

            if (this.isSeparatedOnAxis(dx, dy, fAx, fAy, fAx, fAy, hlA, rAx, rAy, hwA, fBx, fBy, hlB, rBx, rBy, hwB)) continue;
            if (this.isSeparatedOnAxis(dx, dy, rAx, rAy, fAx, fAy, hlA, rAx, rAy, hwA, fBx, fBy, hlB, rBx, rBy, hwB)) continue;
            if (this.isSeparatedOnAxis(dx, dy, fBx, fBy, fAx, fAy, hlA, rAx, rAy, hwA, fBx, fBy, hlB, rBx, rBy, hwB)) continue;
            if (this.isSeparatedOnAxis(dx, dy, rBx, rBy, fAx, fAy, hlA, rAx, rAy, hwA, fBx, fBy, hlB, rBx, rBy, hwB)) continue;

            return true;
        }
        return false;
    }

    isSpawnAreaClear(x, y, minRadius = 24, angle = 0, width = 10, length = 18) {
        if (this.hasVehicleOverlap(x, y, angle, width, length, 6, null)) {
            return false;
        }
        for (const v of this.vehicles) {
            if (Math.hypot(v.x - x, v.y - y) < minRadius + v.dims.length * 0.5) {
                return false;
            }
        }
        return true;
    }

    spawnVehicle(forcedClass = null) {
        if (this.vehicles.length >= this.maxVehicles || this.destroyed) return null;

        const candidates = this.getSpawnCandidates();
        if (candidates.length === 0) return null;

        // Shuffle candidates for natural distribution
        for (let i = candidates.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
        }

        const chosenClass = forcedClass || pickRandomVehicleClass();
        const dims = VEHICLE_DIMENSIONS[chosenClass];
        const color = dims.colors[Math.floor(Math.random() * dims.colors.length)];

        for (const cand of candidates) {
            const nextNeighbor = cand.neighbors[Math.floor(Math.random() * cand.neighbors.length)];
            const dir = { x: nextNeighbor.dir.x, y: nextNeighbor.dir.y };
            const wp = this.buildWaypointsForMove(cand.tile.x, cand.tile.y, dir, dir);

            const spawnAngle = Math.atan2(dir.y, dir.x);
            if (!this.isSpawnAreaClear(wp.p0.x, wp.p0.y, dims.length * 0.7, spawnAngle, dims.width, dims.length)) {
                continue;
            }

            const agent = new VehicleAgent({
                vehicleClass: chosenClass,
                color,
                tileX: cand.tile.x,
                tileY: cand.tile.y,
                inDir: dir,
                outDir: dir,
                nextTile: { x: nextNeighbor.x, y: nextNeighbor.y },
                ...wp
            });
            this.vehicles.push(agent);
            audioManager.playSfx('car', 0.25);
            return agent;
        }

        return null;
    }

    // Weighted exit choice: 60% straight, 40% turn (no U-turns unless dead-end)
    chooseNextNeighbor(vehicle) {
        let neighbors = this.getNeighbors(vehicle.tileX, vehicle.tileY);
        if (neighbors.length === 0) return null;

        const nonReverse = neighbors.filter(n =>
            !(vehicle.previousTile && n.x === vehicle.previousTile.x && n.y === vehicle.previousTile.y)
        );
        if (nonReverse.length > 0) {
            neighbors = nonReverse;
        }

        if (neighbors.length === 1) return neighbors[0];

        const straight = neighbors.filter(n =>
            n.dir.x === vehicle.outDir.x && n.dir.y === vehicle.outDir.y
        );
        const turns = neighbors.filter(n =>
            !(n.dir.x === vehicle.outDir.x && n.dir.y === vehicle.outDir.y)
        );

        if (straight.length > 0 && turns.length > 0) {
            return Math.random() < 0.60
                ? straight[0]
                : turns[Math.floor(Math.random() * turns.length)];
        }

        return neighbors[Math.floor(Math.random() * neighbors.length)];
    }

    queryForwardGap(vehicle) {
        const myFwdX = Math.cos(vehicle.angle);
        const myFwdY = Math.sin(vehicle.angle);
        const myRightX = -myFwdY;
        const myRightY = myFwdX;
        const myHL = vehicle.dims.length * 0.5;
        const myHW = vehicle.dims.width * 0.5;

        let bestGap = Infinity;
        let blocking = null;

        for (const other of this.vehicles) {
            if (other === vehicle || other.removed) continue;
            const dx = other.x - vehicle.x;
            const dy = other.y - vehicle.y;
            const fwd = dx * myFwdX + dy * myFwdY;
            if (fwd <= 0 || fwd > 64 + myHL + other.dims.length) continue;

            const lat = Math.abs(dx * myRightX + dy * myRightY);
            if (lat > myHW + other.dims.width * 0.5 + 3) continue;

            const otherFwdX = Math.cos(other.angle);
            const otherFwdY = Math.sin(other.angle);
            const align = myFwdX * otherFwdX + myFwdY * otherFwdY;
            if (align < -0.55) continue;

            const bumperGap = fwd - myHL - other.dims.length * 0.5;
            if (bumperGap < bestGap) {
                bestGap = bumperGap;
                blocking = other;
            }
        }

        return { gap: bestGap, blocking };
    }

    getWeatherSpeedFactor() {
        const cond = this.scene?.weather?.getCondition?.();
        if (cond === 'heavy-rain' || cond === 'storm') return 0.72;
        if (cond === 'light-rain' || cond === 'rain') return 0.85;
        return 1.0;
    }

    moveVehicle(vehicle, dt) {
        if (!this.globalMovementEnabled) return true;
        if (vehicle.beepCooldown > 0) vehicle.beepCooldown -= dt;

        // Convert m/s (default 14) to crisp 2D canvas speed (px/sec)
        const basePxSpeed = this.globalSpeedLimitMps * 3.8 * this.getWeatherSpeedFactor();
        let desiredSpeed = basePxSpeed * vehicle.dims.speedMultiplier * vehicle.externalSpeedFactor;

        if (vehicle.isExternallyHeld || basePxSpeed <= 0.1) {
            vehicle.currentSpeed = Math.max(0, vehicle.currentSpeed - vehicle.dims.braking * dt);
            if (vehicle.currentSpeed <= 1) vehicle.stoppedSeconds += dt;
            return true;
        }

        // Slow down smoothly on curves
        if (vehicle.isTurn) {
            desiredSpeed = Math.min(desiredSpeed, Math.max(22, basePxSpeed * 0.65));
        }

        // React to nearby placed equipment behaviors (traffic lights, stop signs, barricades, speed humps, workers, etc.)
        if (this.equipmentQuery) {
            const effects = this.equipmentQuery(vehicle.x, vehicle.y, vehicle.tileX, vehicle.tileY);
            if (effects) {
                if (effects.blocked) {
                    desiredSpeed = 0;
                } else if (effects.stopSign) {
                    const key = effects.stopKey;
                    const waitDur = effects.stopDuration != null ? effects.stopDuration : 1.1;
                    if (vehicle.lastStopKey !== key) {
                        vehicle.stopTimer = (vehicle.stopTimer || 0) + dt;
                        desiredSpeed = 0;
                        if (vehicle.stopTimer >= waitDur) {
                            vehicle.lastStopKey = key;
                            vehicle.stopTimer = 0;
                        }
                    }
                } else {
                    vehicle.stopTimer = 0;
                }
                if (effects.speedFactor != null && effects.speedFactor < 1) {
                    desiredSpeed *= effects.speedFactor;
                }
            }
        }

        // TrafficDemo weather traction check (light skid slowdown in heavy rain)
        if (vehicle.skidTimer > 0) {
            vehicle.skidTimer -= dt;
            desiredSpeed *= 0.45;
        } else if (this.getWeatherSpeedFactor() < 0.8 && Math.random() < 0.002) {
            vehicle.skidTimer = 0.6;
        }

        // Safe following distance check
        const minGap = 10 * vehicle.externalFollowingGapFactor;
        const requiredGap = minGap + vehicle.currentSpeed * 0.35;
        const { gap, blocking } = this.queryForwardGap(vehicle);

        if (gap <= requiredGap) {
            const ratio = Math.max(0, Math.min(1, (gap - minGap * 0.5) / Math.max(4, requiredGap)));
            const limitSpeed = blocking ? blocking.currentSpeed * ratio : 0;
            desiredSpeed = Math.min(desiredSpeed, limitSpeed);

            if (gap <= minGap * 0.85) {
                desiredSpeed = 0;
                if (
                    blocking &&
                    (blocking.isExternallyHeld || vehicle.stoppedSeconds > 1.8) &&
                    vehicle.beepCooldown <= 0
                ) {
                    vehicle.beepCooldown = 3.5;
                    if (this.onHornRequested) this.onHornRequested('Blocked corridor');
                }
            }
        }

        const rate = desiredSpeed > vehicle.currentSpeed
            ? vehicle.dims.acceleration * vehicle.externalAccelFactor
            : vehicle.dims.braking;

        if (desiredSpeed > vehicle.currentSpeed) {
            vehicle.currentSpeed = Math.min(desiredSpeed, vehicle.currentSpeed + rate * dt);
        } else {
            vehicle.currentSpeed = Math.max(desiredSpeed, vehicle.currentSpeed - rate * dt);
        }

        if (vehicle.currentSpeed > 3) {
            vehicle.hasStartedMoving = true;
            vehicle.stoppedSeconds = 0;
        } else {
            vehicle.stoppedSeconds += dt;
            return true;
        }

        const stepDist = vehicle.currentSpeed * dt;
        const deltaP = stepDist / Math.max(4, vehicle.segmentLength);
        const prevX = vehicle.x;
        const prevY = vehicle.y;

        vehicle.progress += deltaP;

        if (vehicle.progress >= 1) {
            vehicle.previousTile = { x: vehicle.tileX, y: vehicle.tileY };
            vehicle.tileX = vehicle.nextTile.x;
            vehicle.tileY = vehicle.nextTile.y;

            const currentTile = this.roads.roads.get(`${vehicle.tileX},${vehicle.tileY}`);
            if (!this.isDriveable(currentTile)) {
                vehicle.removed = true;
                return false;
            }

            const newInDir = { x: vehicle.outDir.x, y: vehicle.outDir.y };
            vehicle.inDir = newInDir;

            const next = this.chooseNextNeighbor(vehicle);
            if (!next) {
                vehicle.removed = true;
                return false;
            }

            vehicle.outDir = { x: next.dir.x, y: next.dir.y };
            vehicle.nextTile = { x: next.x, y: next.y };

            const wp = this.buildWaypointsForMove(vehicle.tileX, vehicle.tileY, vehicle.inDir, vehicle.outDir);
            vehicle.p0 = wp.p0;
            vehicle.p1 = wp.p1;
            vehicle.p2 = wp.p2;
            vehicle.isTurn = wp.isTurn;
            vehicle.segmentLength = wp.segmentLength;
            vehicle.progress = Math.max(0, Math.min(0.25, vehicle.progress - 1));
        }

        const nextPos = evalQuadBezier(vehicle.p0, vehicle.p1, vehicle.p2, vehicle.progress);
        const nextTan = evalQuadBezierTangent(vehicle.p0, vehicle.p1, vehicle.p2, vehicle.progress);
        const nextAngle = Math.hypot(nextTan.x, nextTan.y) > 0.01
            ? Math.atan2(nextTan.y, nextTan.x)
            : vehicle.angle;

        // Edge collider overlap prevention: hold position instead of overlapping another vehicle
        if (this.hasVehicleOverlap(nextPos.x, nextPos.y, nextAngle, vehicle.dims.width, vehicle.dims.length, 2.0, vehicle)) {
            vehicle.progress = Math.max(0, vehicle.progress - deltaP);
            vehicle.currentSpeed = 0;
            vehicle.stoppedSeconds += dt;
            return true;
        }

        vehicle.x = nextPos.x;
        vehicle.y = nextPos.y;
        vehicle.angle = nextAngle;

        if (this.onVehicleStepped) {
            const movedMeters = Math.hypot(vehicle.x - prevX, vehicle.y - prevY) / 8;
            this.onVehicleStepped(vehicle, dt, movedMeters);
        }
>>>>>>> Stashed changes

        return true;
    }

    update(time, delta) {
<<<<<<< Updated upstream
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
=======
        if (!this.enabled || this.destroyed) return;
        const dt = Math.min(0.05, delta / 1000);

        if (this.globalMovementEnabled) {
            this.spawnTimer += delta;
            if (this.spawnTimer >= this.spawnInterval) {
                this.spawnTimer %= this.spawnInterval;
                this.spawnVehicle();
            }
        }

        this.vehicles = this.vehicles.filter(v => this.moveVehicle(v, dt));
        this.render(time);
    }

    render(time = 0) {
        if (!this.graphics) return;
        this.graphics.clear();

        const blinkOn = Math.sin((time || performance.now()) * 0.014) > 0;

        for (const v of this.vehicles) {
            const cos = Math.cos(v.angle);
            const sin = Math.sin(v.angle);
            const tf = (lx, ly) => ({
                x: v.x + lx * cos - ly * sin,
                y: v.y + lx * sin + ly * cos
            });
            const drawRect = (cx, cy, w, h, color, alpha = 1) => {
                const hw = w / 2, hh = h / 2;
                this.graphics.fillStyle(color, alpha);
                this.graphics.fillPoints([
                    tf(cx - hw, cy - hh),
                    tf(cx + hw, cy - hh),
                    tf(cx + hw, cy + hh),
                    tf(cx - hw, cy + hh)
                ], true);
            };

            const L = v.dims.length;
            const W = v.dims.width;

            // Ground shadow
            drawRect(-1, 1.5, L + 1, W + 1, 0x000000, 0.28);

            if (v.vehicleClass === VEHICLE_CLASSES.MOTORCYCLE) {
                // Tires
                drawRect(-L * 0.34, 0, 4, 2.2, 0x1a1a1a);
                drawRect(L * 0.34, 0, 4, 2.2, 0x1a1a1a);
                // Frame
                drawRect(0, 0, L * 0.78, W * 0.72, v.color);
                // Rider helmet
                drawRect(-0.5, 0, 4.2, 4.2, 0x1f2937);
                // Headlight
                drawRect(L * 0.44, 0, 1.5, 2, 0xfff3b0, 0.95);
            } else if (v.vehicleClass === VEHICLE_CLASSES.BUS) {
                // Bus body
                drawRect(0, 0, L, W, v.color);
                // Roof stripe & AC units
                drawRect(-2, 0, L * 0.72, W * 0.72, 0xeef5f9, 0.35);
                drawRect(-4, 0, 4.5, W * 0.52, 0xd1d5db);
                drawRect(3, 0, 3.5, W * 0.52, 0xd1d5db);
                // Panoramic windshield & rear window
                drawRect(L * 0.41, 0, 3.2, W * 0.84, 0x1e293b);
                drawRect(-L * 0.45, 0, 1.8, W * 0.76, 0x1e293b);
                // Headlights & taillights
                drawRect(L * 0.49, -W * 0.34, 1.4, 2.2, 0xfff3b0);
                drawRect(L * 0.49, W * 0.34, 1.4, 2.2, 0xfff3b0);
                drawRect(-L * 0.49, -W * 0.34, 1.2, 2.2, 0xef4444);
                drawRect(-L * 0.49, W * 0.34, 1.2, 2.2, 0xef4444);
            } else if (v.vehicleClass === VEHICLE_CLASSES.TRUCK) {
                // Cargo trailer (rear)
                drawRect(-L * 0.14, 0, L * 0.70, W, 0xdbe0e6);
                drawRect(-L * 0.14, 0, L * 0.62, W * 0.78, 0xc3cbd4);
                // Cab (front)
                drawRect(L * 0.34, 0, L * 0.32, W * 0.90, v.color);
                // Cab windshield
                drawRect(L * 0.41, 0, 3.0, W * 0.76, 0x1e293b);
                // Headlights & taillights
                drawRect(L * 0.49, -W * 0.32, 1.4, 2.2, 0xfff3b0);
                drawRect(L * 0.49, W * 0.32, 1.4, 2.2, 0xfff3b0);
                drawRect(-L * 0.49, -W * 0.34, 1.2, 2.2, 0xef4444);
                drawRect(-L * 0.49, W * 0.34, 1.2, 2.2, 0xef4444);
            } else {
                // Car body
                drawRect(0, 0, L, W, v.color);
                // Cabin & glass
                drawRect(-0.8, 0, L * 0.56, W * 0.80, 0x1e293b);
                drawRect(-1.2, 0, L * 0.30, W * 0.72, v.color);
                // Headlights & taillights
                drawRect(L * 0.48, -W * 0.32, 1.4, 2.0, 0xfff3b0);
                drawRect(L * 0.48, W * 0.32, 1.4, 2.0, 0xfff3b0);
                drawRect(-L * 0.48, -W * 0.32, 1.2, 2.0, 0xef4444);
                drawRect(-L * 0.48, W * 0.32, 1.2, 2.0, 0xef4444);
            }

            // Amber hazard blinker lamps (ported from AIVehicleAgent.cs)
            if (v.isBlinking && blinkOn) {
                const bx = L * 0.44;
                const by = W * 0.44;
                drawRect(bx, -by, 2.2, 2.2, 0xffdc1a, 1);
                drawRect(bx, by, 2.2, 2.2, 0xffdc1a, 1);
                drawRect(-bx, -by, 2.2, 2.2, 0xffdc1a, 1);
                drawRect(-bx, by, 2.2, 2.2, 0xffdc1a, 1);
            }
>>>>>>> Stashed changes
        }
    }

    destroy() {
<<<<<<< Updated upstream
        if (this.destroyed) {
            return;
        }

        this.destroyed = true;
        this.vehicles = [];

=======
        if (this.destroyed) return;
        this.destroyed = true;
        this.clearVehicles();
        this.onVehicleStepped = null;
        this.onHornRequested = null;
>>>>>>> Stashed changes
        if (this.graphics) {
            this.graphics.destroy();
            this.graphics = null;
        }
    }
}
