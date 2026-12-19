using UnityEngine;

namespace RoadDrainageCatalogue
{
    /// <summary>
    /// Fixed set of the six equipment and worker categories in the catalogue.
    /// </summary>
    public enum EquipmentCategory
    {
        RoadSigns,
        TrafficManagementEquipment,
        RoadSurfaceEquipmentAndMarkings,
        DrainageEquipment,
        UndergroundSewerInfrastructure,
        GeneralWorkers
    }

    /// <summary>
    /// Helper utilities for converting EquipmentCategory enum values into display labels.
    /// </summary>
    public static class EquipmentCategoryHelper
    {
        public static string GetDisplayName(EquipmentCategory category)
        {
            switch (category)
            {
                case EquipmentCategory.RoadSigns:
                    return "Road Signs";
                case EquipmentCategory.TrafficManagementEquipment:
                    return "Traffic Management Equipment";
                case EquipmentCategory.RoadSurfaceEquipmentAndMarkings:
                    return "Road Surface Equipment and Markings";
                case EquipmentCategory.DrainageEquipment:
                    return "Drainage Equipment";
                case EquipmentCategory.UndergroundSewerInfrastructure:
                    return "Underground Sewer Infrastructure";
                case EquipmentCategory.GeneralWorkers:
                    return "General Workers";
                default:
                    return category.ToString();
            }
        }
    }

    /// <summary>
    /// Data model representing a single entry in the Road and Drainage Equipment Catalogue.
    /// </summary>
    [System.Serializable]
    public class Equipment
    {
        [Tooltip("Unique identifier and default Resources/EquipmentImages filename.")]
        public string id;

        [Tooltip("Display name of the equipment or worker role.")]
        public string equipmentName;

        [Tooltip("Catalogue category this entry belongs to.")]
        public EquipmentCategory category;

        [TextArea(3, 6)]
        [Tooltip("Detailed description shown in the Equipment Details panel.")]
        public string description;

        [Tooltip("Optional Sprite assigned directly in the Inspector. If null, loads from Resources/EquipmentImages/<id>.")]
        public Sprite image;

        public Equipment() { }

        public Equipment(string id, string equipmentName, EquipmentCategory category, string description, Sprite image = null)
        {
            this.id = id;
            this.equipmentName = equipmentName;
            this.category = category;
            this.description = description;
            this.image = image;
        }

        /// <summary>
        /// Returns the assigned Sprite, attempts to load one from Resources/EquipmentImages/<id>,
        /// or falls back to the provided placeholder sprite.
        /// </summary>
        public Sprite GetSprite(Sprite fallbackSprite = null)
        {
            if (image != null)
            {
                return image;
            }

            if (!string.IsNullOrEmpty(id))
            {
                Sprite loaded = Resources.Load<Sprite>($"EquipmentImages/{id}");
                if (loaded != null)
                {
                    image = loaded;
                    return image;
                }
            }

            return fallbackSprite;
        }
    }
}
