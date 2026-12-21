// Ported from og files/Equipment.cs, EquipmentDatabase.cs, and EquipmentFunctionRegistry.cs
// Contains all 41 Road & Drainage Catalogue entries, categories, descriptions,
// sprite mappings, and concrete runtime behavior definitions linked to AI traffic & drainage.

const E = name => `/assets/ARCHIPLEX_ELMTS/${encodeURIComponent(name)}`;
const A = name => `/assets/ARCHI/${encodeURIComponent(name)}`;

export const EQUIPMENT_CATEGORIES = {
    RoadSigns: 'RoadSigns',
    TrafficManagementEquipment: 'TrafficManagementEquipment',
    RoadSurfaceEquipmentAndMarkings: 'RoadSurfaceEquipmentAndMarkings',
    DrainageEquipment: 'DrainageEquipment',
    UndergroundSewerInfrastructure: 'UndergroundSewerInfrastructure',
    GeneralWorkers: 'GeneralWorkers'
};

export const CATEGORY_DISPLAY_NAMES = {
    [EQUIPMENT_CATEGORIES.RoadSigns]: 'Road Signs',
    [EQUIPMENT_CATEGORIES.TrafficManagementEquipment]: 'Traffic Management Equipment',
    [EQUIPMENT_CATEGORIES.RoadSurfaceEquipmentAndMarkings]: 'Road Surface Equipment and Markings',
    [EQUIPMENT_CATEGORIES.DrainageEquipment]: 'Drainage Equipment',
    [EQUIPMENT_CATEGORIES.UndergroundSewerInfrastructure]: 'Underground Sewer Infrastructure',
    [EQUIPMENT_CATEGORIES.GeneralWorkers]: 'General Workers'
};

export function getCategoryDisplayName(category) {
    return CATEGORY_DISPLAY_NAMES[category] || String(category);
}

// Behavior metadata ported from EquipmentFunctionRegistry.cs
export const BEHAVIOR_INFO = {
    RoadSignBehavior: {
        name: 'RoadSignBehavior',
        summary: 'Applies regulatory/warning guidance to approaching AI vehicles.'
    },
    RoadTrafficLightBehavior: {
        name: 'RoadTrafficLightBehavior',
        summary: 'Cycles Green (6s) → Amber (2s) → Red (5s); halts AI vehicles on Red.'
    },
    TrafficControlBarrierBehavior: {
        name: 'TrafficControlBarrierBehavior',
        summary: 'Restricts, channels, or blocks AI vehicle passage along the lane.'
    },
    RoadSurfaceFeatureBehavior: {
        name: 'RoadSurfaceFeatureBehavior',
        summary: 'Calms vehicle speeds at speed humps and pedestrian crosswalk zones.'
    },
    SurfaceDrainageInletBehavior: {
        name: 'SurfaceDrainageInletBehavior',
        summary: 'Sits on top of underground pipes to capture surface stormwater runoff.'
    },
    InspectionAccessBehavior: {
        name: 'InspectionAccessBehavior',
        summary: 'Surface/subsurface access node rendered above underground pipe runs.'
    },
    SewerOutfallBehavior: {
        name: 'SewerOutfallBehavior',
        summary: 'Terminal discharge structure releasing stormwater or sewer flow.'
    },
    SewerConduitBehavior: {
        name: 'SewerConduitBehavior',
        summary: 'Underground conduit conveying stormwater or wastewater beneath inlets.'
    },
    PipeFittingBehavior: {
        name: 'PipeFittingBehavior',
        summary: 'Connects, redirects, reduces, or caps underground pipe runs.'
    },
    MaintenanceWorkerBehavior: {
        name: 'MaintenanceWorkerBehavior',
        summary: 'Prompts approaching AI vehicles to slow down for active work zones.'
    }
};

