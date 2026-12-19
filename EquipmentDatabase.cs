using System;
using System.Collections.Generic;
using UnityEngine;

namespace RoadDrainageCatalogue
{
    /// <summary>
    /// Stores and serves all 41 entries of the Road and Drainage Equipment Catalogue.
    /// </summary>
    public class EquipmentDatabase : MonoBehaviour
    {
        [Header("Catalogue Entries (41 Total)")]
        [SerializeField]
        private List<Equipment> equipmentEntries = new List<Equipment>();

        public int TotalCount => equipmentEntries.Count;

        private void Reset()
        {
            PopulateDefaultCatalogue();
        }

        private void Awake()
        {
            if (equipmentEntries == null || equipmentEntries.Count == 0)
            {
                PopulateDefaultCatalogue();
            }
        }

        /// <summary>
        /// Returns all 41 catalogue entries in order.
        /// </summary>
        public List<Equipment> GetAllEquipment()
        {
            return new List<Equipment>(equipmentEntries);
        }

        /// <summary>
        /// Returns only the entries belonging to the specified category.
        /// </summary>
        public List<Equipment> GetEquipmentByCategory(EquipmentCategory category)
        {
            List<Equipment> results = new List<Equipment>();
            for (int i = 0; i < equipmentEntries.Count; i++)
            {
                if (equipmentEntries[i].category == category)
                {
                    results.Add(equipmentEntries[i]);
                }
            }
            return results;
        }

        /// <summary>
        /// Searches catalogue entries by name (case-insensitive), optionally restricted to a category.
        /// </summary>
        public List<Equipment> SearchByName(string query, EquipmentCategory? categoryFilter = null)
        {
            string trimmedQuery = string.IsNullOrWhiteSpace(query) ? string.Empty : query.Trim();
            List<Equipment> results = new List<Equipment>();

            for (int i = 0; i < equipmentEntries.Count; i++)
            {
                Equipment entry = equipmentEntries[i];

                if (categoryFilter.HasValue && entry.category != categoryFilter.Value)
                {
                    continue;
                }

                if (string.IsNullOrEmpty(trimmedQuery) ||
                    entry.equipmentName.IndexOf(trimmedQuery, StringComparison.OrdinalIgnoreCase) >= 0)
                {
                    results.Add(entry);
                }
            }

            return results;
        }

