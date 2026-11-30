
using UnityEngine;
using UnityEngine.InputSystem;

public class RoadPlacement : MonoBehaviour
{
    [Header("Road Prefabs")]
    public GameObject straightRoadPrefab;
    public GameObject fourWayIntersectionPrefab;
    public GameObject tJunctionPrefab;

    [Header("Placement Settings")]
    public float gridSize = 2f;
    public float roadHeight = 0.05f;

    [Header("Layers")]
    public LayerMask groundLayer;
    public LayerMask roadLayer;

    [Header("Preview Settings")]
    public Material previewMaterial;
    public Color validColor = Color.green;
    public Color invalidColor = Color.red;

    [Header("Collision Settings")]
    [Tooltip("Shrinks the horizontal collision checks slightly to allow edge-to-edge placement.")]
    public float collisionPadding = 0.15f;

    private GameObject selectedRoadPrefab;
    private GameObject roadPreview;

    private Renderer[] previewRenderers;
    private BoxCollider[] previewColliders;

    private Material previewMaterialInstance;

    private float currentRotation = 0f;
    private bool isRemovalMode = false;
    private bool canPlaceRoad = false;

    private Camera mainCamera;

    private void Start()
    {
        mainCamera = Camera.main;

        if (mainCamera == null)
        {
            Debug.LogError("No Main Camera found. Tag your camera as MainCamera.");
            enabled = false;
            return;
        }

        if (gridSize <= 0f)
        {
            gridSize = 2f;
        }

        if (straightRoadPrefab == null)
        {
            Debug.LogError("Assign the Straight Road Prefab in the Inspector.");
            enabled = false;
            return;
        }

        if (previewMaterial == null)
        {
            Debug.LogError("Assign a Preview Material in the Inspector.");
            enabled = false;
            return;
        }

        previewMaterialInstance = new Material(previewMaterial);

        SelectRoadPrefab(straightRoadPrefab);
    }

    private void Update()
    {
        if (Keyboard.current == null || Mouse.current == null)
        {
            return;
        }

        HandleKeyboardInput();

        if (isRemovalMode)
        {
            if (Mouse.current.leftButton.wasPressedThisFrame)
            {
                RemoveRoad();
            }

            return;
        }

        UpdateRoadPreview();

        if (Mouse.current.leftButton.wasPressedThisFrame && canPlaceRoad)
        {
            PlaceRoad();
        }
    }

    // -----------------------------------------
    // KEYBOARD CONTROLS
    // -----------------------------------------

    private void HandleKeyboardInput()
    {
        if (Keyboard.current.xKey.wasPressedThisFrame)
        {
            isRemovalMode = !isRemovalMode;

            if (isRemovalMode)
            {
                DestroyPreview();
                Debug.Log("Removal Mode Enabled");
            }
            else
            {
                Debug.Log("Construction Mode Enabled");
                CreateRoadPreview();
            }
        }

        if (isRemovalMode)
        {
            return;
        }

        if (Keyboard.current.digit1Key.wasPressedThisFrame)
        {
            SelectRoadPrefab(straightRoadPrefab);
        }

        if (Keyboard.current.digit2Key.wasPressedThisFrame)
        {
            if (fourWayIntersectionPrefab != null)
            {
                SelectRoadPrefab(fourWayIntersectionPrefab);
            }
        }

        if (Keyboard.current.digit3Key.wasPressedThisFrame)
        {
            if (tJunctionPrefab != null)
            {
                SelectRoadPrefab(tJunctionPrefab);
            }
        }

        if (Keyboard.current.rKey.wasPressedThisFrame)
        {
            currentRotation += 90f;

            if (currentRotation >= 360f)
            {
                currentRotation = 0f;
            }

            Debug.Log("Rotation: " + currentRotation);
        }
    }

    // -----------------------------------------
    // SELECTING ROAD TYPES
    // -----------------------------------------

    private void SelectRoadPrefab(GameObject prefab)
    {
        if (prefab == null)
        {
            Debug.LogWarning("The selected road prefab is missing.");
            return;
        }

        selectedRoadPrefab = prefab;
        currentRotation = 0f;

        CreateRoadPreview();

        Debug.Log("Selected: " + prefab.name);
    }

    // -----------------------------------------
    // PREVIEW CREATION
    // -----------------------------------------

    private void CreateRoadPreview()
    {
        DestroyPreview();

        if (selectedRoadPrefab == null || isRemovalMode)
        {
            return;
        }

        roadPreview = Instantiate(selectedRoadPrefab);

        roadPreview.name = "RoadPreview";

        SetLayerRecursively(roadPreview, LayerMask.NameToLayer("Ignore Raycast"));

        previewRenderers = roadPreview.GetComponentsInChildren<Renderer>();

        previewColliders = roadPreview.GetComponentsInChildren<BoxCollider>();

        foreach (BoxCollider box in previewColliders)
        {
            box.enabled = false;
        }

        foreach (Renderer rend in previewRenderers)
        {
            rend.material = previewMaterialInstance;
        }

        roadPreview.SetActive(true);
    }

    private void DestroyPreview()
    {
        if (roadPreview != null)
        {
            Destroy(roadPreview);
        }

        roadPreview = null;
        previewRenderers = null;
        previewColliders = null;
    }

