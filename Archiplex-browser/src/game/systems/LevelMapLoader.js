
import { getLevelMap } from '../LevelMapConfig.js';

export default class LevelMapLoader {
    constructor(roads, infrastructure) {
        this.roads = roads;
        this.infrastructure = infrastructure;
    }

    load(mapId) {
        const map = getLevelMap(mapId);

        if (!map) {
            console.error(`Archiplex: Map "${mapId}" was not found.`);
            return false;
        }

        for (const [x, y, type = 'road', rotation = 0] of map.roads ?? []) {
            this.roads.placeAt(x, y, type, rotation);
        }

        for (const [x, y, type, rotation = 0] of map.infrastructure ?? []) {
            this.infrastructure.placeAt(x, y, type, rotation);
        }

        return true;
    }
}
