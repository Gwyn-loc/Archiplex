using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Events;

namespace SewerSim
{
    public enum SewerProblemType
    {
        GreaseAndFats,                   // 1.67%
        GritRocksAndDebris,              // 0.96%
        TreeRoots,                       // 0.78%
        RainwaterGroundwaterInfiltration,// 0.67%
        PipeBreaks,                      // 0.34%
        MechanicalElectricalFailure,     // 0.14%
        RootsAndGreaseCombined,          // 0.14%
        Miscellaneous                    // 0.10%
    }

    public enum SewerStage
    {
        Stage1_EarlyWarning = 1,
        Stage2_RisingBlockages = 2,
        Stage3_PumpAndEquipmentStrain = 3,
        Stage4_SystemWideCracksAndRoots = 4,
        Stage5_NearTotalOverload = 5
    }

    public enum NetworkCategory
    {
        CleanWaterSupply,   // Must remain separate from sewer
        SanitarySewer,
        StormwaterDrainage,
        TrashHaulRoute
    }

    public enum InfrastructureKind
    {
        // Underground Sewer Infrastructure
        MainSewerPipe,
        BranchSewerPipe,
        StormwaterDrainagePipe,
        SanitarySewerPipe,
        PipeElbow,
        PipeTeeJunction,
        PipeCrossJunction,
        PipeReducer,
        PipeCouplingConnector,
        PipeEndCap,
        PipeJunctionChamber,
        UndergroundManhole,
        UndergroundCulvert,
        SewerOutfallPipe,

        // Output / Surface & Inspection Elements
        ManholeCover,
        DrainageGrate,
        CatchBasin,
        StormDrainInlet,
        RoadsideDrainageChannel,
        RoadsideGutter,
        InspectionChamber,
        DrainageOutlet,

        // Supporting Nodes
        HouseConnection,
        PumpStation,
        TreatmentPlant
    }

    public enum SandboxEquipmentCategory
    {
        RoadSigns,
        TrafficManagementEquipment,
        RoadSurfaceEquipmentAndMarkings,
        DrainageEquipment,
        UndergroundSewerInfrastructure,
        GeneralWorkers
    }

    [Serializable]
    public class SandboxEquipmentItem
    {
        public string id;
        public string displayName;
        public SandboxEquipmentCategory category;
        public string roleDescription;
        public bool isPlacedInSandbox;
        public string assignedSegmentId;
    }

    [Serializable]
    public class ProblemProbabilityEntry
    {
        public SewerProblemType type;
        [Range(0f, 100f)] public float percentChancePerCheck;
    }

    [Serializable]
    public class SewerSegment
    {
        public string segmentId = "SEG-01";
        public NetworkCategory category = NetworkCategory.SanitarySewer;
        public InfrastructureKind kind = InfrastructureKind.MainSewerPipe;

        [Header("Flow & Geometry")]
        public float lengthMeters = 25f;
        public float flowSpeedMetersPerSec = 1.5f;
        public bool requiresPumpLift = false;
        public bool valveOpen = true;
        public bool sensorAlarmActive = false;

        [Header("Runtime Tracking")]
        public float distanceTraveledAccum = 0f;
        public float metersSinceLastCheck = 0f;
        public float accumulatedFlowMeters = 0f;

        [Range(0f, 100f)] public float structuralIntegrity = 100f;
        [Range(0f, 100f)] public float blockageLevel = 0f;
        [Range(0f, 100f)] public float overflowRisk = 0f;

        public List<ActiveSewerProblem> activeProblems = new List<ActiveSewerProblem>();

        [Tooltip("segmentId of the segment this one connects to. Leave empty if none.")]
        public string connectedToSegmentId = "";
    }

    [Serializable]
    public class ActiveSewerProblem
    {
        public SewerProblemType type;
        public string sourceTrigger; // "Time (1s)" or "Distance (1m)"
        public float severity = 1f;  // Escalates if unresolved
        public float ageSeconds = 0f;
        public bool resolved = false;

