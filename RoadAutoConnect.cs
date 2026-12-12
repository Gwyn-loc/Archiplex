using System;
using System.Collections.Generic;
using UnityEngine;
#if UNITY_EDITOR
using UnityEditor;
#endif

/// <summary>
/// Road segment geometry, grid-snapped port auto-connection (#38bdf8 valid / #ef4444 disconnected),
/// 0/90/180/270 orientation sync (Straight, FourWay, TJunction, LTurn),
/// Philippine right-hand lane geometry (turnEntry -> postTurnRightExit, Dot >= -0.35f),
/// and continuous RoadEdge_* / RoadEdge_T_L_* / RoadEdge_T_R_* solid colliders.
/// </summary>
[ExecuteAlways]
public class RoadAutoConnect : MonoBehaviour
{
    public enum SegmentType
    {
        StraightRoad,
        TJunction,
        FourWayIntersection,
        LTurn
    }

    public enum RoadAxis
    {
        Z_ForwardBack,
        X_RightLeft
    }

    [Serializable]
    public struct RoadPort
    {
        public int index;
        public Vector3 localPosition;
        public Vector3 localOutwardDirection;
        public Vector3 worldPosition;
        public Vector3 worldOutwardDirection;
        public bool isConnected;
        public bool isViable;
        public RoadAutoConnect connectedSegment;
        public int connectedPortIndex;
    }

    [Serializable]
    public struct IntersectionRoute
    {
        public RoadAutoConnect segment;
        public int inPortIndex;
        public int outPortIndex;
        public Vector3 entryPoint;
        public Vector3 turnEntry;
        public Vector3 turnControlPoint;
        public Vector3 postTurnRightExit;
        public Vector3 exitPoint;
        public Vector3 incomingDir;
        public Vector3 outgoingDir;
        public bool isTurn;
        public bool isRightTurn;
    }

    public struct SpawnCandidate
    {
        public RoadAutoConnect segment;
        public int entryPortIndex;
        public Vector3 laneEntryWorld;
        public Vector3 travelDir;
    }

    public static readonly Color ColorValidConnection = new Color(0.220f, 0.741f, 0.973f, 1f);   // #38bdf8
    public static readonly Color ColorInvalidConnection = new Color(0.937f, 0.267f, 0.267f, 1f); // #ef4444

    private static readonly List<RoadAutoConnect> AllSegments = new List<RoadAutoConnect>();
    private static readonly Dictionary<Vector2Int, RoadAutoConnect> GridOccupancy = new Dictionary<Vector2Int, RoadAutoConnect>();

    public static IReadOnlyList<RoadAutoConnect> ActiveSegments => AllSegments;

    [Header("Road Piece Settings")]
    public SegmentType segmentType = SegmentType.StraightRoad;
    public RoadAxis straightRoadAxis = RoadAxis.X_RightLeft;
    [Tooltip("Synced 90-degree clockwise orientation for T-Junctions (0, 90, 180, 270).")]
    public float tJunctionRotation = 0f;
    public float gridSize = 12f;
    public float roadHeight = 0.05f;
    public float roadHalfWidth = 3.7f;
    [Tooltip("Philippine right-hand traffic offset from road centerline.")]
    public float rightLaneOffset = 1.85f;
    public float snapDistance = 1.5f;
    public bool rotateToMatch = true;

    [Header("Edge Collider Settings")]
    public float edgeColliderHeight = 1.6f;
    public float edgeColliderThickness = 0.5f;

    [Header("Center & T-Point Alignment")]
    public Vector3 roadCenterOffset = Vector3.zero;
    public bool useMeshBoundsCenter = false;
    public Vector3 tLeftPoint = Vector3.zero;
    public Vector3 tRightPoint = Vector3.zero;
    public Vector3 tStemPoint = Vector3.zero;
    public bool showPortGizmos = true;

    [Header("Flat Ground Arrow Indicators")]
    public bool showArrowIndicators = true;
    [Range(-5f, 5f)] public float arrowDistanceFromRoad = -0.75f;
    public float arrowHeight = 0.06f;
    public float arrowSize = 0.95f;
    public float arrowChunkiness = 1.15f;

    [Header("Placement Validity Tint")]
    public bool enablePlacementTint = true;
    public bool canPlaceHere = true;

    private readonly List<RoadPort> _ports = new List<RoadPort>();
    private readonly List<Renderer> _roadRenderers = new List<Renderer>();
    private readonly List<Color> _originalColors = new List<Color>();
    private readonly List<Color> _originalEmissions = new List<Color>();
    private MaterialPropertyBlock _propBlock;
    private bool _isPreviewObject;
    private bool _hasRegisteredCell;
    private Vector2Int _registeredCell;

#if UNITY_EDITOR
    private bool _rebuildQueued;
#endif

    private static Mesh _flatArrowMesh;
    private static Material _sharedArrowMat;
    private static Material _sharedAsphaltMat;
    private static Material _sharedLineMat;

    public Vector2Int GridCell => WorldToGridCell(GetRoadCenterWorld(), gridSize);
    public IReadOnlyList<RoadPort> Ports => _ports;
    public bool IsPreviewObject => _isPreviewObject;

    private void Awake()
    {
        EnforceStandardDimensions();
        if (!_isPreviewObject)
        {
            CacheRoadRenderers();
            RegisterSegment();
        }
    }

    private void Start()
    {
        if (!_isPreviewObject)
        {
            SyncRotationFieldsFromTransform();
            RebuildSegmentGeometryAndConnections(notifyNeighbors: true);
        }
    }

    private void OnEnable()
    {
        EnforceStandardDimensions();
        if (!_isPreviewObject)
        {
            CacheRoadRenderers();
            RegisterSegment();
            QueueRebuild();
        }
    }

