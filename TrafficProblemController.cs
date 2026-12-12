using System;
using System.Collections.Generic;
using UnityEngine;

/// <summary>
/// Random traffic problem simulation engine using the 0.25s normalized merged
/// time-distance exposure model (stepExposure = 0.01 * dt + 0.004 * movedMeters).
/// Drives all stop-and-gradual-acceleration traffic flow profiles directly onto
/// AIVehicleAgent's generic driving API without embedding incident logic in the car AI.
/// </summary>
public class TrafficProblemController : MonoBehaviour
{
    public enum TrafficIncidentType
    {
        LaneBottleneck,
        PhantomShockwave,
        HeavyVehicleLag,
        PackClumping,
        SuddenBraking,
        RoadsideDistraction,
        HesitantDriver,
        CourtesyYielding,
        PostJamRecoveryLag,
        VehicleBreakdown
    }

    [Serializable]
    public class IncidentConfig
    {
        public TrafficIncidentType type;
        public string displayName;
        public bool enabled = true;
        [Range(0f, 1f)] public float probability;
        public float exposureThreshold;
        public float defaultDurationSeconds = 5.0f;
        [NonSerialized] public float accumulatedExposure;
        [NonSerialized] public bool evaluatedThisWindow;
    }

    [Serializable]
    public class ActiveIncidentState
    {
        public TrafficIncidentType type;
        public string displayName;
        public float totalDuration;
        public float remainingTime;
        public float elapsedTime;
        public RoadAutoConnect affectedRoad;
        public List<AIVehicleAgent> affectedVehicles = new List<AIVehicleAgent>();
    }

    public const float EvaluationWindowSeconds = 0.25f;
    public const float ActiveIncidentLockSeconds = 3.0f;

    public static TrafficProblemController Instance { get; private set; }

    [Header("Traffic Incident Engine (10 Random Problems)")]
    public List<IncidentConfig> incidentConfigs = new List<IncidentConfig>();
    [SerializeField] private ActiveIncidentState activeIncident;
    [SerializeField] private float incidentLockRemaining;

    private float _exposureWindowTimer;
    private bool _isSimulationRunning = true;
    private bool _isMovementEnabled = true;

    public event Action<ActiveIncidentState> OnIncidentActivated;
    public event Action<string> OnIncidentCleared;
    public event Action<string> OnBeepRequested;

    public ActiveIncidentState ActiveIncident => activeIncident;
    public float IncidentLockRemaining => incidentLockRemaining;

    private void Awake()
    {
        if (Instance != null && Instance != this)
        {
            Destroy(gameObject);
            return;
        }
        Instance = this;
        EnsureDefaultIncidentConfigs();
    }

    private void OnEnable()
    {
        AIVehicleAgent.OnVehicleStepped += HandleVehicleStepped;
    }

    private void OnDisable()
    {
        AIVehicleAgent.OnVehicleStepped -= HandleVehicleStepped;
    }

    private void OnDestroy()
    {
        if (Instance == this) Instance = null;
    }

    public void SetSimulationActiveState(bool simulationRunning, bool movementEnabled)
    {
        _isSimulationRunning = simulationRunning;
        _isMovementEnabled = movementEnabled;
    }

    public void StepTimers(float dt)
    {
        if (!_isSimulationRunning) return;

        if (incidentLockRemaining > 0f)
        {
            incidentLockRemaining = Mathf.Max(0f, incidentLockRemaining - dt);
        }

        if (activeIncident != null)
        {
            activeIncident.elapsedTime += dt;
            activeIncident.remainingTime -= dt;
            ApplyPhasedTrafficProblemBehavior();

            if (activeIncident.remainingTime <= 0f)
            {
                ClearActiveIncident(recordAsCleared: true);
            }
        }
    }

    public void ResetAllState()
    {
        ClearActiveIncident(recordAsCleared: false);
        incidentLockRemaining = 0f;
        _exposureWindowTimer = 0f;

        for (int i = 0; i < incidentConfigs.Count; i++)
        {
            incidentConfigs[i].accumulatedExposure = 0f;
            incidentConfigs[i].evaluatedThisWindow = false;
        }
    }

