// Ported from og files/TrafficProblemController.cs
// 0.25s normalized merged time-distance exposure model:
// stepExposure = 0.01 * dt + 0.004 * movedMeters

export const TRAFFIC_INCIDENT_TYPES = {
    LANE_BOTTLENECK: 'LaneBottleneck',
    PHANTOM_SHOCKWAVE: 'PhantomShockwave',
    HEAVY_VEHICLE_LAG: 'HeavyVehicleLag',
    PACK_CLUMPING: 'PackClumping',
    SUDDEN_BRAKING: 'SuddenBraking',
    ROADSIDE_DISTRACTION: 'RoadsideDistraction',
    HESITANT_DRIVER: 'HesitantDriver',
    COURTESY_YIELDING: 'CourtesyYielding',
    POST_JAM_RECOVERY_LAG: 'PostJamRecoveryLag',
    VEHICLE_BREAKDOWN: 'VehicleBreakdown'
};

export const EVALUATION_WINDOW_SECONDS = 0.25;
export const ACTIVE_INCIDENT_LOCK_SECONDS = 3.0;

export default class TrafficProblemController {
    constructor(getActiveVehicles) {
        this.getActiveVehicles = getActiveVehicles || (() => []);
        this.incidentConfigs = this.createDefaultIncidentConfigs();
        this.activeIncident = null;
        this.incidentLockRemaining = 0;
        this.exposureWindowTimer = 0;
        this.isSimulationRunning = false;
        this.isMovementEnabled = true;

        this.onIncidentActivated = null;
        this.onIncidentCleared = null;
        this.onBeepRequested = null;
    }

    createDefaultIncidentConfigs() {
        // Probabilities scaled down to 1/8 of original values so incidents are rare and realistic
        return [
            { type: TRAFFIC_INCIDENT_TYPES.LANE_BOTTLENECK,      displayName: 'Lane Bottleneck',       enabled: true, probability: 0.0050,  exposureThreshold: 0.060, defaultDurationSeconds: 6.0, accumulatedExposure: 0, evaluatedThisWindow: false },
            { type: TRAFFIC_INCIDENT_TYPES.PHANTOM_SHOCKWAVE,    displayName: 'Phantom Shockwave',     enabled: true, probability: 0.0044,  exposureThreshold: 0.055, defaultDurationSeconds: 5.0, accumulatedExposure: 0, evaluatedThisWindow: false },
            { type: TRAFFIC_INCIDENT_TYPES.HEAVY_VEHICLE_LAG,    displayName: 'Heavy Vehicle Lag',     enabled: true, probability: 0.0038,  exposureThreshold: 0.050, defaultDurationSeconds: 5.5, accumulatedExposure: 0, evaluatedThisWindow: false },
            { type: TRAFFIC_INCIDENT_TYPES.PACK_CLUMPING,        displayName: 'Pack Clumping',         enabled: true, probability: 0.0031,  exposureThreshold: 0.045, defaultDurationSeconds: 5.0, accumulatedExposure: 0, evaluatedThisWindow: false },
            { type: TRAFFIC_INCIDENT_TYPES.SUDDEN_BRAKING,       displayName: 'Sudden Braking',        enabled: true, probability: 0.0025,  exposureThreshold: 0.040, defaultDurationSeconds: 4.0, accumulatedExposure: 0, evaluatedThisWindow: false },
            { type: TRAFFIC_INCIDENT_TYPES.ROADSIDE_DISTRACTION, displayName: 'Roadside Distraction',  enabled: true, probability: 0.0019,  exposureThreshold: 0.035, defaultDurationSeconds: 4.5, accumulatedExposure: 0, evaluatedThisWindow: false },
            { type: TRAFFIC_INCIDENT_TYPES.HESITANT_DRIVER,      displayName: 'Hesitant Driver',       enabled: true, probability: 0.0015,  exposureThreshold: 0.030, defaultDurationSeconds: 4.0, accumulatedExposure: 0, evaluatedThisWindow: false },
            { type: TRAFFIC_INCIDENT_TYPES.COURTESY_YIELDING,    displayName: 'Courtesy Yielding',     enabled: true, probability: 0.0013,  exposureThreshold: 0.025, defaultDurationSeconds: 4.0, accumulatedExposure: 0, evaluatedThisWindow: false },
            { type: TRAFFIC_INCIDENT_TYPES.POST_JAM_RECOVERY_LAG,displayName: 'Post-Jam Recovery Lag', enabled: true, probability: 0.0010,  exposureThreshold: 0.025, defaultDurationSeconds: 4.5, accumulatedExposure: 0, evaluatedThisWindow: false },
            { type: TRAFFIC_INCIDENT_TYPES.VEHICLE_BREAKDOWN,    displayName: 'Vehicle Breakdown',     enabled: true, probability: 0.00044, exposureThreshold: 0.020, defaultDurationSeconds: 7.0, accumulatedExposure: 0, evaluatedThisWindow: false }
        ];
    }