    private void OnDisable()
    {
        ClearArrowIndicators();
        RestoreRoadVisuals();
        UnregisterSegment();
    }

    private void OnDestroy()
    {
        if (!_isPreviewObject)
        {
            UnregisterSegment();
            if (Application.isPlaying)
            {
                RecalculateAllConnectionsAndColliders();
            }
        }
    }

    private void OnValidate()
    {
        EnforceStandardDimensions();
        if (!isActiveAndEnabled || _isPreviewObject) return;

        if (segmentType == SegmentType.TJunction)
        {
            tJunctionRotation = NormalizeAngle90(tJunctionRotation);
            transform.rotation = Quaternion.Euler(0f, tJunctionRotation, 0f);
        }
        QueueRebuild();
    }

    private void EnforceStandardDimensions()
    {
        if (gridSize <= 0.1f) gridSize = 12f;
        if (roadHalfWidth <= 0.5f) roadHalfWidth = 3.7f;
        if (rightLaneOffset <= 0.1f) rightLaneOffset = 1.85f;
        if (edgeColliderHeight <= 0.1f) edgeColliderHeight = 1.6f;
        if (edgeColliderThickness <= 0.05f) edgeColliderThickness = 0.5f;
    }

    private void QueueRebuild()
    {
#if UNITY_EDITOR
        if (!Application.isPlaying)
        {
            if (_rebuildQueued) return;
            _rebuildQueued = true;
            EditorApplication.delayCall += () =>
            {
                _rebuildQueued = false;
                if (this != null && isActiveAndEnabled && !_isPreviewObject)
                {
                    CacheRoadRenderers();
                    RebuildSegmentGeometryAndConnections(notifyNeighbors: false);
                }
            };
            return;
        }
#endif
        if (!_isPreviewObject)
        {
            CacheRoadRenderers();
            RebuildSegmentGeometryAndConnections(notifyNeighbors: false);
        }
    }

    public void MarkAsPreview(bool isPreview)
    {
        _isPreviewObject = isPreview;
        if (isPreview)
        {
            showArrowIndicators = false;
            UnregisterSegment();
            ClearArrowIndicators();
        }
    }

    public static Vector2Int WorldToGridCell(Vector3 worldPos, float cellSize = 12f)
    {
        float size = cellSize > 0.1f ? cellSize : 12f;
        return new Vector2Int(
            Mathf.RoundToInt(worldPos.x / size),
            Mathf.RoundToInt(worldPos.z / size)
        );
    }

    public static Vector3 GridCellToWorld(Vector2Int cell, float cellSize = 12f, float y = 0.05f)
    {
        float size = cellSize > 0.1f ? cellSize : 12f;
        return new Vector3(cell.x * size, y, cell.y * size);
    }

    public static float NormalizeAngle90(float degrees)
    {
        float mod = ((degrees % 360f) + 360f) % 360f;
        int quadrant = Mathf.RoundToInt(mod / 90f) % 4;
        return quadrant * 90f;
    }

    public float GetSnappedYaw()
    {
        return NormalizeAngle90(transform.eulerAngles.y);
    }

    public void SetSegmentRotation(float degrees)
    {
        float snapped = NormalizeAngle90(degrees);
        transform.rotation = Quaternion.Euler(0f, snapped, 0f);
        if (segmentType == SegmentType.TJunction)
        {
            tJunctionRotation = snapped;
        }
        RebuildSegmentGeometryAndConnections(notifyNeighbors: true);
    }

    public void RotateSegmentClockwise90()
    {
        float nextAngle = NormalizeAngle90(GetSnappedYaw() + 90f);
        SetSegmentRotation(nextAngle);
    }

    private void SyncRotationFieldsFromTransform()
    {
        float snapped = GetSnappedYaw();
        transform.rotation = Quaternion.Euler(0f, snapped, 0f);
        if (segmentType == SegmentType.TJunction)
        {
            tJunctionRotation = snapped;
        }
    }

    public static bool IsGridCellOccupied(Vector2Int cell, RoadAutoConnect ignoreSegment)
    {
        if (GridOccupancy.TryGetValue(cell, out RoadAutoConnect existing))
        {
            if (existing != null && existing != ignoreSegment) return true;
        }

        for (int i = 0; i < AllSegments.Count; i++)
        {
            RoadAutoConnect seg = AllSegments[i];
            if (seg == null || seg == ignoreSegment || seg._isPreviewObject) continue;
            if (seg.GridCell == cell) return true;
        }
        return false;
    }

    public void RegisterSegment()
    {
        if (_isPreviewObject) return;
        if (!AllSegments.Contains(this))
        {
            AllSegments.Add(this);
        }

        UnregisterFromOccupancy();
        Vector2Int cell = GridCell;
        _registeredCell = cell;
        _hasRegisteredCell = true;
        GridOccupancy[cell] = this;
    }

    public void UnregisterSegment()
    {
        AllSegments.Remove(this);
        UnregisterFromOccupancy();
    }

    public void UnregisterFromOccupancy()
    {
        if (_hasRegisteredCell && GridOccupancy.TryGetValue(_registeredCell, out RoadAutoConnect existing) && existing == this)
        {
            GridOccupancy.Remove(_registeredCell);
        }
        _hasRegisteredCell = false;
    }

    public Vector3 GetLocalCenter()
    {
        if (useMeshBoundsCenter && _roadRenderers.Count > 0)
        {
            Bounds b = _roadRenderers[0].bounds;
            for (int i = 1; i < _roadRenderers.Count; i++)
            {
                if (_roadRenderers[i] != null) b.Encapsulate(_roadRenderers[i].bounds);
            }
            Vector3 lc = transform.InverseTransformPoint(b.center);
            return new Vector3(lc.x, 0f, lc.z) + roadCenterOffset;
        }
        return roadCenterOffset;
    }

