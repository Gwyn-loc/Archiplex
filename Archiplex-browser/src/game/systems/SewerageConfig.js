export const SEWERAGE_STRUCTURE_TYPES = [
    'manhole',
    'drainage-grate',
    'sewer-pipe',
    'storm-pipe',
    'catch-basin',
    'sewer-cleanout',
    'pumping-station',
    'sewer-outfall'
];

export const SEWERAGE_EQUIPMENT_TYPES = [
    'sewer-inspection-camera',
    'hydro-jetting-truck',
    'sewer-vacuum-truck',
    'pipe-lining-equipment',
    'bypass-pump'
];

export const SEWER_WORKER_TYPES = [
    'sewer-maintenance-worker',
    'sewer-repair-worker'
];

export const SEWERAGE_ASSET_BASE_PATH = '/assets/ARCHIPLEX_ELMTS/';

export const SEWERAGE_CATALOG = {
    // --------------------------------------------------
    // STRUCTURES & PIPES
    // --------------------------------------------------
    manhole: {
        type: 'manhole',
        label: 'MANHOLE',
        shortLabel: 'MANHOLE',
        description: 'Access point',
        color: 0x695744,
        category: 'sewer',
        placementLayer: 'infrastructure',
        textureKey: 'sewer-manhole',
        assetFile: 'manhole.png',
        summary: 'Provides underground access for sewer inspection, cleaning, and maintenance.'
    },
    'drainage-grate': {
        type: 'drainage-grate',
        label: 'DRAIN GRATE',
        shortLabel: 'GRATE',
        description: 'Surface inlet',
        color: 0x3b86b2,
        category: 'drainage',
        placementLayer: 'infrastructure',
        textureKey: 'sewer-drainage-grate',
        assetFile: null,
        summary: 'Collects surface rainwater and directs it into drainage pipes.'
    },
    'sewer-pipe': {
        type: 'sewer-pipe',
        label: 'SEWER PIPE',
        shortLabel: 'SEWER PIPE',
        description: 'Sanitary line',
        color: 0x806044,
        category: 'sewer',
        placementLayer: 'infrastructure',
        textureKey: 'sewer-main-pipe',
        assetFile: 'main sewer.png',
        summary: 'Carries wastewater from buildings to treatment facilities.'
    },
    'storm-pipe': {
        type: 'storm-pipe',
        label: 'STORM PIPE',
        shortLabel: 'STORM PIPE',
        description: 'Stormwater line',
        color: 0x245c83,
        category: 'drainage',
        placementLayer: 'infrastructure',
        textureKey: 'sewer-storm-pipe',
        assetFile: 'stormwater pipe.png',
        summary: 'Transports rainwater away from roads and surrounding areas.'
    },
    'catch-basin': {
        type: 'catch-basin',
        label: 'CATCH BASIN',
        shortLabel: 'BASIN',
        description: 'Traps sediment',
        color: 0x28688c,
        category: 'drainage',
        placementLayer: 'infrastructure',
        textureKey: 'sewer-catch-basin',
        assetFile: 'catch basin.png',
        summary: 'Collects stormwater and traps sediment before it enters drainage pipes.'
    },
    'sewer-cleanout': {
        type: 'sewer-cleanout',
        label: 'CLEANOUT',
        shortLabel: 'CLEANOUT',
        description: 'Clear blockages',
        color: 0x7b654f,
        category: 'sewer',
        placementLayer: 'infrastructure',
        textureKey: 'sewer-cleanout',
        assetFile: null,
        summary: 'Provides access points for clearing blockages in sewer lines.'
    },
    'pumping-station': {
        type: 'pumping-station',
        label: 'PUMP STATION',
        shortLabel: 'PUMP STN',
        description: 'Lifts wastewater',
        color: 0x4f6b7a,
        category: 'sewer',
        placementLayer: 'infrastructure',
        textureKey: 'sewer-pumping-station',
        assetFile: null,
        summary: 'Moves wastewater through sewer networks when gravity alone is insufficient.'
    },
    'sewer-outfall': {
        type: 'sewer-outfall',
        label: 'SEWER OUTFALL',
        shortLabel: 'OUTFALL',
        description: 'Sewer discharge',
        color: 0x594b3d,
        category: 'sewer',
        placementLayer: 'infrastructure',
        textureKey: 'sewer-outfall',
        assetFile: 'sewer outfall.png',
        summary: 'The outlet where treated or collected water is discharged into a designated receiving area.'
    },

    // --------------------------------------------------
    // EQUIPMENT
    // --------------------------------------------------
    'sewer-inspection-camera': {
        type: 'sewer-inspection-camera',
        label: 'PIPE CAMERA',
        shortLabel: 'CAMERA',
        description: 'Detects defects',
        color: 0x2f7d8c,
        category: 'sewer',
        placementLayer: 'sewer-equipment',
        textureKey: 'sewer-inspection-camera',
        assetFile: 'pipe inspection channel.png',
        summary: 'Detects cracks, blockages, and root intrusion inside pipes.'
    },
    'hydro-jetting-truck': {
        type: 'hydro-jetting-truck',
        label: 'HYDRO JET',
        shortLabel: 'HYDRO JET',
        description: 'High-pressure',
        color: 0x2574a9,
        category: 'sewer',
        placementLayer: 'sewer-equipment',
        textureKey: 'sewer-hydro-jet',
        assetFile: null,
        summary: 'Uses high-pressure water to remove accumulated debris and blockages.'
    },
    'sewer-vacuum-truck': {
        type: 'sewer-vacuum-truck',
        label: 'VACUUM TRUCK',
        shortLabel: 'VAC TRUCK',
        description: 'Removes sludge',
        color: 0x5d6d7e,
        category: 'sewer',
        placementLayer: 'sewer-equipment',
        textureKey: 'sewer-vacuum-truck',
        assetFile: null,
        summary: 'Removes sludge, debris, and wastewater from drains and manholes.'
    },
    'pipe-lining-equipment': {
        type: 'pipe-lining-equipment',
        label: 'PIPE LINER',
        shortLabel: 'LINER',
        description: 'Reinforces pipe',
        color: 0x8e5c3a,
        category: 'sewer',
        placementLayer: 'sewer-equipment',
        textureKey: 'sewer-pipe-liner',
        assetFile: null,
        summary: 'Repairs damaged pipes by installing a reinforced liner inside existing pipes.'
    },
    'bypass-pump': {
        type: 'bypass-pump',
        label: 'BYPASS PUMP',
        shortLabel: 'BYPASS',
        description: 'Redirects flow',
        color: 0xb07d2b,
        category: 'sewer',
        placementLayer: 'sewer-equipment',
        textureKey: 'sewer-bypass-pump',
        assetFile: null,
        summary: 'Temporarily redirects wastewater around damaged or blocked sewer sections.'
    },

    // --------------------------------------------------
    // PERSONNEL (NOT EQUIPMENT)
    // --------------------------------------------------
    'sewer-maintenance-worker': {
        type: 'sewer-maintenance-worker',
        label: 'SEWER MAINT.',
        shortLabel: 'MAINT.',
        description: 'Cleans & inspects',
        color: 0x2e7d57,
        category: 'sewer-workers',
        placementLayer: 'sewer-worker',
        textureKey: 'worker-sewer-maintenance',
        assetFile: 'sewer maintenace.png',
        isPersonnel: true,
        summary: 'Handles cleaning, inspections, and routine maintenance.'
    },
    'sewer-repair-worker': {
        type: 'sewer-repair-worker',
        label: 'SEWER REPAIR',
        shortLabel: 'REPAIR',
        description: 'Structural fix',
        color: 0xb85a2b,
        category: 'sewer-workers',
        placementLayer: 'sewer-worker',
        textureKey: 'worker-sewer-repair',
        assetFile: null,
        isPersonnel: true,
        summary: 'Handles damaged pipes, structural repairs, and equipment replacement.'
    }
};

export const ALL_SEWERAGE_OVERLAY_TYPES = [
    ...SEWERAGE_EQUIPMENT_TYPES,
    ...SEWER_WORKER_TYPES
];

export function isSewerageStructureType(type) {
    return SEWERAGE_STRUCTURE_TYPES.includes(type);
}

export function isSewerageEquipmentType(type) {
    return SEWERAGE_EQUIPMENT_TYPES.includes(type);
}

export function isSewerWorkerType(type) {
    return SEWER_WORKER_TYPES.includes(type);
}

export function isSewerageOverlayType(type) {
    return isSewerageEquipmentType(type) || isSewerWorkerType(type);
}

export function isSewerageType(type) {
    return Boolean(SEWERAGE_CATALOG[type]);
}

export function getSewerageLabel(type) {
    return SEWERAGE_CATALOG[type]?.label || type;
}

export function getSewerageAssetList() {
    return Object.values(SEWERAGE_CATALOG)
        .filter(entry => Boolean(entry.assetFile))
        .map(entry => ({
            key: entry.textureKey,
            url: `${SEWERAGE_ASSET_BASE_PATH}${encodeURIComponent(entry.assetFile)}`
        }));
}