    public void EnsureDefaultIncidentConfigs()
    {
        if (incidentConfigs != null && incidentConfigs.Count == 10) return;

        incidentConfigs = new List<IncidentConfig>
        {
            new IncidentConfig { type = TrafficIncidentType.LaneBottleneck,      displayName = "Lane Bottleneck",       enabled = true, probability = 0.040f, exposureThreshold = 0.040f, defaultDurationSeconds = 6.0f },
            new IncidentConfig { type = TrafficIncidentType.PhantomShockwave,    displayName = "Phantom Shockwave",     enabled = true, probability = 0.035f, exposureThreshold = 0.035f, defaultDurationSeconds = 5.0f },
            new IncidentConfig { type = TrafficIncidentType.HeavyVehicleLag,     displayName = "Heavy Vehicle Lag",     enabled = true, probability = 0.030f, exposureThreshold = 0.030f, defaultDurationSeconds = 5.5f },
            new IncidentConfig { type = TrafficIncidentType.PackClumping,        displayName = "Pack Clumping",         enabled = true, probability = 0.025f, exposureThreshold = 0.025f, defaultDurationSeconds = 5.0f },
            new IncidentConfig { type = TrafficIncidentType.SuddenBraking,       displayName = "Sudden Braking",        enabled = true, probability = 0.020f, exposureThreshold = 0.020f, defaultDurationSeconds = 4.0f },
            new IncidentConfig { type = TrafficIncidentType.RoadsideDistraction, displayName = "Roadside Distraction",  enabled = true, probability = 0.015f, exposureThreshold = 0.015f, defaultDurationSeconds = 4.5f },
            new IncidentConfig { type = TrafficIncidentType.HesitantDriver,      displayName = "Hesitant Driver",       enabled = true, probability = 0.012f, exposureThreshold = 0.012f, defaultDurationSeconds = 4.0f },
            new IncidentConfig { type = TrafficIncidentType.CourtesyYielding,    displayName = "Courtesy Yielding",     enabled = true, probability = 0.010f, exposureThreshold = 0.010f, defaultDurationSeconds = 4.0f },
            new IncidentConfig { type = TrafficIncidentType.PostJamRecoveryLag,  displayName = "Post-Jam Recovery Lag", enabled = true, probability = 0.008f, exposureThreshold = 0.008f, defaultDurationSeconds = 4.5f },
            new IncidentConfig { type = TrafficIncidentType.VehicleBreakdown,    displayName = "Vehicle Breakdown",     enabled = true, probability = 0.0035f, exposureThreshold = 0.0035f, defaultDurationSeconds = 7.0f }
        };
    }

    public void SetAllIncidentsEnabled(bool enabled)
    {
        for (int i = 0; i < incidentConfigs.Count; i++)
        {
            incidentConfigs[i].enabled = enabled;
            if (!enabled)
            {
                incidentConfigs[i].accumulatedExposure = 0f;
                incidentConfigs[i].evaluatedThisWindow = false;
            }
        }

        if (!enabled)
        {
            ClearActiveIncident(recordAsCleared: true);
            incidentLockRemaining = 0f;
        }
    }

    public void SetIncidentEnabled(TrafficIncidentType type, bool enabled)
    {
        for (int i = 0; i < incidentConfigs.Count; i++)
        {
            if (incidentConfigs[i].type == type)
            {
                incidentConfigs[i].enabled = enabled;
                if (!enabled)
                {
                    incidentConfigs[i].accumulatedExposure = 0f;
                    if (activeIncident != null && activeIncident.type == type)
                    {
                        ClearActiveIncident(recordAsCleared: true);
                    }
                }
                break;
            }
        }
    }

    private void HandleVehicleStepped(AIVehicleAgent agent, float dt, float movedMeters)
    {
        AccumulateExposure(dt, movedMeters);
    }

    public void AccumulateExposure(float dt, float movedMeters)
    {
        if (!_isSimulationRunning || !_isMovementEnabled) return;

        float stepExposure = 0.01f * Mathf.Max(0f, dt) + 0.004f * Mathf.Max(0f, movedMeters);
        _exposureWindowTimer += dt;

        for (int i = 0; i < incidentConfigs.Count; i++)
        {
            if (incidentConfigs[i].enabled)
            {
                incidentConfigs[i].accumulatedExposure += stepExposure;
            }
        }

        if (_exposureWindowTimer >= EvaluationWindowSeconds)
        {
            _exposureWindowTimer -= EvaluationWindowSeconds;
            EvaluateIncidentWindow();
        }
    }