        [Tooltip("Extra overflow risk this problem adds while it is active.")]
        public float riskBonus = 0f;
    }

    [Serializable]
    public class OverflowEventArgs
    {
        public SewerSegment segment;
        public SewerProblemType problemType;
        public float severity;
        public SewerStage currentStage;
        public string trigger;
    }

    /// <summary>
    /// Separated System 1: Handles problem occurrence rolls, immediate impacts, escalation, and resolution.
    /// </summary>
    [Serializable]
    public class SewerProblemSystem
    {
        [Header("Base Problem Probabilities (Total = 4.80%)")]
        public List<ProblemProbabilityEntry> problemProbabilities = new List<ProblemProbabilityEntry>
        {
            new ProblemProbabilityEntry { type = SewerProblemType.GreaseAndFats, percentChancePerCheck = 1.67f },
            new ProblemProbabilityEntry { type = SewerProblemType.GritRocksAndDebris, percentChancePerCheck = 0.96f },
            new ProblemProbabilityEntry { type = SewerProblemType.TreeRoots, percentChancePerCheck = 0.78f },
            new ProblemProbabilityEntry { type = SewerProblemType.RainwaterGroundwaterInfiltration, percentChancePerCheck = 0.67f },
            new ProblemProbabilityEntry { type = SewerProblemType.PipeBreaks, percentChancePerCheck = 0.34f },
            new ProblemProbabilityEntry { type = SewerProblemType.MechanicalElectricalFailure, percentChancePerCheck = 0.14f },
            new ProblemProbabilityEntry { type = SewerProblemType.RootsAndGreaseCombined, percentChancePerCheck = 0.14f },
            new ProblemProbabilityEntry { type = SewerProblemType.Miscellaneous, percentChancePerCheck = 0.10f }
        };

        public float escalationRatePerSecond = 0.35f;

        [Tooltip("Close valve automatically if overflow risk exceeds this threshold.")]
        [Range(0f, 100f)] public float autoCloseValveRiskThreshold = 85f;

        public void EvaluateProblemCheck(
            SewerSegment seg,
            string triggerLabel,
            float stageMultiplier,
            SewerStage currentStage,
            UnityEvent<OverflowEventArgs> onProblemOccurred)
        {
            float totalPercent = 0f;
            foreach (var entry in problemProbabilities)
            {
                if (entry != null)
                    totalPercent += Mathf.Max(0f, entry.percentChancePerCheck);
            }

            if (totalPercent <= 0f) return;

            float effectiveTotalChance = Mathf.Clamp01((totalPercent / 100f) * stageMultiplier);
            if (effectiveTotalChance <= 0f || UnityEngine.Random.value > effectiveTotalChance)
                return;

            float roll = UnityEngine.Random.Range(0f, totalPercent);
            float cumulative = 0f;
            SewerProblemType chosenType = SewerProblemType.Miscellaneous;

            foreach (var entry in problemProbabilities)
            {
                if (entry == null) continue;
                cumulative += Mathf.Max(0f, entry.percentChancePerCheck);
                if (roll <= cumulative)
                {
                    chosenType = entry.type;
                    break;
                }
            }

            var problem = new ActiveSewerProblem
            {
                type = chosenType,
                sourceTrigger = triggerLabel,
                severity = 1f,
                ageSeconds = 0f,
                resolved = false
            };

            seg.activeProblems.Add(problem);
            seg.sensorAlarmActive = true;

            ApplyImmediateProblemImpact(seg, problem);
            RecalculateOverflowRisk(seg);

            onProblemOccurred?.Invoke(new OverflowEventArgs
            {
                segment = seg,
                problemType = chosenType,
                severity = problem.severity,
                currentStage = currentStage,
                trigger = triggerLabel
            });
        }

