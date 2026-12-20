using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace RoadDrainageCatalogue
{
    /// <summary>
    /// Displays full details (large image, name, category, and description) for the selected equipment item.
    /// </summary>
    public class EquipmentDetails : MonoBehaviour
    {
        [Header("UI References")]
        [SerializeField] private Image detailImage;
        [SerializeField] private TMP_Text equipmentNameText;
        [SerializeField] private TMP_Text categoryBadgeText;
        [SerializeField] private TMP_Text descriptionText;
        [SerializeField] private Button backButton;

        [Header("Navigation")]
        [SerializeField] private NavigationManager navigationManager;

        [Header("Fallback Visuals")]
        [SerializeField] private Sprite fallbackSprite;

        private void Awake()
        {
            if (backButton != null)
            {
                backButton.onClick.AddListener(HandleBackClicked);
            }
        }

        /// <summary>
        /// Populates the details panel with the selected equipment's information.
        /// </summary>
        public void ShowEquipmentDetails(Equipment equipment)
        {
            if (equipment == null)
            {
                return;
            }

            if (equipmentNameText != null)
            {
                equipmentNameText.text = equipment.equipmentName;
            }

            if (categoryBadgeText != null)
            {
                categoryBadgeText.text = EquipmentCategoryHelper.GetDisplayName(equipment.category);
            }

            if (descriptionText != null)
            {
                descriptionText.text = equipment.description;
            }

            if (detailImage != null)
            {
                detailImage.sprite = equipment.GetSprite(fallbackSprite);
                detailImage.preserveAspect = true;
                detailImage.enabled = detailImage.sprite != null;
            }
        }

        private void HandleBackClicked()
        {
            if (navigationManager != null)
            {
                navigationManager.NavigateBack();
            }
        }

        private void OnDestroy()
        {
            if (backButton != null)
            {
                backButton.onClick.RemoveListener(HandleBackClicked);
            }
        }
    }
}
