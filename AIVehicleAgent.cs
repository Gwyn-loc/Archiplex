using System;
using System.Collections.Generic;
using UnityEngine;

/// <summary>
/// AI vehicle agent implementing Philippine right-hand lane following,
/// smooth intersection turnEntry -> postTurnRightExit navigation,
/// four-sided perimeter colliders, eight-point perimeter validation,
/// vehicle spawning, following distance, and incident responsiveness.
/// </summary>
[RequireComponent(typeof(Rigidbody))]
public class AIVehicleAgent : MonoBehaviour
{
    public enum VehicleClass
    {
        Motorcycle,
        Car,
        Bus,
        Truck
    }

    private enum RoutePhase
    {
        ApproachToTurnEntry,
        IntersectionTransition,
        ExitSegment,
        WaitingAtUnconnectedExit
    }

    public struct VehicleDimensions
    {
        public float width;
        public float length;
        public float colliderWidth;
        public float colliderLength;
        public float height;
        public float speedMultiplier;
        public float acceleration;
        public float braking;
        public Color defaultColor;
    }

    private static readonly List<AIVehicleAgent> AllVehicles = new List<AIVehicleAgent>();
    public static IReadOnlyList<AIVehicleAgent> ActiveVehicles => AllVehicles;

    // Global driving inputs set by simulation controller (keeps AIVehicleAgent decoupled from problem logic)
    public static bool GlobalMovementEnabled { get; set; } = true;
    public static float GlobalSpeedLimitMps { get; set; } = 14f;
    public static event Action<AIVehicleAgent, float, float> OnVehicleStepped;
    public static event Action<string> OnHornRequested;

    [Header("Vehicle Identity & Dimensions")]
    public VehicleClass vehicleClass = VehicleClass.Car;
    public float vehicleWidth = 1.60f;
    public float vehicleLength = 3.60f;
    public float colliderWidth = 1.45f;
    public float colliderLength = 3.25f;
    public float vehicleHeight = 1.45f;

    [Header("Driving & Safety Parameters")]
    public float baseAcceleration = 10f;
    public float baseBraking = 18f;
    public float minFollowingGap = 1.6f;
    public float timeHeadwaySeconds = 0.45f;
    public float sensorLookaheadDistance = 12f;
    public LayerMask roadEdgeMask = ~0;

    [Header("Runtime Navigation State (Read-Only)")]
    [SerializeField] private float currentSpeed;
    [SerializeField] private bool isStoppedByObstruction;
    [SerializeField] private bool isExternallyHeld;
    [SerializeField] private bool isExternallyContacted;

    private readonly List<Renderer> _blinkerRenderers = new List<Renderer>(4);
    private MaterialPropertyBlock _blinkerPropBlock;
    private static Material _sharedBlinkerMat;
    private bool _hasStartedMoving;

    // Navigation route state
    private RoadAutoConnect _currentRoad;
    private RoadAutoConnect.IntersectionRoute _currentRoute;
    private bool _hasValidRoute;
    private RoutePhase _phase = RoutePhase.ApproachToTurnEntry;
    private float _phaseProgress;
    private float _phaseLength;
    private float _stoppedSeconds;
    private float _beepCooldown;
    private Rigidbody _rb;

    // Four-sided perimeter colliders
    private BoxCollider _edgeFront;
    private BoxCollider _edgeBack;
    private BoxCollider _edgeLeft;
    private BoxCollider _edgeRight;

    // Pure vehicle driving overrides (set externally by road/traffic controllers)
    private float _externalSpeedFactor = 1f;
    private float _externalAccelFactor = 1f;
    private float _externalFollowingGapFactor = 1f;
    private float _startupDelayTimer;
    private bool _wasQueuedStopped;

    private static Material _sharedBodyMat;
    private static Material _sharedCabinMat;

    public RoadAutoConnect CurrentRoad => _currentRoad;
    public float CurrentSpeed => currentSpeed;
    public bool IsStoppedByObstruction => isStoppedByObstruction;
    public bool IsExternallyHeld => isExternallyHeld;
    public bool IsHeavyVehicle => vehicleClass == VehicleClass.Bus || vehicleClass == VehicleClass.Truck;
    public bool IsStopped => currentSpeed < 0.15f;
    public bool IsBlinking => GlobalMovementEnabled && ((_hasStartedMoving && IsStopped) || isExternallyContacted);

    // =========================================================================
    // CLASS DIMENSIONS TABLE
    // =========================================================================

