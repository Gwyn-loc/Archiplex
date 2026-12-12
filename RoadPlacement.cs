using UnityEngine;
#if ENABLE_INPUT_SYSTEM
using UnityEngine.InputSystem;
#endif

/// <summary>
/// Grid-snapped road placement, separated R rotation (selected road vs preview),
/// M hold-and-drag movement, X/Delete removal with vehicle cleanup,
/// and Straight / 4-Way / T-Junction / L-Turn selection.
/// </summary>
public class RoadPlacement : MonoBehaviour
{
    [Header("Road Prefabs (Optional — Procedural Fallback Used If Unassigned)")]
    public GameObject straightRoadPrefab;
    public GameObject fourWayIntersectionPrefab;
    public GameObject tJunctionPrefab;
    public GameObject lTurnPrefab;

    [Header("Placement Settings")]
    public float gridSize = 12f;
    public float roadHeight = 0.05f;
    public float roadHalfWidth = 3.7f;
    public float rightLaneOffset = 1.85f;
    public bool generateProceduralMeshesWhenPrefabsMissing = true;

    [Header("Layers & Preview")]
    public LayerMask groundLayer = ~0;
    public LayerMask roadLayer = ~0;
    public Material previewMaterial;
    public Color validColor = new Color(0.220f, 0.741f, 0.973f, 1f);   // #38bdf8
    public Color invalidColor = new Color(0.937f, 0.267f, 0.267f, 1f); // #ef4444

    private RoadAutoConnect.SegmentType _activeBuildType = RoadAutoConnect.SegmentType.StraightRoad;
    private GameObject _roadPreview;
    private Material _previewMaterialInstance;
    private float _currentRotation = 0f;
    private bool _isRemovalMode = false;
    private bool _isMoveMode = false;
    private bool _isDraggingRoad = false;
    private RoadAutoConnect _selectedSegment;
    private Vector3 _dragOriginalPos;
    private float _dragOriginalRot;
    private bool _hasValidHover;
    private Vector3 _hoverSnappedPos;
    private Vector2Int _hoverGridCell;
    private bool _canPlaceAtHover;
    private Camera _mainCamera;

    public RoadAutoConnect SelectedSegment => _selectedSegment;
    public float CurrentBuildRotation => _currentRotation;
    public RoadAutoConnect.SegmentType ActiveBuildType => _activeBuildType;
    public bool IsMoveModeActive => _isMoveMode;
    public bool IsRemovalModeActive => _isRemovalMode;

    private void Start()
    {
        _mainCamera = Camera.main;
        if (gridSize <= 0.1f) gridSize = 12f;
        CreatePreviewMaterial();
        SelectRoadType(RoadAutoConnect.SegmentType.StraightRoad);
    }

    private void OnDestroy()
    {
        DestroyPreview();
        if (_previewMaterialInstance != null)
        {
            if (Application.isPlaying) Destroy(_previewMaterialInstance);
            else DestroyImmediate(_previewMaterialInstance);
            _previewMaterialInstance = null;
        }
    }

    private void Update()
    {
        if (!Application.isPlaying) return;
        if (_mainCamera == null) _mainCamera = Camera.main;

        HandleKeyboardInput();
        if (_mainCamera == null) return;

        UpdateHoverRay();

        if (_isMoveMode)
        {
            HandleMoveDragMode();
            return;
        }

        if (_isRemovalMode)
        {
            if (GetMouseLeftDown() && !IsPointerOverUI())
            {
                RoadAutoConnect hitSeg = RaycastSegmentAtCursor();
                if (hitSeg != null) DeleteRoadSegment(hitSeg);
            }
            return;
        }

        UpdateRoadPreview();

        if (GetMouseLeftDown() && !IsPointerOverUI())
        {
            RoadAutoConnect clicked = RaycastSegmentAtCursor();
            if (clicked != null && !_canPlaceAtHover)
            {
                SelectSegment(clicked);
            }
            else if (_canPlaceAtHover)
            {
                PlaceRoadAtGrid(_activeBuildType, _hoverGridCell, _currentRotation, _hoverSnappedPos.y);
            }
        }
    }