    public Vector3 GetRoadCenterWorld() => transform.TransformPoint(GetLocalCenter());

    [ContextMenu("Center Pivot On Mesh")]
    public void CenterPivotOnMesh()
    {
        CacheRoadRenderers();
        if (_roadRenderers.Count == 0) return;

        Bounds b = _roadRenderers[0].bounds;
        for (int i = 1; i < _roadRenderers.Count; i++)
            if (_roadRenderers[i] != null) b.Encapsulate(_roadRenderers[i].bounds);

        Vector3 delta = b.center - transform.position;
        delta.y = 0f;

        ClearArrowIndicators();
#if UNITY_EDITOR
        Undo.RecordObject(transform, "Center Pivot On Mesh");
        for (int i = 0; i < transform.childCount; i++)
            Undo.RecordObject(transform.GetChild(i), "Center Pivot On Mesh");
#endif
        transform.position += delta;
        for (int i = 0; i < transform.childCount; i++)
            transform.GetChild(i).position -= delta;

        roadCenterOffset = Vector3.zero;
        useMeshBoundsCenter = false;
        RebuildSegmentGeometryAndConnections(notifyNeighbors: true);
    }

    [ContextMenu("Snap To Nearby Road")]
    public void SnapToNearbyRoad()
    {
        RebuildPortsAndConnections();
        RoadAutoConnect bestOther = null;
        int bestMyIdx = -1;
        int bestOtherIdx = -1;
        float bestDist = snapDistance;

        for (int i = 0; i < _ports.Count; i++)
        {
            for (int j = 0; j < AllSegments.Count; j++)
            {
                RoadAutoConnect other = AllSegments[j];
                if (other == null || other == this || other._isPreviewObject) continue;
                for (int k = 0; k < other._ports.Count; k++)
                {
                    float d = Vector3.Distance(_ports[i].worldPosition, other._ports[k].worldPosition);
                    if (d <= bestDist)
                    {
                        bestDist = d;
                        bestOther = other;
                        bestMyIdx = i;
                        bestOtherIdx = k;
                    }
                }
            }
        }

        if (bestOther != null)
        {
            if (rotateToMatch)
            {
                Vector3 currentDir = _ports[bestMyIdx].worldOutwardDirection;
                Vector3 neededDir = -bestOther._ports[bestOtherIdx].worldOutwardDirection;
                float signedAngle = Vector3.SignedAngle(currentDir, neededDir, Vector3.up);
                SetSegmentRotation(GetSnappedYaw() + signedAngle);
            }

            RebuildPortsAndConnections();
            Vector3 offset = bestOther._ports[bestOtherIdx].worldPosition - _ports[bestMyIdx].worldPosition;
            offset.y = 0f;
            transform.position += offset;
            transform.position = GridCellToWorld(GridCell, gridSize, transform.position.y);
            RegisterSegment();
            RestoreRoadVisuals();
            RecalculateAllConnectionsAndColliders();
        }
    }

    public void RebuildSegmentGeometryAndConnections(bool notifyNeighbors)
    {
        if (_isPreviewObject) return;
        RebuildPortsAndConnections();
        RebuildRoadEdgeColliders();
        RebuildArrowIndicators();

        if (notifyNeighbors)
        {
            RecalculateNeighborConnections();
        }
    }

    public static void RecalculateAllConnectionsAndColliders()
    {
        for (int i = AllSegments.Count - 1; i >= 0; i--)
        {
            if (AllSegments[i] == null)
            {
                AllSegments.RemoveAt(i);
                continue;
            }
            AllSegments[i].RebuildPortsAndConnections();
            AllSegments[i].RebuildRoadEdgeColliders();
            AllSegments[i].RebuildArrowIndicators();
        }
    }

    private void RecalculateNeighborConnections()
    {
        float maxDistSq = (gridSize * 1.6f) * (gridSize * 1.6f);
        for (int i = 0; i < AllSegments.Count; i++)
        {
            RoadAutoConnect other = AllSegments[i];
            if (other == null || other == this) continue;
            if ((other.GetRoadCenterWorld() - GetRoadCenterWorld()).sqrMagnitude <= maxDistSq)
            {
                other.RebuildPortsAndConnections();
                other.RebuildRoadEdgeColliders();
                other.RebuildArrowIndicators();
            }
        }
    }

    public void RebuildPortsAndConnections()
    {
        _ports.Clear();
        float halfGrid = gridSize * 0.5f;
        Vector3 lc = GetLocalCenter();

        if (segmentType == SegmentType.StraightRoad)
        {
            if (straightRoadAxis == RoadAxis.X_RightLeft)
            {
                AddLocalPort(lc + Vector3.right * halfGrid, Vector3.right);
                AddLocalPort(lc + Vector3.left * halfGrid, Vector3.left);
            }
            else
            {
                AddLocalPort(lc + Vector3.forward * halfGrid, Vector3.forward);
                AddLocalPort(lc + Vector3.back * halfGrid, Vector3.back);
            }
        }
        else if (segmentType == SegmentType.TJunction)
        {
            AddLocalPort(lc + Vector3.left * halfGrid + tLeftPoint, Vector3.left);
            AddLocalPort(lc + Vector3.right * halfGrid + tRightPoint, Vector3.right);
            AddLocalPort(lc + Vector3.back * halfGrid + tStemPoint, Vector3.back);
        }
        else if (segmentType == SegmentType.LTurn)
        {
            AddLocalPort(lc + Vector3.left * halfGrid, Vector3.left);
            AddLocalPort(lc + Vector3.back * halfGrid, Vector3.back);
        }
        else
        {
            AddLocalPort(lc + Vector3.forward * halfGrid, Vector3.forward);
            AddLocalPort(lc + Vector3.right * halfGrid, Vector3.right);
            AddLocalPort(lc + Vector3.back * halfGrid, Vector3.back);
            AddLocalPort(lc + Vector3.left * halfGrid, Vector3.left);
        }

        float portMatchTolerance = Mathf.Min(1.25f, gridSize * 0.12f);
        for (int i = 0; i < _ports.Count; i++)
        {
            RoadPort p = _ports[i];
            p.isConnected = false;
            p.isViable = false;
            p.connectedSegment = null;
            p.connectedPortIndex = -1;

            for (int j = 0; j < AllSegments.Count; j++)
            {
                RoadAutoConnect other = AllSegments[j];
                if (other == null || other == this || other._isPreviewObject) continue;

                List<RoadPort> otherRawPorts = other.ComputeWorldPortsRaw();
                for (int k = 0; k < otherRawPorts.Count; k++)
                {
                    RoadPort op = otherRawPorts[k];
                    Vector3 delta = p.worldPosition - op.worldPosition;
                    delta.y = 0f;
                    if (delta.magnitude <= portMatchTolerance &&
                        Vector3.Dot(p.worldOutwardDirection, op.worldOutwardDirection) <= -0.9f)
                    {
                        p.isConnected = true;
                        p.isViable = true;
                        p.connectedSegment = other;
                        p.connectedPortIndex = k;
                        break;
                    }
                }
                if (p.isConnected) break;
            }

            _ports[i] = p;
        }
    }