        public void ApplyImmediateProblemImpact(SewerSegment seg, ActiveSewerProblem problem)
        {
            switch (problem.type)
            {
                case SewerProblemType.GreaseAndFats:
                case SewerProblemType.GritRocksAndDebris:
                case SewerProblemType.RootsAndGreaseCombined:
                    seg.blockageLevel = Mathf.Clamp(seg.blockageLevel + 12f, 0f, 100f);
                    break;

                case SewerProblemType.TreeRoots:
                    seg.blockageLevel = Mathf.Clamp(seg.blockageLevel + 8f, 0f, 100f);
                    seg.structuralIntegrity = Mathf.Clamp(seg.structuralIntegrity - 6f, 0f, 100f);
                    break;

                case SewerProblemType.RainwaterGroundwaterInfiltration:
                    problem.riskBonus = 14f;
                    break;

                case SewerProblemType.PipeBreaks:
                    seg.structuralIntegrity = Mathf.Clamp(seg.structuralIntegrity - 18f, 0f, 100f);
                    problem.riskBonus = 15f;
                    break;

                case SewerProblemType.MechanicalElectricalFailure:
                    if (seg.requiresPumpLift)
                        problem.riskBonus = 22f;
                    break;

                case SewerProblemType.Miscellaneous:
                    problem.riskBonus = 5f;
                    break;
            }
        }

        public void UpdateSegmentEscalation(SewerSegment seg, float dt, UnityEvent<SewerSegment> onValveClosed)
        {
            for (int i = seg.activeProblems.Count - 1; i >= 0; i--)
            {
                var p = seg.activeProblems[i];
                if (p == null || p.resolved)
                {
                    seg.activeProblems.RemoveAt(i);
                    continue;
                }

                p.ageSeconds += dt;
                p.severity += escalationRatePerSecond * dt * 0.25f;

                seg.blockageLevel = Mathf.Clamp(seg.blockageLevel + p.severity * dt * 0.4f, 0f, 100f);
                seg.structuralIntegrity = Mathf.Clamp(seg.structuralIntegrity - p.severity * dt * 0.2f, 0f, 100f);
            }

            RecalculateOverflowRisk(seg);

            if (seg.valveOpen && seg.overflowRisk >= autoCloseValveRiskThreshold)
            {
                seg.valveOpen = false;
                onValveClosed?.Invoke(seg);
            }

            seg.sensorAlarmActive = seg.activeProblems.Count > 0 || seg.overflowRisk >= 60f;
        }

        public static void RecalculateOverflowRisk(SewerSegment seg)
        {
            float bonus = 0f;
            foreach (var p in seg.activeProblems)
            {
                if (p != null && !p.resolved)
                    bonus += p.riskBonus;
            }

            seg.overflowRisk = Mathf.Clamp(
                (seg.blockageLevel * 0.55f) + ((100f - seg.structuralIntegrity) * 0.45f) + bonus,
                0f, 100f
            );
        }

        public void ResolveProblemsOnSegment(SewerSegment seg)
        {
            if (seg == null) return;

            seg.activeProblems.Clear();
            seg.blockageLevel = Mathf.Max(0f, seg.blockageLevel - 35f);
            seg.structuralIntegrity = Mathf.Min(100f, seg.structuralIntegrity + 15f);
            RecalculateOverflowRisk(seg);
            seg.valveOpen = true;
            seg.sensorAlarmActive = seg.overflowRisk >= 60f;
        }
    }

    /// <summary>
    /// Separated System 2: Tracks the 5 Sewer Stages and overall system stress score.
    /// </summary>
    [Serializable]
    public class SewerStageSystem
    {
        public SewerStage currentStage = SewerStage.Stage1_EarlyWarning;
        [Range(0f, 100f)] public float systemStressScore = 0f;
        public float baselineSpillsPer100MilesPerYear = 5f;

        private SewerStage _lastNotifiedStage = SewerStage.Stage1_EarlyWarning;

