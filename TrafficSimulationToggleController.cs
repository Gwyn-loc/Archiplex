using System;
using UnityEngine;
#if ENABLE_INPUT_SYSTEM
using UnityEngine.InputSystem;
#endif

/// <summary>
/// Master simulation toggle & control panel (Simulation ON/OFF, Start, Pause,
/// Continue, Reset, Auto-Pause, End, AI Vehicle Movement [V], 0-100 m/s Speed,
/// Scroll Speed toggle, Beep Signal toggle, 60s auto-spawner, and Problem Toggles).
/// </summary>
public class TrafficSimulationToggleController : MonoBehaviour
{
    public enum SimulationState
    {
        Off,
        Ready,
        Running,
        Paused,
        Ended
    }

    public static TrafficSimulationToggleController Instance { get; private set; }

    [Header("Master Simulation Controls")]
    [SerializeField] private bool simulationMasterOn = true;
    [SerializeField] private SimulationState currentState = SimulationState.Ready;
    [SerializeField] private bool autoStartOnPlay = true;
    [SerializeField] private bool autoPauseEnabled = false;

    [Header("Movement, Speed & Scroll Controls")]
    [Tooltip("Toggle AI Vehicle Movement independently (Shortcut: V).")]
    [SerializeField] private bool aiVehicleMovementEnabled = true;
    [Range(0f, 100f)]
    [SerializeField] private float targetSpeedMetersPerSecond = 14f;
    [Tooltip("Separate toggle allowing mouse scroll wheel to adjust speed.")]
    [SerializeField] private bool scrollSpeedEnabled = false;
    public float scrollSpeedSensitivity = 2.0f;

    [Header("Beep Signal Audio")]
    [SerializeField] private bool beepSignalEnabled = true;
    public float minGlobalBeepInterval = 1.1f;

    [Header("Vehicle Spawning")]
    public float autoSpawnIntervalSeconds = 60f;
    public GameObject customVehiclePrefab;
    [SerializeField] private float autoSpawnTimer;

    [Header("Connected Traffic Problem Controller")]
    public TrafficProblemController problemController;

    [Header("Built-In Side-Panel HUD")]
    public bool showBuiltInSidePanelHUD = true;

    private AudioSource _audioSource;
    private AudioClip _beepClip;
    private float _lastBeepTime = -10f;
    private Vector2 _hudScroll;

    public event Action<SimulationState> OnSimulationStateChanged;

    public bool SimulationMasterOn => simulationMasterOn;
    public SimulationState CurrentState => currentState;
    public bool AIVehicleMovementEnabled => aiVehicleMovementEnabled;
    public float TargetSpeedMetersPerSecond => Mathf.Clamp(targetSpeedMetersPerSecond, 0f, 100f);
    public bool ScrollSpeedEnabled => scrollSpeedEnabled;
    public bool BeepSignalEnabled => beepSignalEnabled;
    public bool AutoPauseEnabled => autoPauseEnabled;

    public bool IsSimulationRunning => simulationMasterOn && currentState == SimulationState.Running;
    public bool CanVehiclesMove => IsSimulationRunning && aiVehicleMovementEnabled;

    private void Awake()
    {
        if (Instance != null && Instance != this)
        {
            Destroy(gameObject);
            return;
        }
        Instance = this;

        EnsureProblemController();
        SetupAudio();
        SyncDownstreamStates();
    }

    private void OnEnable()
    {
        EnsureProblemController();
        AIVehicleAgent.OnHornRequested += TriggerBeepSignal;
        if (problemController != null)
        {
            problemController.OnBeepRequested += TriggerBeepSignal;
            problemController.OnIncidentActivated += HandleIncidentActivated;
        }
    }

    private void OnDisable()
    {
        AIVehicleAgent.OnHornRequested -= TriggerBeepSignal;
        if (problemController != null)
        {
            problemController.OnBeepRequested -= TriggerBeepSignal;
            problemController.OnIncidentActivated -= HandleIncidentActivated;
        }
    }

    private void Start()
    {
        if (autoStartOnPlay && simulationMasterOn)
        {
            StartSimulation();
        }
        else
        {
            currentState = simulationMasterOn ? SimulationState.Ready : SimulationState.Off;
            SyncDownstreamStates();
        }
    }

