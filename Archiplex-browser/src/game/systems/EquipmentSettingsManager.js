// Live configurable settings for all catalog equipment (accessible via right-click in the catalog).
// Allows adjusting traffic light Green/Yellow/Red intervals (0–100s), stop sign wait time (0–100s),
// speed factors (0–100%), blocking toggles, drainage capacity (0–100%), and prop scale (50–200%).

class EquipmentSettingsManager {
    constructor() {
        this.settings = new Map();
        this.trafficLightPhase = 'green';
        this.listeners = new Set();
    }

    getDefaults(item) {
        if (!item) return {};
        if (item.behavior === 'traffic-light') {
            return {
                enabled: true,
                greenDuration: 6,
                yellowDuration: 2,
                redDuration: 5
            };
        }
        if (item.behavior === 'stop-sign') {
            return {
                enabled: true,
                stopDuration: 1.2
            };
        }
        if (item.behavior === 'block') {
            return {
                enabled: true
            };
        }
        if (item.behavior === 'slow-zone') {
            return {
                enabled: true,
                speedFactorPct: Math.round((item.speedFactor != null ? item.speedFactor : 0.65) * 100)
            };
        }
        if (item.layer === 'pipe' || item.layer === 'surface') {
            return {
                enabled: true,
                capacityPct: 80
            };
        }
        if (!item.isRoadNetwork && item.id !== 'remove') {
            return {
                scalePct: 100
            };
        }
        return {};
    }

    get(item) {
        if (!item) return {};
        if (!this.settings.has(item.id)) {
            this.settings.set(item.id, this.getDefaults(item));
        }
        return this.settings.get(item.id);
    }

    set(itemId, key, value) {
        if (!this.settings.has(itemId)) {
            this.settings.set(itemId, {});
        }
        const entry = this.settings.get(itemId);
        entry[key] = value;
        for (const fn of this.listeners) {
            try { fn(itemId, key, value, entry); } catch {}
        }
    }

    onChange(fn) {
        this.listeners.add(fn);
        return () => this.listeners.delete(fn);
    }
}

const equipmentSettings = new EquipmentSettingsManager();
export default equipmentSettings;
