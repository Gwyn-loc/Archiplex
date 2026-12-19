using System;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace RoadDrainageCatalogue
{
    /// <summary>
    /// Controls an individual equipment card inside the scrollable equipment grid.
    /// </summary>
    public class EquipmentCard : MonoBehaviour
    {
        [Header("UI References")]
        [SerializeField] private Image equipmentImage;
        [SerializeField] private TMP_Text nameText;
        [SerializeField] private TMP_Text categoryText;
        [SerializeField] private Button cardButton;

        [Header("Fallback Visuals")]
        [SerializeField] private Sprite fallbackSprite;

        private Equipment boundEquipment;
        private Action<Equipment> onClickedCallback;

        private void Awake()
        {
            if (cardButton == null)
            {
                cardButton = GetComponent<Button>();
            }
        }

        /// <summary>
        /// Binds an Equipment entry and click callback to this card.
        /// </summary>
        public void Setup(Equipment equipment, Action<Equipment> onClicked)
        {
            boundEquipment = equipment;
            onClickedCallback = onClicked;

            if (nameText != null)
            {
                nameText.text = equipment.equipmentName;
            }

            if (categoryText != null)
            {
                categoryText.text = EquipmentCategoryHelper.GetDisplayName(equipment.category);
            }

            if (equipmentImage != null)
            {
                equipmentImage.sprite = equipment.GetSprite(fallbackSprite);
                equipmentImage.preserveAspect = true;
                equipmentImage.enabled = equipmentImage.sprite != null;
            }

            if (cardButton != null)
            {
                cardButton.onClick.RemoveListener(HandleCardClicked);
                cardButton.onClick.AddListener(HandleCardClicked);
            }
        }

        private void HandleCardClicked()
        {
            if (boundEquipment != null)
            {
                onClickedCallback?.Invoke(boundEquipment);
            }
        }

        private void OnDestroy()
        {
            if (cardButton != null)
            {
                cardButton.onClick.RemoveListener(HandleCardClicked);
            }
        }
    }
}