        public void Initialize()
        {
            _lastNotifiedStage = currentStage;
        }

        public void UpdateSystemStage(List<SewerSegment> segments, UnityEvent<SewerStage> onStageChanged)
        {
            if (segments == null || segments.Count == 0) return;

            float avgRisk = 0f;
            int activeCount = 0;
            int validSegments = 0;

            foreach (var seg in segments)
            {
                if (seg == null) continue;
                validSegments++;
                avgRisk += seg.overflowRisk;
                activeCount += seg.activeProblems.Count;
            }

            if (validSegments == 0) return;

            avgRisk /= validSegments;
            systemStressScore = Mathf.Clamp(avgRisk + (activeCount * 2.5f), 0f, 100f);

            if (systemStressScore < 20f) currentStage = SewerStage.Stage1_EarlyWarning;
            else if (systemStressScore < 40f) currentStage = SewerStage.Stage2_RisingBlockages;
            else if (systemStressScore < 65f) currentStage = SewerStage.Stage3_PumpAndEquipmentStrain;
            else if (systemStressScore < 85f) currentStage = SewerStage.Stage4_SystemWideCracksAndRoots;
            else currentStage = SewerStage.Stage5_NearTotalOverload;

            if (currentStage != _lastNotifiedStage)
            {
                _lastNotifiedStage = currentStage;
                onStageChanged?.Invoke(currentStage);
            }
        }

        public float GetStageProbabilityMultiplier()
        {
            return currentStage switch
            {
                SewerStage.Stage1_EarlyWarning => 1.0f,
                SewerStage.Stage2_RisingBlockages => 1.25f,
                SewerStage.Stage3_PumpAndEquipmentStrain => 1.55f,
                SewerStage.Stage4_SystemWideCracksAndRoots => 1.95f,
                SewerStage.Stage5_NearTotalOverload => 2.50f,
                _ => 1.0f
            };
        }
    }

    public class SewerSimulationManager : MonoBehaviour
    {
        [Header("Combined Check Timing")]
        [Tooltip("Check interval in seconds (default: 1s).")]
        public float checkIntervalSeconds = 1f;

        [Tooltip("Check interval in meters traveled (default: 1m).")]
        public float checkIntervalMeters = 1f;

        [Tooltip("If true, rolls independently on each 1s tick AND each 1m tick. If false, combines into one equivalent roll per tick.")]
        public bool rollIndependentlyOnBothChecks = true;

        [Header("1. Problem Occurrence & Escalation System")]
        public SewerProblemSystem problemSystem = new SewerProblemSystem();

        [Header("2. Five Sewer Stages System")]
        public SewerStageSystem stageSystem = new SewerStageSystem();

        [Header("Network Segments")]
        public List<SewerSegment> segments = new List<SewerSegment>();

        [Header("3. Sandbox Mode & Equipment Catalogue")]
        public bool sandboxModeEnabled = true;
        public List<SandboxEquipmentItem> sandboxCatalogue = new List<SandboxEquipmentItem>();

        [Header("Events (Hook UI, VFX, Audio, or Classmate Systems)")]
        public UnityEvent<OverflowEventArgs> onProblemOccurred;
        public UnityEvent<SewerStage> onStageChanged;
        public UnityEvent<SewerSegment> onValveClosed;

        private float _timeAccumulator = 0f;
        private const float MinCheckInterval = 0.01f;

        private void Reset()
        {
            PopulateDefaultSandboxCatalogue();
        }

        private void Awake()
        {
            stageSystem.Initialize();
            if (sandboxCatalogue == null || sandboxCatalogue.Count == 0)
            {
                PopulateDefaultSandboxCatalogue();
            }
            ValidateCleanWaterSeparation();
        }

        private void OnValidate()
        {
            checkIntervalSeconds = Mathf.Max(MinCheckInterval, checkIntervalSeconds);
            checkIntervalMeters = Mathf.Max(MinCheckInterval, checkIntervalMeters);
        }

