export const ROAD_SIGN_TYPES = [
    'stop-sign',
    'left-turn-sign',
    'right-turn-sign',
    'straight-ahead-sign',
    'u-turn-sign',
    'two-way-traffic-sign',
    'no-parking-sign',
    'pedestrian-crossing-sign'
];

export const CROSSWALK_TYPE = 'crosswalk';
export const ROAD_BUMP_TYPE = 'hump';

export const TRAFFIC_WORKER_TYPES = [
    'traffic-enforcer',
    'road-maintenance-worker'
];

export const ASSET_BASE_PATH = '/assets/ARCHIPLEX_ELMTS/';

export const ROAD_SAFETY_CATALOG = {
    'stop-sign': {
        type: 'stop-sign',
        label: 'STOP SIGN',
        shortLabel: 'STOP',
        description: 'Full stop',
        color: 0xb83737,
        category: 'signs',
        placementLayer: 'sign',
        textureKey: 'sign-stop',
        assetFile: 'stop sign.png',
        rotatable: true,
        summary: 'Requires approaching vehicles to come to a complete stop before proceeding.'
    },
    'left-turn-sign': {
        type: 'left-turn-sign',
        label: 'LEFT TURN',
        shortLabel: 'LEFT',
        description: 'Turn left',
        color: 0xc94f3d,
        category: 'signs',
        placementLayer: 'sign',
        textureKey: 'sign-left-turn',
        assetFile: 'left sign.png',
        rotatable: true,
        summary: 'Directs approaching vehicles to turn left when a road is available.'
    },
    'right-turn-sign': {
        type: 'right-turn-sign',
        label: 'RIGHT TURN',
        shortLabel: 'RIGHT',
        description: 'Turn right',
        color: 0xc94f3d,
        category: 'signs',
        placementLayer: 'sign',
        textureKey: 'sign-right-turn',
        assetFile: 'right sign.png',
        rotatable: true,
        summary: 'Directs approaching vehicles to turn right when a road is available.'
    },
    'straight-ahead-sign': {
        type: 'straight-ahead-sign',
        label: 'STRAIGHT',
        shortLabel: 'STRAIGHT',
        description: 'Go straight',
        color: 0xc89b2b,
        category: 'signs',
        placementLayer: 'sign',
        textureKey: 'sign-straight-ahead',
        assetFile: 'straight ahead.png',
        rotatable: true,
        summary: 'Instructs vehicles to proceed straight ahead instead of turning.'
    },
    'u-turn-sign': {
        type: 'u-turn-sign',
        label: 'U-TURN',
        shortLabel: 'U-TURN',
        description: '180° turn',
        color: 0xc9a82b,
        category: 'signs',
        placementLayer: 'sign',
        textureKey: 'sign-u-turn',
        assetFile: 'u turn.png',
        rotatable: true,
        summary: 'Marks where vehicles may perform a 180-degree U-turn back along the road.'
    },
    'two-way-traffic-sign': {
        type: 'two-way-traffic-sign',
        label: 'TWO-WAY',
        shortLabel: 'TWO-WAY',
        description: 'Opposing flow',
        color: 0xc9a42b,
        category: 'signs',
        placementLayer: 'sign',
        textureKey: 'sign-two-way',
        assetFile: 'two way traffic sign.png',
        rotatable: true,
        summary: 'Marks two-way traffic corridor with opposing lane separation and moderated speed.'
    },
    'no-parking-sign': {
        type: 'no-parking-sign',
        label: 'NO PARKING',
        shortLabel: 'NO PARK',
        description: 'Keep clear',
        color: 0xa83b3b,
        category: 'signs',
        placementLayer: 'sign',
        textureKey: 'sign-no-parking',
        assetFile: 'no parking sign.png',
        rotatable: true,
        summary: 'Prohibits vehicles from parking or idling inside the marked roadside zone.'
    },
    'pedestrian-crossing-sign': {
        type: 'pedestrian-crossing-sign',
        label: 'PED XING',
        shortLabel: 'PED XING',
        description: 'Yield warn',
        color: 0xc75142,
        category: 'signs',
        placementLayer: 'sign',
        textureKey: 'sign-pedestrian-crossing',
        assetFile: 'pedestrian sign.png',
        rotatable: true,
        summary: 'Warns vehicles to slow down and yield for pedestrians crossing nearby.'
    },
    crosswalk: {
        type: 'crosswalk',
        label: 'CROSSWALK',
        shortLabel: 'CROSSWALK',
        description: 'Zebra crossing',
        color: 0x6f7b80,
        category: 'roads',
        placementLayer: 'surface',
        textureKey: 'surface-crosswalk',
        assetFile: 'pedestrian lane.png',
        rotatable: true,
        summary: 'Marked pedestrian crossing across a roadway where vehicles yield to crossing pedestrians.'
    },
    hump: {
        type: 'hump',
        label: 'ROAD BUMP',
        shortLabel: 'ROAD BUMP',
        description: 'Slows traffic',
        color: 0xc5a64b,
        category: 'roads',
        placementLayer: 'road',
        textureKey: 'surface-hump',
        assetFile: 'hump.png',
        rotatable: true,
        summary: 'Raised road structure that encourages vehicles to slow down in designated areas.'
    },
    'traffic-enforcer': {
        type: 'traffic-enforcer',
        label: 'ENFORCER',
        shortLabel: 'ENFORCER',
        description: 'Directs flow',
        color: 0x2d5e96,
        category: 'workers',
        placementLayer: 'worker',
        textureKey: 'worker-traffic-enforcer',
        assetFile: 'traffic enforcer.png',
        rotatable: true,
        summary: 'Traffic Enforcer who directs alternating vehicle flow and prioritizes crossing pedestrians.'
    },
    'road-maintenance-worker': {
        type: 'road-maintenance-worker',
        label: 'MAINTENANCE',
        shortLabel: 'MAINT.',
        description: 'Repairs signs',
        color: 0xc9692c,
        category: 'workers',
        placementLayer: 'worker',
        textureKey: 'worker-road-maintenance',
        assetFile: 'traffic maintenance.png',
        rotatable: true,
        summary: 'Road Maintenance Worker who inspects and maintains nearby road signs, crosswalks, and road bumps.'
    }
};