    public static VehicleDimensions GetDimensionsForClass(VehicleClass cls)
    {
        switch (cls)
        {
            case VehicleClass.Motorcycle:
                return new VehicleDimensions
                {
                    width = 0.85f,
                    length = 1.90f,
                    colliderWidth = 0.80f,
                    colliderLength = 1.80f,
                    height = 1.15f,
                    speedMultiplier = 1.08f,
                    acceleration = 14f,
                    braking = 22f,
                    defaultColor = new Color(0.95f, 0.55f, 0.12f, 1f)
                };
            case VehicleClass.Bus:
                return new VehicleDimensions
                {
                    width = 1.65f,
                    length = 4.60f,
                    colliderWidth = 1.35f,
                    colliderLength = 3.70f,
                    height = 2.80f,
                    speedMultiplier = 0.86f,
                    acceleration = 5.8f,
                    braking = 14f,
                    defaultColor = new Color(0.18f, 0.68f, 0.92f, 1f)
                };
            case VehicleClass.Truck:
                return new VehicleDimensions
                {
                    width = 1.72f,
                    length = 4.90f,
                    colliderWidth = 1.40f,
                    colliderLength = 3.90f,
                    height = 3.00f,
                    speedMultiplier = 0.82f,
                    acceleration = 5.0f,
                    braking = 13f,
                    defaultColor = new Color(0.84f, 0.31f, 0.24f, 1f)
                };
            default: // Car
                return new VehicleDimensions
                {
                    width = 1.60f,
                    length = 3.60f,
                    colliderWidth = 1.45f,
                    colliderLength = 3.25f,
                    height = 1.45f,
                    speedMultiplier = 1.00f,
                    acceleration = 10f,
                    braking = 18f,
                    defaultColor = new Color(0.90f, 0.92f, 0.96f, 1f)
                };
        }
    }

    public static VehicleClass PickRandomVehicleClass()
    {
        float r = UnityEngine.Random.value;
        if (r < 0.30f) return VehicleClass.Motorcycle;
        if (r < 0.70f) return VehicleClass.Car;
        if (r < 0.85f) return VehicleClass.Bus;
        return VehicleClass.Truck;
    }

    // =========================================================================
    // LIFECYCLE & FOUR-SIDED PERIMETER COLLIDERS
    // =========================================================================

    private void Awake()
    {
        if (!AllVehicles.Contains(this))
        {
            AllVehicles.Add(this);
        }

        _rb = GetComponent<Rigidbody>();
        if (_rb == null) _rb = gameObject.AddComponent<Rigidbody>();
        _rb.useGravity = false;
        _rb.isKinematic = true;
        _rb.interpolation = RigidbodyInterpolation.Interpolate;
        _rb.collisionDetectionMode = CollisionDetectionMode.ContinuousSpeculative;

        ApplyDimensionsFromClass();
        BuildFourSidedPerimeterColliders();
    }

    private void OnDestroy()
    {
        AllVehicles.Remove(this);
    }

    public void ApplyDimensionsFromClass()
    {
        VehicleDimensions d = GetDimensionsForClass(vehicleClass);
        vehicleWidth = d.width;
        vehicleLength = d.length;
        colliderWidth = d.colliderWidth;
        colliderLength = d.colliderLength;
        vehicleHeight = d.height;
        baseAcceleration = d.acceleration;
        baseBraking = d.braking;
    }

    /// <summary>
    /// Creates the four dedicated perimeter BoxColliders with exact required names:
    /// EdgeCollider_Front, EdgeCollider_Back, EdgeCollider_Left, EdgeCollider_Right.
    /// Uses compact colliderWidth/colliderLength so Bus/Truck clear 90-degree turns smoothly.
    /// </summary>
    public void BuildFourSidedPerimeterColliders()
    {
        ClearExistingEdgeColliders();

        float halfW = colliderWidth * 0.5f;
        float halfL = colliderLength * 0.5f;
        float wallThick = 0.08f;
        float centerY = vehicleHeight * 0.5f;

        _edgeFront = CreatePerimeterBox("EdgeCollider_Front",
            new Vector3(0f, centerY, halfL - wallThick * 0.5f),
            new Vector3(colliderWidth, vehicleHeight, wallThick));

        _edgeBack = CreatePerimeterBox("EdgeCollider_Back",
            new Vector3(0f, centerY, -(halfL - wallThick * 0.5f)),
            new Vector3(colliderWidth, vehicleHeight, wallThick));

        _edgeLeft = CreatePerimeterBox("EdgeCollider_Left",
            new Vector3(-(halfW - wallThick * 0.5f), centerY, 0f),
            new Vector3(wallThick, vehicleHeight, colliderLength));

        _edgeRight = CreatePerimeterBox("EdgeCollider_Right",
            new Vector3(halfW - wallThick * 0.5f, centerY, 0f),
            new Vector3(wallThick, vehicleHeight, colliderLength));
    }

    private BoxCollider CreatePerimeterBox(string colName, Vector3 localCenter, Vector3 size)
    {
        var go = new GameObject(colName);
        go.transform.SetParent(transform, false);
        go.transform.localPosition = localCenter;
        go.transform.localRotation = Quaternion.identity;
        var box = go.AddComponent<BoxCollider>();
        box.size = size;
        box.isTrigger = false;
        return box;
    }

    private void ClearExistingEdgeColliders()
    {
        string[] names = { "EdgeCollider_Front", "EdgeCollider_Back", "EdgeCollider_Left", "EdgeCollider_Right" };
        for (int i = transform.childCount - 1; i >= 0; i--)
        {
            Transform child = transform.GetChild(i);
            if (child == null) continue;
            for (int n = 0; n < names.Length; n++)
            {
                if (child.name == names[n])
                {
                    if (Application.isPlaying) Destroy(child.gameObject);
                    else DestroyImmediate(child.gameObject);
                    break;
                }
            }
        }
    }