        /// <summary>
        /// Populates the exact 41 catalogue entries across the 6 categories.
        /// </summary>
        [ContextMenu("Populate Default 41 Catalogue Entries")]
        public void PopulateDefaultCatalogue()
        {
            equipmentEntries = new List<Equipment>(41)
            {
                // =========================================================
                // 1. ROAD SIGNS (9)
                // =========================================================
                new Equipment(
                    "stop_sign",
                    "Stop Sign",
                    EquipmentCategory.RoadSigns,
                    "Octagonal regulatory traffic sign instructing drivers to come to a complete stop and yield the right-of-way before proceeding."
                ),
                new Equipment(
                    "left_turn_sign",
                    "Left-Turn Sign",
                    EquipmentCategory.RoadSigns,
                    "Directional regulatory or warning road sign indicating a mandatory or upcoming left turn."
                ),
                new Equipment(
                    "right_turn_sign",
                    "Right-Turn Sign",
                    EquipmentCategory.RoadSigns,
                    "Directional regulatory or warning road sign indicating a mandatory or upcoming right turn."
                ),
                new Equipment(
                    "pedestrian_crossing_warning_sign",
                    "Pedestrian Crossing Warning Sign",
                    EquipmentCategory.RoadSigns,
                    "Warning sign alerting approaching motorists to watch for pedestrians crossing the roadway ahead."
                ),
                new Equipment(
                    "u_turn_sign",
                    "U-Turn Sign",
                    EquipmentCategory.RoadSigns,
                    "Traffic sign indicating where a 180-degree U-turn maneuver is permitted or regulated along a roadway."
                ),
                new Equipment(
                    "straight_ahead_sign",
                    "Straight-Ahead Sign",
                    EquipmentCategory.RoadSigns,
                    "Mandatory directional sign instructing vehicles to proceed straight ahead only."
                ),
                new Equipment(
                    "no_parking_sign",
                    "No-Parking Sign",
                    EquipmentCategory.RoadSigns,
                    "Regulatory traffic sign prohibiting vehicles from parking along the designated curb or roadside zone."
                ),
                new Equipment(
                    "no_entry_sign",
                    "No-Entry Sign",
                    EquipmentCategory.RoadSigns,
                    "Prohibitory road sign indicating that all vehicular traffic is forbidden from entering the roadway from that direction."
                ),
                new Equipment(
                    "left_or_right_turn_sign",
                    "Left-or-Right Turn Sign",
                    EquipmentCategory.RoadSigns,
                    "Mandatory directional sign requiring approaching traffic to turn either left or right at the intersection."
                ),

                // =========================================================
                // 2. TRAFFIC MANAGEMENT EQUIPMENT (6)
                // =========================================================
                new Equipment(
                    "road_traffic_light",
                    "Road Traffic Light",
                    EquipmentCategory.TrafficManagementEquipment,
                    "Signalized traffic control device using red, amber, and green lights to regulate vehicular and pedestrian flow at intersections."
                ),
                new Equipment(
                    "traffic_bollard",
                    "Traffic Bollard",
                    EquipmentCategory.TrafficManagementEquipment,
                    "Sturdy vertical post installed along roadsides, medians, or pedestrian zones to guide traffic and prevent unauthorized vehicle entry."
                ),
                new Equipment(
                    "traffic_cone",
                    "Traffic Cone",
                    EquipmentCategory.TrafficManagementEquipment,
                    "High-visibility portable cone marker used to redirect traffic, mark temporary lane closures, and delineate work zones."
                ),
                new Equipment(
                    "traffic_barricade",
                    "Traffic Barricade",
                    EquipmentCategory.TrafficManagementEquipment,
                    "Portable barrier structure with reflective striping used to block off restricted lanes, excavations, or roadwork areas."
                ),
                new Equipment(
                    "metal_crash_barrier",
                    "Metal Crash Barrier",
                    EquipmentCategory.TrafficManagementEquipment,
                    "Steel guardrail system mounted along highway shoulders and medians to absorb impact energy and prevent vehicles from leaving the roadway."
                ),
                new Equipment(
                    "road_delineator",
                    "Road Delineator",
                    EquipmentCategory.TrafficManagementEquipment,
                    "Reflective roadside marker post or raised guide used to outline road edges, curves, and lanes in low-visibility conditions."
                ),

                // =========================================================
                // 3. ROAD SURFACE EQUIPMENT AND MARKINGS (2)
                // =========================================================
                new Equipment(
                    "road_bump_speed_hump",
                    "Road Bump / Speed Hump",
                    EquipmentCategory.RoadSurfaceEquipmentAndMarkings,
                    "Raised parabolic or profiled pavement device designed to calm traffic and reduce vehicle speeds in residential and pedestrian areas."
                ),
                new Equipment(
                    "pedestrian_road_marking_crosswalk",
                    "Pedestrian Road Marking / Crosswalk",
                    EquipmentCategory.RoadSurfaceEquipmentAndMarkings,
                    "High-contrast painted or thermoplastic pavement stripes designating a safe crossing corridor for pedestrians across a roadway."
                ),

                // =========================================================
                // 4. DRAINAGE EQUIPMENT (8)
                // =========================================================
                new Equipment(
                    "manhole_cover",
                    "Manhole Cover",
                    EquipmentCategory.DrainageEquipment,
                    "Heavy-duty removable lid fitted over an access shaft to protect underground drainage and utility chambers while withstanding traffic loads."
                ),
                new Equipment(
                    "drainage_grate",
                    "Drainage Grate",
                    EquipmentCategory.DrainageEquipment,
                    "Slotted metal or composite cover placed over surface drains to allow rainwater runoff to enter while screening out large debris."
                ),
                new Equipment(
                    "catch_basin",
                    "Catch Basin",
                    EquipmentCategory.DrainageEquipment,
                    "Curbside or roadway pit equipped with a sump that collects surface stormwater and traps sediment before water enters the drainage pipe network."
                ),
                new Equipment(
                    "storm_drain_inlet",
                    "Storm Drain Inlet",
                    EquipmentCategory.DrainageEquipment,
                    "Engineered surface opening along curbs or paved areas that captures stormwater runoff and directs it into underground storm drains."
                ),
                new Equipment(
                    "roadside_drainage_channel",
                    "Roadside Drainage Channel",
                    EquipmentCategory.DrainageEquipment,
                    "Open or covered linear trench running parallel to a road to intercept and convey surface runoff away from the carriageway."
                ),
                new Equipment(
                    "roadside_gutter",
                    "Roadside Gutter",
                    EquipmentCategory.DrainageEquipment,
                    "Shallow paved depression adjacent to the road curb that channels rainwater runoff toward storm drain inlets and catch basins."
                ),
                new Equipment(
                    "inspection_chamber",
                    "Inspection Chamber",
                    EquipmentCategory.DrainageEquipment,
                    "Shallow underground access enclosure providing surface-level visibility and entry for inspecting and cleaning drainage lines."
                ),
                new Equipment(
                    "drainage_outlet",
                    "Drainage Outlet",
                    EquipmentCategory.DrainageEquipment,
                    "Discharge structure at the downstream end of a drainage system that safely releases collected stormwater into a waterway or retention basin."
                ),

                // =========================================================
                // 5. UNDERGROUND SEWER INFRASTRUCTURE (14)
                // =========================================================
                new Equipment(
                    "main_sewer_pipe",
                    "Main Sewer Pipe",
                    EquipmentCategory.UndergroundSewerInfrastructure,
                    "Primary large-diameter underground trunk conduit that collects wastewater or combined flow from branch lines and conveys it downstream."
                ),
                new Equipment(
                    "branch_sewer_pipe",
                    "Branch Sewer Pipe",
                    EquipmentCategory.UndergroundSewerInfrastructure,
                    "Secondary underground sewer line carrying flow from local connections and lateral pipes into a main sewer pipe."
                ),
                new Equipment(
                    "stormwater_drainage_pipe",
                    "Stormwater Drainage Pipe",
                    EquipmentCategory.UndergroundSewerInfrastructure,
                    "Underground conduit dedicated to transporting captured rainwater and surface runoff from inlets and catch basins to an outfall."
                ),
                new Equipment(
                    "sanitary_sewer_pipe",
                    "Sanitary Sewer Pipe",
                    EquipmentCategory.UndergroundSewerInfrastructure,
                    "Sealed underground pipeline designed specifically to carry domestic, commercial, and industrial wastewater to treatment facilities."
                ),
                new Equipment(
                    "pipe_elbow",
                    "Pipe Elbow",
                    EquipmentCategory.UndergroundSewerInfrastructure,
                    "Curved underground pipe fitting used to change the directional alignment of a sewer or drainage pipeline."
                ),
                new Equipment(
                    "pipe_tee_junction",
                    "Pipe Tee Junction",
                    EquipmentCategory.UndergroundSewerInfrastructure,
                    "T-shaped pipe fitting that connects a lateral or branch sewer pipe into a straight run of pipeline."
                ),
                new Equipment(
                    "pipe_cross_junction",
                    "Pipe Cross Junction",
                    EquipmentCategory.UndergroundSewerInfrastructure,
                    "Four-way pipe fitting allowing intersecting underground sewer or drainage lines to meet at a single node."
                ),
                new Equipment(
                    "pipe_reducer",
                    "Pipe Reducer",
                    EquipmentCategory.UndergroundSewerInfrastructure,
                    "Tapered pipe fitting used to transition smoothly between two underground pipes of different diameters."
                ),
                new Equipment(
                    "pipe_coupling_connector",
                    "Pipe Coupling / Connector",
                    EquipmentCategory.UndergroundSewerInfrastructure,
                    "Collar or sleeve fitting that securely joins two aligned underground pipe sections and maintains a watertight seal."
                ),
                new Equipment(
                    "pipe_end_cap",
                    "Pipe End Cap",
                    EquipmentCategory.UndergroundSewerInfrastructure,
                    "Protective plug or cap fitted onto the open end of an underground pipe to seal dead-end lines or future connection stubs."
                ),
                new Equipment(
                    "pipe_junction_chamber",
                    "Pipe Junction Chamber",
                    EquipmentCategory.UndergroundSewerInfrastructure,
                    "Underground concrete or composite vault where multiple sewer or drainage pipes converge and change grade or direction."
                ),
                new Equipment(
                    "underground_manhole",
                    "Underground Manhole",
                    EquipmentCategory.UndergroundSewerInfrastructure,
                    "Vertical subterranean shaft providing personnel access to deep sewer mains for inspection, cleaning, and flow routing."
                ),
                new Equipment(
                    "underground_culvert",
                    "Underground Culvert",
                    EquipmentCategory.UndergroundSewerInfrastructure,
                    "Enclosed structural tunnel or large-bore conduit passing beneath a roadway to convey stormwater or stream flow safely."
                ),
                new Equipment(
                    "sewer_outfall_pipe",
                    "Sewer Outfall Pipe",
                    EquipmentCategory.UndergroundSewerInfrastructure,
                    "Terminal underground discharge pipe conveying treated effluent or stormwater from the sewer network to a receiving water body."
                ),

                // =========================================================
                // 6. GENERAL WORKERS (2)
                // =========================================================
                new Equipment(
                    "traffic_maintenance_worker",
                    "Traffic Maintenance Worker",
                    EquipmentCategory.GeneralWorkers,
                    "Responsible for maintaining road signs, traffic equipment, road surfaces, and markings."
                ),
                new Equipment(
                    "sewer_and_drainage_maintenance_worker",
                    "Sewer and Drainage Maintenance Worker",
                    EquipmentCategory.GeneralWorkers,
                    "Responsible for maintaining drainage equipment and underground sewer infrastructure."
                )
            };
        }
    }
}
