using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace RoadDrainageCatalogue
{
    /// <summary>
    /// Handles real-time equipment search by name and updates the displayed catalogue results.
    /// </summary>
    public class SearchManager : MonoBehaviour
    {
        [Header("UI References")]
        [SerializeField] private TMP_InputField searchInputField;
        [SerializeField] private Button clearSearchButton;

        [Header("Manager References")]
        [SerializeField] private CatalogueManager catalogueManager;
        [SerializeField] private NavigationManager navigationManager;

        private void Awake()
        {
            if (searchInputField != null)
            {
                searchInputField.onValueChanged.AddListener(HandleSearchInputChanged);
                searchInputField.onSubmit.AddListener(HandleSearchSubmitted);
            }

            if (clearSearchButton != null)
            {
                clearSearchButton.onClick.AddListener(ClearSearch);
                clearSearchButton.gameObject.SetActive(false);
            }
        }

        private void HandleSearchInputChanged(string query)
        {
            UpdateClearButtonVisibility(query);

            if (navigationManager != null && !string.IsNullOrEmpty(query))
            {
                navigationManager.ShowCatalogueView();
            }

            if (catalogueManager != null)
            {
                catalogueManager.ApplySearch(query);
            }
        }

        private void HandleSearchSubmitted(string query)
        {
            if (navigationManager != null)
            {
                navigationManager.ShowCatalogueView();
            }

            if (catalogueManager != null)
            {
                catalogueManager.ApplySearch(query);
            }
        }

        /// <summary>
        /// Clears the search input field and notifies CatalogueManager to restore the current view.
        /// </summary>
        public void ClearSearch()
        {
            if (searchInputField != null)
            {
                searchInputField.text = string.Empty;
            }
            UpdateClearButtonVisibility(string.Empty);
        }

        /// <summary>
        /// Clears the search input field silently without triggering an extra catalogue refresh.
        /// </summary>
        public void ClearSearchWithoutNotify()
        {
            if (searchInputField != null)
            {
                searchInputField.SetTextWithoutNotify(string.Empty);
            }
            UpdateClearButtonVisibility(string.Empty);
        }

        private void UpdateClearButtonVisibility(string query)
        {
            if (clearSearchButton != null)
            {
                clearSearchButton.gameObject.SetActive(!string.IsNullOrEmpty(query));
            }
        }

        private void OnDestroy()
        {
            if (searchInputField != null)
            {
                searchInputField.onValueChanged.RemoveListener(HandleSearchInputChanged);
                searchInputField.onSubmit.RemoveListener(HandleSearchSubmitted);
            }

            if (clearSearchButton != null)
            {
                clearSearchButton.onClick.RemoveListener(ClearSearch);
            }
        }
    }
}