    public void EnsureProceduralVisualMesh()
    {
        if (transform.Find("VehicleBody") != null) return;

        VehicleDimensions dims = GetDimensionsForClass(vehicleClass);
        var body = GameObject.CreatePrimitive(PrimitiveType.Cube);
        body.name = "VehicleBody";
        body.transform.SetParent(transform, false);
        body.transform.localPosition = new Vector3(0f, dims.height * 0.36f, 0f);
        body.transform.localScale = new Vector3(dims.width, dims.height * 0.52f, dims.length);
        RemovePrimitiveCollider(body);

        var bodyMr = body.GetComponent<MeshRenderer>();
        if (bodyMr != null)
        {
            bodyMr.sharedMaterial = GetSharedBodyMaterial();
            var block = new MaterialPropertyBlock();
            block.SetColor("_BaseColor", dims.defaultColor);
            block.SetColor("_Color", dims.defaultColor);
            bodyMr.SetPropertyBlock(block);
        }

        if (vehicleClass != VehicleClass.Motorcycle)
        {
            var cabin = GameObject.CreatePrimitive(PrimitiveType.Cube);
            cabin.name = "VehicleCabin";
            cabin.transform.SetParent(transform, false);
            cabin.transform.localPosition = new Vector3(0f, dims.height * 0.72f, -dims.length * 0.05f);
            cabin.transform.localScale = new Vector3(dims.width * 0.86f, dims.height * 0.36f, dims.length * 0.56f);
            RemovePrimitiveCollider(cabin);

            var cabinMr = cabin.GetComponent<MeshRenderer>();
            if (cabinMr != null) cabinMr.sharedMaterial = GetSharedCabinMaterial();
        }

        BuildCornerBlinkerLamps(dims);
    }

    private void BuildCornerBlinkerLamps(VehicleDimensions dims)
    {
        _blinkerRenderers.Clear();
        float xOff = dims.width * 0.44f;
        float zOff = dims.length * 0.46f;
        float yOff = dims.height * 0.42f;
        Vector3 lampScale = new Vector3(0.16f, 0.14f, 0.22f);
        Material mat = GetSharedBlinkerMaterial();

        var offsets = new[]
        {
            ("BlinkerLamp_FL", new Vector3(-xOff, yOff,  zOff)),
            ("BlinkerLamp_FR", new Vector3( xOff, yOff,  zOff)),
            ("BlinkerLamp_RL", new Vector3(-xOff, yOff, -zOff)),
            ("BlinkerLamp_RR", new Vector3( xOff, yOff, -zOff))
        };

        for (int i = 0; i < offsets.Length; i++)
        {
            var lamp = GameObject.CreatePrimitive(PrimitiveType.Cube);
            lamp.name = offsets[i].Item1;
            lamp.transform.SetParent(transform, false);
            lamp.transform.localPosition = offsets[i].Item2;
            lamp.transform.localScale = lampScale;
            RemovePrimitiveCollider(lamp);
            var mr = lamp.GetComponent<MeshRenderer>();
            if (mr != null)
            {
                mr.sharedMaterial = mat;
                _blinkerRenderers.Add(mr);
            }
        }
        UpdateBlinkerVisuals(false);
    }

    private void Update()
    {
        if (!Application.isPlaying || _blinkerRenderers.Count == 0) return;
        if (!IsBlinking)
        {
            UpdateBlinkerVisuals(false);
            return;
        }
        bool blinkOn = Mathf.Sin(Time.unscaledTime * 14f) > 0f;
        UpdateBlinkerVisuals(blinkOn);
    }

    private void UpdateBlinkerVisuals(bool lit)
    {
        if (_blinkerRenderers.Count == 0) return;
        if (_blinkerPropBlock == null) _blinkerPropBlock = new MaterialPropertyBlock();
        Color col = lit ? new Color(1f, 0.86f, 0.10f, 1f) : new Color(0.26f, 0.20f, 0.05f, 1f);
        Color emit = lit ? new Color(1f, 0.80f, 0.05f, 1f) * 1.5f : Color.black;
        for (int i = 0; i < _blinkerRenderers.Count; i++)
        {
            var r = _blinkerRenderers[i];
            if (r == null) continue;
            r.GetPropertyBlock(_blinkerPropBlock);
            _blinkerPropBlock.SetColor("_BaseColor", col);
            _blinkerPropBlock.SetColor("_Color", col);
            _blinkerPropBlock.SetColor("_EmissionColor", emit);
            r.SetPropertyBlock(_blinkerPropBlock);
        }
    }

    private static void RemovePrimitiveCollider(GameObject obj)
    {
        var c = obj.GetComponent<Collider>();
        if (c != null)
        {
            if (Application.isPlaying) Destroy(c);
            else DestroyImmediate(c);
        }
    }

    // =========================================================================
    // SPAWNING & CLEANUP
    // =========================================================================