    private void AddLocalPort(Vector3 localPos, Vector3 localDir)
    {
        Vector3 wd = transform.TransformDirection(localDir);
        wd.y = 0f;
        _ports.Add(new RoadPort
        {
            index = _ports.Count,
            localPosition = localPos,
            localOutwardDirection = localDir.normalized,
            worldPosition = transform.TransformPoint(localPos),
            worldOutwardDirection = wd.sqrMagnitude > 0.0001f ? wd.normalized : Vector3.forward
        });
    }

    private List<RoadPort> ComputeWorldPortsRaw()
    {
        var raw = new List<RoadPort>(4);
        float halfGrid = gridSize * 0.5f;
        Vector3 lc = GetLocalCenter();

        if (segmentType == SegmentType.StraightRoad)
        {
            if (straightRoadAxis == RoadAxis.X_RightLeft)
            {
                raw.Add(MakeRawPort(lc + Vector3.right * halfGrid, Vector3.right));
                raw.Add(MakeRawPort(lc + Vector3.left * halfGrid, Vector3.left));
            }
            else
            {
                raw.Add(MakeRawPort(lc + Vector3.forward * halfGrid, Vector3.forward));
                raw.Add(MakeRawPort(lc + Vector3.back * halfGrid, Vector3.back));
            }
        }
        else if (segmentType == SegmentType.TJunction)
        {
            raw.Add(MakeRawPort(lc + Vector3.left * halfGrid + tLeftPoint, Vector3.left));
            raw.Add(MakeRawPort(lc + Vector3.right * halfGrid + tRightPoint, Vector3.right));
            raw.Add(MakeRawPort(lc + Vector3.back * halfGrid + tStemPoint, Vector3.back));
        }
        else if (segmentType == SegmentType.LTurn)
        {
            raw.Add(MakeRawPort(lc + Vector3.left * halfGrid, Vector3.left));
            raw.Add(MakeRawPort(lc + Vector3.back * halfGrid, Vector3.back));
        }
        else
        {
            raw.Add(MakeRawPort(lc + Vector3.forward * halfGrid, Vector3.forward));
            raw.Add(MakeRawPort(lc + Vector3.right * halfGrid, Vector3.right));
            raw.Add(MakeRawPort(lc + Vector3.back * halfGrid, Vector3.back));
            raw.Add(MakeRawPort(lc + Vector3.left * halfGrid, Vector3.left));
        }
        return raw;
    }

    private RoadPort MakeRawPort(Vector3 localPos, Vector3 localDir)
    {
        Vector3 wd = transform.TransformDirection(localDir);
        wd.y = 0f;
        return new RoadPort
        {
            localPosition = localPos,
            localOutwardDirection = localDir.normalized,
            worldPosition = transform.TransformPoint(localPos),
            worldOutwardDirection = wd.sqrMagnitude > 0.0001f ? wd.normalized : Vector3.forward
        };
    }

    // =========================================================================
    // PHILIPPINE RIGHT-HAND TRAFFIC & INTERSECTION GEOMETRY
    // =========================================================================

    public static Vector3 GetRightVector(Vector3 travelDir)
    {
        travelDir.y = 0f;
        if (travelDir.sqrMagnitude < 0.0001f) return Vector3.right;
        return Vector3.Cross(Vector3.up, travelDir.normalized).normalized;
    }

