using System;
using System.Collections.Generic;
using UnityEngine;
using RoadDrainageCatalogue.Behaviors;

namespace RoadDrainageCatalogue
{
    /// <summary>
    /// Maps all 41 Road and Drainage Catalogue items to their concrete EquipmentBehavior
    /// implementations and provides runtime execution/attachment helpers.
    /// </summary>
    public static class EquipmentFunctionRegistry
    {
        private static readonly Dictionary<string, Func<GameObject, EquipmentBehavior>> BehaviorFactories =
            new Dictionary<string, Func<GameObject, EquipmentBehavior>>(StringComparer.OrdinalIgnoreCase)
            {
                // 1. Road Signs (9)
                { "stop_sign", go => go.AddComponent<RoadSignBehavior>() },
                { "left_turn_sign", go => go.AddComponent<RoadSignBehavior>() },
                { "right_turn_sign", go => go.AddComponent<RoadSignBehavior>() },
                { "pedestrian_crossing_warning_sign", go => go.AddComponent<RoadSignBehavior>() },
                { "u_turn_sign", go => go.AddComponent<RoadSignBehavior>() },
                { "straight_ahead_sign", go => go.AddComponent<RoadSignBehavior>() },
                { "no_parking_sign", go => go.AddComponent<RoadSignBehavior>() },
                { "no_entry_sign", go => go.AddComponent<RoadSignBehavior>() },
                { "left_or_right_turn_sign", go => go.AddComponent<RoadSignBehavior>() },

                // 2. Traffic Management Equipment (6)
                { "road_traffic_light", go => go.AddComponent<RoadTrafficLightBehavior>() },
                { "traffic_bollard", go => go.AddComponent<TrafficControlBarrierBehavior>() },
                { "traffic_cone", go => go.AddComponent<TrafficControlBarrierBehavior>() },
                { "traffic_barricade", go => go.AddComponent<TrafficControlBarrierBehavior>() },
                { "metal_crash_barrier", go => go.AddComponent<TrafficControlBarrierBehavior>() },
                { "road_delineator", go => go.AddComponent<TrafficControlBarrierBehavior>() },

                // 3. Road Surface Equipment and Markings (2)
                { "road_bump_speed_hump", go => go.AddComponent<RoadSurfaceFeatureBehavior>() },
                { "pedestrian_road_marking_crosswalk", go => go.AddComponent<RoadSurfaceFeatureBehavior>() },

                // 4. Drainage Equipment (8)
                { "manhole_cover", go => go.AddComponent<InspectionAccessBehavior>() },
                { "drainage_grate", go => go.AddComponent<SurfaceDrainageInletBehavior>() },
                { "catch_basin", go => go.AddComponent<SurfaceDrainageInletBehavior>() },
                { "storm_drain_inlet", go => go.AddComponent<SurfaceDrainageInletBehavior>() },
                { "roadside_drainage_channel", go => go.AddComponent<SurfaceDrainageInletBehavior>() },
                { "roadside_gutter", go => go.AddComponent<SurfaceDrainageInletBehavior>() },
                { "inspection_chamber", go => go.AddComponent<InspectionAccessBehavior>() },
                { "drainage_outlet", go => go.AddComponent<SewerOutfallBehavior>() },

                // 5. Underground Sewer Infrastructure (14)
                { "main_sewer_pipe", go => go.AddComponent<SewerConduitBehavior>() },
                { "branch_sewer_pipe", go => go.AddComponent<SewerConduitBehavior>() },
                { "stormwater_drainage_pipe", go => go.AddComponent<SewerConduitBehavior>() },
                { "sanitary_sewer_pipe", go => go.AddComponent<SewerConduitBehavior>() },
                { "pipe_elbow", go => go.AddComponent<PipeFittingBehavior>() },
                { "pipe_tee_junction", go => go.AddComponent<PipeFittingBehavior>() },
                { "pipe_cross_junction", go => go.AddComponent<PipeFittingBehavior>() },
                { "pipe_reducer", go => go.AddComponent<PipeFittingBehavior>() },
                { "pipe_coupling_connector", go => go.AddComponent<PipeFittingBehavior>() },
                { "pipe_end_cap", go => go.AddComponent<PipeFittingBehavior>() },
                { "pipe_junction_chamber", go => go.AddComponent<InspectionAccessBehavior>() },
                { "underground_manhole", go => go.AddComponent<InspectionAccessBehavior>() },
                { "underground_culvert", go => go.AddComponent<SewerConduitBehavior>() },
                { "sewer_outfall_pipe", go => go.AddComponent<SewerOutfallBehavior>() },

                // 6. General Workers (2)
                { "traffic_maintenance_worker", go => go.AddComponent<MaintenanceWorkerBehavior>() },
                { "sewer_and_drainage_maintenance_worker", go => go.AddComponent<MaintenanceWorkerBehavior>() }
            };

        /// <summary>
        /// Attaches the corresponding EquipmentBehavior component to a GameObject for any of the 41 items.
        /// </summary>
        public static EquipmentBehavior AttachBehavior(GameObject target, string equipmentId)
        {
            if (target == null || string.IsNullOrWhiteSpace(equipmentId))
            {
                return null;
            }

            if (BehaviorFactories.TryGetValue(equipmentId.Trim(), out var factory))
            {
                return factory(target);
            }

            Debug.LogWarning($"[EquipmentFunctionRegistry] No behavior registered for equipmentId '{equipmentId}'.");
            return null;
        }

        /// <summary>
        /// Checks whether a given equipmentId has a registered behavior function.
        /// </summary>
        public static bool HasFunction(string equipmentId)
        {
            return !string.IsNullOrWhiteSpace(equipmentId) && BehaviorFactories.ContainsKey(equipmentId.Trim());
        }
    }
}
