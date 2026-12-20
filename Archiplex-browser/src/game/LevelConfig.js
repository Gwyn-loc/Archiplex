
export const LEVELS = {
    traffic: [
        {
            id: 'traffic-1',
            number: 1,
            name: 'The First Connection',
            description: 'Connect separated roads to establish a continuous route.',
            objective: {
                type: 'connect-roads',
                description: 'Create a continuous road connection between the designated endpoints.'
            },
            availableTools: ['road', 'remove'],
            mapId: 'traffic-map-1'
        },
        {
            id: 'traffic-2',
            number: 2,
            name: 'Rush Hour',
            description: 'Improve a congested road network.',
            objective: {
                type: 'reduce-congestion',
                description: 'Create a road layout that allows traffic to move more efficiently.'
            },
            availableTools: ['road', 'pedestrian', 'remove'],
            mapId: 'traffic-map-2'
        },
        {
            id: 'traffic-3',
            number: 3,
            name: 'Crossroads',
            description: 'Build a connected intersection network.',
            objective: {
                type: 'build-intersections',
                description: 'Construct the required intersections and connect the surrounding roads.'
            },
            availableTools: ['road', 'pedestrian', 'remove'],
            mapId: 'traffic-map-3'
        },
        {
            id: 'traffic-4',
            number: 4,
            name: 'Safer Streets',
            description: 'Improve road safety and pedestrian access.',
            objective: {
                type: 'improve-road-safety',
                description: 'Create safer routes for vehicles and pedestrians.'
            },
            availableTools: ['road', 'pedestrian', 'hump', 'remove'],
            mapId: 'traffic-map-4'
        },
        {
            id: 'traffic-5',
            number: 5,
            name: 'Urban Traffic Challenge',
            description: 'Solve a larger urban traffic network problem.',
            objective: {
                type: 'urban-traffic',
                description: 'Complete the required road network and manage traffic successfully.'
            },
            availableTools: ['road', 'pedestrian', 'hump', 'remove'],
            mapId: 'traffic-map-5'
        }
    ],

    drainage: [
        {
            id: 'drainage-1',
            number: 1,
            name: 'The First Drain',
            description: 'Create a basic drainage connection.',
            objective: {
                type: 'basic-drainage',
                description: 'Connect the designated drainage points to an outfall.'
            },
            availableTools: ['drain', 'drainage-channel', 'storm-pipe', 'outfall', 'remove'],
            mapId: 'drainage-map-1'
        },
        {
            id: 'drainage-2',
            number: 2,
            name: 'Collect the Rain',
            description: 'Build a rainwater collection network.',
            objective: {
                type: 'rainwater-collection',
                description: 'Collect rainwater from the designated areas and direct it into the drainage network.'
            },
            availableTools: ['drain', 'catch-basin', 'drainage-channel', 'storm-pipe', 'outfall', 'remove'],
            mapId: 'drainage-map-2'
        },
        {
            id: 'drainage-3',
            number: 3,
            name: 'Prevent the Flood',
            description: 'Improve drainage in a flood-prone area.',
            objective: {
                type: 'flood-prevention',
                description: 'Build a drainage network that reduces water accumulation during rainfall.'
            },
            availableTools: ['drain', 'catch-basin', 'drainage-channel', 'storm-pipe', 'outfall', 'remove'],
            mapId: 'drainage-map-3'
        },
        {
            id: 'drainage-4',
            number: 4,
            name: 'Underground Network',
            description: 'Construct a functional sewer network.',
            objective: {
                type: 'sewer-network',
                description: 'Connect the sewer branches, inspection points, and sewer outfall.'
            },
            availableTools: ['sewer-pipe', 'sewer-branch', 'manhole', 'inspection-chamber', 'sewer-outfall', 'remove'],
            mapId: 'drainage-map-4'
        },
        {
            id: 'drainage-5',
            number: 5,
            name: 'Integrated Water Management',
            description: 'Coordinate stormwater drainage and sewer infrastructure.',
            objective: {
                type: 'integrated-water-management',
                description: 'Complete the stormwater and sewer networks without leaving disconnected infrastructure.'
            },
            availableTools: [
                'drain',
                'catch-basin',
                'drainage-channel',
                'storm-pipe',
                'outfall',
                'sewer-pipe',
                'sewer-branch',
                'manhole',
                'inspection-chamber',
                'sewer-outfall',
                'remove'
            ],
            mapId: 'drainage-map-5'
        }
    ]
};

const PROGRESS_KEY = 'archiplex-level-progress';

export function getLevels(simulatorType) {
    return LEVELS[simulatorType] || [];
}

export function getLevel(simulatorType, levelId) {
    return getLevels(simulatorType).find(level => level.id === levelId) || null;
}

function readProgress() {
    try {
        const saved = localStorage.getItem(PROGRESS_KEY);
        return saved ? JSON.parse(saved) : {};
    } catch {
        return {};
    }
}

function saveProgress(progress) {
    try {
        localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
    } catch {
        // Progress remains available for the current session.
    }
}

export function getHighestUnlockedLevel(simulatorType) {
    const levels = getLevels(simulatorType);

    if (levels.length === 0) {
        return 0;
    }

    const progress = readProgress();
    const savedLevel = Number(progress[simulatorType]) || 1;

    return Math.min(Math.max(savedLevel, 1), levels.length);
}

export function isLevelUnlocked(simulatorType, levelNumber) {
    return levelNumber <= getHighestUnlockedLevel(simulatorType);
}

export function completeLevel(simulatorType, levelId) {
    const levels = getLevels(simulatorType);
    const completedIndex = levels.findIndex(level => level.id === levelId);

    if (completedIndex === -1) {
        return false;
    }

    const progress = readProgress();
    const currentHighest = getHighestUnlockedLevel(simulatorType);
    const nextHighest = Math.min(
        Math.max(currentHighest, completedIndex + 2),
        levels.length
    );

    progress[simulatorType] = nextHighest;
    saveProgress(progress);

    return true;
}