    public static AIVehicleAgent TrySpawnVehicle(VehicleClass? forcedClass = null, GameObject customPrefab = null)
    {
        VehicleClass chosenClass = forcedClass ?? PickRandomVehicleClass();
        VehicleDimensions dims = GetDimensionsForClass(chosenClass);

        float inwardOffset = Mathf.Max(2.2f, dims.length * 0.5f + 0.45f);
        List<RoadAutoConnect.SpawnCandidate> candidates =
            RoadAutoConnect.GetValidSpawnCandidates(inwardOffset);

        if (candidates.Count == 0) return null;

        // Shuffle candidate order so spawns distribute naturally across valid road entries
        for (int i = candidates.Count - 1; i > 0; i--)
        {
            int j = UnityEngine.Random.Range(0, i + 1);
            var tmp = candidates[i];
            candidates[i] = candidates[j];
            candidates[j] = tmp;
        }

        for (int i = 0; i < candidates.Count; i++)
        {
            RoadAutoConnect.SpawnCandidate cand = candidates[i];
            Vector3 spawnPos = new Vector3(cand.laneEntryWorld.x, cand.segment.roadHeight + 0.05f, cand.laneEntryWorld.z);
            Quaternion spawnRot = Quaternion.LookRotation(cand.travelDir, Vector3.up);

            if (!ValidateEightPointPerimeter(spawnPos, spawnRot, dims.colliderWidth, dims.colliderLength, ignoreVehicle: null))
            {
                continue;
            }

            if (HasNearbyVehicleOverlap(spawnPos, spawnRot, dims.width, dims.length, safeMargin: 1.2f, ignoreVehicle: null))
            {
                continue;
            }

            GameObject go = customPrefab != null ? Instantiate(customPrefab, spawnPos, spawnRot) : new GameObject($"Vehicle_{chosenClass}");
            go.transform.position = spawnPos;
            go.transform.rotation = spawnRot;

            AIVehicleAgent agent = go.GetComponent<AIVehicleAgent>();
            if (agent == null) agent = go.AddComponent<AIVehicleAgent>();
            agent.vehicleClass = chosenClass;
            agent.ApplyDimensionsFromClass();
            agent.BuildFourSidedPerimeterColliders();
            if (customPrefab == null) agent.EnsureProceduralVisualMesh();
            agent.AssignInitialRoute(cand.segment, cand.entryPortIndex);
            return agent;
        }

        return null;
    }

    public static void RemoveVehiclesBelongingToRoad(RoadAutoConnect road)
    {
        if (road == null) return;
        for (int i = AllVehicles.Count - 1; i >= 0; i--)
        {
            AIVehicleAgent v = AllVehicles[i];
            if (v == null)
            {
                AllVehicles.RemoveAt(i);
                continue;
            }
            if (v._currentRoad == road || road.IsPointInsideSegmentAsphalt(v.transform.position, -0.1f))
            {
                v.DestroyVehicleImmediateOrPlay();
            }
        }
    }

    public static void CleanupVehiclesOutsideValidCorridors()
    {
        for (int i = AllVehicles.Count - 1; i >= 0; i--)
        {
            AIVehicleAgent v = AllVehicles[i];
            if (v == null)
            {
                AllVehicles.RemoveAt(i);
                continue;
            }

            if (!ValidateEightPointCorridorOnly(v.transform.position, v.transform.rotation, v.colliderWidth, v.colliderLength))
            {
                v.DestroyVehicleImmediateOrPlay();
            }
            else if (v._currentRoad == null)
            {
                v.DestroyVehicleImmediateOrPlay();
            }
            else
            {
                v.RefreshRouteIfWaiting();
            }
        }
    }

    public static void ClearAllVehicles()
    {
        for (int i = AllVehicles.Count - 1; i >= 0; i--)
        {
            if (AllVehicles[i] != null)
            {
                AllVehicles[i].DestroyVehicleImmediateOrPlay();
            }
        }
        AllVehicles.Clear();
    }

    private void DestroyVehicleImmediateOrPlay()
    {
        AllVehicles.Remove(this);
        if (Application.isPlaying) Destroy(gameObject);
        else DestroyImmediate(gameObject);
    }

    // =========================================================================
    // ROUTE SELECTION & INTERSECTION TRANSITION
    // =========================================================================

    public void AssignInitialRoute(RoadAutoConnect segment, int entryPortIndex)
    {
        _currentRoad = segment;
        SelectNextRouteOnSegment(segment, entryPortIndex);
    }

    private void RefreshRouteIfWaiting()
    {
        if (_phase == RoutePhase.WaitingAtUnconnectedExit && _currentRoad != null && _hasValidRoute)
        {
            var outPort = _currentRoad.Ports[_currentRoute.outPortIndex];
            if (outPort.isConnected && outPort.connectedSegment != null)
            {
                SelectNextRouteOnSegment(outPort.connectedSegment, outPort.connectedPortIndex);
            }
        }
    }

