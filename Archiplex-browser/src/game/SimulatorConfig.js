
export const SIMULATOR_TYPES = {
    TRAFFIC: 'traffic',
    DRAINAGE: 'drainage',
    COMBINED: 'combined'
};

export const SIMULATOR_CONFIGS = {
    traffic: {
        id: 'traffic',
        title: 'Traffic Simulator',
        description:
            'Design roads and intersections, manage vehicle movement, and solve traffic problems.',

        constructionTypes: [
            'road',
            'pedestrian',
            'hump',
            'remove'
        ],

        enabledSystems: [
            'grid',
            'roads',
            'traffic',
            'weather'
        ],

        availableSimulations: [
            'traffic'
        ],

        defaultConstruction: 'road',

        weatherEnabled: true
    },

    drainage: {
        id: 'drainage',
        title: 'Drainage and Sewer Simulator',
        description:
            'Build drainage networks and sewer infrastructure, then manage rainfall and water flow.',

        constructionTypes: [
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

        enabledSystems: [
            'grid',
            'infrastructure',
            'drainage',
            'weather'
        ],

        availableSimulations: [
            'water'
        ],

        defaultConstruction: 'drain',

        weatherEnabled: true
    },

    combined: {
        id: 'combined',
<<<<<<< Updated upstream
        title: 'Archiplex Development Mode',
        description:
            'Access all construction tools and simulation systems during development.',
=======
        title: 'Archiplex Sandbox Mode',
        description:
            'Free-build sandbox with all roads, drainage, sewer, and traffic simulation tools.',
>>>>>>> Stashed changes

        constructionTypes: [
            'road',
            'pedestrian',
            'hump',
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

        enabledSystems: [
            'grid',
            'roads',
            'infrastructure',
            'traffic',
            'drainage',
            'weather'
        ],

        availableSimulations: [
            'traffic',
            'water'
        ],

        defaultConstruction: 'road',

        weatherEnabled: true
    }
};

export function getSimulatorConfig(type) {
    return SIMULATOR_CONFIGS[type] ||
        SIMULATOR_CONFIGS.combined;
}

export function isSystemEnabled(config, systemName) {
    return config.enabledSystems.includes(systemName);
}

export function isConstructionAvailable(config, constructionType) {
<<<<<<< Updated upstream
=======
    if (constructionType && constructionType.startsWith('road-')) {
        return (
            config.constructionTypes.includes('road') ||
            config.constructionTypes.includes(constructionType)
        );
    }
>>>>>>> Stashed changes
    return config.constructionTypes.includes(constructionType);
}

export function isSimulationAvailable(config, simulationType) {
    return config.availableSimulations.includes(simulationType);
}
