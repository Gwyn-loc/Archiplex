
export const LEVEL_MAPS = {
    'traffic-map-1': {
        roads: [
            [15, 18],
            [16, 18],
            [17, 18],
            [18, 18],
            [19, 18],
            [20, 18],
            [21, 18],
            [22, 18],
            [23, 18],
            [24, 18],
            [25, 18],
            [26, 18],
            [27, 18],
            [28, 18],
            [29, 18],
            [30, 18]
        ],
        infrastructure: []
    },

    'traffic-map-2': {
        roads: [
            [12, 18], [13, 18], [14, 18], [15, 18],
            [16, 18], [17, 18], [18, 18], [19, 18],
            [20, 18], [21, 18], [22, 18], [23, 18],
            [24, 18], [25, 18], [26, 18], [27, 18],
            [28, 18], [29, 18], [30, 18],
            [20, 17], [20, 16], [20, 15], [20, 14],
            [20, 19], [20, 20], [20, 21], [20, 22]
        ],
        infrastructure: []
    },

    'traffic-map-3': {
        roads: [
            [20, 13], [20, 14], [20, 15], [20, 16],
            [20, 17], [20, 18], [20, 19], [20, 20],
            [20, 21], [20, 22], [20, 23],
            [15, 18], [16, 18], [17, 18], [18, 18],
            [19, 18], [21, 18], [22, 18], [23, 18],
            [24, 18], [25, 18]
        ],
        infrastructure: []
    },

    'traffic-map-4': {
        roads: [
            [15, 18], [16, 18], [17, 18], [18, 18],
            [19, 18], [20, 18], [21, 18], [22, 18],
            [23, 18], [24, 18], [25, 18],
            [20, 13, 'pedestrian'], [20, 14, 'pedestrian'],
            [20, 15, 'pedestrian'], [20, 16, 'pedestrian'],
            [20, 17, 'pedestrian'], [20, 19, 'pedestrian'],
            [20, 20, 'pedestrian'], [20, 21, 'pedestrian'],
            [20, 22, 'pedestrian']
        ],
        infrastructure: []
    },

    'traffic-map-5': {
        roads: [
            [15, 18], [16, 18], [17, 18], [18, 18],
            [19, 18], [20, 18], [21, 18], [22, 18],
            [23, 18], [24, 18], [25, 18],
            [20, 13], [20, 14], [20, 15], [20, 16],
            [20, 17], [20, 19], [20, 20], [20, 21],
            [20, 22], [20, 23],
            [15, 13], [16, 13], [17, 13], [18, 13],
            [19, 13], [21, 13], [22, 13], [23, 13]
        ],
        infrastructure: []
    },

    'drainage-map-1': {
        roads: [],
        infrastructure: [
            [16, 18, 'drain'],
            [17, 18, 'storm-pipe'],
            [18, 18, 'storm-pipe'],
            [19, 18, 'storm-pipe'],
            [20, 18, 'outfall']
        ]
    },

    'drainage-map-2': {
        roads: [],
        infrastructure: [
            [15, 18, 'catch-basin'],
            [16, 18, 'storm-pipe'],
            [17, 18, 'storm-pipe'],
            [18, 18, 'storm-pipe'],
            [18, 17, 'storm-pipe'],
            [18, 16, 'storm-pipe'],
            [18, 15, 'outfall']
        ]
    },

    'drainage-map-3': {
        roads: [],
        infrastructure: [
            [15, 18, 'drain'],
            [16, 18, 'storm-pipe'],
            [17, 18, 'storm-pipe'],
            [18, 18, 'storm-pipe'],
            [19, 18, 'storm-pipe'],
            [20, 18, 'storm-pipe'],
            [20, 19, 'storm-pipe'],
            [20, 20, 'storm-pipe'],
            [20, 21, 'outfall']
        ]
    },

    'drainage-map-4': {
        roads: [],
        infrastructure: [
            [15, 18, 'sewer-branch'],
            [16, 18, 'sewer-pipe'],
            [17, 18, 'sewer-pipe'],
            [18, 18, 'sewer-pipe'],
            [19, 18, 'inspection-chamber'],
            [20, 18, 'sewer-pipe'],
            [21, 18, 'sewer-outfall'],
            [18, 17, 'manhole']
        ]
    },

    'drainage-map-5': {
        roads: [],
        infrastructure: [
            [14, 18, 'drain'],
            [15, 18, 'storm-pipe'],
            [16, 18, 'storm-pipe'],
            [17, 18, 'storm-pipe'],
            [18, 18, 'storm-pipe'],
            [19, 18, 'outfall'],
            [14, 22, 'sewer-branch'],
            [15, 22, 'sewer-pipe'],
            [16, 22, 'sewer-pipe'],
            [17, 22, 'inspection-chamber'],
            [18, 22, 'sewer-pipe'],
            [19, 22, 'sewer-outfall']
        ]
    }
};

export function getLevelMap(mapId) {
    return LEVEL_MAPS[mapId] ?? null;
}