    private bool SelectNextRouteOnSegment(RoadAutoConnect segment, int entryPortIndex)
    {
        if (segment == null)
        {
            _hasValidRoute = false;
            return false;
        }

        // First try connected outgoing routes (reverse exits filtered by Dot >= -0.35f)
        List<RoadAutoConnect.IntersectionRoute> routes = segment.GetAvailableRoutesFromPort(entryPortIndex, requireConnectedExit: true);
        if (routes.Count == 0)
        {
            // Fallback to open unconnected exit on this segment so vehicle drives up to the road end and waits cleanly
            routes = segment.GetAvailableRoutesFromPort(entryPortIndex, requireConnectedExit: false);
        }

        if (routes.Count == 0)
        {
            _hasValidRoute = false;
            _phase = RoutePhase.WaitingAtUnconnectedExit;
            return false;
        }

        _currentRoad = segment;
        float probeDistAlong = Vector3.Dot(transform.position - routes[0].entryPoint, routes[0].incomingDir);
        float probeApproach = Vector3.Distance(routes[0].entryPoint, routes[0].turnEntry);
        if (probeDistAlong > probeApproach + 0.05f)
        {
            var straightRoutes = routes.FindAll(r => !r.isTurn);
            if (straightRoutes.Count > 0) routes = straightRoutes;
        }
        _currentRoute = routes[UnityEngine.Random.Range(0, routes.Count)];
        _hasValidRoute = true;

        // Place initial progress accurately along the approach leg (or straight into transition if spawn was deeper than turnEntry)
        float approachDist = Vector3.Distance(_currentRoute.entryPoint, _currentRoute.turnEntry);
        float distAlong = Vector3.Dot(transform.position - _currentRoute.entryPoint, _currentRoute.incomingDir);
        if (approachDist > 0.1f && distAlong <= approachDist)
        {
            _phase = RoutePhase.ApproachToTurnEntry;
            _phaseLength = approachDist;
            _phaseProgress = Mathf.Clamp01(distAlong / approachDist);
        }
        else
        {
            EnterTransitionPhase();
            if (distAlong > approachDist)
            {
                float excess = distAlong - approachDist;
                _phaseProgress = Mathf.Clamp01(excess / Mathf.Max(0.1f, _phaseLength));
            }
        }
        return true;
    }

    private void EnterTransitionPhase()
    {
        _phase = RoutePhase.IntersectionTransition;
        _phaseProgress = 0f;
        if (_currentRoute.isTurn)
        {
            float l1 = Vector3.Distance(_currentRoute.turnEntry, _currentRoute.turnControlPoint);
            float l2 = Vector3.Distance(_currentRoute.turnControlPoint, _currentRoute.postTurnRightExit);
            _phaseLength = Mathf.Max(0.5f, (l1 + l2) * 0.85f);
        }
        else
        {
            _phaseLength = Mathf.Max(0.5f, Vector3.Distance(_currentRoute.turnEntry, _currentRoute.postTurnRightExit));
        }
    }

    private void EnterExitPhase()
    {
        _phase = RoutePhase.ExitSegment;
        _phaseProgress = 0f;
        _phaseLength = Mathf.Max(0.5f, Vector3.Distance(_currentRoute.postTurnRightExit, _currentRoute.exitPoint));
    }

    // =========================================================================
    // PHYSICS UPDATE (FIXEDUPDATE) + EIGHT-POINT PERIMETER VALIDATION
    // =========================================================================

    private void FixedUpdate()
    {
        if (!Application.isPlaying) return;
        if (!GlobalMovementEnabled) return;

        float dt = Time.fixedDeltaTime;
        if (_beepCooldown > 0f) _beepCooldown -= dt;
        if (_startupDelayTimer > 0f) _startupDelayTimer = Mathf.Max(0f, _startupDelayTimer - dt);

        if (_currentRoad == null || !_hasValidRoute)
        {
            currentSpeed = 0f;
            return;
        }

        if (_phase == RoutePhase.WaitingAtUnconnectedExit)
        {
            RefreshRouteIfWaiting();
            if (_phase == RoutePhase.WaitingAtUnconnectedExit)
            {
                currentSpeed = 0f;
                return;
            }
        }

        float movedMeters = StepMovement(dt);
        OnVehicleStepped?.Invoke(this, dt, movedMeters);
    }