    private void Update()
    {
        if (!Application.isPlaying) return;

        if (WasKeyPressed(KeyCode.V))
        {
            SetAIVehicleMovement(!aiVehicleMovementEnabled);
        }

        if (scrollSpeedEnabled)
        {
            float scrollDelta = GetMouseScrollDelta();
            if (Mathf.Abs(scrollDelta) > 0.001f)
            {
                SetTargetSpeed(targetSpeedMetersPerSecond + scrollDelta * scrollSpeedSensitivity);
            }
        }

        SyncDownstreamStates();

        float dt = Time.deltaTime;
        if (problemController != null)
        {
            problemController.StepTimers(dt);
        }

        if (!IsSimulationRunning) return;

        UpdateAutoSpawn(dt);
        UpdateAutoPauseConditions();
    }

    private void OnDestroy()
    {
        if (Instance == this) Instance = null;
    }

    private void EnsureProblemController()
    {
        if (problemController == null)
        {
            problemController = GetComponent<TrafficProblemController>() ?? TrafficProblemController.Instance;
            if (problemController == null)
            {
                problemController = gameObject.AddComponent<TrafficProblemController>();
            }
        }
    }

    private void SyncDownstreamStates()
    {
        AIVehicleAgent.GlobalMovementEnabled = CanVehiclesMove;
        AIVehicleAgent.GlobalSpeedLimitMps = TargetSpeedMetersPerSecond;
        if (problemController != null)
        {
            problemController.SetSimulationActiveState(IsSimulationRunning, aiVehicleMovementEnabled);
        }
    }

    private void HandleIncidentActivated(TrafficProblemController.ActiveIncidentState state)
    {
        if (autoPauseEnabled && state != null)
        {
            PauseSimulation();
        }
    }

    // =========================================================================
    // MAIN SIMULATION CONTROLS
    // =========================================================================

    public void SetSimulationMaster(bool on)
    {
        simulationMasterOn = on;
        if (!simulationMasterOn)
        {
            currentState = SimulationState.Off;
            StopBeepAudio();
        }
        else if (currentState == SimulationState.Off || currentState == SimulationState.Ended)
        {
            currentState = SimulationState.Ready;
        }
        SyncDownstreamStates();
        OnSimulationStateChanged?.Invoke(currentState);
    }

    public void StartSimulation()
    {
        simulationMasterOn = true;
        currentState = SimulationState.Running;
        SyncDownstreamStates();
        OnSimulationStateChanged?.Invoke(currentState);
    }

    public void PauseSimulation()
    {
        if (!simulationMasterOn || currentState != SimulationState.Running) return;
        currentState = SimulationState.Paused;
        StopBeepAudio();
        SyncDownstreamStates();
        OnSimulationStateChanged?.Invoke(currentState);
    }

    public void ContinueSimulation()
    {
        if (!simulationMasterOn || currentState != SimulationState.Paused) return;
        currentState = SimulationState.Running;
        SyncDownstreamStates();
        OnSimulationStateChanged?.Invoke(currentState);
    }

    public void ResetSimulation()
    {
        autoSpawnTimer = 0f;
        problemController?.ResetAllState();
        AIVehicleAgent.ClearAllVehicles();
        StopBeepAudio();

        currentState = simulationMasterOn ? SimulationState.Ready : SimulationState.Off;
        SyncDownstreamStates();
        OnSimulationStateChanged?.Invoke(currentState);
    }

    public void SetAutoPauseEnabled(bool enabled)
    {
        autoPauseEnabled = enabled;
    }

    public void EndSimulation()
    {
        autoSpawnTimer = 0f;
        problemController?.ClearActiveIncident(recordAsCleared: false);
        AIVehicleAgent.ClearAllVehicles();
        StopBeepAudio();
        simulationMasterOn = false;
        currentState = SimulationState.Ended;
        SyncDownstreamStates();
        OnSimulationStateChanged?.Invoke(currentState);
    }

    public void SetAIVehicleMovement(bool enabled)
    {
        aiVehicleMovementEnabled = enabled;
        SyncDownstreamStates();
    }