    private void HandleKeyboardInput()
    {
        if (WasKeyPressed(KeyCode.Alpha1)) SelectRoadType(RoadAutoConnect.SegmentType.StraightRoad);
        else if (WasKeyPressed(KeyCode.Alpha2)) SelectRoadType(RoadAutoConnect.SegmentType.FourWayIntersection);
        else if (WasKeyPressed(KeyCode.Alpha3)) SelectRoadType(RoadAutoConnect.SegmentType.TJunction);
        else if (WasKeyPressed(KeyCode.Alpha4)) SelectRoadType(RoadAutoConnect.SegmentType.LTurn);

        if (WasKeyPressed(KeyCode.Escape)) SelectSegment(null);
        if (WasKeyPressed(KeyCode.R)) RotateClockwise90();
        if (WasKeyPressed(KeyCode.M)) ToggleMoveMode();

        if (WasKeyPressed(KeyCode.Delete))
        {
            if (_selectedSegment != null) DeleteRoadSegment(_selectedSegment);
            else
            {
                RoadAutoConnect hovered = RaycastSegmentAtCursor();
                if (hovered != null) DeleteRoadSegment(hovered);
            }
        }
        else if (WasKeyPressed(KeyCode.X))
        {
            if (_selectedSegment != null)
            {
                DeleteRoadSegment(_selectedSegment);
            }
            else
            {
                _isRemovalMode = !_isRemovalMode;
                if (_isRemovalMode)
                {
                    _isMoveMode = false;
                    DestroyPreview();
                }
                else
                {
                    CreateRoadPreview();
                }
            }
        }
    }

    public void SelectRoadType(RoadAutoConnect.SegmentType type)
    {
        _activeBuildType = type;
        _isRemovalMode = false;
        _isMoveMode = false;
        _currentRotation = 0f;
        SelectSegment(null);
        CreateRoadPreview();
    }

    public void SelectSegment(RoadAutoConnect segment)
    {
        if (_selectedSegment != null && _selectedSegment != segment)
        {
            _selectedSegment.RestoreRoadVisuals();
        }
        _selectedSegment = segment;
    }

    public void RotateClockwise90()
    {
        if (_selectedSegment != null && !_isDraggingRoad)
        {
            _selectedSegment.RotateSegmentClockwise90();
            AIVehicleAgent.CleanupVehiclesOutsideValidCorridors();
            return;
        }

        _currentRotation = RoadAutoConnect.NormalizeAngle90(_currentRotation + 90f);
        if (_roadPreview != null)
        {
            _roadPreview.transform.rotation = Quaternion.Euler(0f, _currentRotation, 0f);
        }
    }

    public void ToggleMoveMode()
    {
        _isMoveMode = !_isMoveMode;
        _isRemovalMode = false;

        if (_isMoveMode)
        {
            DestroyPreview();
            if (_selectedSegment == null) _selectedSegment = RaycastSegmentAtCursor();
        }
        else
        {
            if (_isDraggingRoad && _selectedSegment != null) CancelDragMove();
            CreateRoadPreview();
        }
    }

    private void HandleMoveDragMode()
    {
        if (GetMouseLeftDown() && !IsPointerOverUI())
        {
            RoadAutoConnect hit = RaycastSegmentAtCursor();
            if (hit != null)
            {
                SelectSegment(hit);
                BeginDragMove(hit);
            }
        }

        if (_isDraggingRoad && _selectedSegment != null)
        {
            if (_hasValidHover)
            {
                Vector3 targetPos = new Vector3(_hoverSnappedPos.x, _dragOriginalPos.y, _hoverSnappedPos.z);
                bool valid = !RoadAutoConnect.IsGridCellOccupied(_hoverGridCell, _selectedSegment);
                _selectedSegment.transform.position = targetPos;
                _selectedSegment.SetPlacementValidity(valid);
            }

            if (WasKeyPressed(KeyCode.R)) _selectedSegment.RotateSegmentClockwise90();
            if (GetMouseLeftUp()) FinishDragMove();
        }
    }