    private float StepMovement(float dt)
    {
        VehicleDimensions dims = GetDimensionsForClass(vehicleClass);
        float globalSpeed = Mathf.Clamp(GlobalSpeedLimitMps, 0f, 100f);

        if (isExternallyHeld || globalSpeed <= 0.001f)
        {
            currentSpeed = Mathf.MoveTowards(currentSpeed, 0f, baseBraking * dt);
            if (currentSpeed > 0.25f) _hasStartedMoving = true;

        if (currentSpeed <= 0.05f) _stoppedSeconds += dt;
            return 0f;
        }

        float desiredSpeed = globalSpeed * dims.speedMultiplier * _externalSpeedFactor;

        // Reduce speed slightly during tight intersection turns for realistic Philippine driving
        if (_phase == RoutePhase.IntersectionTransition && _currentRoute.isTurn)
        {
            desiredSpeed = Mathf.Min(desiredSpeed, Mathf.Max(4.5f, globalSpeed * 0.62f));
        }

        // Check dead-end deceleration when approaching an unconnected exit
        if (_phase == RoutePhase.ExitSegment && _currentRoute.outPortIndex < _currentRoad.Ports.Count)
        {
            var outPort = _currentRoad.Ports[_currentRoute.outPortIndex];
            if (!outPort.isConnected)
            {
                float distToEnd = (1f - _phaseProgress) * _phaseLength;
                float stopBuffer = vehicleLength * 0.5f + 0.45f;
                if (distToEnd <= stopBuffer)
                {
                    currentSpeed = 0f;
                    _phase = RoutePhase.WaitingAtUnconnectedExit;
                    return 0f;
                }
            }
        }

        // Check forward vehicle obstruction & safe following distance
        float gapAhead = QueryForwardObstructionGap(out AIVehicleAgent blockingVehicle);
        float requiredGap = (minFollowingGap * _externalFollowingGapFactor) + currentSpeed * timeHeadwaySeconds;

        isStoppedByObstruction = false;
        if (gapAhead <= requiredGap)
        {
            float ratio = Mathf.Clamp01((gapAhead - minFollowingGap * 0.55f) / Mathf.Max(0.5f, requiredGap));
            float limitSpeed = blockingVehicle != null ? blockingVehicle.currentSpeed * ratio : 0f;
            desiredSpeed = Mathf.Min(desiredSpeed, limitSpeed);

            if (gapAhead <= minFollowingGap * 0.85f)
            {
                desiredSpeed = 0f;
                isStoppedByObstruction = true;

                // Optional horn signal when blocked by a stationary vehicle
                if (blockingVehicle != null && (blockingVehicle.isExternallyHeld || _stoppedSeconds > 1.8f) && _beepCooldown <= 0f)
                {
                    _beepCooldown = 3.5f;
                    OnHornRequested?.Invoke("Blocked corridor");
                }
            }
        }

        // Reaction delay when releasing from a stopped queue
        if (currentSpeed < 0.25f && desiredSpeed > 0.5f && _wasQueuedStopped && _startupDelayTimer > 0f)
        {
            desiredSpeed = 0f;
        }
        else if (currentSpeed < 0.25f)
        {
            _wasQueuedStopped = true;
        }
        else
        {
            _wasQueuedStopped = false;
        }

        float rate = desiredSpeed > currentSpeed ? baseAcceleration * _externalAccelFactor : baseBraking;
        currentSpeed = Mathf.MoveTowards(currentSpeed, desiredSpeed, rate * dt);

        if (currentSpeed > 0.25f) _hasStartedMoving = true;

        if (currentSpeed <= 0.05f)
        {
            _stoppedSeconds += dt;
            return 0f;
        }
        _stoppedSeconds = 0f;

        float stepDist = currentSpeed * dt;
        Vector3 prevPos = transform.position;

        if (!ComputeNextPose(stepDist, out Vector3 nextPos, out Quaternion nextRot, out float nextProgress, out RoutePhase nextPhase))
        {
            currentSpeed = 0f;
            return 0f;
        }

        // Eight-point perimeter validation before committing physics step using compact edge-collider footprint
        if (!ValidateEightPointPerimeter(nextPos, nextRot, colliderWidth, colliderLength, ignoreVehicle: this))
        {
            currentSpeed = 0f;
            isStoppedByObstruction = true;
            return 0f;
        }

        _phase = nextPhase;
        _phaseProgress = nextProgress;
        _rb.MovePosition(nextPos);
        _rb.MoveRotation(nextRot);

        return Vector3.Distance(prevPos, nextPos);
    }

    private bool ComputeNextPose(
        float stepDist,
        out Vector3 nextPos,
        out Quaternion nextRot,
        out float nextProgress,
        out RoutePhase nextPhase)
    {
        nextPos = transform.position;
        nextRot = transform.rotation;
        nextProgress = _phaseProgress;
        nextPhase = _phase;

        float remainingDist = stepDist;
        int guard = 0;

        while (remainingDist > 0.0001f && guard++ < 4)
        {
            float deltaProgress = remainingDist / Mathf.Max(0.1f, _phaseLength);
            if (nextProgress + deltaProgress < 1f)
            {
                nextProgress += deltaProgress;
                remainingDist = 0f;
            }
            else
            {
                float consumed = (1f - nextProgress) * _phaseLength;
                remainingDist = Mathf.Max(0f, remainingDist - consumed);

                if (nextPhase == RoutePhase.ApproachToTurnEntry)
                {
                    EnterTransitionPhase();
                    nextPhase = _phase;
                    nextProgress = 0f;
                }
                else if (nextPhase == RoutePhase.IntersectionTransition)
                {
                    EnterExitPhase();
                    nextPhase = _phase;
                    nextProgress = 0f;
                }
                else if (nextPhase == RoutePhase.ExitSegment)
                {
                    var outPort = _currentRoad.Ports[_currentRoute.outPortIndex];
                    if (outPort.isConnected && outPort.connectedSegment != null)
                    {
                        if (!SelectNextRouteOnSegment(outPort.connectedSegment, outPort.connectedPortIndex))
                        {
                            nextPhase = RoutePhase.WaitingAtUnconnectedExit;
                            nextProgress = 1f;
                            remainingDist = 0f;
                        }
                        else
                        {
                            nextPhase = _phase;
                            nextProgress = 0f;
                        }
                    }
                    else
                    {
                        nextPhase = RoutePhase.WaitingAtUnconnectedExit;
                        nextProgress = 1f;
                        remainingDist = 0f;
                    }
                }
                else
                {
                    remainingDist = 0f;
                }
            }
        }

        Vector3 samplePos;
        Vector3 sampleDir;
        SampleRoutePose(nextPhase, nextProgress, out samplePos, out sampleDir);

        samplePos.y = _currentRoad != null ? _currentRoad.roadHeight + 0.05f : transform.position.y;
        nextPos = samplePos;
        nextRot = sampleDir.sqrMagnitude > 0.0001f
            ? Quaternion.LookRotation(sampleDir, Vector3.up)
            : transform.rotation;
        return true;
    }