export const PEDESTRIAN_ASSETS = [
    { key: 'pedestrian-man', assetFile: 'man.png' },
    { key: 'pedestrian-woman', assetFile: 'woman.png' },
    { key: 'pedestrian-child', assetFile: 'child.png' }
];

export const ALL_ROAD_SAFETY_TYPES = [
    ...ROAD_SIGN_TYPES,
    CROSSWALK_TYPE,
    ...TRAFFIC_WORKER_TYPES
];

export function isRoadSignType(type) {
    return ROAD_SIGN_TYPES.includes(type);
}

export function isCrosswalkType(type) {
    return type === CROSSWALK_TYPE;
}

export function isRoadBumpType(type) {
    return type === ROAD_BUMP_TYPE;
}

export function isTrafficWorkerType(type) {
    return TRAFFIC_WORKER_TYPES.includes(type);
}

export function isRoadSafetyType(type) {
    return (
        isRoadSignType(type) ||
        isCrosswalkType(type) ||
        isTrafficWorkerType(type)
    );
}

export function getPlacementLayer(type) {
    return ROAD_SAFETY_CATALOG[type]?.placementLayer || null;
}

export function normalizeRotation(rotation = 0) {
    const value = Number.isFinite(rotation) ? rotation : 0;
    const snapped = Math.round(value / 90) * 90;
    return ((snapped % 360) + 360) % 360;
}

export function getDirectionVector(rotationDeg = 0) {
    const angle = normalizeRotation(rotationDeg);
    switch (angle) {
        case 90:
            return { x: 1, y: 0 };
        case 180:
            return { x: 0, y: 1 };
        case 270:
            return { x: -1, y: 0 };
        case 0:
        default:
            return { x: 0, y: -1 };
    }
}

export function rotateDirectionLeft(dir) {
    if (!dir) return { x: -1, y: 0 };
    return { x: dir.y, y: -dir.x };
}

export function rotateDirectionRight(dir) {
    if (!dir) return { x: 1, y: 0 };
    return { x: -dir.y, y: dir.x };
}

export function reverseDirection(dir) {
    if (!dir) return { x: 0, y: 1 };
    return { x: -dir.x, y: -dir.y };
}

export function getSignAssetList() {
    const items = Object.values(ROAD_SAFETY_CATALOG).map(entry => ({
        key: entry.textureKey,
        url: `${ASSET_BASE_PATH}${encodeURIComponent(entry.assetFile)}`
    }));

    for (const ped of PEDESTRIAN_ASSETS) {
        items.push({
            key: ped.key,
            url: `${ASSET_BASE_PATH}${encodeURIComponent(ped.assetFile)}`
        });
    }

    return items;
}

export function getRoadSafetyLabel(type) {
    return ROAD_SAFETY_CATALOG[type]?.label || type;
}