    // -----------------------------------------
    // UPDATING THE PREVIEW
    // -----------------------------------------

    private void UpdateRoadPreview()
    {
        if (roadPreview == null)
        {
            CreateRoadPreview();

            if (roadPreview == null)
            {
                return;
            }
        }

        Vector2 mousePosition = Mouse.current.position.ReadValue();

        Ray ray = mainCamera.ScreenPointToRay(mousePosition);

        if (Physics.Raycast(ray, out RaycastHit hit, 1000f, groundLayer))
        {
            float snappedX = Mathf.Round(hit.point.x / gridSize) * gridSize;
            float snappedZ = Mathf.Round(hit.point.z / gridSize) * gridSize;

            Vector3 position = new Vector3(
                snappedX,
                hit.point.y + roadHeight,
                snappedZ
            );

            roadPreview.transform.position = position;

            roadPreview.transform.rotation = Quaternion.Euler(
                0f,
                currentRotation,
                0f
            );

            canPlaceRoad = !IsRoadPositionOccupied();

            UpdatePreviewColor();

        }
        else
        {
            canPlaceRoad = false;
            UpdatePreviewColor();
        }
    }

    // -----------------------------------------
    // COLLISION DETECTION
    // -----------------------------------------

    private bool IsRoadPositionOccupied()
    {
        if (previewColliders == null || previewColliders.Length == 0)
        {
            return false;
        }

        foreach (BoxCollider box in previewColliders)
        {
            if (box == null)
            {
                continue;
            }

            Vector3 scale = box.transform.lossyScale;

            Vector3 halfExtents = new Vector3(
                box.size.x * Mathf.Abs(scale.x) * 0.5f,
                box.size.y * Mathf.Abs(scale.y) * 0.5f,
                box.size.z * Mathf.Abs(scale.z) * 0.5f
            );

            // Shrink only the horizontal dimensions.
            // This allows road edges to meet without being
            // treated as unwanted overlapping objects.

            halfExtents.x = Mathf.Max(
                0.01f,
                halfExtents.x - collisionPadding
            );

            halfExtents.z = Mathf.Max(
                0.01f,
                halfExtents.z - collisionPadding
            );

            Vector3 center = box.transform.TransformPoint(box.center);

            Collider[] overlaps = Physics.OverlapBox(
                center,
                halfExtents,
                box.transform.rotation,
                roadLayer,
                QueryTriggerInteraction.Ignore
            );

            foreach (Collider overlap in overlaps)
            {
                if (overlap != null &&
                    overlap.enabled &&
                    !overlap.isTrigger)
                {
                    return true;
                }
            }
        }

        return false;
    }

    // -----------------------------------------
    // PREVIEW COLOR
    // -----------------------------------------

    private void UpdatePreviewColor()
    {
        if (previewMaterialInstance == null)
        {
            return;
        }

        Color chosenColor = canPlaceRoad ? validColor : invalidColor;

        if (previewMaterialInstance.HasProperty("_BaseColor"))
        {
            previewMaterialInstance.SetColor("_BaseColor", chosenColor);
        }

        if (previewMaterialInstance.HasProperty("_Color"))
        {
            previewMaterialInstance.SetColor("_Color", chosenColor);
        }
    }

    // -----------------------------------------
    // PLACING ROADS
    // -----------------------------------------

    private void PlaceRoad()
    {
        if (!canPlaceRoad || selectedRoadPrefab == null || roadPreview == null)
        {
            return;
        }

        GameObject newRoad = Instantiate(
            selectedRoadPrefab,
            roadPreview.transform.position,
            roadPreview.transform.rotation
        );

        newRoad.name = selectedRoadPrefab.name;

        SetLayerRecursively(
            newRoad,
            LayerMask.NameToLayer("Road")
        );

        Debug.Log("Placed: " + newRoad.name);
    }

    // -----------------------------------------
    // REMOVING ROADS
    // -----------------------------------------

    private void RemoveRoad()
    {
        Vector2 mousePosition = Mouse.current.position.ReadValue();

        Ray ray = mainCamera.ScreenPointToRay(mousePosition);

        if (Physics.Raycast(ray, out RaycastHit hit, 1000f, roadLayer))
        {
            Transform target = hit.collider.transform;

            // Find the top-level Road object.
            while (target.parent != null &&
                   target.parent.gameObject.layer == LayerMask.NameToLayer("Road"))
            {
                target = target.parent;
            }

            Debug.Log("Removed: " + target.name);

            Destroy(target.gameObject);
        }
    }

    // -----------------------------------------
    // LAYER ASSIGNMENT
    // -----------------------------------------

    private void SetLayerRecursively(GameObject obj, int layer)
    {
        if (layer < 0)
        {
            Debug.LogError("The required layer does not exist.");
            return;
        }

        obj.layer = layer;

        foreach (Transform child in obj.transform)
        {
            SetLayerRecursively(child.gameObject, layer);
        }
    }

    // -----------------------------------------
    // OPTIONAL PUBLIC MODE CONTROLS
    // -----------------------------------------

    public void StartRoadPlacement()
    {
        isRemovalMode = false;
        CreateRoadPreview();
    }

    public void StopRoadPlacement()
    {
        DestroyPreview();
    }
}