    public void SetTargetSpeed(float metersPerSecond)
    {
        if (float.IsNaN(metersPerSecond) || float.IsInfinity(metersPerSecond)) return;
        targetSpeedMetersPerSecond = Mathf.Clamp(metersPerSecond, 0f, 100f);
        SyncDownstreamStates();
    }

    public void SetScrollSpeedEnabled(bool enabled)
    {
        scrollSpeedEnabled = enabled;
    }

    public void SetBeepSignalEnabled(bool enabled)
    {
        beepSignalEnabled = enabled;
        if (!beepSignalEnabled) StopBeepAudio();
    }

    public AIVehicleAgent SpawnVehicleManual(AIVehicleAgent.VehicleClass? cls = null)
    {
        return AIVehicleAgent.TrySpawnVehicle(cls, customVehiclePrefab);
    }

    private void UpdateAutoSpawn(float dt)
    {
        if (autoSpawnIntervalSeconds <= 0.1f) autoSpawnIntervalSeconds = 60f;
        autoSpawnTimer += dt;
        if (autoSpawnTimer >= autoSpawnIntervalSeconds)
        {
            autoSpawnTimer -= autoSpawnIntervalSeconds;
            AIVehicleAgent.TrySpawnVehicle(null, customVehiclePrefab);
        }
    }

    private void UpdateAutoPauseConditions()
    {
        if (!autoPauseEnabled || currentState != SimulationState.Running || problemController == null) return;
        var vehicles = AIVehicleAgent.ActiveVehicles;
        var active = problemController.ActiveIncident;
        if (vehicles.Count >= 2 && targetSpeedMetersPerSecond > 0.5f && aiVehicleMovementEnabled && active != null)
        {
            bool allStopped = true;
            for (int i = 0; i < vehicles.Count; i++)
            {
                if (!vehicles[i].IsStopped) { allStopped = false; break; }
            }
            if (allStopped && active.elapsedTime > 2.5f)
            {
                PauseSimulation();
            }
        }
    }

    // =========================================================================
    // AUDIO BEEP SIGNAL
    // =========================================================================

    private void SetupAudio()
    {
        _audioSource = GetComponent<AudioSource>() ?? gameObject.AddComponent<AudioSource>();
        _audioSource.playOnAwake = false;
        _audioSource.loop = false;
        _audioSource.spatialBlend = 0f;
        _audioSource.volume = 0.25f;

        const int sampleRate = 22050;
        const float duration = 0.16f;
        int samples = Mathf.RoundToInt(sampleRate * duration);
        float[] data = new float[samples];
        for (int i = 0; i < samples; i++)
        {
            float t = i / (float)sampleRate;
            float env = Mathf.Sin(Mathf.PI * (i / (float)samples));
            data[i] = env * 0.45f * (Mathf.Sin(2f * Mathf.PI * 420f * t) + Mathf.Sin(2f * Mathf.PI * 525f * t));
        }
        _beepClip = AudioClip.Create("PhilippineHornBeep", samples, 1, sampleRate, false);
        _beepClip.SetData(data, 0);
    }

    public void TriggerBeepSignal(string reason)
    {
        if (!beepSignalEnabled || !IsSimulationRunning) return;
        float now = Time.unscaledTime;
        if (now - _lastBeepTime < minGlobalBeepInterval) return;

        _lastBeepTime = now;
        if (_audioSource != null && _beepClip != null) _audioSource.PlayOneShot(_beepClip);
    }

    private void StopBeepAudio()
    {
        if (_audioSource != null && _audioSource.isPlaying) _audioSource.Stop();
    }

    // =========================================================================
    // BUILT-IN SIDE-PANEL HUD (NO SECONDS COUNTING OR MAP PROBLEM INDICATORS)
    // =========================================================================