    public List<IntersectionRoute> GetAvailableRoutesFromPort(int inPortIndex, bool requireConnectedExit = true)
    {
        var routes = new List<IntersectionRoute>();
        if (inPortIndex < 0 || inPortIndex >= _ports.Count) return routes;

        RoadPort inPort = _ports[inPortIndex];
        Vector3 prevDir = -inPort.worldOutwardDirection;
        prevDir.y = 0f;
        prevDir.Normalize();

        Vector3 center = GetRoadCenterWorld();
        float halfGrid = gridSize * 0.5f;
        float intersectionBoundaryDist = Mathf.Min(halfGrid - 0.5f, roadHalfWidth);

        Vector3 entryPoint = inPort.worldPosition + GetRightVector(prevDir) * rightLaneOffset;
        Vector3 turnEntry = center - prevDir * intersectionBoundaryDist + GetRightVector(prevDir) * rightLaneOffset;

        for (int i = 0; i < _ports.Count; i++)
        {
            if (i == inPortIndex) continue;
            RoadPort outPort = _ports[i];
            if (requireConnectedExit && !outPort.isConnected) continue;

            Vector3 dir = outPort.worldOutwardDirection;
            dir.y = 0f;
            dir.Normalize();

            if (Vector3.Dot(prevDir, dir) < -0.35f) continue;

            Vector3 exitPoint = outPort.worldPosition + GetRightVector(dir) * rightLaneOffset;
            Vector3 postTurnRightExit = center + dir * intersectionBoundaryDist + GetRightVector(dir) * rightLaneOffset;
            float alignment = Vector3.Dot(prevDir, dir);
            bool isTurn = alignment < 0.85f;
            bool isRightTurn = isTurn && Vector3.Dot(GetRightVector(prevDir), dir) > 0.2f;

            Vector3 controlPoint = isTurn
                ? center + GetRightVector(prevDir) * rightLaneOffset + GetRightVector(dir) * rightLaneOffset
                : Vector3.Lerp(turnEntry, postTurnRightExit, 0.5f);

            routes.Add(new IntersectionRoute
            {
                segment = this,
                inPortIndex = inPortIndex,
                outPortIndex = i,
                entryPoint = entryPoint,
                turnEntry = turnEntry,
                turnControlPoint = controlPoint,
                postTurnRightExit = postTurnRightExit,
                exitPoint = exitPoint,
                incomingDir = prevDir,
                outgoingDir = dir,
                isTurn = isTurn,
                isRightTurn = isRightTurn
            });
        }

        return routes;
    }

    public static Vector3 EvaluateQuadraticBezier(Vector3 p0, Vector3 p1, Vector3 p2, float t)
    {
        float u = 1f - t;
        return u * u * p0 + 2f * u * t * p1 + t * t * p2;
    }

    public static Vector3 EvaluateQuadraticBezierTangent(Vector3 p0, Vector3 p1, Vector3 p2, float t)
    {
        Vector3 tangent = 2f * (1f - t) * (p1 - p0) + 2f * t * (p2 - p1);
        tangent.y = 0f;
        return tangent.sqrMagnitude > 0.0001f ? tangent.normalized : (p2 - p0).normalized;
    }

    // =========================================================================
    // CORRIDOR CONTAINMENT & SPAWN CANDIDATES
    // =========================================================================

    public bool IsPointInsideSegmentAsphalt(Vector3 worldPoint, float insetMargin = 0f)
    {
        Vector3 local = transform.InverseTransformPoint(worldPoint) - GetLocalCenter();
        float halfGrid = gridSize * 0.5f;
        float w = Mathf.Max(0.25f, roadHalfWidth - insetMargin);
        float maxSpan = halfGrid + 0.08f;

        if (Mathf.Abs(local.x) > maxSpan || Mathf.Abs(local.z) > maxSpan) return false;

        if (segmentType == SegmentType.StraightRoad)
        {
            return straightRoadAxis == RoadAxis.X_RightLeft ? Mathf.Abs(local.z) <= w : Mathf.Abs(local.x) <= w;
        }
        if (segmentType == SegmentType.FourWayIntersection)
        {
            return Mathf.Abs(local.x) <= w || Mathf.Abs(local.z) <= w;
        }
        if (segmentType == SegmentType.LTurn)
        {
            return (local.x <= w && Mathf.Abs(local.z) <= w) || (Mathf.Abs(local.x) <= w && local.z <= w);
        }

        return Mathf.Abs(local.z) <= w || (Mathf.Abs(local.x) <= w && local.z <= w);
    }

    public static bool IsPointInsideValidCorridor(Vector3 worldPoint, float insetMargin = 0f)
    {
        for (int i = 0; i < AllSegments.Count; i++)
        {
            RoadAutoConnect seg = AllSegments[i];
            if (seg == null || seg._isPreviewObject) continue;
            if (seg.IsPointInsideSegmentAsphalt(worldPoint, insetMargin)) return true;
        }
        return false;
    }

    public static List<SpawnCandidate> GetValidSpawnCandidates(float inwardOffset = 2.6f)
    {
        var results = new List<SpawnCandidate>();

        for (int pass = 0; pass < 2; pass++)
        {
            bool wantStraight = pass == 0;
            for (int i = 0; i < AllSegments.Count; i++)
            {
                RoadAutoConnect seg = AllSegments[i];
                if (seg == null || seg._isPreviewObject) continue;
                if ((seg.segmentType == SegmentType.StraightRoad) != wantStraight) continue;

                for (int p = 0; p < seg._ports.Count; p++)
                {
                    RoadPort port = seg._ports[p];
                    if (port.isConnected) continue;

                    Vector3 travelDir = -port.worldOutwardDirection;
                    Vector3 pos = port.worldPosition + GetRightVector(travelDir) * seg.rightLaneOffset + travelDir * inwardOffset;
                    if (seg.IsPointInsideSegmentAsphalt(pos, 0.25f))
                    {
                        results.Add(new SpawnCandidate
                        {
                            segment = seg,
                            entryPortIndex = p,
                            laneEntryWorld = pos,
                            travelDir = travelDir
                        });
                    }
                }
            }
        }

        if (results.Count == 0)
        {
            for (int i = 0; i < AllSegments.Count; i++)
            {
                RoadAutoConnect seg = AllSegments[i];
                if (seg == null || seg._isPreviewObject) continue;
                for (int p = 0; p < seg._ports.Count; p++)
                {
                    RoadPort port = seg._ports[p];
                    Vector3 travelDir = -port.worldOutwardDirection;
                    Vector3 pos = port.worldPosition + GetRightVector(travelDir) * seg.rightLaneOffset + travelDir * inwardOffset;
                    if (seg.IsPointInsideSegmentAsphalt(pos, 0.25f))
                    {
                        results.Add(new SpawnCandidate
                        {
                            segment = seg,
                            entryPortIndex = p,
                            laneEntryWorld = pos,
                            travelDir = travelDir
                        });
                    }
                }
            }
        }

        return results;
    }