// All 41 catalogue entries ported verbatim from EquipmentDatabase.cs
export const EQUIPMENT_DATABASE = [
    // 1. ROAD SIGNS (9)
    { id: 'stop_sign', catalogId: 'eq-stop-sign', equipmentName: 'Stop Sign', category: EQUIPMENT_CATEGORIES.RoadSigns, behavior: 'RoadSignBehavior', image: E('stop sign.png'), effectSummary: 'AI vehicles pause briefly (~1.1s) before proceeding.', description: 'Octagonal regulatory traffic sign instructing drivers to come to a complete stop and yield the right-of-way before proceeding.' },
    { id: 'left_turn_sign', catalogId: 'eq-left-sign', equipmentName: 'Left-Turn Sign', category: EQUIPMENT_CATEGORIES.RoadSigns, behavior: 'RoadSignBehavior', image: E('left sign.png'), effectSummary: 'Signals approaching vehicles of a left turn (slight caution slowdown).', description: 'Directional regulatory or warning road sign indicating a mandatory or upcoming left turn.' },
    { id: 'right_turn_sign', catalogId: 'eq-right-sign', equipmentName: 'Right-Turn Sign', category: EQUIPMENT_CATEGORIES.RoadSigns, behavior: 'RoadSignBehavior', image: E('right sign.png'), effectSummary: 'Signals approaching vehicles of a right turn (slight caution slowdown).', description: 'Directional regulatory or warning road sign indicating a mandatory or upcoming right turn.' },
    { id: 'pedestrian_crossing_warning_sign', catalogId: 'eq-ped-sign', equipmentName: 'Pedestrian Crossing Warning Sign', category: EQUIPMENT_CATEGORIES.RoadSigns, behavior: 'RoadSignBehavior', image: E('pedestrian sign.png'), effectSummary: 'Slows approaching AI vehicles to 70% speed for pedestrian safety.', description: 'Warning sign alerting approaching motorists to watch for pedestrians crossing the roadway ahead.' },
    { id: 'u_turn_sign', catalogId: 'eq-u-turn', equipmentName: 'U-Turn Sign', category: EQUIPMENT_CATEGORIES.RoadSigns, behavior: 'RoadSignBehavior', image: E('u turn.png'), effectSummary: 'Marks permitted U-turn zone (vehicles slow to 80% speed).', description: 'Traffic sign indicating where a 180-degree U-turn maneuver is permitted or regulated along a roadway.' },
    { id: 'straight_ahead_sign', catalogId: 'eq-straight-ahead', equipmentName: 'Straight-Ahead Sign', category: EQUIPMENT_CATEGORIES.RoadSigns, behavior: 'RoadSignBehavior', image: E('straight ahead.png'), effectSummary: 'Guides approaching traffic straight ahead through the corridor.', description: 'Mandatory directional sign instructing vehicles to proceed straight ahead only.' },
    { id: 'no_parking_sign', catalogId: 'eq-no-parking', equipmentName: 'No-Parking Sign', category: EQUIPMENT_CATEGORIES.RoadSigns, behavior: 'RoadSignBehavior', image: A('no parking.png'), effectSummary: 'Discourages stopping along the curb; keeps lane flow clear.', description: 'Regulatory traffic sign prohibiting vehicles from parking along the designated curb or roadside zone.' },
    { id: 'no_entry_sign', catalogId: 'eq-no-entry', equipmentName: 'No-Entry Sign', category: EQUIPMENT_CATEGORIES.RoadSigns, behavior: 'RoadSignBehavior', image: E('no entry.png'), effectSummary: 'Halts AI vehicles from entering this tile.', description: 'Prohibitory road sign indicating that all vehicular traffic is forbidden from entering the roadway from that direction.' },
    { id: 'left_or_right_turn_sign', catalogId: 'eq-left-sign', equipmentName: 'Left-or-Right Turn Sign', category: EQUIPMENT_CATEGORIES.RoadSigns, behavior: 'RoadSignBehavior', image: E('left sign.png'), effectSummary: 'Advisory sign slowing traffic slightly for mandatory turning.', description: 'Mandatory directional sign requiring approaching traffic to turn either left or right at the intersection.' },

    // 2. TRAFFIC MANAGEMENT EQUIPMENT (6)
    { id: 'road_traffic_light', catalogId: 'eq-traffic-light', equipmentName: 'Road Traffic Light', category: EQUIPMENT_CATEGORIES.TrafficManagementEquipment, behavior: 'RoadTrafficLightBehavior', image: E('traffic light .png'), effectSummary: 'Live cycling signal: Green (go) → Amber (slow) → Red (stop).', description: 'Signalized traffic control device using red, amber, and green lights to regulate vehicular and pedestrian flow at intersections.' },
    { id: 'traffic_bollard', catalogId: 'eq-bollard', equipmentName: 'Traffic Bollard', category: EQUIPMENT_CATEGORIES.TrafficManagementEquipment, behavior: 'TrafficControlBarrierBehavior', image: E('traffic bollard.png'), effectSummary: 'Narrows corridor; slows nearby AI vehicles to 65% speed.', description: 'Sturdy vertical post installed along roadsides, medians, or pedestrian zones to guide traffic and prevent unauthorized vehicle entry.' },
    { id: 'traffic_cone', catalogId: 'eq-cones', equipmentName: 'Traffic Cone', category: EQUIPMENT_CATEGORIES.TrafficManagementEquipment, behavior: 'TrafficControlBarrierBehavior', image: E('traffic cones.png'), effectSummary: 'Work-zone marker; slows nearby AI vehicles to 60% speed.', description: 'High-visibility portable cone marker used to redirect traffic, mark temporary lane closures, and delineate work zones.' },
    { id: 'traffic_barricade', catalogId: 'eq-barricade', equipmentName: 'Traffic Barricade', category: EQUIPMENT_CATEGORIES.TrafficManagementEquipment, behavior: 'TrafficControlBarrierBehavior', image: E('traffic barricade.png'), effectSummary: 'Physically blocks lane; AI vehicles stop before crossing.', description: 'Portable barrier structure with reflective striping used to block off restricted lanes, excavations, or roadwork areas.' },
    { id: 'metal_crash_barrier', catalogId: 'eq-barrier-1', equipmentName: 'Metal Crash Barrier', category: EQUIPMENT_CATEGORIES.TrafficManagementEquipment, behavior: 'TrafficControlBarrierBehavior', image: E('metal crash barrier.png'), effectSummary: 'Guardrail barrier; blocks unauthorized AI vehicle crossing.', description: 'Steel guardrail system mounted along highway shoulders and medians to absorb impact energy and prevent vehicles from leaving the roadway.' },
    { id: 'road_delineator', catalogId: 'eq-delineator', equipmentName: 'Road Delineator', category: EQUIPMENT_CATEGORIES.TrafficManagementEquipment, behavior: 'TrafficControlBarrierBehavior', image: E('road dillineator.png'), effectSummary: 'Reflective guide post; slows vehicles slightly (85%) on curves.', description: 'Reflective roadside marker post or raised guide used to outline road edges, curves, and lanes in low-visibility conditions.' },

    // 3. ROAD SURFACE EQUIPMENT AND MARKINGS (2)
    { id: 'road_bump_speed_hump', catalogId: 'eq-hump', equipmentName: 'Road Bump / Speed Hump', category: EQUIPMENT_CATEGORIES.RoadSurfaceEquipmentAndMarkings, behavior: 'RoadSurfaceFeatureBehavior', image: E('hump.png'), effectSummary: 'Slows AI vehicles to 40% speed when passing over.', description: 'Raised parabolic or profiled pavement device designed to calm traffic and reduce vehicle speeds in residential and pedestrian areas.' },
    { id: 'pedestrian_road_marking_crosswalk', catalogId: 'eq-ped-lane', equipmentName: 'Pedestrian Road Marking / Crosswalk', category: EQUIPMENT_CATEGORIES.RoadSurfaceEquipmentAndMarkings, behavior: 'RoadSurfaceFeatureBehavior', image: E('pedestrian lane.png'), effectSummary: 'Slows AI vehicles to 65% speed across the crosswalk.', description: 'High-contrast painted or thermoplastic pavement stripes designating a safe crossing corridor for pedestrians across a roadway.' },

    // 4. DRAINAGE EQUIPMENT (8)
    { id: 'manhole_cover', catalogId: 'manhole', equipmentName: 'Manhole Cover', category: EQUIPMENT_CATEGORIES.DrainageEquipment, behavior: 'InspectionAccessBehavior', image: E('manhole.png'), effectSummary: 'Surface layer access lid that sits cleanly on top of pipes.', description: 'Heavy-duty removable lid fitted over an access shaft to protect underground drainage and utility chambers while withstanding traffic loads.' },
    { id: 'drainage_grate', catalogId: 'drain', equipmentName: 'Drainage Grate', category: EQUIPMENT_CATEGORIES.DrainageEquipment, behavior: 'SurfaceDrainageInletBehavior', image: E('roadside drainage channel.png'), effectSummary: 'Surface layer grate that stands on top of storm pipes.', description: 'Slotted metal or composite cover placed over surface drains to allow rainwater runoff to enter while screening out large debris.' },
    { id: 'catch_basin', catalogId: 'catch-basin', equipmentName: 'Catch Basin', category: EQUIPMENT_CATEGORIES.DrainageEquipment, behavior: 'SurfaceDrainageInletBehavior', image: E('catch basin.png'), effectSummary: 'Surface inlet rendered ON TOP of underground pipes.', description: 'Curbside or roadway pit equipped with a sump that collects surface stormwater and traps sediment before water enters the drainage pipe network.' },
    { id: 'storm_drain_inlet', catalogId: 'catch-basin', equipmentName: 'Storm Drain Inlet', category: EQUIPMENT_CATEGORIES.DrainageEquipment, behavior: 'SurfaceDrainageInletBehavior', image: E('catch basin.png'), effectSummary: 'Captures stormwater runoff and feeds underground pipes.', description: 'Engineered surface opening along curbs or paved areas that captures stormwater runoff and directs it into underground storm drains.' },
    { id: 'roadside_drainage_channel', catalogId: 'drainage-channel', equipmentName: 'Roadside Drainage Channel', category: EQUIPMENT_CATEGORIES.DrainageEquipment, behavior: 'SurfaceDrainageInletBehavior', image: E('drainage channel.png'), effectSummary: 'Linear surface runoff channel alongside roadways.', description: 'Open or covered linear trench running parallel to a road to intercept and convey surface runoff away from the carriageway.' },
    { id: 'roadside_gutter', catalogId: 'drain', equipmentName: 'Roadside Gutter', category: EQUIPMENT_CATEGORIES.DrainageEquipment, behavior: 'SurfaceDrainageInletBehavior', image: E('roadside drainage channel.png'), effectSummary: 'Channels rainwater toward nearby catch basins.', description: 'Shallow paved depression adjacent to the road curb that channels rainwater runoff toward storm drain inlets and catch basins.' },
    { id: 'inspection_chamber', catalogId: 'inspection-chamber', equipmentName: 'Inspection Chamber', category: EQUIPMENT_CATEGORIES.DrainageEquipment, behavior: 'InspectionAccessBehavior', image: E('inspection chamber.png'), effectSummary: 'Surface access enclosure rendered on top of pipe lines.', description: 'Shallow underground access enclosure providing surface-level visibility and entry for inspecting and cleaning drainage lines.' },
    { id: 'drainage_outlet', catalogId: 'outfall', equipmentName: 'Drainage Outlet', category: EQUIPMENT_CATEGORIES.DrainageEquipment, behavior: 'SewerOutfallBehavior', image: E('sewer outfall.png'), effectSummary: 'Releases collected stormwater from connected pipes.', description: 'Discharge structure at the downstream end of a drainage system that safely releases collected stormwater into a waterway or retention basin.' },

    // 5. UNDERGROUND SEWER INFRASTRUCTURE (14)
    { id: 'main_sewer_pipe', catalogId: 'sewer-pipe', equipmentName: 'Main Sewer Pipe', category: EQUIPMENT_CATEGORIES.UndergroundSewerInfrastructure, behavior: 'SewerConduitBehavior', image: E('main sewer.png'), effectSummary: 'Underground trunk conduit (sits underneath catch basins & manholes).', description: 'Primary large-diameter underground trunk conduit that collects wastewater or combined flow from branch lines and conveys it downstream.' },
    { id: 'branch_sewer_pipe', catalogId: 'sewer-branch', equipmentName: 'Branch Sewer Pipe', category: EQUIPMENT_CATEGORIES.UndergroundSewerInfrastructure, behavior: 'SewerConduitBehavior', image: E('sewer branch.png'), effectSummary: 'Underground lateral sewer line feeding into main sewers.', description: 'Secondary underground sewer line carrying flow from local connections and lateral pipes into a main sewer pipe.' },
    { id: 'stormwater_drainage_pipe', catalogId: 'storm-pipe', equipmentName: 'Stormwater Drainage Pipe', category: EQUIPMENT_CATEGORIES.UndergroundSewerInfrastructure, behavior: 'SewerConduitBehavior', image: E('stormwater pipe.png'), effectSummary: 'Underground storm conduit (sits underneath catch basins).', description: 'Underground conduit dedicated to transporting captured rainwater and surface runoff from inlets and catch basins to an outfall.' },
    { id: 'sanitary_sewer_pipe', catalogId: 'sewer-pipe', equipmentName: 'Sanitary Sewer Pipe', category: EQUIPMENT_CATEGORIES.UndergroundSewerInfrastructure, behavior: 'SewerConduitBehavior', image: E('main sewer.png'), effectSummary: 'Sealed underground wastewater conduit.', description: 'Sealed underground pipeline designed specifically to carry domestic, commercial, and industrial wastewater to treatment facilities.' },
    { id: 'pipe_elbow', catalogId: 'eq-pipe-elbow', equipmentName: 'Pipe Elbow', category: EQUIPMENT_CATEGORIES.UndergroundSewerInfrastructure, behavior: 'PipeFittingBehavior', image: E('pipe elbow.png'), effectSummary: 'Underground angled pipe fitting (below surface inlets).', description: 'Curved underground pipe fitting used to change the directional alignment of a sewer or drainage pipeline.' },
    { id: 'pipe_tee_junction', catalogId: 'eq-pipe-tee', equipmentName: 'Pipe Tee Junction', category: EQUIPMENT_CATEGORIES.UndergroundSewerInfrastructure, behavior: 'PipeFittingBehavior', image: E('pipe tee.png'), effectSummary: 'Underground T-fitting connecting branch lines.', description: 'T-shaped pipe fitting that connects a lateral or branch sewer pipe into a straight run of pipeline.' },
    { id: 'pipe_cross_junction', catalogId: 'eq-cross-pipe', equipmentName: 'Pipe Cross Junction', category: EQUIPMENT_CATEGORIES.UndergroundSewerInfrastructure, behavior: 'PipeFittingBehavior', image: E('cross pipe.png'), effectSummary: 'Underground 4-way pipe fitting.', description: 'Four-way pipe fitting allowing intersecting underground sewer or drainage lines to meet at a single node.' },
    { id: 'pipe_reducer', catalogId: 'eq-pipe-reducer', equipmentName: 'Pipe Reducer', category: EQUIPMENT_CATEGORIES.UndergroundSewerInfrastructure, behavior: 'PipeFittingBehavior', image: E('pipe reducer.png'), effectSummary: 'Transitions between different underground pipe sizes.', description: 'Tapered pipe fitting used to transition smoothly between two underground pipes of different diameters.' },
    { id: 'pipe_coupling_connector', catalogId: 'eq-pipe-inspect', equipmentName: 'Pipe Coupling / Connector', category: EQUIPMENT_CATEGORIES.UndergroundSewerInfrastructure, behavior: 'PipeFittingBehavior', image: E('pipe inspection channel.png'), effectSummary: 'Connects and seals aligned underground pipe sections.', description: 'Collar or sleeve fitting that securely joins two aligned underground pipe sections and maintains a watertight seal.' },
    { id: 'pipe_end_cap', catalogId: 'eq-pipe-cap', equipmentName: 'Pipe End Cap', category: EQUIPMENT_CATEGORIES.UndergroundSewerInfrastructure, behavior: 'PipeFittingBehavior', image: E('pipe end cap.png'), effectSummary: 'Seals dead-end underground pipe stubs.', description: 'Protective plug or cap fitted onto the open end of an underground pipe to seal dead-end lines or future connection stubs.' },
    { id: 'pipe_junction_chamber', catalogId: 'inspection-chamber', equipmentName: 'Pipe Junction Chamber', category: EQUIPMENT_CATEGORIES.UndergroundSewerInfrastructure, behavior: 'InspectionAccessBehavior', image: E('inspection chamber.png'), effectSummary: 'Subterranean chamber where multiple pipes converge.', description: 'Underground concrete or composite vault where multiple sewer or drainage pipes converge and change grade or direction.' },
    { id: 'underground_manhole', catalogId: 'eq-ug-manhole', equipmentName: 'Underground Manhole', category: EQUIPMENT_CATEGORIES.UndergroundSewerInfrastructure, behavior: 'InspectionAccessBehavior', image: E('undergrounf manhole.png'), effectSummary: 'Deep sewer access shaft rendered above pipe conduits.', description: 'Vertical subterranean shaft providing personnel access to deep sewer mains for inspection, cleaning, and flow routing.' },
    { id: 'underground_culvert', catalogId: 'eq-culvert', equipmentName: 'Underground Culvert', category: EQUIPMENT_CATEGORIES.UndergroundSewerInfrastructure, behavior: 'SewerConduitBehavior', image: E('culvert undergound.png'), effectSummary: 'Passes stormwater safely underneath roadways.', description: 'Enclosed structural tunnel or large-bore conduit passing beneath a roadway to convey stormwater or stream flow safely.' },
    { id: 'sewer_outfall_pipe', catalogId: 'eq-sewer-outfall-2', equipmentName: 'Sewer Outfall Pipe', category: EQUIPMENT_CATEGORIES.UndergroundSewerInfrastructure, behavior: 'SewerOutfallBehavior', image: E('sewer outfall 2.png'), effectSummary: 'Discharges treated/collected sewer flow downstream.', description: 'Terminal underground discharge pipe conveying treated effluent or stormwater from the sewer network to a receiving water body.' },

    // 6. GENERAL WORKERS (2)
    { id: 'traffic_maintenance_worker', catalogId: 'eq-traffic-maint', equipmentName: 'Traffic Maintenance Worker', category: EQUIPMENT_CATEGORIES.GeneralWorkers, behavior: 'MaintenanceWorkerBehavior', image: E('traffic maintenance.png'), effectSummary: 'Active work zone: slows nearby AI vehicles to 55% speed.', description: 'Responsible for maintaining road signs, traffic equipment, road surfaces, and markings.' },
    { id: 'sewer_and_drainage_maintenance_worker', catalogId: 'eq-sewer-maint', equipmentName: 'Sewer and Drainage Maintenance Worker', category: EQUIPMENT_CATEGORIES.GeneralWorkers, behavior: 'MaintenanceWorkerBehavior', image: E('sewer maintenace.png'), effectSummary: 'Maintenance zone: slows nearby AI vehicles to 55% speed.', description: 'Responsible for maintaining drainage equipment and underground sewer infrastructure.' }
];

// EquipmentDatabase API
export function getAllEquipment() {
    return [...EQUIPMENT_DATABASE];
}

export function getEquipmentByCategory(category) {
    if (!category || category === 'ALL') return [...EQUIPMENT_DATABASE];
    return EQUIPMENT_DATABASE.filter(item => item.category === category);
}

export function searchEquipmentByName(query, categoryFilter = 'ALL') {
    const q = (query || '').trim().toLowerCase();
    return EQUIPMENT_DATABASE.filter(item => {
        if (categoryFilter && categoryFilter !== 'ALL' && item.category !== categoryFilter) {
            return false;
        }
        if (!q) return true;
        return (
            item.equipmentName.toLowerCase().includes(q) ||
            item.description.toLowerCase().includes(q) ||
            item.behavior.toLowerCase().includes(q)
        );
    });
}

// EquipmentFunctionRegistry API
export function getBehaviorForCatalogId(catalogId) {
    const entry = EQUIPMENT_DATABASE.find(e => e.catalogId === catalogId);
    if (!entry) return null;
    return {
        behavior: entry.behavior,
        info: BEHAVIOR_INFO[entry.behavior] || null,
        entry
    };
}