    private void EvaluateIncidentWindow()
    {
        for (int i = 0; i < incidentConfigs.Count; i++)
        {
            incidentConfigs[i].evaluatedThisWindow = false;
        }

        if (activeIncident != null || incidentLockRemaining > 0f) return;
        if (AIVehicleAgent.ActiveVehicles.Count == 0) return;

        for (int i = 0; i < incidentConfigs.Count; i++)
        {
            IncidentConfig cfg = incidentConfigs[i];
            if (!cfg.enabled || cfg.evaluatedThisWindow) continue;
            if (cfg.accumulatedExposure < cfg.exposureThreshold) continue;

            cfg.evaluatedThisWindow = true;
            cfg.accumulatedExposure = 0f;

            if (UnityEngine.Random.value <= cfg.probability)
            {
                if (TryActivateIncident(cfg)) break;
            }
        }
    }

    public bool TryActivateIncident(IncidentConfig cfg)
    {
        if (cfg == null || !cfg.enabled) return false;
        if (activeIncident != null || incidentLockRemaining > 0f) return false;

        var vehicles = AIVehicleAgent.ActiveVehicles;
        if (vehicles.Count == 0) return false;

        var affected = new List<AIVehicleAgent>();
        RoadAutoConnect targetRoad = null;

        switch (cfg.type)
        {
            case TrafficIncidentType.LaneBottleneck:
                targetRoad = vehicles[UnityEngine.Random.Range(0, vehicles.Count)].CurrentRoad;
                for (int i = 0; i < vehicles.Count; i++)
                {
                    if (vehicles[i].CurrentRoad == targetRoad || vehicles.Count <= 3) affected.Add(vehicles[i]);
                }
                break;

            case TrafficIncidentType.PhantomShockwave:
                int seed = UnityEngine.Random.Range(0, vehicles.Count);
                targetRoad = vehicles[seed].CurrentRoad;
                for (int offset = 0; offset < Mathf.Min(4, vehicles.Count); offset++)
                {
                    AIVehicleAgent v = vehicles[(seed + offset) % vehicles.Count];
                    v.ApplyImmediateBrake(0.20f);
                    affected.Add(v);
                }
                break;

            case TrafficIncidentType.HeavyVehicleLag:
                for (int i = 0; i < vehicles.Count; i++)
                {
                    if (vehicles[i].IsHeavyVehicle)
                    {
                        if (targetRoad == null) targetRoad = vehicles[i].CurrentRoad;
                        affected.Add(vehicles[i]);
                    }
                }
                if (affected.Count == 0) return false;
                break;

            case TrafficIncidentType.PackClumping:
                targetRoad = vehicles[0].CurrentRoad;
                for (int i = 0; i < vehicles.Count; i++) affected.Add(vehicles[i]);
                break;

            case TrafficIncidentType.SuddenBraking:
                AIVehicleAgent suddenTarget = vehicles[UnityEngine.Random.Range(0, vehicles.Count)];
                targetRoad = suddenTarget.CurrentRoad;
                suddenTarget.ApplyImmediateBrake(0f);
                affected.Add(suddenTarget);
                OnBeepRequested?.Invoke("Sudden Braking");
                break;

            case TrafficIncidentType.RoadsideDistraction:
                for (int i = 0; i < Mathf.Min(2, vehicles.Count); i++)
                {
                    AIVehicleAgent v = vehicles[UnityEngine.Random.Range(0, vehicles.Count)];
                    if (targetRoad == null) targetRoad = v.CurrentRoad;
                    v.ApplyImmediateBrake(0.45f);
                    if (!affected.Contains(v)) affected.Add(v);
                }
                break;

            case TrafficIncidentType.HesitantDriver:
                AIVehicleAgent hesitant = vehicles[UnityEngine.Random.Range(0, vehicles.Count)];
                targetRoad = hesitant.CurrentRoad;
                hesitant.ApplyImmediateBrake(0.15f);
                affected.Add(hesitant);
                break;

            case TrafficIncidentType.CourtesyYielding:
                AIVehicleAgent yielder = vehicles[UnityEngine.Random.Range(0, vehicles.Count)];
                targetRoad = yielder.CurrentRoad;
                yielder.ApplyImmediateBrake(0f);
                affected.Add(yielder);
                OnBeepRequested?.Invoke("Courtesy Yielding");
                break;

            case TrafficIncidentType.PostJamRecoveryLag:
                targetRoad = vehicles[0].CurrentRoad;
                for (int i = 0; i < vehicles.Count; i++)
                {
                    vehicles[i].ApplyImmediateBrake(0.10f);
                    affected.Add(vehicles[i]);
                }
                break;

            case TrafficIncidentType.VehicleBreakdown:
                AIVehicleAgent broken = vehicles[UnityEngine.Random.Range(0, vehicles.Count)];
                targetRoad = broken.CurrentRoad;
                broken.ApplyImmediateBrake(0f);
                affected.Add(broken);
                OnBeepRequested?.Invoke("Vehicle Breakdown");
                break;
        }

        if (affected.Count == 0) return false;

        activeIncident = new ActiveIncidentState
        {
            type = cfg.type,
            displayName = cfg.displayName,
            totalDuration = cfg.defaultDurationSeconds,
            remainingTime = cfg.defaultDurationSeconds,
            elapsedTime = 0f,
            affectedRoad = targetRoad,
            affectedVehicles = affected
        };

        incidentLockRemaining = ActiveIncidentLockSeconds;
        ApplyPhasedTrafficProblemBehavior();
        OnIncidentActivated?.Invoke(activeIncident);
        return true;
    }

