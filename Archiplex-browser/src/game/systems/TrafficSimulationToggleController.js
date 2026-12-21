// Ported from og files/TrafficSimulationToggleController.cs
// Master simulation toggle & control panel with Web Audio horn beep synthesis,
// Start/Pause/Continue/Reset/End, AI Vehicle Movement [V], Speed slider,
// Auto-Pause, Beep Signal, Manual Vehicle Spawn, and 10 Problem Toggles.

import audioManager from './AudioManager.js';

export const SIMULATION_STATES = {
    OFF: 'Off',
    READY: 'Ready',
    RUNNING: 'Running',
    PAUSED: 'Paused',
    ENDED: 'Ended'
};

export default class TrafficSimulationToggleController {
    constructor(trafficSystem, problemController) {
        this.traffic = trafficSystem;
        this.problemController = problemController;

        this.simulationMasterOn = false;
        this.currentState = SIMULATION_STATES.OFF;
        this.autoPauseEnabled = false;
        this.aiVehicleMovementEnabled = true;
        this.targetSpeedMps = 14;
        this.beepSignalEnabled = true;
        this.minGlobalBeepInterval = 1.1;
        this.autoSpawnIntervalSeconds = 10.0; // Calmer, less frequent spawning
        this.autoSpawnTimer = 0;

        this.lastBeepTime = -10;
        this.audioCtx = null;
        this.panelElement = null;
        this.panelExpanded = false;
        this.destroyed = false;

        this.bindCallbacks();
        this.syncDownstreamStates();
        this.createOverlayUI();
    }

    bindCallbacks() {
        if (this.traffic) {
            this.traffic.onHornRequested = reason => this.triggerBeepSignal(reason);
        }
        if (this.problemController) {
            this.problemController.onBeepRequested = reason => this.triggerBeepSignal(reason);
            this.problemController.onIncidentActivated = state => {
                if (this.autoPauseEnabled && state) {
                    this.pauseSimulation();
                }
                this.refreshUI();
            };
            this.problemController.onIncidentCleared = () => {
                this.refreshUI();
            };
        }
    }

    get isSimulationRunning() {
        return this.simulationMasterOn && this.currentState === SIMULATION_STATES.RUNNING;
    }

    get canVehiclesMove() {
        return this.isSimulationRunning && this.aiVehicleMovementEnabled;
    }

    syncDownstreamStates() {
        if (this.traffic) {
            this.traffic.setGlobalMovementEnabled(this.canVehiclesMove);
            this.traffic.setGlobalSpeedLimit(this.targetSpeedMps);
            this.traffic.setSpawnInterval(this.autoSpawnIntervalSeconds * 1000);
        }
        if (this.problemController) {
            this.problemController.setSimulationActiveState(
                this.isSimulationRunning,
                this.aiVehicleMovementEnabled
            );
        }
    }

    setMasterEnabled(enabled) {
        this.simulationMasterOn = Boolean(enabled);
        if (enabled) {
            this.currentState = SIMULATION_STATES.RUNNING;
            if (this.traffic) {
                this.traffic.setEnabled(true);
                // Spawn just 1 vehicle initially so it doesn't flood on turn-on
                if (this.traffic.vehicles.length === 0) {
                    this.traffic.spawnVehicle();
                }
            }
            this.autoSpawnTimer = 0;
        } else {
            this.currentState = SIMULATION_STATES.OFF;
            if (this.traffic) {
                this.traffic.setEnabled(false);
            }
            if (this.problemController) {
                this.problemController.clearActiveIncident(false);
            }
        }
        this.syncDownstreamStates();
        this.refreshUI();
    }

    startSimulation() {
        this.setMasterEnabled(true);
    }

    pauseSimulation() {
        if (!this.simulationMasterOn || this.currentState !== SIMULATION_STATES.RUNNING) return;
        this.currentState = SIMULATION_STATES.PAUSED;
        this.syncDownstreamStates();
        this.refreshUI();
    }

    continueSimulation() {
        if (!this.simulationMasterOn || this.currentState !== SIMULATION_STATES.PAUSED) return;
        this.currentState = SIMULATION_STATES.RUNNING;
        this.syncDownstreamStates();
        this.refreshUI();
    }