    // =========================================================================
    // SOLID ROAD EDGE COLLIDERS (RoadEdge_*, RoadEdge_T_L_*, RoadEdge_T_R_*)
    // =========================================================================

    [ContextMenu("Rebuild RoadEdge Colliders")]
    public void RebuildRoadEdgeColliders()
    {
        ClearRoadEdgeColliders();
        if (_isPreviewObject || !gameObject.scene.IsValid()) return;

        Transform container = new GameObject("RoadEdgeColliders").transform;
        container.SetParent(transform, false);
        container.localPosition = GetLocalCenter();
        container.localRotation = Quaternion.identity;

        float halfGrid = gridSize * 0.5f;
        float w = roadHalfWidth;
        float t = edgeColliderThickness;
        float h = edgeColliderHeight;
        float y = h * 0.5f;
        float pocketWidth = Mathf.Max(0.4f, halfGrid - w);
        float pocketCenterOffset = w + pocketWidth * 0.5f;

        if (segmentType == SegmentType.StraightRoad)
        {
            if (straightRoadAxis == RoadAxis.X_RightLeft)
            {
                CreateEdgeBox(container, "RoadEdge_North", new Vector3(0f, y, w + t * 0.5f), new Vector3(gridSize, h, t));
                CreateEdgeBox(container, "RoadEdge_South", new Vector3(0f, y, -(w + t * 0.5f)), new Vector3(gridSize, h, t));
            }
            else
            {
                CreateEdgeBox(container, "RoadEdge_East", new Vector3(w + t * 0.5f, y, 0f), new Vector3(t, h, gridSize));
                CreateEdgeBox(container, "RoadEdge_West", new Vector3(-(w + t * 0.5f), y, 0f), new Vector3(t, h, gridSize));
            }
        }
        else if (segmentType == SegmentType.FourWayIntersection)
        {
            CreateEdgeBox(container, "RoadEdge_Corner_NE", new Vector3(pocketCenterOffset, y, pocketCenterOffset), new Vector3(pocketWidth, h, pocketWidth));
            CreateEdgeBox(container, "RoadEdge_Corner_NW", new Vector3(-pocketCenterOffset, y, pocketCenterOffset), new Vector3(pocketWidth, h, pocketWidth));
            CreateEdgeBox(container, "RoadEdge_Corner_SE", new Vector3(pocketCenterOffset, y, -pocketCenterOffset), new Vector3(pocketWidth, h, pocketWidth));
            CreateEdgeBox(container, "RoadEdge_Corner_SW", new Vector3(-pocketCenterOffset, y, -pocketCenterOffset), new Vector3(pocketWidth, h, pocketWidth));
        }
        else if (segmentType == SegmentType.TJunction)
        {
            CreateEdgeBox(container, "RoadEdge_T_Top", new Vector3(0f, y, w + t * 0.5f), new Vector3(gridSize, h, t));
            CreateEdgeBox(container, "RoadEdge_T_L_Horiz", new Vector3(-pocketCenterOffset, y, -(w + t * 0.5f)), new Vector3(pocketWidth, h, t));
            CreateEdgeBox(container, "RoadEdge_T_L_Vert", new Vector3(-(w + t * 0.5f), y, -pocketCenterOffset), new Vector3(t, h, pocketWidth));
            CreateEdgeBox(container, "RoadEdge_T_L_Pocket", new Vector3(-pocketCenterOffset, y, -pocketCenterOffset), new Vector3(pocketWidth, h, pocketWidth));
            CreateEdgeBox(container, "RoadEdge_T_R_Horiz", new Vector3(pocketCenterOffset, y, -(w + t * 0.5f)), new Vector3(pocketWidth, h, t));
            CreateEdgeBox(container, "RoadEdge_T_R_Vert", new Vector3(w + t * 0.5f, y, -pocketCenterOffset), new Vector3(t, h, pocketWidth));
            CreateEdgeBox(container, "RoadEdge_T_R_Pocket", new Vector3(pocketCenterOffset, y, -pocketCenterOffset), new Vector3(pocketWidth, h, pocketWidth));
        }
        else if (segmentType == SegmentType.LTurn)
        {
            float outerSpan = halfGrid + w + t;
            float outerCenter = (-halfGrid + (w + t)) * 0.5f;
            CreateEdgeBox(container, "RoadEdge_L_OuterTop", new Vector3(outerCenter, y, w + t * 0.5f), new Vector3(outerSpan, h, t));
            CreateEdgeBox(container, "RoadEdge_L_OuterRight", new Vector3(w + t * 0.5f, y, outerCenter), new Vector3(t, h, outerSpan));
            CreateEdgeBox(container, "RoadEdge_L_OuterPocket", new Vector3(pocketCenterOffset, y, pocketCenterOffset), new Vector3(pocketWidth, h, pocketWidth));
            CreateEdgeBox(container, "RoadEdge_L_InnerHoriz", new Vector3(-pocketCenterOffset, y, -(w + t * 0.5f)), new Vector3(pocketWidth, h, t));
            CreateEdgeBox(container, "RoadEdge_L_InnerVert", new Vector3(-(w + t * 0.5f), y, -pocketCenterOffset), new Vector3(t, h, pocketWidth));
            CreateEdgeBox(container, "RoadEdge_L_InnerPocket", new Vector3(-pocketCenterOffset, y, -pocketCenterOffset), new Vector3(pocketWidth, h, pocketWidth));
        }
    }

    private void CreateEdgeBox(Transform parent, string colliderName, Vector3 localCenter, Vector3 size)
    {
        var go = new GameObject(colliderName);
        go.transform.SetParent(parent, false);
        go.transform.localPosition = localCenter;
        go.transform.localRotation = Quaternion.identity;
        var box = go.AddComponent<BoxCollider>();
        box.size = size;
        box.isTrigger = false;
    }