        private void Update()
        {
            float dt = Time.deltaTime;
            if (dt <= 0f) return;

            float timeStep = Mathf.Max(MinCheckInterval, checkIntervalSeconds);
            float meterStep = Mathf.Max(MinCheckInterval, checkIntervalMeters);
            string timeLabel = $"Time ({timeStep:0.##}s)";
            string distanceLabel = $"Distance ({meterStep:0.##}m)";

            _timeAccumulator += dt;
            int timeCrossings = Mathf.FloorToInt(_timeAccumulator / timeStep);
            bool timeCheckDue = timeCrossings > 0;
            if (timeCheckDue)
            {
                _timeAccumulator = Mathf.Max(0f, _timeAccumulator - timeCrossings * timeStep);
            }

            float stageMultiplier = stageSystem.GetStageProbabilityMultiplier();

            foreach (var seg in segments)
            {
                if (seg == null) continue;

                float deltaMeters = seg.valveOpen ? seg.flowSpeedMetersPerSec * dt : 0f;
                seg.accumulatedFlowMeters += deltaMeters;
                seg.metersSinceLastCheck += deltaMeters;

                bool distanceCheckDue = false;
                int distanceCrossings = Mathf.FloorToInt(seg.metersSinceLastCheck / meterStep);
                if (distanceCrossings > 0)
                {
                    seg.metersSinceLastCheck = Mathf.Max(0f, seg.metersSinceLastCheck - distanceCrossings * meterStep);
                    distanceCheckDue = true;
                }

                if (rollIndependentlyOnBothChecks)
                {
                    if (timeCheckDue)
                        problemSystem.EvaluateProblemCheck(seg, timeLabel, stageMultiplier, stageSystem.currentStage, onProblemOccurred);

                    if (distanceCheckDue)
                        problemSystem.EvaluateProblemCheck(seg, distanceLabel, stageMultiplier, stageSystem.currentStage, onProblemOccurred);
                }
                else if (timeCheckDue || distanceCheckDue)
                {
                    int checks = (timeCheckDue ? 1 : 0) + (distanceCheckDue ? 1 : 0);
                    string label = (timeCheckDue && distanceCheckDue) ? $"Combined ({timeStep:0.##}s + {meterStep:0.##}m)" :
                                   timeCheckDue ? timeLabel : distanceLabel;
                    problemSystem.EvaluateProblemCheck(seg, label, stageMultiplier * checks, stageSystem.currentStage, onProblemOccurred);
                }

                problemSystem.UpdateSegmentEscalation(seg, dt, onValveClosed);
            }

            stageSystem.UpdateSystemStage(segments, onStageChanged);
        }

        public void ResolveProblemsOnSegment(string segmentId)
        {
            var seg = FindSegment(segmentId);
            problemSystem.ResolveProblemsOnSegment(seg);
        }

        /// <summary>
        /// Sandbox helper: Places an equipment item from the catalogue and optionally assigns it to a segment.
        /// </summary>
        public bool PlaceSandboxEquipment(string equipmentId, string targetSegmentId = "")
        {
            if (!sandboxModeEnabled) return false;

            var item = sandboxCatalogue.Find(e => e.id == equipmentId);
            if (item == null) return false;

            item.isPlacedInSandbox = true;
            item.assignedSegmentId = targetSegmentId;

            if (item.id == "sewer_and_drainage_maintenance_worker" && !string.IsNullOrEmpty(targetSegmentId))
            {
                ResolveProblemsOnSegment(targetSegmentId);
            }

            return true;
        }