    private void OnGUI()
    {
        if (!showBuiltInSidePanelHUD || !Application.isPlaying) return;

        const float panelWidth = 310f;
        float panelHeight = Mathf.Max(420f, Screen.height - 24f);
        Rect panelRect = new Rect(Screen.width - panelWidth - 12f, 12f, panelWidth, panelHeight);

        GUI.Box(panelRect, "");
        GUILayout.BeginArea(new Rect(panelRect.x + 10f, panelRect.y + 10f, panelWidth - 20f, panelHeight - 20f));
        _hudScroll = GUILayout.BeginScrollView(_hudScroll);

        GUILayout.Label("<b>PH TRAFFIC SIM CONTROLLER</b>");
        GUILayout.Label($"State: {currentState} | Vehicles: {AIVehicleAgent.ActiveVehicles.Count}");

        GUILayout.Space(6f);
        bool master = GUILayout.Toggle(simulationMasterOn, " Simulation ON/OFF");
        if (master != simulationMasterOn) SetSimulationMaster(master);

        GUILayout.BeginHorizontal();
        if (GUILayout.Button("Start")) StartSimulation();
        if (GUILayout.Button("Pause")) PauseSimulation();
        if (GUILayout.Button("Continue")) ContinueSimulation();
        GUILayout.EndHorizontal();

        GUILayout.BeginHorizontal();
        if (GUILayout.Button("Reset")) ResetSimulation();
        if (GUILayout.Button("End")) EndSimulation();
        GUILayout.EndHorizontal();

        bool ap = GUILayout.Toggle(autoPauseEnabled, " Auto-Pause");
        if (ap != autoPauseEnabled) SetAutoPauseEnabled(ap);

        bool aiMove = GUILayout.Toggle(aiVehicleMovementEnabled, " AI Vehicle Movement [V]");
        if (aiMove != aiVehicleMovementEnabled) SetAIVehicleMovement(aiMove);

        GUILayout.Space(6f);
        GUILayout.Label($"Speed: {targetSpeedMetersPerSecond:F1} m/s ({targetSpeedMetersPerSecond * 3.6f:F0} km/h)");
        float newSpeed = GUILayout.HorizontalSlider(targetSpeedMetersPerSecond, 0f, 100f);
        if (Mathf.Abs(newSpeed - targetSpeedMetersPerSecond) > 0.01f) SetTargetSpeed(newSpeed);

        bool scrollSpd = GUILayout.Toggle(scrollSpeedEnabled, " Scroll Speed ON/OFF");
        if (scrollSpd != scrollSpeedEnabled) SetScrollSpeedEnabled(scrollSpd);

        bool beep = GUILayout.Toggle(beepSignalEnabled, " Beep Signal ON/OFF");
        if (beep != beepSignalEnabled) SetBeepSignalEnabled(beep);

        GUILayout.Space(6f);
        if (GUILayout.Button("Add Vehicle")) SpawnVehicleManual();

        if (problemController != null)
        {
            GUILayout.Space(10f);
            GUILayout.Label("<b>TRAFFIC PROBLEM TOGGLES</b>");
            GUILayout.BeginHorizontal();
            if (GUILayout.Button("ALL ON")) problemController.SetAllIncidentsEnabled(true);
            if (GUILayout.Button("ALL OFF")) problemController.SetAllIncidentsEnabled(false);
            GUILayout.EndHorizontal();

            for (int i = 0; i < problemController.incidentConfigs.Count; i++)
            {
                var cfg = problemController.incidentConfigs[i];
                bool tog = GUILayout.Toggle(cfg.enabled, $" {cfg.displayName} ({cfg.probability * 100f:0.##}%)");
                if (tog != cfg.enabled) problemController.SetIncidentEnabled(cfg.type, tog);
            }
        }

        GUILayout.EndScrollView();
        GUILayout.EndArea();
    }

    private static bool WasKeyPressed(KeyCode key)
    {
#if ENABLE_INPUT_SYSTEM
        if (Keyboard.current != null && key == KeyCode.V) return Keyboard.current.vKey.wasPressedThisFrame;
        return false;
#else
        return Input.GetKeyDown(key);
#endif
    }

    private static float GetMouseScrollDelta()
    {
#if ENABLE_INPUT_SYSTEM
        return Mouse.current != null ? Mouse.current.scroll.ReadValue().y / 120f : 0f;
#else
        return Input.mouseScrollDelta.y;
#endif
    }
}