    resetSimulation() {
        this.autoSpawnTimer = 0;
        if (this.problemController) this.problemController.resetAllState();
        if (this.traffic) this.traffic.clearVehicles();
        this.currentState = this.simulationMasterOn ? SIMULATION_STATES.READY : SIMULATION_STATES.OFF;
        this.syncDownstreamStates();
        this.refreshUI();
    }

    endSimulation() {
        this.autoSpawnTimer = 0;
        if (this.problemController) this.problemController.clearActiveIncident(false);
        if (this.traffic) this.traffic.setEnabled(false);
        this.simulationMasterOn = false;
        this.currentState = SIMULATION_STATES.ENDED;
        this.syncDownstreamStates();
        this.refreshUI();
    }

    toggleAIVehicleMovement() {
        this.aiVehicleMovementEnabled = !this.aiVehicleMovementEnabled;
        this.syncDownstreamStates();
        this.refreshUI();
    }

    setTargetSpeed(mps) {
        const val = Number(mps);
        if (!Number.isFinite(val)) return;
        this.targetSpeedMps = Math.max(0, Math.min(100, val));
        this.syncDownstreamStates();
        this.refreshUI();
    }

    update(dtSeconds) {
        if (this.destroyed) return;
        if (this.problemController) {
            this.problemController.stepTimers(dtSeconds);
        }
        if (!this.isSimulationRunning) return;

        // Auto-pause when all vehicles are stopped during an active incident
        if (this.autoPauseEnabled && this.problemController?.activeIncident) {
            const vehicles = this.traffic?.vehicles || [];
            if (
                vehicles.length >= 2 &&
                this.targetSpeedMps > 0.5 &&
                this.aiVehicleMovementEnabled &&
                this.problemController.activeIncident.elapsedTime > 2.5 &&
                vehicles.every(v => v.isStopped)
            ) {
                this.pauseSimulation();
            }
        }

        // Update live header counts if panel is open
        if (this.panelElement && this.panelExpanded) {
            this.updateLiveStats();
        }
    }

    triggerBeepSignal() {
        if (!this.beepSignalEnabled || !this.isSimulationRunning || this.destroyed) return;
        const now = performance.now() / 1000;
        if (now - this.lastBeepTime < this.minGlobalBeepInterval) return;
        this.lastBeepTime = now;

        // Use real archiplex horn1.wav / archiplex horn2.wav SFX
        audioManager.playHorn();
    }

    createOverlayUI() {
        this.destroyOverlayUI();

        const container = document.createElement('div');
        container.id = 'archiplex-traffic-panel';
        container.style.cssText = [
            'position: fixed',
            'top: 48px',
            'right: 14px',
            'z-index: 9999',
            'font-family: monospace',
            'font-size: 11px',
            'color: #e8f2e9',
            'pointer-events: auto',
            'user-select: none'
        ].join(';');

        // Stop pointer events from leaking into Phaser canvas
        ['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'wheel', 'click'].forEach(evt => {
            container.addEventListener(evt, e => e.stopPropagation());
        });