    setSimulationActiveState(running, movementEnabled) {
        this.isSimulationRunning = Boolean(running);
        this.isMovementEnabled = Boolean(movementEnabled);
    }

    stepTimers(dt) {
        if (!this.isSimulationRunning) return;

        if (this.incidentLockRemaining > 0) {
            this.incidentLockRemaining = Math.max(0, this.incidentLockRemaining - dt);
        }

        if (this.activeIncident) {
            this.activeIncident.elapsedTime += dt;
            this.activeIncident.remainingTime -= dt;
            this.applyPhasedBehavior();

            if (this.activeIncident.remainingTime <= 0) {
                this.clearActiveIncident(true);
            }
        }
    }

    resetAllState() {
        this.clearActiveIncident(false);
        this.incidentLockRemaining = 0;
        this.exposureWindowTimer = 0;

        for (const cfg of this.incidentConfigs) {
            cfg.accumulatedExposure = 0;
            cfg.evaluatedThisWindow = false;
        }
    }

    setAllIncidentsEnabled(enabled) {
        for (const cfg of this.incidentConfigs) {
            cfg.enabled = Boolean(enabled);
            if (!enabled) {
                cfg.accumulatedExposure = 0;
                cfg.evaluatedThisWindow = false;
            }
        }
        if (!enabled) {
            this.clearActiveIncident(true);
            this.incidentLockRemaining = 0;
        }
    }

    setIncidentEnabled(type, enabled) {
        const cfg = this.incidentConfigs.find(c => c.type === type);
        if (!cfg) return;
        cfg.enabled = Boolean(enabled);
        if (!enabled) {
            cfg.accumulatedExposure = 0;
            if (this.activeIncident && this.activeIncident.type === type) {
                this.clearActiveIncident(true);
            }
        }
    }

    accumulateExposure(dt, movedMeters) {
        if (!this.isSimulationRunning || !this.isMovementEnabled) return;

        const stepExposure = 0.01 * Math.max(0, dt) + 0.004 * Math.max(0, movedMeters);
        this.exposureWindowTimer += dt;

        for (const cfg of this.incidentConfigs) {
            if (cfg.enabled) {
                cfg.accumulatedExposure += stepExposure;
            }
        }

        if (this.exposureWindowTimer >= EVALUATION_WINDOW_SECONDS) {
            this.exposureWindowTimer -= EVALUATION_WINDOW_SECONDS;
            this.evaluateIncidentWindow();
        }
    }

    evaluateIncidentWindow() {
        for (const cfg of this.incidentConfigs) {
            cfg.evaluatedThisWindow = false;
        }

        if (this.activeIncident || this.incidentLockRemaining > 0) return;
        const vehicles = this.getActiveVehicles();
        if (!vehicles || vehicles.length === 0) return;

        for (const cfg of this.incidentConfigs) {
            if (!cfg.enabled || cfg.evaluatedThisWindow) continue;
            if (cfg.accumulatedExposure < cfg.exposureThreshold) continue;

            cfg.evaluatedThisWindow = true;
            cfg.accumulatedExposure = 0;

            if (Math.random() <= cfg.probability) {
                if (this.tryActivateIncident(cfg)) break;
            }
        }
    }