    private void BeginDragMove(RoadAutoConnect segment)
    {
        _isDraggingRoad = true;
        _dragOriginalPos = segment.transform.position;
        _dragOriginalRot = segment.GetSnappedYaw();
        segment.UnregisterFromOccupancy();
    }

    private void FinishDragMove()
    {
        if (_selectedSegment == null) { _isDraggingRoad = false; return; }
        Vector2Int targetCell = RoadAutoConnect.WorldToGridCell(_selectedSegment.GetRoadCenterWorld(), gridSize);
        if (RoadAutoConnect.IsGridCellOccupied(targetCell, _selectedSegment))
        {
            _selectedSegment.transform.position = _dragOriginalPos;
            _selectedSegment.SetSegmentRotation(_dragOriginalRot);
        }

        _selectedSegment.RestoreRoadVisuals();
        _selectedSegment.RegisterSegment();
        _isDraggingRoad = false;

        RoadAutoConnect.RecalculateAllConnectionsAndColliders();
        AIVehicleAgent.CleanupVehiclesOutsideValidCorridors();
    }

    private void CancelDragMove()
    {
        if (_selectedSegment != null)
        {
            _selectedSegment.transform.position = _dragOriginalPos;
            _selectedSegment.SetSegmentRotation(_dragOriginalRot);
            _selectedSegment.RestoreRoadVisuals();
            _selectedSegment.RegisterSegment();
        }
        _isDraggingRoad = false;
    }

    public RoadAutoConnect PlaceRoadAtGrid(RoadAutoConnect.SegmentType type, Vector2Int cell, float rotationDegrees, float yHeight = 0.05f)
    {
        if (RoadAutoConnect.IsGridCellOccupied(cell, null)) return null;

        float snappedRot = RoadAutoConnect.NormalizeAngle90(rotationDegrees);
        Vector3 worldPos = RoadAutoConnect.GridCellToWorld(cell, gridSize, yHeight);

        GameObject prefab = GetPrefabForType(type);
        GameObject newObj = prefab != null
            ? Instantiate(prefab, worldPos, Quaternion.Euler(0f, snappedRot, 0f))
            : new GameObject($"Road_{type}_{cell.x}_{cell.y}");

        newObj.transform.position = worldPos;
        newObj.transform.rotation = Quaternion.Euler(0f, snappedRot, 0f);

        RoadAutoConnect seg = newObj.GetComponent<RoadAutoConnect>() ?? newObj.AddComponent<RoadAutoConnect>();
        seg.MarkAsPreview(false);
        seg.gridSize = gridSize;
        seg.roadHeight = yHeight;
        seg.roadHalfWidth = roadHalfWidth;
        seg.rightLaneOffset = rightLaneOffset;
        seg.segmentType = type;
        seg.SetSegmentRotation(snappedRot);

        if (prefab == null && generateProceduralMeshesWhenPrefabsMissing)
        {
            seg.EnsureProceduralVisualMesh();
        }

        int roadLayerIdx = LayerMask.NameToLayer("Road");
        if (roadLayerIdx >= 0) SetLayerRecursively(newObj, roadLayerIdx);

        seg.CacheRoadRenderers();
        seg.RegisterSegment();
        RoadAutoConnect.RecalculateAllConnectionsAndColliders();
        SelectSegment(null);
        return seg;
    }

    public void DeleteRoadSegment(RoadAutoConnect segment)
    {
        if (segment == null) return;
        if (_selectedSegment == segment) _selectedSegment = null;

        AIVehicleAgent.RemoveVehiclesBelongingToRoad(segment);
        segment.UnregisterSegment();

        if (Application.isPlaying) Destroy(segment.gameObject);
        else DestroyImmediate(segment.gameObject);

        RoadAutoConnect.RecalculateAllConnectionsAndColliders();
        AIVehicleAgent.CleanupVehiclesOutsideValidCorridors();
    }

