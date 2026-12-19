using System;
using System.Collections.Generic;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace RoadDrainageCatalogue
{
    /// <summary>
    /// Handles category selection, equipment card rendering, and coordinating card selection.
    /// </summary>
    public class CatalogueManager : MonoBehaviour
    {
        [Serializable]
        public class CategoryButtonBinding
        {
            public EquipmentCategory category;
            public Button button;
            public Image buttonBackground;
            public TMP_Text buttonLabel;
        }

        [Header("Core References")]
        [SerializeField] private EquipmentDatabase database;
        [SerializeField] private EquipmentDetails equipmentDetails;
        [SerializeField] private NavigationManager navigationManager;
        [SerializeField] private SearchManager searchManager;

        [Header("Grid & Scroll View")]
        [SerializeField] private EquipmentCard cardPrefab;
        [SerializeField] private Transform gridContainer;
        [SerializeField] private ScrollRect equipmentScrollRect;
        [SerializeField] private GameObject emptyStatePanel;

        [Header("Header & Counters")]
        [SerializeField] private TMP_Text currentSectionTitleText;
        [SerializeField] private TMP_Text totalEntriesText;

        [Header("Category & Home Buttons")]
        [SerializeField] private Button allCategoriesButton;
        [SerializeField] private Image allCategoriesBackground;
        [SerializeField] private TMP_Text allCategoriesLabel;
        [SerializeField] private List<CategoryButtonBinding> categoryButtons = new List<CategoryButtonBinding>();

        [Header("Button Theme Colors (Blue / White / Gray)")]
        [SerializeField] private Color activeButtonColor = new Color(0.11f, 0.37f, 0.68f, 1f);
        [SerializeField] private Color inactiveButtonColor = new Color(0.93f, 0.95f, 0.98f, 1f);
        [SerializeField] private Color activeTextColor = Color.white;
        [SerializeField] private Color inactiveTextColor = new Color(0.18f, 0.24f, 0.32f, 1f);

        [Header("Search Behavior")]
        [Tooltip("When true, typing in the search bar filters only the active category. When false, searches all 41 entries.")]
        [SerializeField] private bool searchWithinSelectedCategory = false;

        private readonly List<EquipmentCard> spawnedCards = new List<EquipmentCard>();
        private EquipmentCategory? selectedCategory = null;
        private string currentSearchQuery = string.Empty;

        private void Awake()
        {
            RegisterCategoryButtons();
        }

        private void Start()
        {
            if (totalEntriesText != null && database != null)
            {
                totalEntriesText.text = $"Total Catalogue Entries: {database.TotalCount}";
            }

            ShowAllCategories();
        }

        private void RegisterCategoryButtons()
        {
            if (allCategoriesButton != null)
            {
                allCategoriesButton.onClick.RemoveAllListeners();
                allCategoriesButton.onClick.AddListener(() =>
                {
                    if (navigationManager != null)
                    {
                        navigationManager.ShowCatalogueView();
                    }
                    ShowAllCategories();
                });
            }

            for (int i = 0; i < categoryButtons.Count; i++)
            {
                CategoryButtonBinding binding = categoryButtons[i];
                if (binding.button == null)
                {
                    continue;
                }

                EquipmentCategory capturedCategory = binding.category;
                binding.button.onClick.RemoveAllListeners();
                binding.button.onClick.AddListener(() =>
                {
                    if (navigationManager != null)
                    {
                        navigationManager.ShowCatalogueView();
                    }
                    SelectCategory(capturedCategory);
                });
            }
        }

        /// <summary>
        /// Displays all 41 entries across every category (Home / All view).
        /// </summary>
        public void ShowAllCategories()
        {
            selectedCategory = null;
            currentSearchQuery = string.Empty;

            if (searchManager != null)
            {
                searchManager.ClearSearchWithoutNotify();
            }

            UpdateCategoryButtonHighlights();

            if (database == null)
            {
                return;
            }

            List<Equipment> allItems = database.GetAllEquipment();
            DisplayEquipmentList(allItems, $"All Equipment ({allItems.Count})");
        }

        /// <summary>
        /// Selects one of the six categories and displays only entries in that category.
        /// </summary>
        public void SelectCategory(EquipmentCategory category)
        {
            selectedCategory = category;
            currentSearchQuery = string.Empty;

            if (searchManager != null)
            {
                searchManager.ClearSearchWithoutNotify();
            }

            UpdateCategoryButtonHighlights();

            if (database == null)
            {
                return;
            }

            List<Equipment> filtered = database.GetEquipmentByCategory(category);
            string categoryLabel = EquipmentCategoryHelper.GetDisplayName(category);
            DisplayEquipmentList(filtered, $"{categoryLabel} ({filtered.Count})");
        }

        /// <summary>
        /// Applies a name search query and refreshes the displayed grid.
        /// </summary>
        public void ApplySearch(string query)
        {
            currentSearchQuery = query ?? string.Empty;

            if (database == null)
            {
                return;
            }

            if (string.IsNullOrWhiteSpace(currentSearchQuery))
            {
                if (selectedCategory.HasValue)
                {
                    List<Equipment> categoryItems = database.GetEquipmentByCategory(selectedCategory.Value);
                    string categoryLabel = EquipmentCategoryHelper.GetDisplayName(selectedCategory.Value);
                    DisplayEquipmentList(categoryItems, $"{categoryLabel} ({categoryItems.Count})");
                }
                else
                {
                    List<Equipment> allItems = database.GetAllEquipment();
                    DisplayEquipmentList(allItems, $"All Equipment ({allItems.Count})");
                }
                return;
            }

            EquipmentCategory? scope = searchWithinSelectedCategory ? selectedCategory : null;
            List<Equipment> searchResults = database.SearchByName(currentSearchQuery, scope);
            DisplayEquipmentList(searchResults, $"Search Results: \"{currentSearchQuery.Trim()}\" ({searchResults.Count})");
        }

        private void DisplayEquipmentList(List<Equipment> items, string sectionTitle)
        {
            ClearGrid();

            if (currentSectionTitleText != null)
            {
                currentSectionTitleText.text = sectionTitle;
            }

            if (cardPrefab != null && gridContainer != null)
            {
                for (int i = 0; i < items.Count; i++)
                {
                    EquipmentCard card = Instantiate(cardPrefab, gridContainer);
                    card.Setup(items[i], HandleEquipmentCardSelected);
                    spawnedCards.Add(card);
                }
            }

            if (emptyStatePanel != null)
            {
                emptyStatePanel.SetActive(items.Count == 0);
            }

            if (equipmentScrollRect != null)
            {
                Canvas.ForceUpdateCanvases();
                equipmentScrollRect.verticalNormalizedPosition = 1f;
            }
        }

        private void ClearGrid()
        {
            for (int i = 0; i < spawnedCards.Count; i++)
            {
                if (spawnedCards[i] != null)
                {
                    Destroy(spawnedCards[i].gameObject);
                }
            }
            spawnedCards.Clear();
        }

        private void HandleEquipmentCardSelected(Equipment equipment)
        {
            if (equipmentDetails != null)
            {
                equipmentDetails.ShowEquipmentDetails(equipment);
            }

            if (navigationManager != null)
            {
                navigationManager.ShowDetailsView();
            }
        }

        private void UpdateCategoryButtonHighlights()
        {
            bool isAllSelected = !selectedCategory.HasValue;
            ApplyButtonStyle(allCategoriesBackground, allCategoriesLabel, isAllSelected);

            for (int i = 0; i < categoryButtons.Count; i++)
            {
                CategoryButtonBinding binding = categoryButtons[i];
                bool isSelected = selectedCategory.HasValue && binding.category == selectedCategory.Value;
                ApplyButtonStyle(binding.buttonBackground, binding.buttonLabel, isSelected);
            }
        }

        private void ApplyButtonStyle(Image background, TMP_Text label, bool isSelected)
        {
            if (background != null)
            {
                background.color = isSelected ? activeButtonColor : inactiveButtonColor;
            }

            if (label != null)
            {
                label.color = isSelected ? activeTextColor : inactiveTextColor;
            }
        }
    }
}