        this.panelElement = container;
        document.body.appendChild(container);
        this.refreshUI();
    }

    updateLiveStats() {
        const statsEl = this.panelElement?.querySelector('[data-role="stats"]');
        if (statsEl) {
            const count = this.traffic?.vehicles?.length || 0;
            const inc = this.problemController?.activeIncident?.displayName || 'None';
            statsEl.textContent = `State: ${this.currentState} | Vehicles: ${count} | Incident: ${inc}`;
        }
    }

    refreshUI() {
        if (!this.panelElement || this.destroyed) return;

        // Only show panel when expanded OR when traffic sim is active
        const showToggleOnly = !this.panelExpanded;
        if (showToggleOnly) {
            this.panelElement.innerHTML = '';
            const btn = document.createElement('button');
            btn.textContent = this.isSimulationRunning ? 'AI TRAFFIC PANEL (ON)' : 'AI TRAFFIC PANEL';
            btn.style.cssText = [
                'background: ' + (this.isSimulationRunning ? '#2b6143' : '#1b2b25'),
                'color: #e8f2e9',
                'border: 1px solid #6fa583',
                'padding: 5px 10px',
                'font-family: monospace',
                'font-size: 10px',
                'font-weight: bold',
                'cursor: pointer',
                'border-radius: 3px'
            ].join(';');
            btn.onclick = () => {
                this.panelExpanded = true;
                this.refreshUI();
            };
            this.panelElement.appendChild(btn);
            return;
        }

        const count = this.traffic?.vehicles?.length || 0;
        const inc = this.problemController?.activeIncident?.displayName || 'None';

        const panel = document.createElement('div');
        panel.style.cssText = [
            'width: 248px',
            'max-height: calc(100vh - 220px)',
            'overflow-y: auto',
            'background: rgba(18, 30, 26, 0.94)',
            'border: 1px solid #6fa583',
            'border-radius: 4px',
            'padding: 8px 10px',
            'box-shadow: 0 4px 14px rgba(0,0,0,0.45)'
        ].join(';');

        const mkBtn = (text, onClick, bg = '#2d453b') => {
            const b = document.createElement('button');
            b.textContent = text;
            b.style.cssText = `background:${bg};color:#fff;border:1px solid #597b60;padding:3px 6px;font-family:monospace;font-size:10px;cursor:pointer;border-radius:2px;flex:1;`;
            b.onclick = onClick;
            return b;
        };

        const header = document.createElement('div');
        header.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;font-weight:bold;color:#a5e3b9;';
        const title = document.createElement('span');
        title.textContent = 'TRAFFIC SIM CONTROLLER';
        const closeBtn = document.createElement('button');
        closeBtn.textContent = '×';
        closeBtn.style.cssText = 'background:transparent;border:none;color:#e8f2e9;font-size:14px;cursor:pointer;padding:0 3px;';
        closeBtn.onclick = () => {
            this.panelExpanded = false;
            this.refreshUI();
        };
        header.appendChild(title);
        header.appendChild(closeBtn);
        panel.appendChild(header);

        const stats = document.createElement('div');
        stats.dataset.role = 'stats';
        stats.style.cssText = 'font-size:10px;color:#b8d0c1;margin-bottom:6px;';
        stats.textContent = `State: ${this.currentState} | Vehicles: ${count} | Incident: ${inc}`;
        panel.appendChild(stats);

        const row1 = document.createElement('div');
        row1.style.cssText = 'display:flex;gap:4px;margin-bottom:4px;';
        row1.appendChild(mkBtn('Start', () => this.startSimulation(), '#2d6a4f'));
        row1.appendChild(mkBtn('Pause', () => this.pauseSimulation(), '#8c6d1f'));
        row1.appendChild(mkBtn('Cont.', () => this.continueSimulation(), '#2a6f97'));
        panel.appendChild(row1);

        const row2 = document.createElement('div');
        row2.style.cssText = 'display:flex;gap:4px;margin-bottom:6px;';
        row2.appendChild(mkBtn('Reset', () => this.resetSimulation(), '#5a4a42'));
        row2.appendChild(mkBtn('End', () => this.endSimulation(), '#7f2d36'));
        row2.appendChild(mkBtn('+ Car', () => {
            if (!this.simulationMasterOn) this.startSimulation();
            this.traffic?.spawnVehicle();
            this.refreshUI();
        }, '#3d5a80'));
        panel.appendChild(row2);

        const mkToggle = (label, checked, onChange) => {
            const lbl = document.createElement('label');
            lbl.style.cssText = 'display:flex;align-items:center;gap:5px;margin:2px 0;cursor:pointer;font-size:10px;';
            const cb = document.createElement('input');
            cb.type = 'checkbox';
            cb.checked = checked;
            cb.onchange = () => onChange(cb.checked);
            lbl.appendChild(cb);
            lbl.appendChild(document.createTextNode(label));
            return lbl;
        };

        panel.appendChild(mkToggle('AI Vehicle Movement [V]', this.aiVehicleMovementEnabled, v => {
            this.aiVehicleMovementEnabled = v;
            this.syncDownstreamStates();
        }));
        panel.appendChild(mkToggle('Auto-Pause on Incident', this.autoPauseEnabled, v => {
            this.autoPauseEnabled = v;
        }));
        panel.appendChild(mkToggle('Beep Signal ON/OFF', this.beepSignalEnabled, v => {
            this.beepSignalEnabled = v;
        }));

        const spdLabel = document.createElement('div');
        spdLabel.style.cssText = 'margin-top:6px;font-size:10px;color:#cfe2d6;';
        spdLabel.textContent = `Speed: ${this.targetSpeedMps.toFixed(0)} m/s (${(this.targetSpeedMps * 3.6).toFixed(0)} km/h)`;
        panel.appendChild(spdLabel);

        const spdSlider = document.createElement('input');
        spdSlider.type = 'range';
        spdSlider.min = '0';
        spdSlider.max = '40';
        spdSlider.step = '1';
        spdSlider.value = String(this.targetSpeedMps);
        spdSlider.style.cssText = 'width:100%;margin:2px 0 6px;';
        spdSlider.oninput = () => {
            this.targetSpeedMps = Number(spdSlider.value);
            spdLabel.textContent = `Speed: ${this.targetSpeedMps.toFixed(0)} m/s (${(this.targetSpeedMps * 3.6).toFixed(0)} km/h)`;
            this.syncDownstreamStates();
        };
        panel.appendChild(spdSlider);

        const spawnLabel = document.createElement('div');
        spawnLabel.style.cssText = 'font-size:10px;color:#cfe2d6;';
        spawnLabel.textContent = `Spawn every: ${this.autoSpawnIntervalSeconds.toFixed(0)}s`;
        panel.appendChild(spawnLabel);

        const spawnSlider = document.createElement('input');
        spawnSlider.type = 'range';
        spawnSlider.min = '3';
        spawnSlider.max = '60';
        spawnSlider.step = '1';
        spawnSlider.value = String(this.autoSpawnIntervalSeconds);
        spawnSlider.style.cssText = 'width:100%;margin:2px 0 6px;';
        spawnSlider.oninput = () => {
            this.autoSpawnIntervalSeconds = Number(spawnSlider.value);
            spawnLabel.textContent = `Spawn every: ${this.autoSpawnIntervalSeconds.toFixed(0)}s`;
            this.syncDownstreamStates();
        };
        panel.appendChild(spawnSlider);

        if (this.problemController) {
            const pHeader = document.createElement('div');
            pHeader.style.cssText = 'font-weight:bold;font-size:10px;color:#a5e3b9;margin:6px 0 3px;';
            pHeader.textContent = 'TRAFFIC PROBLEMS';
            panel.appendChild(pHeader);

            const allRow = document.createElement('div');
            allRow.style.cssText = 'display:flex;gap:4px;margin-bottom:4px;';
            allRow.appendChild(mkBtn('ALL ON', () => {
                this.problemController.setAllIncidentsEnabled(true);
                this.refreshUI();
            }));
            allRow.appendChild(mkBtn('ALL OFF', () => {
                this.problemController.setAllIncidentsEnabled(false);
                this.refreshUI();
            }));
            panel.appendChild(allRow);

            for (const cfg of this.problemController.incidentConfigs) {
                panel.appendChild(mkToggle(
                    `${cfg.displayName} (${(cfg.probability * 100).toFixed(1)}%)`,
                    cfg.enabled,
                    v => this.problemController.setIncidentEnabled(cfg.type, v)
                ));
            }
        }

        this.panelElement.innerHTML = '';
        this.panelElement.appendChild(panel);
    }

    destroyOverlayUI() {
        if (this.panelElement && this.panelElement.parentNode) {
            this.panelElement.parentNode.removeChild(this.panelElement);
        }
        this.panelElement = null;
    }

    destroy() {
        this.destroyed = true;
        this.destroyOverlayUI();
        if (this.audioCtx) {
            try { this.audioCtx.close(); } catch {}
            this.audioCtx = null;
        }
        this.traffic = null;
        this.problemController = null;
    }
}