    tryActivateIncident(cfg) {
        if (!cfg || !cfg.enabled) return false;
        if (this.activeIncident || this.incidentLockRemaining > 0) return false;

        const vehicles = this.getActiveVehicles();
        if (!vehicles || vehicles.length === 0) return false;

        const affected = [];
        let targetTileKey = null;
        const pickRandom = () => vehicles[Math.floor(Math.random() * vehicles.length)];

        switch (cfg.type) {
            case TRAFFIC_INCIDENT_TYPES.LANE_BOTTLENECK: {
                const seedVeh = pickRandom();
                targetTileKey = `${seedVeh.tileX},${seedVeh.tileY}`;
                for (const v of vehicles) {
                    if (`${v.tileX},${v.tileY}` === targetTileKey || vehicles.length <= 3) {
                        affected.push(v);
                    }
                }
                break;
            }
            case TRAFFIC_INCIDENT_TYPES.PHANTOM_SHOCKWAVE: {
                const seed = Math.floor(Math.random() * vehicles.length);
                targetTileKey = `${vehicles[seed].tileX},${vehicles[seed].tileY}`;
                const count = Math.min(4, vehicles.length);
                for (let offset = 0; offset < count; offset++) {
                    const v = vehicles[(seed + offset) % vehicles.length];
                    v.applyImmediateBrake(0.20);
                    affected.push(v);
                }
                break;
            }
            case TRAFFIC_INCIDENT_TYPES.HEAVY_VEHICLE_LAG: {
                for (const v of vehicles) {
                    if (v.isHeavyVehicle) {
                        if (!targetTileKey) targetTileKey = `${v.tileX},${v.tileY}`;
                        affected.push(v);
                    }
                }
                if (affected.length === 0) return false;
                break;
            }
            case TRAFFIC_INCIDENT_TYPES.PACK_CLUMPING: {
                targetTileKey = `${vehicles[0].tileX},${vehicles[0].tileY}`;
                affected.push(...vehicles);
                break;
            }
            case TRAFFIC_INCIDENT_TYPES.SUDDEN_BRAKING: {
                const target = pickRandom();
                targetTileKey = `${target.tileX},${target.tileY}`;
                target.applyImmediateBrake(0);
                affected.push(target);
                if (this.onBeepRequested) this.onBeepRequested('Sudden Braking');
                break;
            }
            case TRAFFIC_INCIDENT_TYPES.ROADSIDE_DISTRACTION: {
                const count = Math.min(2, vehicles.length);
                for (let i = 0; i < count; i++) {
                    const v = pickRandom();
                    if (!targetTileKey) targetTileKey = `${v.tileX},${v.tileY}`;
                    v.applyImmediateBrake(0.45);
                    if (!affected.includes(v)) affected.push(v);
                }
                break;
            }
            case TRAFFIC_INCIDENT_TYPES.HESITANT_DRIVER: {
                const target = pickRandom();
                targetTileKey = `${target.tileX},${target.tileY}`;
                target.applyImmediateBrake(0.15);
                affected.push(target);
                break;
            }
            case TRAFFIC_INCIDENT_TYPES.COURTESY_YIELDING: {
                const target = pickRandom();
                targetTileKey = `${target.tileX},${target.tileY}`;
                target.applyImmediateBrake(0);
                affected.push(target);
                if (this.onBeepRequested) this.onBeepRequested('Courtesy Yielding');
                break;
            }
            case TRAFFIC_INCIDENT_TYPES.POST_JAM_RECOVERY_LAG: {
                targetTileKey = `${vehicles[0].tileX},${vehicles[0].tileY}`;
                for (const v of vehicles) {
                    v.applyImmediateBrake(0.10);
                    affected.push(v);
                }
                break;
            }
            case TRAFFIC_INCIDENT_TYPES.VEHICLE_BREAKDOWN: {
                const target = pickRandom();
                targetTileKey = `${target.tileX},${target.tileY}`;
                target.applyImmediateBrake(0);
                affected.push(target);
                if (this.onBeepRequested) this.onBeepRequested('Vehicle Breakdown');
                break;
            }
        }

        if (affected.length === 0) return false;

        this.activeIncident = {
            type: cfg.type,
            displayName: cfg.displayName,
            totalDuration: cfg.defaultDurationSeconds,
            remainingTime: cfg.defaultDurationSeconds,
            elapsedTime: 0,
            affectedTileKey: targetTileKey,
            affectedVehicles: affected
        };

        this.incidentLockRemaining = ACTIVE_INCIDENT_LOCK_SECONDS;
        this.applyPhasedBehavior();
        if (this.onIncidentActivated) this.onIncidentActivated(this.activeIncident);
        return true;
    }

