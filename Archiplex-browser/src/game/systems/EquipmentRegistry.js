// Central catalog registry for all placeable equipment, roads, drainage, sewer, and misc assets
// Real-world proportional scaling relative to a 2-grid-wide (64px) two-lane road:
//   - Cars are ~17x9.5px, Buses ~26x11px, Trucks ~28x11.5px
//   - Traffic lights, signs, houses, buildings, trees, catch basins, and pipes are scaled to match!
// Layering system:
//   - 'ground'  (depth -9.5): concrete/grass base tiles
//   - 'pipe'    (depth 2.8):  underground sewer & storm pipes, culverts, fittings, outfalls
//   - 'surface' (depth 4.5):  catch basins, drains, channels, manholes, inspection chambers (ON TOP of pipes!)
//   - 'prop'    (depth 6-7):  traffic lights, signs, barriers, houses, buildings, trees, workers, people

const E = name => `/assets/ARCHIPLEX_ELMTS/${encodeURIComponent(name)}`;
const A = name => `/assets/ARCHI/${encodeURIComponent(name)}`;

export const CATALOG_CATEGORIES = [
    { id: 'roads', label: 'ROADS' },
    { id: 'drainage', label: 'DRAINAGE' },
    { id: 'sewer', label: 'SEWER' },
    { id: 'misc', label: 'MISC' },
    { id: 'tools', label: 'TOOLS' }
];