    /// <summary>
    /// Controls all acceleration, deceleration, forced stops, and gradual recovery curves
    /// directly inside the Traffic Problem system so car behavior visibly reflects each problem.
    /// </summary>
    private void ApplyPhasedTrafficProblemBehavior()
    {
        if (activeIncident == null) return;

        float t = activeIncident.elapsedTime;
        float dur = Mathf.Max(0.5f, activeIncident.totalDuration);
        var list = activeIncident.affectedVehicles;

        for (int i = 0; i < list.Count; i++)
        {
            AIVehicleAgent v = list[i];
            if (v == null) continue;

            switch (activeIncident.type)
            {
                case TrafficIncidentType.SuddenBraking:
                    // Forced full stop (0..1.5s), then gradual acceleration ramp (1.5s..dur)
                    if (t < 1.5f)
                    {
                        v.SetDrivingOverrides(0f, 0.12f, 1.35f, holdStopped: true, contacted: true);
                    }
                    else
                    {
                        float ramp = Mathf.Clamp01((t - 1.5f) / Mathf.Max(0.5f, dur - 1.5f));
                        v.SetDrivingOverrides(Mathf.Lerp(0.18f, 1.0f, ramp), Mathf.Lerp(0.16f, 0.65f, ramp), 1.2f, holdStopped: false, contacted: true);
                    }
                    break;

                case TrafficIncidentType.VehicleBreakdown:
                    // Immobilized stop (0..75% duration), then slow limp-mode gradual acceleration
                    if (t < dur * 0.75f)
                    {
                        v.SetDrivingOverrides(0f, 0.1f, 1.0f, holdStopped: true, contacted: true);
                    }
                    else
                    {
                        float ramp = Mathf.Clamp01((t - dur * 0.75f) / Mathf.Max(0.4f, dur * 0.25f));
                        v.SetDrivingOverrides(Mathf.Lerp(0.15f, 0.85f, ramp), 0.18f, 1.1f, holdStopped: false, contacted: true);
                    }
                    break;

                case TrafficIncidentType.PhantomShockwave:
                    // Backward staggered wave: sharp deceleration followed by gradual pull-away
                    float waveStart = i * 0.45f;
                    if (t < waveStart)
                    {
                        v.SetDrivingOverrides(0.85f, 0.8f, 1.0f, holdStopped: false, contacted: true);
                    }
                    else if (t < waveStart + 1.0f)
                    {
                        v.SetDrivingOverrides(0.08f, 0.18f, 1.15f, holdStopped: true, contacted: true);
                    }
                    else
                    {
                        float ramp = Mathf.Clamp01((t - (waveStart + 1.0f)) / 2.2f);
                        v.SetDrivingOverrides(Mathf.Lerp(0.18f, 1.0f, ramp), Mathf.Lerp(0.20f, 0.70f, ramp), 1.05f, holdStopped: false, contacted: true);
                    }
                    break;

                case TrafficIncidentType.LaneBottleneck:
                    if (t < dur * 0.55f)
                    {
                        v.SetDrivingOverrides(0.22f, 0.26f, 1.25f, holdStopped: false, contacted: true);
                    }
                    else
                    {
                        float ramp = Mathf.Clamp01((t - dur * 0.55f) / (dur * 0.45f));
                        v.SetDrivingOverrides(Mathf.Lerp(0.25f, 1.0f, ramp), Mathf.Lerp(0.26f, 0.72f, ramp), 1.1f, holdStopped: false, contacted: true);
                    }
                    break;

                case TrafficIncidentType.HeavyVehicleLag:
                    float heavyRamp = Mathf.Clamp01(t / dur);
                    v.SetDrivingOverrides(Mathf.Lerp(0.35f, 0.88f, heavyRamp), 0.16f, 1.15f, holdStopped: false, contacted: true);
                    break;

                case TrafficIncidentType.PackClumping:
                    float pulse = 0.55f + 0.18f * Mathf.Sin(t * 2.4f);
                    v.SetDrivingOverrides(pulse, 0.40f, 0.42f, holdStopped: false, contacted: true);
                    break;

                case TrafficIncidentType.RoadsideDistraction:
                    if (t < dur * 0.5f)
                    {
                        v.SetDrivingOverrides(0.30f, 0.28f, 1.1f, holdStopped: false, contacted: true);
                    }
                    else
                    {
                        float ramp = Mathf.Clamp01((t - dur * 0.5f) / (dur * 0.5f));
                        v.SetDrivingOverrides(Mathf.Lerp(0.32f, 1.0f, ramp), Mathf.Lerp(0.28f, 0.80f, ramp), 1.05f, holdStopped: false, contacted: true);
                    }
                    break;

                case TrafficIncidentType.HesitantDriver:
                    if (t < 1.6f)
                    {
                        v.SetDrivingOverrides(0f, 0.2f, 1.1f, holdStopped: true, contacted: true);
                    }
                    else
                    {
                        float ramp = Mathf.Clamp01((t - 1.6f) / Mathf.Max(0.5f, dur - 1.6f));
                        v.SetDrivingOverrides(Mathf.Lerp(0.24f, 0.90f, ramp), 0.24f, 1.05f, holdStopped: false, contacted: true);
                    }
                    break;

                case TrafficIncidentType.CourtesyYielding:
                    if (t < 1.8f)
                    {
                        v.SetDrivingOverrides(0f, 0.2f, 1.2f, holdStopped: true, contacted: true);
                    }
                    else
                    {
                        float ramp = Mathf.Clamp01((t - 1.8f) / Mathf.Max(0.5f, dur - 1.8f));
                        v.SetDrivingOverrides(Mathf.Lerp(0.22f, 1.0f, ramp), Mathf.Lerp(0.26f, 0.75f, ramp), 1.1f, holdStopped: false, contacted: true);
                    }
                    break;

                case TrafficIncidentType.PostJamRecoveryLag:
                    float releaseAt = 0.5f + 0.45f * (i % 4);
                    if (t < releaseAt)
                    {
                        v.SetDrivingOverrides(0f, 0.2f, 1.05f, holdStopped: true, contacted: true);
                    }
                    else
                    {
                        float ramp = Mathf.Clamp01((t - releaseAt) / Mathf.Max(0.5f, dur - releaseAt));
                        v.SetDrivingOverrides(Mathf.Lerp(0.20f, 1.0f, ramp), 0.20f, 1.05f, holdStopped: false, contacted: true);
                    }
                    break;
            }
        }

        // Any other vehicle entering or sharing the affected road also signals contact
        if (activeIncident.affectedRoad != null)
        {
            var all = AIVehicleAgent.ActiveVehicles;
            for (int i = 0; i < all.Count; i++)
            {
                if (all[i] != null && all[i].CurrentRoad == activeIncident.affectedRoad)
                {
                    all[i].SetExternalContact(true);
                }
            }
        }
    }

    public void ClearActiveIncident(bool recordAsCleared)
    {
        if (activeIncident == null) return;

        for (int i = 0; i < activeIncident.affectedVehicles.Count; i++)
        {
            AIVehicleAgent v = activeIncident.affectedVehicles[i];
            if (v != null) v.ResetDrivingOverrides();
        }
        var allVehs = AIVehicleAgent.ActiveVehicles;
        for (int i = 0; i < allVehs.Count; i++)
        {
            if (allVehs[i] != null) allVehs[i].ResetDrivingOverrides();
        }

        string clearedName = activeIncident.displayName;
        activeIncident = null;

        if (recordAsCleared)
        {
            OnIncidentCleared?.Invoke(clearedName);
        }
    }
}