    private void UpdateHoverRay()
    {
        Ray ray = _mainCamera.ScreenPointToRay(GetMousePosition());
        if (Physics.Raycast(ray, out RaycastHit hit, 1000f, groundLayer.value, QueryTriggerInteraction.Ignore))
        {
            _hasValidHover = true;
            _hoverGridCell = RoadAutoConnect.WorldToGridCell(hit.point, gridSize);
            _hoverSnappedPos = RoadAutoConnect.GridCellToWorld(_hoverGridCell, gridSize, hit.point.y + roadHeight);
            _canPlaceAtHover = !RoadAutoConnect.IsGridCellOccupied(_hoverGridCell, null);
            return;
        }

        Plane groundPlane = new Plane(Vector3.up, Vector3.zero);
        if (groundPlane.Raycast(ray, out float enter))
        {
            Vector3 pt = ray.GetPoint(enter);
            _hasValidHover = true;
            _hoverGridCell = RoadAutoConnect.WorldToGridCell(pt, gridSize);
            _hoverSnappedPos = RoadAutoConnect.GridCellToWorld(_hoverGridCell, gridSize, roadHeight);
            _canPlaceAtHover = !RoadAutoConnect.IsGridCellOccupied(_hoverGridCell, null);
        }
        else
        {
            _hasValidHover = false;
            _canPlaceAtHover = false;
        }
    }

    private RoadAutoConnect RaycastSegmentAtCursor()
    {
        if (_mainCamera == null) return null;
        Ray ray = _mainCamera.ScreenPointToRay(GetMousePosition());
        if (Physics.Raycast(ray, out RaycastHit hit, 1000f, roadLayer.value, QueryTriggerInteraction.Ignore))
        {
            return hit.collider.GetComponentInParent<RoadAutoConnect>();
        }
        return null;
    }

    private void CreatePreviewMaterial()
    {
        if (_previewMaterialInstance != null) return;
        if (previewMaterial != null) _previewMaterialInstance = new Material(previewMaterial);
        else
        {
            Shader shader = Shader.Find("Universal Render Pipeline/Unlit") ?? Shader.Find("Sprites/Default") ?? Shader.Find("Standard");
            _previewMaterialInstance = new Material(shader);
        }
    }

    private void CreateRoadPreview()
    {
        DestroyPreview();
        if (!Application.isPlaying || _isRemovalMode || _isMoveMode) return;

        GameObject prefab = GetPrefabForType(_activeBuildType);
        if (prefab != null)
        {
            _roadPreview = Instantiate(prefab);
        }
        else if (generateProceduralMeshesWhenPrefabsMissing)
        {
            _roadPreview = new GameObject($"RoadPreview_{_activeBuildType}");
            var seg = _roadPreview.AddComponent<RoadAutoConnect>();
            seg.MarkAsPreview(true);
            seg.segmentType = _activeBuildType;
            seg.gridSize = gridSize;
            seg.roadHalfWidth = roadHalfWidth;
            seg.EnsureProceduralVisualMesh();
        }
        else return;

        _roadPreview.name = "RoadPreview";
        var previewSeg = _roadPreview.GetComponent<RoadAutoConnect>();
        if (previewSeg != null)
        {
            previewSeg.MarkAsPreview(true);
            previewSeg.enabled = false;
        }

        int ignoreLayer = LayerMask.NameToLayer("Ignore Raycast");
        if (ignoreLayer >= 0) SetLayerRecursively(_roadPreview, ignoreLayer);

        foreach (Collider col in _roadPreview.GetComponentsInChildren<Collider>(true)) col.enabled = false;
        CreatePreviewMaterial();
        foreach (Renderer r in _roadPreview.GetComponentsInChildren<Renderer>(true))
        {
            if (r != null) r.sharedMaterial = _previewMaterialInstance;
        }
    }