export const CATALOG_ITEMS = [
    // ------------------------------------------------------------------
    // ROADS (road pieces + proportional traffic control, signs, barriers)
    // ------------------------------------------------------------------
    { id: 'road-straight',       category: 'roads', label: 'STRAIGHT',      image: E('straight road.png'),       isRoadNetwork: true, sfxPlace: 'road_place', sfxDelete: 'road_delete' },
    { id: 'road-turn',           category: 'roads', label: 'TURN',          image: E('turn road.png'),           isRoadNetwork: true, sfxPlace: 'road_place', sfxDelete: 'road_delete' },
    { id: 'road-t-intersection', category: 'roads', label: 'T-JUNCTION',    image: E('T-intersection.png'),      isRoadNetwork: true, sfxPlace: 'road_place', sfxDelete: 'road_delete' },
    { id: 'road-intersection',   category: 'roads', label: 'CROSSROAD',     image: E('intersection.png'),        isRoadNetwork: true, sfxPlace: 'road_place', sfxDelete: 'road_delete' },
    { id: 'eq-traffic-light',    category: 'roads', label: 'TRAFFIC LIGHT', image: E('traffic light .png'),      layer: 'prop',    scaleW: 1.6,  scaleH: 2.8,  depth: 6.8, sfxPlace: 'road_place', sfxDelete: 'road_delete', behavior: 'traffic-light' },
    { id: 'eq-stop-sign',        category: 'roads', label: 'STOP SIGN',     image: E('stop sign.png'),           layer: 'prop',    scaleW: 1.15, scaleH: 1.65, depth: 6.6, sfxPlace: 'road_place', sfxDelete: 'road_delete', behavior: 'stop-sign' },
    { id: 'eq-ped-sign',         category: 'roads', label: 'PED SIGN',      image: E('pedestrian sign.png'),     layer: 'prop',    scaleW: 1.15, scaleH: 1.65, depth: 6.6, sfxPlace: 'road_place', sfxDelete: 'road_delete', behavior: 'slow-zone', speedFactor: 0.70 },
    { id: 'eq-no-entry',         category: 'roads', label: 'NO ENTRY',      image: E('no entry.png'),            layer: 'prop',    scaleW: 1.15, scaleH: 1.65, depth: 6.6, sfxPlace: 'road_place', sfxDelete: 'road_delete', behavior: 'block' },
    { id: 'eq-no-parking',       category: 'roads', label: 'NO PARKING',    image: A('no parking.png'),          layer: 'prop',    scaleW: 1.15, scaleH: 1.65, depth: 6.6, sfxPlace: 'road_place', sfxDelete: 'road_delete', behavior: 'slow-zone', speedFactor: 0.85 },
    { id: 'eq-u-turn',           category: 'roads', label: 'U-TURN',        image: E('u turn.png'),              layer: 'prop',    scaleW: 1.15, scaleH: 1.65, depth: 6.6, sfxPlace: 'road_place', sfxDelete: 'road_delete', behavior: 'slow-zone', speedFactor: 0.80 },
    { id: 'eq-straight-ahead',   category: 'roads', label: 'GO STRAIGHT',   image: E('straight ahead.png'),      layer: 'prop',    scaleW: 1.15, scaleH: 1.65, depth: 6.6, sfxPlace: 'road_place', sfxDelete: 'road_delete' },
    { id: 'eq-left-sign',        category: 'roads', label: 'LEFT SIGN',     image: E('left sign.png'),           layer: 'prop',    scaleW: 1.15, scaleH: 1.65, depth: 6.6, sfxPlace: 'road_place', sfxDelete: 'road_delete', behavior: 'slow-zone', speedFactor: 0.85 },
    { id: 'eq-right-sign',       category: 'roads', label: 'RIGHT SIGN',    image: E('right sign.png'),          layer: 'prop',    scaleW: 1.15, scaleH: 1.65, depth: 6.6, sfxPlace: 'road_place', sfxDelete: 'road_delete', behavior: 'slow-zone', speedFactor: 0.85 },
    { id: 'eq-ped-lane',         category: 'roads', label: 'PED LANE',      image: E('pedestrian lane.png'),     layer: 'surface', scaleW: 2.0,  scaleH: 1.25, depth: 2.4, sfxPlace: 'road_place', sfxDelete: 'road_delete', behavior: 'slow-zone', speedFactor: 0.65, objectiveType: 'pedestrian' },
    { id: 'eq-hump',             category: 'roads', label: 'SPEED HUMP',    image: E('hump.png'),                layer: 'surface', scaleW: 2.0,  scaleH: 1.0,  depth: 2.4, sfxPlace: 'road_place', sfxDelete: 'road_delete', behavior: 'slow-zone', speedFactor: 0.40, objectiveType: 'hump' },
    { id: 'eq-delineator',       category: 'roads', label: 'DELINEATOR',    image: E('road dillineator.png'),    layer: 'prop',    scaleW: 0.8,  scaleH: 1.35, depth: 6.4, sfxPlace: 'road_place', sfxDelete: 'road_delete', behavior: 'slow-zone', speedFactor: 0.85 },
    { id: 'eq-barricade',        category: 'roads', label: 'BARRICADE',     image: E('traffic barricade.png'),   layer: 'prop',    scaleW: 2.0,  scaleH: 1.2,  depth: 6.5, sfxPlace: 'road_place', sfxDelete: 'road_delete', behavior: 'block' },
    { id: 'eq-bollard',          category: 'roads', label: 'BOLLARD',       image: E('traffic bollard.png'),     layer: 'prop',    scaleW: 0.85, scaleH: 1.25, depth: 6.4, sfxPlace: 'road_place', sfxDelete: 'road_delete', behavior: 'slow-zone', speedFactor: 0.65 },
    { id: 'eq-cones',            category: 'roads', label: 'CONES',         image: E('traffic cones.png'),       layer: 'prop',    scaleW: 1.0,  scaleH: 1.15, depth: 6.4, sfxPlace: 'road_place', sfxDelete: 'road_delete', behavior: 'slow-zone', speedFactor: 0.60 },
    { id: 'eq-barrier-1',        category: 'roads', label: 'BARRIER 1',     image: E('metal crash barrier.png'), layer: 'prop',    scaleW: 2.2,  scaleH: 1.1,  depth: 6.5, sfxPlace: 'road_place', sfxDelete: 'road_delete', behavior: 'block' },
    { id: 'eq-barrier-2',        category: 'roads', label: 'BARRIER 2',     image: E('metal crash barrier 2.png'),layer: 'prop',   scaleW: 2.2,  scaleH: 1.1,  depth: 6.5, sfxPlace: 'road_place', sfxDelete: 'road_delete', behavior: 'block' },
    { id: 'eq-traffic-maint',    category: 'roads', label: 'MAINTENANCE',   image: E('traffic maintenance.png'), layer: 'prop',    scaleW: 1.8,  scaleH: 1.8,  depth: 6.7, sfxPlace: 'repair',     sfxDelete: 'road_delete', behavior: 'slow-zone', speedFactor: 0.55 },

    // ------------------------------------------------------------------
    // DRAINAGE (surface inlets stand ON TOP of underground pipes!)
    // ------------------------------------------------------------------
    { id: 'catch-basin',         category: 'drainage', label: 'CATCH BASIN',  image: E('catch basin.png'),               layer: 'surface', scaleW: 1.35, scaleH: 1.35, depth: 4.5, sfxPlace: 'pipe_place', sfxDelete: 'pipe_delete', objectiveType: 'catch-basin' },
    { id: 'drainage-channel',    category: 'drainage', label: 'CHANNEL',      image: E('drainage channel.png'),          layer: 'surface', scaleW: 1.5,  scaleH: 1.3,  depth: 4.4, sfxPlace: 'pipe_place', sfxDelete: 'pipe_delete', objectiveType: 'drainage-channel' },
    { id: 'drain',               category: 'drainage', label: 'ROADSIDE DR.', image: E('roadside drainage channel.png'), layer: 'surface', scaleW: 1.5,  scaleH: 1.3,  depth: 4.4, sfxPlace: 'pipe_place', sfxDelete: 'pipe_delete', objectiveType: 'drain' },
    { id: 'storm-pipe',          category: 'drainage', label: 'STORM PIPE',   image: E('stormwater pipe.png'),           layer: 'pipe',    scaleW: 1.6,  scaleH: 1.25, depth: 2.8, sfxPlace: 'pipe_place', sfxDelete: 'pipe_delete', objectiveType: 'storm-pipe' },
    { id: 'eq-culvert',          category: 'drainage', label: 'CULVERT',      image: E('culvert undergound.png'),        layer: 'pipe',    scaleW: 1.7,  scaleH: 1.35, depth: 2.8, sfxPlace: 'pipe_place', sfxDelete: 'pipe_delete' },
    { id: 'eq-pipe-elbow',       category: 'drainage', label: 'PIPE ELBOW',   image: E('pipe elbow.png'),                layer: 'pipe',    scaleW: 1.35, scaleH: 1.35, depth: 2.8, sfxPlace: 'pipe_place', sfxDelete: 'pipe_delete' },
    { id: 'eq-pipe-tee',         category: 'drainage', label: 'PIPE TEE',     image: E('pipe tee.png'),                  layer: 'pipe',    scaleW: 1.45, scaleH: 1.45, depth: 2.8, sfxPlace: 'pipe_place', sfxDelete: 'pipe_delete' },
    { id: 'eq-cross-pipe',       category: 'drainage', label: 'CROSS PIPE',   image: E('cross pipe.png'),                layer: 'pipe',    scaleW: 1.45, scaleH: 1.45, depth: 2.8, sfxPlace: 'pipe_place', sfxDelete: 'pipe_delete' },
    { id: 'eq-pipe-reducer',     category: 'drainage', label: 'REDUCER',      image: E('pipe reducer.png'),              layer: 'pipe',    scaleW: 1.35, scaleH: 1.15, depth: 2.8, sfxPlace: 'pipe_place', sfxDelete: 'pipe_delete' },
    { id: 'eq-pipe-cap',         category: 'drainage', label: 'END CAP',      image: E('pipe end cap.png'),              layer: 'pipe',    scaleW: 1.1,  scaleH: 1.1,  depth: 2.8, sfxPlace: 'pipe_place', sfxDelete: 'pipe_delete' },
    { id: 'eq-pipe-inspect',     category: 'drainage', label: 'INSP. CHANNEL',image: E('pipe inspection channel.png'),   layer: 'surface', scaleW: 1.5,  scaleH: 1.3,  depth: 4.5, sfxPlace: 'pipe_place', sfxDelete: 'pipe_delete' },
    { id: 'outfall',             category: 'drainage', label: 'OUTFALL',      image: E('sewer outfall.png'),             layer: 'pipe',    scaleW: 1.8,  scaleH: 1.5,  depth: 3.1, sfxPlace: 'pipe_place', sfxDelete: 'pipe_delete', objectiveType: 'outfall' },

    // ------------------------------------------------------------------
    // SEWER (pipes underneath, catch basins & manholes ON TOP!)
    // ------------------------------------------------------------------
    { id: 'sewer-pipe',          category: 'sewer', label: 'MAIN SEWER',    image: E('main sewer.png'),             layer: 'pipe',    scaleW: 1.7,  scaleH: 1.35, depth: 2.8, sfxPlace: 'pipe_place', sfxDelete: 'pipe_delete', objectiveType: 'sewer-pipe' },
    { id: 'sewer-branch',        category: 'sewer', label: 'SEWER BRANCH',  image: E('sewer branch.png'),           layer: 'pipe',    scaleW: 1.55, scaleH: 1.25, depth: 2.8, sfxPlace: 'pipe_place', sfxDelete: 'pipe_delete', objectiveType: 'sewer-branch' },
    { id: 'sewer-storm-pipe',    category: 'sewer', label: 'STORM PIPE',    image: E('stormwater pipe.png'),        layer: 'pipe',    scaleW: 1.6,  scaleH: 1.25, depth: 2.8, sfxPlace: 'pipe_place', sfxDelete: 'pipe_delete', objectiveType: 'storm-pipe' },
    { id: 'sewer-catch-basin',   category: 'sewer', label: 'CATCH BASIN',   image: E('catch basin.png'),            layer: 'surface', scaleW: 1.35, scaleH: 1.35, depth: 4.5, sfxPlace: 'pipe_place', sfxDelete: 'pipe_delete', objectiveType: 'catch-basin' },
    { id: 'manhole',             category: 'sewer', label: 'MANHOLE',       image: E('manhole.png'),                layer: 'surface', scaleW: 1.25, scaleH: 1.25, depth: 4.6, sfxPlace: 'pipe_place', sfxDelete: 'pipe_delete', objectiveType: 'manhole' },
    { id: 'eq-ug-manhole',       category: 'sewer', label: 'UG MANHOLE',    image: E('undergrounf manhole.png'),    layer: 'surface', scaleW: 1.4,  scaleH: 1.4,  depth: 4.6, sfxPlace: 'pipe_place', sfxDelete: 'pipe_delete' },
    { id: 'inspection-chamber',  category: 'sewer', label: 'INSPECTION',    image: E('inspection chamber.png'),     layer: 'surface', scaleW: 1.4,  scaleH: 1.4,  depth: 4.6, sfxPlace: 'pipe_place', sfxDelete: 'pipe_delete', objectiveType: 'inspection-chamber' },
    { id: 'eq-sewer-maint',      category: 'sewer', label: 'MAINTENANCE',   image: E('sewer maintenace.png'),       layer: 'prop',    scaleW: 1.8,  scaleH: 1.8,  depth: 6.7, sfxPlace: 'repair',     sfxDelete: 'pipe_delete', behavior: 'slow-zone', speedFactor: 0.55 },
    { id: 'sewer-outfall',       category: 'sewer', label: 'OUTFALL 1',     image: E('sewer outfall.png'),          layer: 'pipe',    scaleW: 1.8,  scaleH: 1.5,  depth: 3.1, sfxPlace: 'pipe_place', sfxDelete: 'pipe_delete', objectiveType: 'sewer-outfall' },
    { id: 'eq-sewer-outfall-2',  category: 'sewer', label: 'OUTFALL 2',     image: E('sewer outfall 2.png'),        layer: 'pipe',    scaleW: 1.8,  scaleH: 1.5,  depth: 3.1, sfxPlace: 'pipe_place', sfxDelete: 'pipe_delete', objectiveType: 'sewer-outfall' },

    // ------------------------------------------------------------------
    // MISC (houses, buildings, nature, people scaled proportionally)
    // ------------------------------------------------------------------
    { id: 'misc-house-1',        category: 'misc', label: 'HOUSE 1',       image: E('house.png'),                 layer: 'prop',   scaleW: 4.2,  scaleH: 4.0,  depth: 7.2, sfxPlace: 'repair',     sfxDelete: 'road_delete' },
    { id: 'misc-house-2',        category: 'misc', label: 'HOUSE 2',       image: E('house_2.png'),               layer: 'prop',   scaleW: 4.2,  scaleH: 4.0,  depth: 7.2, sfxPlace: 'repair',     sfxDelete: 'road_delete' },
    { id: 'misc-house-w1',       category: 'misc', label: 'HOUSE 3',       image: A('house.webp'),                layer: 'prop',   scaleW: 4.2,  scaleH: 4.0,  depth: 7.2, sfxPlace: 'repair',     sfxDelete: 'road_delete' },
    { id: 'misc-house-w2',       category: 'misc', label: 'HOUSE 4',       image: A('house (2).webp'),            layer: 'prop',   scaleW: 4.2,  scaleH: 4.0,  depth: 7.2, sfxPlace: 'repair',     sfxDelete: 'road_delete' },
    { id: 'misc-house-w3',       category: 'misc', label: 'HOUSE 5',       image: A('house (3).webp'),            layer: 'prop',   scaleW: 4.2,  scaleH: 4.0,  depth: 7.2, sfxPlace: 'repair',     sfxDelete: 'road_delete' },
    { id: 'misc-bldg-1',         category: 'misc', label: 'BUILDING 1',    image: E('building.png'),              layer: 'prop',   scaleW: 4.6,  scaleH: 5.4,  depth: 7.4, sfxPlace: 'repair',     sfxDelete: 'road_delete' },
    { id: 'misc-bldg-2',         category: 'misc', label: 'BUILDING 2',    image: E('building 2.png'),            layer: 'prop',   scaleW: 4.6,  scaleH: 5.4,  depth: 7.4, sfxPlace: 'repair',     sfxDelete: 'road_delete' },
    { id: 'misc-bldg-3',         category: 'misc', label: 'BUILDING 3',    image: E('building 3.png'),            layer: 'prop',   scaleW: 4.6,  scaleH: 5.4,  depth: 7.4, sfxPlace: 'repair',     sfxDelete: 'road_delete' },
    { id: 'misc-bldg-p',         category: 'misc', label: 'TOWER',         image: E('building perspective.png'),  layer: 'prop',   scaleW: 4.8,  scaleH: 6.0,  depth: 7.5, sfxPlace: 'repair',     sfxDelete: 'road_delete' },
    { id: 'misc-hydrant',        category: 'misc', label: 'HYDRANT',       image: A('fire hydrant.png'),          layer: 'prop',   scaleW: 0.9,  scaleH: 1.2,  depth: 6.2, sfxPlace: 'pipe_place', sfxDelete: 'pipe_delete' },
    { id: 'misc-tree',           category: 'misc', label: 'TREE',          image: E('tree.png'),                  layer: 'prop',   scaleW: 3.2,  scaleH: 3.8,  depth: 6.8, sfxPlace: 'click',      sfxDelete: 'road_delete' },
    { id: 'misc-bush',           category: 'misc', label: 'BUSH',          image: E('bush.png'),                  layer: 'prop',   scaleW: 1.6,  scaleH: 1.15, depth: 5.5, sfxPlace: 'click',      sfxDelete: 'road_delete' },
    { id: 'misc-grass-tuft',     category: 'misc', label: 'GRASS TUFT',    image: E('grass tuft.png'),            layer: 'prop',   scaleW: 0.95, scaleH: 0.95, depth: 3.2, sfxPlace: 'click',      sfxDelete: 'road_delete' },
    { id: 'misc-grass-low',      category: 'misc', label: 'GRASS LOW',     image: E('grass low.png'),             layer: 'prop',   scaleW: 0.95, scaleH: 0.95, depth: 3.2, sfxPlace: 'click',      sfxDelete: 'road_delete' },
    { id: 'misc-bunch-grass',    category: 'misc', label: 'TALL GRASS',    image: E('bunch grass.png'),           layer: 'prop',   scaleW: 1.35, scaleH: 1.0,  depth: 3.2, sfxPlace: 'click',      sfxDelete: 'road_delete' },
    { id: 'misc-flowers',        category: 'misc', label: 'FLOWERS',       image: E('flowers.png'),               layer: 'prop',   scaleW: 1.0,  scaleH: 1.0,  depth: 3.2, sfxPlace: 'click',      sfxDelete: 'road_delete' },
    { id: 'misc-rock-1',         category: 'misc', label: 'ROCK 1',        image: E('rock.png'),                  layer: 'prop',   scaleW: 1.5,  scaleH: 1.2,  depth: 5.2, sfxPlace: 'road_place', sfxDelete: 'road_delete' },
    { id: 'misc-rock-2',         category: 'misc', label: 'ROCK 2',        image: E('rock 2.png'),                layer: 'prop',   scaleW: 1.5,  scaleH: 1.2,  depth: 5.2, sfxPlace: 'road_place', sfxDelete: 'road_delete' },
    { id: 'misc-man',            category: 'misc', label: 'MAN',           image: E('man.png'),                   layer: 'prop',   scaleW: 0.9,  scaleH: 1.55, depth: 6.4, sfxPlace: 'click',      sfxDelete: 'click_return' },
    { id: 'misc-woman',          category: 'misc', label: 'WOMAN',         image: E('woman.png'),                 layer: 'prop',   scaleW: 0.9,  scaleH: 1.55, depth: 6.4, sfxPlace: 'click',      sfxDelete: 'click_return' },
    { id: 'misc-child',          category: 'misc', label: 'CHILD',         image: E('child.png'),                 layer: 'prop',   scaleW: 0.78, scaleH: 1.25, depth: 6.4, sfxPlace: 'click',      sfxDelete: 'click_return' },
    { id: 'misc-concrete',       category: 'misc', label: 'CONCRETE',      image: E('base concrete.png'),         layer: 'ground', scaleW: 1.0,  scaleH: 1.0,  depth: -9.5, sfxPlace: 'road_place', sfxDelete: 'road_delete' },
    { id: 'misc-grass-tile',     category: 'misc', label: 'GRASS TILE',    image: E('base grass_flat.png'),       layer: 'ground', scaleW: 1.0,  scaleH: 1.0,  depth: -9.5, sfxPlace: 'click',      sfxDelete: 'road_delete' },

    // ------------------------------------------------------------------
    // TOOLS
    // ------------------------------------------------------------------
    { id: 'remove',              category: 'tools', label: 'REMOVE',       image: null,                           icon: '🗑️', sfxPlace: 'road_delete', sfxDelete: 'road_delete' }
];

export const CATALOG_BY_ID = new Map(CATALOG_ITEMS.map(item => [item.id, item]));

export function getCatalogItem(id) {
    return CATALOG_BY_ID.get(id) || null;
}

export function getCatalogItemsByCategory(category) {
    return CATALOG_ITEMS.filter(item => item.category === category);
}