    private void ClearRoadEdgeColliders()
    {
        for (int i = transform.childCount - 1; i >= 0; i--)
        {
            Transform child = transform.GetChild(i);
            if (child != null && (child.name == "RoadEdgeColliders" || child.name.StartsWith("RoadEdge_", StringComparison.Ordinal)))
            {
                if (Application.isPlaying) Destroy(child.gameObject);
                else DestroyImmediate(child.gameObject);
            }
        }
    }

    // =========================================================================
    // CONNECTION ARROWS (#38bdf8 VALID / #ef4444 DISCONNECTED) & VISUALS
    // =========================================================================

    [ContextMenu("Rebuild Arrow Indicators")]
    public void RebuildArrowIndicators()
    {
        ClearArrowIndicators();
        if (!showArrowIndicators || _isPreviewObject || !gameObject.scene.IsValid()) return;
#if UNITY_EDITOR
        if (PrefabUtility.IsPartOfPrefabAsset(gameObject)) return;
#endif
        Mesh mesh = GetFlatArrowMesh();
        Material mat = GetArrowMaterial();

        for (int i = 0; i < _ports.Count; i++)
        {
            RoadPort port = _ports[i];
            Vector3 dir = port.worldOutwardDirection;
            Quaternion arrowRot = Quaternion.LookRotation(dir, Vector3.up);

            var arrowObj = new GameObject("RoadArrowIndicator");
            arrowObj.hideFlags = HideFlags.DontSave;
            arrowObj.transform.SetParent(transform, true);
            arrowObj.transform.position = port.worldPosition + dir * arrowDistanceFromRoad + Vector3.up * arrowHeight;
            arrowObj.transform.rotation = arrowRot;
            arrowObj.transform.localScale = new Vector3(arrowSize * arrowChunkiness, 1f, arrowSize);

            arrowObj.AddComponent<MeshFilter>().sharedMesh = mesh;
            var mr = arrowObj.AddComponent<MeshRenderer>();
            mr.sharedMaterial = mat;

            Color indicatorColor = port.isViable ? ColorValidConnection : ColorInvalidConnection;
            var block = new MaterialPropertyBlock();
            mr.GetPropertyBlock(block);
            block.SetColor("_BaseColor", indicatorColor);
            block.SetColor("_Color", indicatorColor);
            mr.SetPropertyBlock(block);
        }
    }

    private void ClearArrowIndicators()
    {
        if (!this || !transform) return;
        for (int i = transform.childCount - 1; i >= 0; i--)
        {
            Transform child = transform.GetChild(i);
            if (child != null && child.name == "RoadArrowIndicator")
            {
                if (Application.isPlaying) Destroy(child.gameObject);
                else DestroyImmediate(child.gameObject);
            }
        }
    }

    public void EnsureProceduralVisualMesh()
    {
        if (transform.Find("ProceduralAsphalt") != null) return;

        var root = new GameObject("ProceduralAsphalt").transform;
        root.SetParent(transform, false);

        Material asphaltMat = GetSharedAsphaltMaterial();
        Material lineMat = GetSharedLineMaterial();
        float halfGrid = gridSize * 0.5f;
        float w = roadHalfWidth * 2f;

        if (segmentType == SegmentType.StraightRoad)
        {
            Vector3 size = straightRoadAxis == RoadAxis.X_RightLeft ? new Vector3(gridSize, 0.08f, w) : new Vector3(w, 0.08f, gridSize);
            CreateVisualBlock(root, "AsphaltBody", Vector3.zero, size, asphaltMat);
            Vector3 lineSize = straightRoadAxis == RoadAxis.X_RightLeft ? new Vector3(gridSize * 0.96f, 0.02f, 0.16f) : new Vector3(0.16f, 0.02f, gridSize * 0.96f);
            CreateVisualBlock(root, "CenterLine", new Vector3(0f, 0.045f, 0f), lineSize, lineMat);
        }
        else if (segmentType == SegmentType.FourWayIntersection)
        {
            CreateVisualBlock(root, "AsphaltX", Vector3.zero, new Vector3(gridSize, 0.08f, w), asphaltMat);
            CreateVisualBlock(root, "AsphaltZ", Vector3.zero, new Vector3(w, 0.081f, gridSize), asphaltMat);
        }
        else if (segmentType == SegmentType.LTurn)
        {
            float armLen = halfGrid + roadHalfWidth;
            float armOffset = (roadHalfWidth - halfGrid) * 0.5f;
            CreateVisualBlock(root, "AsphaltWestArm", new Vector3(armOffset, 0f, 0f), new Vector3(armLen, 0.08f, w), asphaltMat);
            CreateVisualBlock(root, "AsphaltSouthArm", new Vector3(0f, 0.001f, armOffset), new Vector3(w, 0.08f, armLen), asphaltMat);
        }
        else
        {
            CreateVisualBlock(root, "AsphaltTopBar", Vector3.zero, new Vector3(gridSize, 0.08f, w), asphaltMat);
            CreateVisualBlock(root, "AsphaltStem", new Vector3(0f, 0.001f, -halfGrid * 0.5f), new Vector3(w, 0.08f, halfGrid), asphaltMat);
        }
    }

    private void CreateVisualBlock(Transform parent, string blockName, Vector3 localPos, Vector3 scale, Material mat)
    {
        var cube = GameObject.CreatePrimitive(PrimitiveType.Cube);
        cube.name = blockName;
        cube.transform.SetParent(parent, false);
        cube.transform.localPosition = localPos;
        cube.transform.localScale = scale;
        var col = cube.GetComponent<Collider>();
        if (col != null)
        {
            if (Application.isPlaying) Destroy(col);
            else DestroyImmediate(col);
        }
        var mr = cube.GetComponent<MeshRenderer>();
        if (mr != null && mat != null) mr.sharedMaterial = mat;
    }

