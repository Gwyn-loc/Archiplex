
export function worldToTile(worldX, worldY, tileSize) {
    return {
        x: Math.floor(worldX / tileSize),
        y: Math.floor(worldY / tileSize)
    };
}

export function tileToWorld(tileX, tileY, tileSize) {
    return {
        x: tileX * tileSize,
        y: tileY * tileSize
    };
}

export function isWithinWorld(
    tileX,
    tileY,
    worldWidth,
    worldHeight,
    tileSize
) {
    const columns = worldWidth / tileSize;
    const rows = worldHeight / tileSize;

    return (
        tileX >= 0 &&
        tileY >= 0 &&
        tileX < columns &&
        tileY < rows
    );
}