    private void SampleRoutePose(RoutePhase phase, float t, out Vector3 worldPos, out Vector3 forwardDir)
    {
        t = Mathf.Clamp01(t);
        if (phase == RoutePhase.ApproachToTurnEntry)
        {
            worldPos = Vector3.Lerp(_currentRoute.entryPoint, _currentRoute.turnEntry, t);
            forwardDir = _currentRoute.incomingDir;
        }
        else if (phase == RoutePhase.IntersectionTransition)
        {
            if (_currentRoute.isTurn)
            {
                worldPos = RoadAutoConnect.EvaluateQuadraticBezier(
                    _currentRoute.turnEntry,
                    _currentRoute.turnControlPoint,
                    _currentRoute.postTurnRightExit,
                    t);
                forwardDir = RoadAutoConnect.EvaluateQuadraticBezierTangent(
                    _currentRoute.turnEntry,
                    _currentRoute.turnControlPoint,
                    _currentRoute.postTurnRightExit,
                    t);
            }
            else
            {
                worldPos = Vector3.Lerp(_currentRoute.turnEntry, _currentRoute.postTurnRightExit, t);
                forwardDir = _currentRoute.incomingDir;
            }
        }
        else
        {
            worldPos = Vector3.Lerp(_currentRoute.postTurnRightExit, _currentRoute.exitPoint, t);
            forwardDir = _currentRoute.outgoingDir;
        }
    }

    // =========================================================================
    // EIGHT-POINT PERIMETER VALIDATION & FORWARD OBSTRUCTION QUERY
    // =========================================================================

    public static Vector3[] ComputeEightPerimeterPoints(Vector3 centerPos, Quaternion rot, float width, float length)
    {
        float hw = width * 0.5f;
        float hl = length * 0.5f;

        Vector3 right = rot * Vector3.right;
        Vector3 fwd = rot * Vector3.forward;

        return new[]
        {
            centerPos + fwd * hl,                  // Front center
            centerPos - fwd * hl,                  // Rear center
            centerPos + right * hw,                // Right center
            centerPos - right * hw,                // Left center
            centerPos + fwd * hl + right * hw,     // Front-Right corner
            centerPos + fwd * hl - right * hw,     // Front-Left corner
            centerPos - fwd * hl + right * hw,     // Rear-Right corner
            centerPos - fwd * hl - right * hw      // Rear-Left corner
        };
    }

    public static bool ValidateEightPointCorridorOnly(Vector3 pos, Quaternion rot, float width, float length)
    {
        Vector3[] pts = ComputeEightPerimeterPoints(pos, rot, width, length);
        for (int i = 0; i < pts.Length; i++)
        {
            if (!RoadAutoConnect.IsPointInsideValidCorridor(pts[i], insetMargin: 0.03f))
            {
                return false;
            }
        }
        return true;
    }

    public static bool ValidateEightPointPerimeter(Vector3 pos, Quaternion rot, float width, float length, AIVehicleAgent ignoreVehicle)
    {
        if (!ValidateEightPointCorridorOnly(pos, rot, width, length))
        {
            return false;
        }

        if (HasNearbyVehicleOverlap(pos, rot, width, length, safeMargin: 0.05f, ignoreVehicle: ignoreVehicle))
        {
            return false;
        }

        return true;
    }

    private static bool HasNearbyVehicleOverlap(
        Vector3 pos,
        Quaternion rot,
        float width,
        float length,
        float safeMargin,
        AIVehicleAgent ignoreVehicle)
    {
        Vector3 fwdA = rot * Vector3.forward;
        Vector3 rightA = rot * Vector3.right;
        float halfLA = length * 0.5f + safeMargin;
        float halfWA = width * 0.5f + safeMargin;

        for (int i = 0; i < AllVehicles.Count; i++)
        {
            AIVehicleAgent other = AllVehicles[i];
            if (other == null || other == ignoreVehicle) continue;

            Vector3 delta = other.transform.position - pos;
            delta.y = 0f;
            float maxBound = (length + other.vehicleLength) * 0.6f + safeMargin;
            if (delta.sqrMagnitude > maxBound * maxBound) continue;

            // SAT 2D Oriented Bounding Box overlap test on XZ
            Vector3 fwdB = other.transform.rotation * Vector3.forward;
            Vector3 rightB = other.transform.rotation * Vector3.right;
            float halfLB = other.vehicleLength * 0.5f + safeMargin;
            float halfWB = other.vehicleWidth * 0.5f + safeMargin;

            if (IsSeparatedOnAxis(delta, fwdA, fwdA, halfLA, rightA, halfWA, fwdB, halfLB, rightB, halfWB)) continue;
            if (IsSeparatedOnAxis(delta, rightA, fwdA, halfLA, rightA, halfWA, fwdB, halfLB, rightB, halfWB)) continue;
            if (IsSeparatedOnAxis(delta, fwdB, fwdA, halfLA, rightA, halfWA, fwdB, halfLB, rightB, halfWB)) continue;
            if (IsSeparatedOnAxis(delta, rightB, fwdA, halfLA, rightA, halfWA, fwdB, halfLB, rightB, halfWB)) continue;

            return true;
        }

        return false;
    }