    applyPhasedBehavior() {
        if (!this.activeIncident) return;

        const t = this.activeIncident.elapsedTime;
        const dur = Math.max(0.5, this.activeIncident.totalDuration);
        const list = this.activeIncident.affectedVehicles;
        const clamp01 = v => Math.max(0, Math.min(1, v));
        const lerp = (a, b, k) => a + (b - a) * clamp01(k);

        for (let i = 0; i < list.length; i++) {
            const v = list[i];
            if (!v || v.removed) continue;

            switch (this.activeIncident.type) {
                case TRAFFIC_INCIDENT_TYPES.SUDDEN_BRAKING:
                    if (t < 1.5) v.setDrivingOverrides(0, 0.12, 1.35, true, true);
                    else {
                        const r = clamp01((t - 1.5) / Math.max(0.5, dur - 1.5));
                        v.setDrivingOverrides(lerp(0.18, 1.0, r), lerp(0.16, 0.65, r), 1.2, false, true);
                    }
                    break;
                case TRAFFIC_INCIDENT_TYPES.VEHICLE_BREAKDOWN:
                    if (t < dur * 0.75) v.setDrivingOverrides(0, 0.1, 1.0, true, true);
                    else {
                        const r = clamp01((t - dur * 0.75) / Math.max(0.4, dur * 0.25));
                        v.setDrivingOverrides(lerp(0.15, 0.85, r), 0.18, 1.1, false, true);
                    }
                    break;
                case TRAFFIC_INCIDENT_TYPES.PHANTOM_SHOCKWAVE: {
                    const ws = i * 0.45;
                    if (t < ws) v.setDrivingOverrides(0.85, 0.8, 1.0, false, true);
                    else if (t < ws + 1.0) v.setDrivingOverrides(0.08, 0.18, 1.15, true, true);
                    else {
                        const r = clamp01((t - (ws + 1.0)) / 2.2);
                        v.setDrivingOverrides(lerp(0.18, 1.0, r), lerp(0.20, 0.70, r), 1.05, false, true);
                    }
                    break;
                }
                case TRAFFIC_INCIDENT_TYPES.LANE_BOTTLENECK:
                    if (t < dur * 0.55) v.setDrivingOverrides(0.22, 0.26, 1.25, false, true);
                    else {
                        const r = clamp01((t - dur * 0.55) / (dur * 0.45));
                        v.setDrivingOverrides(lerp(0.25, 1.0, r), lerp(0.26, 0.72, r), 1.1, false, true);
                    }
                    break;
                case TRAFFIC_INCIDENT_TYPES.HEAVY_VEHICLE_LAG:
                    v.setDrivingOverrides(lerp(0.35, 0.88, clamp01(t / dur)), 0.16, 1.15, false, true);
                    break;
                case TRAFFIC_INCIDENT_TYPES.PACK_CLUMPING:
                    v.setDrivingOverrides(0.55 + 0.18 * Math.sin(t * 2.4), 0.40, 0.42, false, true);
                    break;
                case TRAFFIC_INCIDENT_TYPES.ROADSIDE_DISTRACTION:
                    if (t < dur * 0.5) v.setDrivingOverrides(0.30, 0.28, 1.1, false, true);
                    else {
                        const r = clamp01((t - dur * 0.5) / (dur * 0.5));
                        v.setDrivingOverrides(lerp(0.32, 1.0, r), lerp(0.28, 0.80, r), 1.05, false, true);
                    }
                    break;
                case TRAFFIC_INCIDENT_TYPES.HESITANT_DRIVER:
                    if (t < 1.6) v.setDrivingOverrides(0, 0.2, 1.1, true, true);
                    else {
                        const r = clamp01((t - 1.6) / Math.max(0.5, dur - 1.6));
                        v.setDrivingOverrides(lerp(0.24, 0.90, r), 0.24, 1.05, false, true);
                    }
                    break;
                case TRAFFIC_INCIDENT_TYPES.COURTESY_YIELDING:
                    if (t < 1.8) v.setDrivingOverrides(0, 0.2, 1.2, true, true);
                    else {
                        const r = clamp01((t - 1.8) / Math.max(0.5, dur - 1.8));
                        v.setDrivingOverrides(lerp(0.22, 1.0, r), lerp(0.26, 0.75, r), 1.1, false, true);
                    }
                    break;
                case TRAFFIC_INCIDENT_TYPES.POST_JAM_RECOVERY_LAG: {
                    const releaseAt = 0.5 + 0.45 * (i % 4);
                    if (t < releaseAt) v.setDrivingOverrides(0, 0.2, 1.05, true, true);
                    else {
                        const r = clamp01((t - releaseAt) / Math.max(0.5, dur - releaseAt));
                        v.setDrivingOverrides(lerp(0.20, 1.0, r), 0.20, 1.05, false, true);
                    }
                    break;
                }
            }
        }
    }

    clearActiveIncident(recordAsCleared) {
        if (!this.activeIncident) return;

        for (const v of this.getActiveVehicles()) {
            if (v) v.resetDrivingOverrides();
        }

        const clearedName = this.activeIncident.displayName;
        this.activeIncident = null;

        if (recordAsCleared && this.onIncidentCleared) {
            this.onIncidentCleared(clearedName);
        }
    }

    destroy() {
        this.clearActiveIncident(false);
        this.getActiveVehicles = () => [];
        this.onIncidentActivated = null;
        this.onIncidentCleared = null;
        this.onBeepRequested = null;
    }
}