    public void SetPlacementValidity(bool isValid)
    {
        canPlaceHere = isValid;
        if (!enablePlacementTint) { RestoreRoadVisuals(); return; }
        ApplyTint(isValid ? ColorValidConnection : ColorInvalidConnection, 0.45f);
    }

    public void RestoreRoadVisuals()
    {
        if (_propBlock == null) _propBlock = new MaterialPropertyBlock();
        for (int i = 0; i < _roadRenderers.Count; i++)
        {
            Renderer r = _roadRenderers[i];
            if (r == null) continue;
            r.GetPropertyBlock(_propBlock);
            if (i < _originalColors.Count)
            {
                _propBlock.SetColor("_BaseColor", _originalColors[i]);
                _propBlock.SetColor("_Color", _originalColors[i]);
            }
            if (i < _originalEmissions.Count)
            {
                _propBlock.SetColor("_EmissionColor", _originalEmissions[i]);
            }
            r.SetPropertyBlock(_propBlock);
        }
    }

    public void CacheRoadRenderers()
    {
        _roadRenderers.Clear();
        _originalColors.Clear();
        _originalEmissions.Clear();
        foreach (Renderer r in GetComponentsInChildren<Renderer>(true))
        {
            if (r == null || r.sharedMaterial == null) continue;
            if (r.gameObject.name == "RoadArrowIndicator") continue;
            _roadRenderers.Add(r);
            Material m = r.sharedMaterial;
            _originalColors.Add(m.HasProperty("_BaseColor") ? m.GetColor("_BaseColor") : (m.HasProperty("_Color") ? m.color : Color.white));
            _originalEmissions.Add(m.HasProperty("_EmissionColor") ? m.GetColor("_EmissionColor") : Color.black);
        }
    }

    private void ApplyTint(Color tint, float strength)
    {
        if (_propBlock == null) _propBlock = new MaterialPropertyBlock();
        for (int i = 0; i < _roadRenderers.Count; i++)
        {
            Renderer r = _roadRenderers[i];
            if (r == null) continue;
            Color baseCol = i < _originalColors.Count ? _originalColors[i] : Color.white;
            Color blended = Color.Lerp(baseCol, tint, strength);
            r.GetPropertyBlock(_propBlock);
            _propBlock.SetColor("_BaseColor", blended);
            _propBlock.SetColor("_Color", blended);
            _propBlock.SetColor("_EmissionColor", Color.black);
            r.SetPropertyBlock(_propBlock);
        }
    }

    private static Mesh GetFlatArrowMesh()
    {
        if (_flatArrowMesh != null) return _flatArrowMesh;
        _flatArrowMesh = new Mesh { name = "FlatGroundArrowMesh" };
        _flatArrowMesh.vertices = new[]
        {
            new Vector3(-0.16f, 0f, -0.55f),
            new Vector3( 0.16f, 0f, -0.55f),
            new Vector3( 0.16f, 0f,  0.05f),
            new Vector3(-0.16f, 0f,  0.05f),
            new Vector3(-0.42f, 0f,  0.05f),
            new Vector3( 0.00f, 0f,  0.65f),
            new Vector3( 0.42f, 0f,  0.05f)
        };
        _flatArrowMesh.triangles = new[] { 0, 3, 2, 0, 2, 1, 4, 5, 6 };
        _flatArrowMesh.RecalculateNormals();
        return _flatArrowMesh;
    }

    private static Material GetArrowMaterial()
    {
        if (_sharedArrowMat != null) return _sharedArrowMat;
        Shader shader = Shader.Find("Universal Render Pipeline/Unlit") ?? Shader.Find("Sprites/Default") ?? Shader.Find("Unlit/Color");
        _sharedArrowMat = new Material(shader);
        return _sharedArrowMat;
    }

    private static Material GetSharedAsphaltMaterial()
    {
        if (_sharedAsphaltMat != null) return _sharedAsphaltMat;
        Shader shader = Shader.Find("Universal Render Pipeline/Lit") ?? Shader.Find("Standard");
        _sharedAsphaltMat = new Material(shader);
        if (_sharedAsphaltMat.HasProperty("_BaseColor")) _sharedAsphaltMat.SetColor("_BaseColor", new Color(0.16f, 0.18f, 0.22f, 1f));
        if (_sharedAsphaltMat.HasProperty("_Color")) _sharedAsphaltMat.color = new Color(0.16f, 0.18f, 0.22f, 1f);
        return _sharedAsphaltMat;
    }

    private static Material GetSharedLineMaterial()
    {
        if (_sharedLineMat != null) return _sharedLineMat;
        Shader shader = Shader.Find("Universal Render Pipeline/Unlit") ?? Shader.Find("Sprites/Default");
        _sharedLineMat = new Material(shader);
        Color c = new Color(0.96f, 0.78f, 0.22f, 1f);
        if (_sharedLineMat.HasProperty("_BaseColor")) _sharedLineMat.SetColor("_BaseColor", c);
        if (_sharedLineMat.HasProperty("_Color")) _sharedLineMat.color = c;
        return _sharedLineMat;
    }

    private void OnDrawGizmosSelected()
    {
        if (!showPortGizmos) return;
        Vector3 center = GetRoadCenterWorld();
        Gizmos.color = Color.yellow;
        Gizmos.DrawSphere(center, 0.18f);

        for (int i = 0; i < _ports.Count; i++)
        {
            RoadPort p = _ports[i];
            Gizmos.color = p.isViable ? ColorValidConnection : ColorInvalidConnection;
            Gizmos.DrawLine(center, p.worldPosition);
            Gizmos.DrawSphere(p.worldPosition, 0.16f);
        }
    }
}