    private static bool IsSeparatedOnAxis(
        Vector3 delta,
        Vector3 axis,
        Vector3 fwdA, float hlA, Vector3 rightA, float hwA,
        Vector3 fwdB, float hlB, Vector3 rightB, float hwB)
    {
        float dist = Mathf.Abs(Vector3.Dot(delta, axis));
        float projA = Mathf.Abs(Vector3.Dot(fwdA, axis)) * hlA + Mathf.Abs(Vector3.Dot(rightA, axis)) * hwA;
        float projB = Mathf.Abs(Vector3.Dot(fwdB, axis)) * hlB + Mathf.Abs(Vector3.Dot(rightB, axis)) * hwB;
        return dist > projA + projB;
    }

    private float QueryForwardObstructionGap(out AIVehicleAgent closestBlocking)
    {
        closestBlocking = null;
        float bestGap = float.MaxValue;
        Vector3 myFwd = transform.forward;
        myFwd.y = 0f;
        myFwd.Normalize();
        Vector3 myRight = transform.right;
        myRight.y = 0f;
        myRight.Normalize();

        float myHalfLen = vehicleLength * 0.5f;
        float myHalfWid = vehicleWidth * 0.5f;

        for (int i = 0; i < AllVehicles.Count; i++)
        {
            AIVehicleAgent other = AllVehicles[i];
            if (other == null || other == this) continue;

            Vector3 delta = other.transform.position - transform.position;
            delta.y = 0f;
            float fwdDist = Vector3.Dot(delta, myFwd);
            if (fwdDist <= 0f || fwdDist > sensorLookaheadDistance + myHalfLen + other.vehicleLength) continue;

            float lateralDist = Mathf.Abs(Vector3.Dot(delta, myRight));
            float lateralThreshold = myHalfWid + other.vehicleWidth * 0.5f + 0.25f;
            if (lateralDist > lateralThreshold) continue;

            // Only react to vehicles traveling in a compatible or crossing path ahead
            float headingAlignment = Vector3.Dot(myFwd, other.transform.forward);
            if (headingAlignment < -0.55f) continue;

            float bumperToBumper = fwdDist - myHalfLen - other.vehicleLength * 0.5f;
            if (bumperToBumper < bestGap)
            {
                bestGap = bumperToBumper;
                closestBlocking = other;
            }
        }

        return bestGap;
    }

    // =========================================================================
    // GENERIC EXTERNAL DRIVING & HARDWARE OVERRIDES (DECOUPLED FROM INCIDENTS)
    // =========================================================================

    public void SetDrivingOverrides(
        float speedFactor,
        float accelFactor,
        float gapFactor,
        bool holdStopped,
        float startupDelaySeconds = 0f,
        bool contacted = true)
    {
        _externalSpeedFactor = Mathf.Clamp(speedFactor, 0f, 1.5f);
        _externalAccelFactor = Mathf.Clamp(accelFactor, 0.05f, 1.5f);
        _externalFollowingGapFactor = Mathf.Clamp(gapFactor, 0.35f, 2.5f);
        isExternallyHeld = holdStopped;
        isExternallyContacted = contacted;
        if (holdStopped)
        {
            currentSpeed = 0f;
        }
        if (startupDelaySeconds > 0f)
        {
            _startupDelayTimer = Mathf.Max(_startupDelayTimer, startupDelaySeconds);
        }
    }

    public void SetExternalContact(bool contacted)
    {
        isExternallyContacted = contacted;
        if (!IsBlinking) UpdateBlinkerVisuals(false);
    }

    public void ResetDrivingOverrides()
    {
        _externalSpeedFactor = 1f;
        _externalAccelFactor = 1f;
        _externalFollowingGapFactor = 1f;
        _startupDelayTimer = 0f;
        isExternallyHeld = false;
        isExternallyContacted = false;
        if (!IsBlinking) UpdateBlinkerVisuals(false);
    }

    public void ApplyImmediateBrake(float speedRatio)
    {
        currentSpeed *= Mathf.Clamp01(speedRatio);
    }

    private static Material GetSharedBodyMaterial()
    {
        if (_sharedBodyMat != null) return _sharedBodyMat;
        Shader shader = Shader.Find("Universal Render Pipeline/Lit") ?? Shader.Find("Standard");
        _sharedBodyMat = new Material(shader);
        return _sharedBodyMat;
    }

    private static Material GetSharedCabinMaterial()
    {
        if (_sharedCabinMat != null) return _sharedCabinMat;
        Shader shader = Shader.Find("Universal Render Pipeline/Lit") ?? Shader.Find("Standard");
        _sharedCabinMat = new Material(shader);
        Color glass = new Color(0.12f, 0.17f, 0.24f, 1f);
        if (_sharedCabinMat.HasProperty("_BaseColor")) _sharedCabinMat.SetColor("_BaseColor", glass);
        if (_sharedCabinMat.HasProperty("_Color")) _sharedCabinMat.color = glass;
        return _sharedCabinMat;
    }

    private static Material GetSharedBlinkerMaterial()
    {
        if (_sharedBlinkerMat != null) return _sharedBlinkerMat;
        Shader shader = Shader.Find("Universal Render Pipeline/Unlit") ?? Shader.Find("Sprites/Default") ?? Shader.Find("Standard");
        _sharedBlinkerMat = new Material(shader);
        return _sharedBlinkerMat;
    }
}