        /// <summary>
        /// Sandbox helper: Triggers a specific problem on a segment for testing.
        /// </summary>
        public void TriggerSandboxProblem(string segmentId, SewerProblemType problemType)
        {
            if (!sandboxModeEnabled) return;
            var seg = FindSegment(segmentId);
            if (seg == null) return;

            var problem = new ActiveSewerProblem
            {
                type = problemType,
                sourceTrigger = "Sandbox",
                severity = 1f,
                ageSeconds = 0f,
                resolved = false
            };

            seg.activeProblems.Add(problem);
            seg.sensorAlarmActive = true;
            problemSystem.ApplyImmediateProblemImpact(seg, problem);
            SewerProblemSystem.RecalculateOverflowRisk(seg);

            onProblemOccurred?.Invoke(new OverflowEventArgs
            {
                segment = seg,
                problemType = problemType,
                severity = problem.severity,
                currentStage = stageSystem.currentStage,
                trigger = "Sandbox"
            });
        }

        [ContextMenu("Populate Default Sandbox Catalogue (41 Items)")]
        public void PopulateDefaultSandboxCatalogue()
        {
            sandboxCatalogue = new List<SandboxEquipmentItem>
            {
                // 1. Road Signs (9)
                new SandboxEquipmentItem { id = "stop_sign", displayName = "Stop Sign", category = SandboxEquipmentCategory.RoadSigns, roleDescription = "Halts traffic at intersections." },
                new SandboxEquipmentItem { id = "left_turn_sign", displayName = "Left-Turn Sign", category = SandboxEquipmentCategory.RoadSigns, roleDescription = "Directs traffic to turn left." },
                new SandboxEquipmentItem { id = "right_turn_sign", displayName = "Right-Turn Sign", category = SandboxEquipmentCategory.RoadSigns, roleDescription = "Directs traffic to turn right." },
                new SandboxEquipmentItem { id = "pedestrian_crossing_warning_sign", displayName = "Pedestrian Crossing Warning Sign", category = SandboxEquipmentCategory.RoadSigns, roleDescription = "Warns drivers of pedestrian crossings." },
                new SandboxEquipmentItem { id = "u_turn_sign", displayName = "U-Turn Sign", category = SandboxEquipmentCategory.RoadSigns, roleDescription = "Indicates permitted or regulated U-turns." },
                new SandboxEquipmentItem { id = "straight_ahead_sign", displayName = "Straight-Ahead Sign", category = SandboxEquipmentCategory.RoadSigns, roleDescription = "Directs vehicles straight ahead." },
                new SandboxEquipmentItem { id = "no_parking_sign", displayName = "No-Parking Sign", category = SandboxEquipmentCategory.RoadSigns, roleDescription = "Prohibits roadside parking." },
                new SandboxEquipmentItem { id = "no_entry_sign", displayName = "No-Entry Sign", category = SandboxEquipmentCategory.RoadSigns, roleDescription = "Forbids vehicle entry." },
                new SandboxEquipmentItem { id = "left_or_right_turn_sign", displayName = "Left-or-Right Turn Sign", category = SandboxEquipmentCategory.RoadSigns, roleDescription = "Requires left or right turn." },

                // 2. Traffic Management Equipment (6)
                new SandboxEquipmentItem { id = "road_traffic_light", displayName = "Road Traffic Light", category = SandboxEquipmentCategory.TrafficManagementEquipment, roleDescription = "Controls intersection traffic signals." },
                new SandboxEquipmentItem { id = "traffic_bollard", displayName = "Traffic Bollard", category = SandboxEquipmentCategory.TrafficManagementEquipment, roleDescription = "Protects pedestrian and work zones." },
                new SandboxEquipmentItem { id = "traffic_cone", displayName = "Traffic Cone", category = SandboxEquipmentCategory.TrafficManagementEquipment, roleDescription = "Marks temporary lane closures." },
                new SandboxEquipmentItem { id = "traffic_barricade", displayName = "Traffic Barricade", category = SandboxEquipmentCategory.TrafficManagementEquipment, roleDescription = "Blocks off restricted roadwork areas." },
                new SandboxEquipmentItem { id = "metal_crash_barrier", displayName = "Metal Crash Barrier", category = SandboxEquipmentCategory.TrafficManagementEquipment, roleDescription = "Absorbs impact along road shoulders." },
                new SandboxEquipmentItem { id = "road_delineator", displayName = "Road Delineator", category = SandboxEquipmentCategory.TrafficManagementEquipment, roleDescription = "Guides drivers along road edges." },

                // 3. Road Surface Equipment and Markings (2)
                new SandboxEquipmentItem { id = "road_bump_speed_hump", displayName = "Road Bump / Speed Hump", category = SandboxEquipmentCategory.RoadSurfaceEquipmentAndMarkings, roleDescription = "Reduces vehicle speeds." },
                new SandboxEquipmentItem { id = "pedestrian_road_marking_crosswalk", displayName = "Pedestrian Road Marking / Crosswalk", category = SandboxEquipmentCategory.RoadSurfaceEquipmentAndMarkings, roleDescription = "Marks designated pedestrian crossing." },

                // 4. Drainage Equipment (8)
                new SandboxEquipmentItem { id = "manhole_cover", displayName = "Manhole Cover", category = SandboxEquipmentCategory.DrainageEquipment, roleDescription = "Covers underground access shafts." },
                new SandboxEquipmentItem { id = "drainage_grate", displayName = "Drainage Grate", category = SandboxEquipmentCategory.DrainageEquipment, roleDescription = "Filters surface runoff into drains." },
                new SandboxEquipmentItem { id = "catch_basin", displayName = "Catch Basin", category = SandboxEquipmentCategory.DrainageEquipment, roleDescription = "Traps sediment and debris from runoff." },
                new SandboxEquipmentItem { id = "storm_drain_inlet", displayName = "Storm Drain Inlet", category = SandboxEquipmentCategory.DrainageEquipment, roleDescription = "Collects street stormwater." },
                new SandboxEquipmentItem { id = "roadside_drainage_channel", displayName = "Roadside Drainage Channel", category = SandboxEquipmentCategory.DrainageEquipment, roleDescription = "Conveys surface runoff along roads." },
                new SandboxEquipmentItem { id = "roadside_gutter", displayName = "Roadside Gutter", category = SandboxEquipmentCategory.DrainageEquipment, roleDescription = "Channels curb water to inlets." },
                new SandboxEquipmentItem { id = "inspection_chamber", displayName = "Inspection Chamber", category = SandboxEquipmentCategory.DrainageEquipment, roleDescription = "Provides shallow sewer inspection access." },
                new SandboxEquipmentItem { id = "drainage_outlet", displayName = "Drainage Outlet", category = SandboxEquipmentCategory.DrainageEquipment, roleDescription = "Discharges collected drainage water." },

                // 5. Underground Sewer Infrastructure (14)
                new SandboxEquipmentItem { id = "main_sewer_pipe", displayName = "Main Sewer Pipe", category = SandboxEquipmentCategory.UndergroundSewerInfrastructure, roleDescription = "Primary trunk sewer conduit." },
                new SandboxEquipmentItem { id = "branch_sewer_pipe", displayName = "Branch Sewer Pipe", category = SandboxEquipmentCategory.UndergroundSewerInfrastructure, roleDescription = "Connects local lines to main sewer." },
                new SandboxEquipmentItem { id = "stormwater_drainage_pipe", displayName = "Stormwater Drainage Pipe", category = SandboxEquipmentCategory.UndergroundSewerInfrastructure, roleDescription = "Carries stormwater runoff." },
                new SandboxEquipmentItem { id = "sanitary_sewer_pipe", displayName = "Sanitary Sewer Pipe", category = SandboxEquipmentCategory.UndergroundSewerInfrastructure, roleDescription = "Carries sanitary wastewater." },
                new SandboxEquipmentItem { id = "pipe_elbow", displayName = "Pipe Elbow", category = SandboxEquipmentCategory.UndergroundSewerInfrastructure, roleDescription = "Changes pipe direction." },
                new SandboxEquipmentItem { id = "pipe_tee_junction", displayName = "Pipe Tee Junction", category = SandboxEquipmentCategory.UndergroundSewerInfrastructure, roleDescription = "Connects a branch line at 90 degrees." },
                new SandboxEquipmentItem { id = "pipe_cross_junction", displayName = "Pipe Cross Junction", category = SandboxEquipmentCategory.UndergroundSewerInfrastructure, roleDescription = "Joins four intersecting pipes." },
                new SandboxEquipmentItem { id = "pipe_reducer", displayName = "Pipe Reducer", category = SandboxEquipmentCategory.UndergroundSewerInfrastructure, roleDescription = "Transitions between pipe diameters." },
                new SandboxEquipmentItem { id = "pipe_coupling_connector", displayName = "Pipe Coupling / Connector", category = SandboxEquipmentCategory.UndergroundSewerInfrastructure, roleDescription = "Seals and joins two pipe ends." },
                new SandboxEquipmentItem { id = "pipe_end_cap", displayName = "Pipe End Cap", category = SandboxEquipmentCategory.UndergroundSewerInfrastructure, roleDescription = "Closes off a pipe termination." },
                new SandboxEquipmentItem { id = "pipe_junction_chamber", displayName = "Pipe Junction Chamber", category = SandboxEquipmentCategory.UndergroundSewerInfrastructure, roleDescription = "Houses multiple converging sewer lines." },
                new SandboxEquipmentItem { id = "underground_manhole", displayName = "Underground Manhole", category = SandboxEquipmentCategory.UndergroundSewerInfrastructure, roleDescription = "Provides deep underground maintenance access." },
                new SandboxEquipmentItem { id = "underground_culvert", displayName = "Underground Culvert", category = SandboxEquipmentCategory.UndergroundSewerInfrastructure, roleDescription = "Channels water beneath roadways." },
                new SandboxEquipmentItem { id = "sewer_outfall_pipe", displayName = "Sewer Outfall Pipe", category = SandboxEquipmentCategory.UndergroundSewerInfrastructure, roleDescription = "Discharges treated effluent." },

                // 6. General Workers (2)
                new SandboxEquipmentItem { id = "traffic_maintenance_worker", displayName = "Traffic Maintenance Worker", category = SandboxEquipmentCategory.GeneralWorkers, roleDescription = "Maintains road signs, traffic equipment, road surfaces, and markings." },
                new SandboxEquipmentItem { id = "sewer_and_drainage_maintenance_worker", displayName = "Sewer and Drainage Maintenance Worker", category = SandboxEquipmentCategory.GeneralWorkers, roleDescription = "Maintains drainage equipment and underground sewer infrastructure." }
            };
        }

        private SewerSegment FindSegment(string segmentId)
        {
            return segments.Find(s => s != null && s.segmentId == segmentId);
        }

        private void ValidateCleanWaterSeparation()
        {
            foreach (var seg in segments)
            {
                if (seg == null || string.IsNullOrEmpty(seg.connectedToSegmentId)) continue;

                var target = FindSegment(seg.connectedToSegmentId);
                if (target == null)
                {
                    Debug.LogWarning($"[SewerSim] Segment '{seg.segmentId}' has connectedToSegmentId '{seg.connectedToSegmentId}', but no segment with that id exists.");
                    continue;
                }

                bool crossConnected = (seg.category == NetworkCategory.CleanWaterSupply) !=
                                      (target.category == NetworkCategory.CleanWaterSupply);
                if (crossConnected)
                {
                    Debug.LogError($"[SewerSim] Cross-connection detected! Clean water segment '{seg.segmentId}' connected to '{target.segmentId}'.");
                }
            }
        }
    }
}
