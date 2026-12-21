
export default class ObjectiveSystem {
    constructor(scene, level, roads, infrastructure, traffic, drainage) {
        this.scene = scene;
        this.level = level;
        this.roads = roads;
        this.infrastructure = infrastructure;
        this.traffic = traffic;
        this.drainage = drainage;

        this.playerStructures = new Map();

        this.completed = false;
        this.progress = 0;
        this.requirements = [];

        this.destroyed = false;

        this.evaluate();
    }

    key(x, y) {
        return `${x},${y}`;
    }

    recordPlacement(x, y, type) {
        if (this.destroyed || !this.level) {
            return false;
        }

        this.playerStructures.set(this.key(x, y), {
            x,
            y,
            type
        });

        this.evaluate();
        return true;
    }

    recordRemoval(x, y) {
        if (this.destroyed) {
            return false;
        }

        this.playerStructures.delete(this.key(x, y));
        this.evaluate();

        return true;
    }

    getPlayerStructures() {
        return Array.from(this.playerStructures.values());
    }

<<<<<<< Updated upstream
    getPlayerCount(types) {
        return this.getPlayerStructures().filter(
            structure => types.includes(structure.type)
=======
    isRoadType(type) {
        return Boolean(
            type && (
                type === 'road' ||
                type === 'hump' ||
                type.startsWith('road-')
            )
        );
    }

    getPlayerCount(types) {
        const expanded = new Set(types);
        if (expanded.has('road')) {
            expanded.add('road-straight');
            expanded.add('road-turn');
            expanded.add('road-t-intersection');
            expanded.add('road-intersection');
        }
        return this.getPlayerStructures().filter(
            structure => expanded.has(structure.type)
>>>>>>> Stashed changes
        ).length;
    }

    getRoad(x, y) {
        return this.roads?.roads?.get(this.key(x, y)) || null;
    }

    getInfrastructure(x, y) {
        return this.infrastructure?.getStructure(x, y) || null;
    }

    isDriveableRoad(tile) {
        return Boolean(
<<<<<<< Updated upstream
            tile &&
            (tile.type === 'road' || tile.type === 'hump')
=======
            tile && this.isRoadType(tile.type)
>>>>>>> Stashed changes
        );
    }

    getRoadNeighbors(x, y) {
        const directions = [
            [0, -1],
            [1, 0],
            [0, 1],
            [-1, 0]
        ];

        return directions
            .map(([dx, dy]) => this.getRoad(x + dx, y + dy))
            .filter(tile => this.isDriveableRoad(tile));
    }

    getRoadComponent(startX, startY) {
        const start = this.getRoad(startX, startY);

        if (!this.isDriveableRoad(start)) {
            return [];
        }

        const visited = new Set([
            this.key(startX, startY)
        ]);

        const queue = [start];
        const component = [];

        while (queue.length > 0) {
            const current = queue.shift();

            component.push(current);

            for (const neighbor of this.getRoadNeighbors(
                current.x,
                current.y
            )) {
                const key = this.key(neighbor.x, neighbor.y);

                if (visited.has(key)) {
                    continue;
                }

                visited.add(key);
                queue.push(neighbor);
            }
        }

        return component;
    }

    hasPlayerBuiltRoadConnection(minimumTiles) {
        const playerRoads = this.getPlayerStructures().filter(
<<<<<<< Updated upstream
            structure =>
                structure.type === 'road' ||
                structure.type === 'hump'
=======
            structure => this.isRoadType(structure.type)
>>>>>>> Stashed changes
        );

        for (const playerRoad of playerRoads) {
            const component = this.getRoadComponent(
                playerRoad.x,
                playerRoad.y
            );

            const playerTiles = component.filter(tile =>
                this.playerStructures.has(
                    this.key(tile.x, tile.y)
                )
            );

            if (playerTiles.length >= minimumTiles) {
                return true;
            }
        }

        return false;
    }

    hasPlayerBuiltIntersection() {
        return this.getPlayerStructures().some(item => {
<<<<<<< Updated upstream
            if (
                item.type !== 'road' &&
                item.type !== 'hump'
            ) {
                return false;
            }

=======
            if (!this.isRoadType(item.type)) {
                return false;
            }

            if (
                item.type === 'road-t-intersection' ||
                item.type === 'road-intersection'
            ) {
                return true;
            }

>>>>>>> Stashed changes
            const tile = this.getRoad(item.x, item.y);

            return tile && (
                tile.connectionType === 't-junction' ||
                tile.connectionType === 'four-way'
            );
        });
    }

    hasPlayerBuiltSafeRoute() {
        return (
            this.getPlayerCount(['pedestrian']) >= 1 &&
            this.getPlayerCount(['hump']) >= 1
        );
    }

    getPipeFamily(type) {
        if (type === 'storm-pipe') {
            return 'stormwater';
        }

        if (
            type === 'sewer-pipe' ||
            type === 'sewer-branch'
        ) {
            return 'sewer';
        }

        return null;
    }

    isPipe(type, family) {
        return this.getPipeFamily(type) === family;
    }

    isOutfall(type, family) {
        return family === 'stormwater'
            ? type === 'outfall'
            : type === 'sewer-outfall';
    }

    getInfrastructureNeighbors(x, y) {
        const directions = [
            [0, -1],
            [1, 0],
            [0, 1],
            [-1, 0]
        ];

        return directions
            .map(([dx, dy]) => ({
                x: x + dx,
                y: y + dy,
                structure: this.getInfrastructure(x + dx, y + dy)
            }))
            .filter(item => item.structure);
    }

    getCompatiblePipeNeighbors(x, y, family) {
        return this.getInfrastructureNeighbors(x, y).filter(
            item => this.isPipe(item.structure.type, family)
        );
    }

    hasPipePathToOutfall(family) {
        const structures =
            this.infrastructure?.getAllStructures() || [];

        const sources = family === 'stormwater'
            ? ['drain', 'catch-basin']
            : ['sewer-branch'];

        const outfalls = structures.filter(item =>
            this.isOutfall(item.type, family)
        );

        if (outfalls.length === 0) {
            return false;
        }

        const visited = new Set();
        const queue = [];

        for (const source of structures) {
            if (!sources.includes(source.type)) {
                continue;
            }

            const sourceKey = this.key(source.x, source.y);

            const sourceWasPlacedByPlayer =
                this.playerStructures.has(sourceKey);

            for (const neighbor of this.getCompatiblePipeNeighbors(
                source.x,
                source.y,
                family
            )) {
                const key = this.key(neighbor.x, neighbor.y);

                if (visited.has(key)) {
                    continue;
                }

                visited.add(key);

                queue.push({
                    x: neighbor.x,
                    y: neighbor.y,
                    containsPlayerWork:
                        sourceWasPlacedByPlayer ||
                        this.playerStructures.has(key)
                });
            }
        }

        while (queue.length > 0) {
            const current = queue.shift();

            for (const neighbor of this.getInfrastructureNeighbors(
                current.x,
                current.y
            )) {
                const type = neighbor.structure.type;

                if (this.isOutfall(type, family)) {
                    if (current.containsPlayerWork) {
                        return true;
                    }

                    continue;
                }

                if (!this.isPipe(type, family)) {
                    continue;
                }

                const key = this.key(neighbor.x, neighbor.y);

                if (visited.has(key)) {
                    continue;
                }

                visited.add(key);

                queue.push({
                    x: neighbor.x,
                    y: neighbor.y,
                    containsPlayerWork:
                        current.containsPlayerWork ||
                        this.playerStructures.has(key)
                });
            }
        }

        return false;
    }

    hasStormwaterNetwork() {
        return (
            this.getPlayerCount(['storm-pipe']) >= 1 &&
            this.hasPipePathToOutfall('stormwater')
        );
    }

    hasSewerNetwork() {
        return (
            this.getPlayerCount([
                'sewer-pipe',
                'sewer-branch'
            ]) >= 1 &&
            this.hasPipePathToOutfall('sewer')
        );
    }

    createRequirement(id, label, completed) {
        return {
            id,
            label,
            completed: Boolean(completed)
        };
    }

    getObjectiveRequirements() {
        if (!this.level?.objective) {
            return [];
        }

        switch (this.level.objective.type) {
            case 'connect-roads':
                return [
                    this.createRequirement(
                        'place-roads',
                        'Place road sections',
                        this.getPlayerCount(['road', 'hump']) >= 1
                    ),
                    this.createRequirement(
                        'connect-roads',
                        'Connect at least two of your road sections',
                        this.hasPlayerBuiltRoadConnection(2)
                    )
                ];

            case 'reduce-congestion':
                return [
                    this.createRequirement(
                        'build-road-network',
                        'Build a connected road network',
                        this.hasPlayerBuiltRoadConnection(3)
                    ),
                    this.createRequirement(
                        'enable-traffic',
                        'Activate traffic simulation',
                        this.traffic?.enabled === true
                    ),
                    this.createRequirement(
                        'traffic-movement',
                        'Get vehicles moving on the road network',
                        this.traffic?.vehicles?.length > 0
                    )
                ];

            case 'build-intersections':
                return [
                    this.createRequirement(
                        'place-roads',
                        'Place road sections',
                        this.getPlayerCount(['road', 'hump']) >= 1
                    ),
                    this.createRequirement(
                        'build-intersection',
                        'Create a T-junction or four-way intersection',
                        this.hasPlayerBuiltIntersection()
                    )
                ];

            case 'improve-road-safety':
                return [
                    this.createRequirement(
                        'pedestrian-path',
                        'Build a pedestrian path',
                        this.getPlayerCount(['pedestrian']) >= 1
                    ),
                    this.createRequirement(
                        'speed-hump',
                        'Install a speed hump',
                        this.getPlayerCount(['hump']) >= 1
                    )
                ];

            case 'urban-traffic':
                return [
                    this.createRequirement(
                        'road-network',
                        'Build a connected road network',
                        this.hasPlayerBuiltRoadConnection(5)
                    ),
                    this.createRequirement(
                        'pedestrian-path',
                        'Add pedestrian infrastructure',
                        this.getPlayerCount(['pedestrian']) >= 1
                    ),
                    this.createRequirement(
                        'traffic-simulation',
                        'Activate traffic simulation',
                        this.traffic?.enabled === true
                    ),
                    this.createRequirement(
                        'moving-vehicles',
                        'Get vehicles moving',
                        this.traffic?.vehicles?.length > 0
                    )
                ];

            case 'basic-drainage':
                return [
                    this.createRequirement(
                        'storm-pipe',
                        'Place stormwater pipes',
                        this.getPlayerCount(['storm-pipe']) >= 1
                    ),
                    this.createRequirement(
                        'stormwater-connection',
                        'Connect a drainage source to an outfall',
                        this.hasPipePathToOutfall('stormwater')
                    )
                ];

            case 'rainwater-collection':
                return [
                    this.createRequirement(
                        'catch-basin',
                        'Install a catch basin',
                        this.getPlayerCount(['catch-basin']) >= 1
                    ),
                    this.createRequirement(
                        'stormwater-network',
                        'Connect the stormwater network to an outfall',
                        this.hasStormwaterNetwork()
                    )
                ];

            case 'flood-prevention':
                return [
                    this.createRequirement(
                        'drainage-source',
                        'Place a drain or catch basin',
                        this.getPlayerCount([
                            'drain',
                            'catch-basin'
                        ]) >= 1
                    ),
                    this.createRequirement(
                        'storm-pipes',
                        'Place at least two stormwater pipes',
                        this.getPlayerCount(['storm-pipe']) >= 2
                    ),
                    this.createRequirement(
                        'complete-network',
                        'Connect the drainage network to an outfall',
                        this.hasStormwaterNetwork()
                    )
                ];

            case 'sewer-network':
                return [
                    this.createRequirement(
                        'inspection-point',
                        'Install a manhole or inspection chamber',
                        this.getPlayerCount([
                            'manhole',
                            'inspection-chamber'
                        ]) >= 1
                    ),
                    this.createRequirement(
                        'sewer-connection',
                        'Connect the sewer network to a sewer outfall',
                        this.hasSewerNetwork()
                    )
                ];

            case 'integrated-water-management':
                return [
                    this.createRequirement(
                        'stormwater-network',
                        'Complete the stormwater network',
                        this.hasStormwaterNetwork()
                    ),
                    this.createRequirement(
                        'sewer-network',
                        'Complete the sewer network',
                        this.hasSewerNetwork()
                    )
                ];

            default:
                return [];
        }
    }

    checkObjective() {
        const requirements = this.getObjectiveRequirements();

        return (
            requirements.length > 0 &&
            requirements.every(requirement => requirement.completed)
        );
    }

    evaluate() {
        if (this.destroyed || !this.level) {
            return false;
        }

        this.requirements = this.getObjectiveRequirements();

        const totalRequirements = this.requirements.length;

        const completedRequirements = this.requirements.filter(
            requirement => requirement.completed
        ).length;

        this.progress = totalRequirements > 0
            ? Math.round(
                (completedRequirements / totalRequirements) * 100
            )
            : 0;

        this.completed = (
            totalRequirements > 0 &&
            completedRequirements === totalRequirements
        );

        return this.completed;
    }

    getState() {
        const completedRequirements = this.requirements.filter(
            requirement => requirement.completed
        ).length;

        return {
            levelId: this.level?.id || null,
            objective: this.level?.objective?.description || '',

            completed: this.completed,
            progress: this.progress,

            completedRequirements,
            totalRequirements: this.requirements.length,

            requirements: this.requirements.map(requirement => ({
                id: requirement.id,
                label: requirement.label,
                completed: requirement.completed
            }))
        };
    }

    destroy() {
        if (this.destroyed) {
            return;
        }

        this.destroyed = true;

        this.playerStructures.clear();
        this.requirements = [];

        this.scene = null;
        this.level = null;
        this.roads = null;
        this.infrastructure = null;
        this.traffic = null;
        this.drainage = null;
    }
}