    private void DestroyPreview()
    {
        if (_roadPreview != null)
        {
            if (Application.isPlaying) Destroy(_roadPreview);
            else DestroyImmediate(_roadPreview);
            _roadPreview = null;
        }
    }

    private void UpdateRoadPreview()
    {
        if (_roadPreview == null) CreateRoadPreview();
        if (_roadPreview == null) return;

        if (_hasValidHover)
        {
            _roadPreview.SetActive(true);
            _roadPreview.transform.position = _hoverSnappedPos;
            _roadPreview.transform.rotation = Quaternion.Euler(0f, _currentRotation, 0f);
            Color c = _canPlaceAtHover ? validColor : invalidColor;
            c.a = 0.55f;
            if (_previewMaterialInstance != null)
            {
                if (_previewMaterialInstance.HasProperty("_BaseColor")) _previewMaterialInstance.SetColor("_BaseColor", c);
                if (_previewMaterialInstance.HasProperty("_Color")) _previewMaterialInstance.SetColor("_Color", c);
            }
        }
        else
        {
            _roadPreview.SetActive(false);
        }
    }

    private GameObject GetPrefabForType(RoadAutoConnect.SegmentType type)
    {
        switch (type)
        {
            case RoadAutoConnect.SegmentType.FourWayIntersection: return fourWayIntersectionPrefab;
            case RoadAutoConnect.SegmentType.TJunction: return tJunctionPrefab;
            case RoadAutoConnect.SegmentType.LTurn: return lTurnPrefab;
            default: return straightRoadPrefab;
        }
    }

    private static void SetLayerRecursively(GameObject obj, int layer)
    {
        if (obj == null || layer < 0) return;
        obj.layer = layer;
        foreach (Transform child in obj.transform) SetLayerRecursively(child.gameObject, layer);
    }

    private static bool WasKeyPressed(KeyCode key)
    {
#if ENABLE_INPUT_SYSTEM
        if (Keyboard.current != null)
        {
            switch (key)
            {
                case KeyCode.Alpha1: return Keyboard.current.digit1Key.wasPressedThisFrame;
                case KeyCode.Alpha2: return Keyboard.current.digit2Key.wasPressedThisFrame;
                case KeyCode.Alpha3: return Keyboard.current.digit3Key.wasPressedThisFrame;
                case KeyCode.Alpha4: return Keyboard.current.digit4Key.wasPressedThisFrame;
                case KeyCode.R: return Keyboard.current.rKey.wasPressedThisFrame;
                case KeyCode.M: return Keyboard.current.mKey.wasPressedThisFrame;
                case KeyCode.X: return Keyboard.current.xKey.wasPressedThisFrame;
                case KeyCode.Delete: return Keyboard.current.deleteKey.wasPressedThisFrame;
                case KeyCode.Escape: return Keyboard.current.escapeKey.wasPressedThisFrame;
            }
        }
        return false;
#else
        return Input.GetKeyDown(key);
#endif
    }

    private static bool GetMouseLeftDown()
    {
#if ENABLE_INPUT_SYSTEM
        return Mouse.current != null && Mouse.current.leftButton.wasPressedThisFrame;
#else
        return Input.GetMouseButtonDown(0);
#endif
    }

    private static bool GetMouseLeftUp()
    {
#if ENABLE_INPUT_SYSTEM
        return Mouse.current != null && Mouse.current.leftButton.wasReleasedThisFrame;
#else
        return Input.GetMouseButtonUp(0);
#endif
    }

    private static Vector2 GetMousePosition()
    {
#if ENABLE_INPUT_SYSTEM
        return Mouse.current != null ? Mouse.current.position.ReadValue() : Vector2.zero;
#else
        Vector3 mp = Input.mousePosition;
        return new Vector2(mp.x, mp.y);
#endif
    }

    private static bool IsPointerOverUI()
    {
        return UnityEngine.EventSystems.EventSystem.current != null &&
               UnityEngine.EventSystems.EventSystem.current.IsPointerOverGameObject();
    }
}
