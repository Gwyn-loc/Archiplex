using UnityEngine;
using UnityEngine.UI;

namespace RoadDrainageCatalogue
{
    /// <summary>
    /// Handles screen navigation between the main catalogue grid and the equipment details panel.
    /// </summary>
    public class NavigationManager : MonoBehaviour
    {
        [Header("Screen Panels")]
        [SerializeField] private GameObject cataloguePanel;
        [SerializeField] private GameObject detailsPanel;

        [Header("Navigation Buttons")]
        [SerializeField] private Button homeButton;

        [Header("Manager References")]
        [SerializeField] private CatalogueManager catalogueManager;

        private void Awake()
        {
            if (homeButton != null)
            {
                homeButton.onClick.AddListener(NavigateHome);
            }
        }

        private void Start()
        {
            ShowCatalogueView();
        }

        /// <summary>
        /// Returns to the main catalogue screen and resets to all 41 entries.
        /// </summary>
        public void NavigateHome()
        {
            ShowCatalogueView();

            if (catalogueManager != null)
            {
                catalogueManager.ShowAllCategories();
            }
        }

        /// <summary>
        /// Navigates back from the details panel to the catalogue grid while preserving the current filter/search.
        /// </summary>
        public void NavigateBack()
        {
            ShowCatalogueView();
        }

        /// <summary>
        /// Activates the main equipment catalogue view and hides the details panel.
        /// </summary>
        public void ShowCatalogueView()
        {
            if (cataloguePanel != null)
            {
                cataloguePanel.SetActive(true);
            }

            if (detailsPanel != null)
            {
                detailsPanel.SetActive(false);
            }
        }

        /// <summary>
        /// Activates the equipment details panel and hides the main catalogue grid.
        /// </summary>
        public void ShowDetailsView()
        {
            if (cataloguePanel != null)
            {
                cataloguePanel.SetActive(false);
            }

            if (detailsPanel != null)
            {
                detailsPanel.SetActive(true);
            }
        }

        private void OnDestroy()
        {
            if (homeButton != null)
            {
                homeButton.onClick.RemoveListener(NavigateHome);
            }
        }
    }
}
