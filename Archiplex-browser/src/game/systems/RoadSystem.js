
export default class RoadSystem {
    constructor(scene, tileSize) {
        this.scene = scene;
        this.tileSize = tileSize;
        this.roads = new Map();
<<<<<<< Updated upstream
=======
        this.nextGroupId = 1;
>>>>>>> Stashed changes

        this.DIRECTIONS = {
            NORTH: 1,
            EAST: 2,
            SOUTH: 4,
            WEST: 8
        };

        this.createRoadTextures();
    }

    createRoadTextures() {
        for (let mask = 0; mask < 16; mask++) {
            this.createTexture('road', mask);
            this.createTexture('pedestrian', mask);
            this.createTexture('hump', mask, 0);
            this.createTexture('hump', mask, 1);
        }
    }

    createTexture(type, mask, rotation = 0) {
        const key = type === 'hump'
            ? `road-hump-${mask}-${rotation}`
            : `road-${type}-${mask}`;

        if (this.scene.textures.exists(key)) return;

        const size = this.tileSize;
        const center = size / 2;

        const texture = this.scene.textures.createCanvas(
            key,
            size,
            size
        );

        if (!texture) {
            throw new Error(`Could not create road texture: ${key}`);
        }

        const context = texture.getContext();
        context.imageSmoothingEnabled = false;
        context.clearRect(0, 0, size, size);

        const width = Math.round(size * 0.62);

        context.fillStyle = type === 'pedestrian'
            ? '#686b63'
            : '#353b3b';

        this.drawShape(context, mask, width + 4, center);

        context.fillStyle = type === 'pedestrian'
            ? '#aaa99a'
            : '#555b5b';

        this.drawShape(context, mask, width, center);

        if (type === 'road') {
            this.drawAsphaltDetails(context, mask, size);
            this.drawRoadMarkings(context, mask, center, size);
        }

        if (type === 'pedestrian') {
            this.drawWalkwayDetails(context, size);
        }

        if (type === 'hump') {
            this.drawHumpDetails(context, center, width, rotation);
        }

        texture.refresh();
    }

    drawShape(context, mask, width, center) {
        const half = width / 2;
        const size = this.tileSize;

        context.fillRect(
            center - half,
            center - half,
            width,
            width
        );

        if (mask & this.DIRECTIONS.NORTH) {
            context.fillRect(center - half, 0, width, center);
        }

        if (mask & this.DIRECTIONS.EAST) {
            context.fillRect(center, center - half, center, width);
        }

        if (mask & this.DIRECTIONS.SOUTH) {
            context.fillRect(center - half, center, width, center);
        }

        if (mask & this.DIRECTIONS.WEST) {
            context.fillRect(0, center - half, center, width);
        }
    }

    drawAsphaltDetails(context, mask, size) {
        let seed = 92741 + mask * 173;

        const random = () => {
            seed = (seed * 16807) % 2147483647;
            return (seed - 1) / 2147483646;
        };

        for (let i = 0; i < 65; i++) {
            const x = Math.floor(random() * size);
            const y = Math.floor(random() * size);

            if (context.getImageData(x, y, 1, 1).data[3] === 0) {
                continue;
            }

            context.fillStyle = random() < 0.5
                ? '#484e4e'
                : '#686e6e';

            context.fillRect(x, y, 1, 1);
        }
    }

    drawRoadMarkings(context, mask, center, size) {
        const d = this.DIRECTIONS;

        context.save();
        context.strokeStyle = '#d7c77b';
        context.lineWidth = 1;
        context.setLineDash([3, 4]);

        if ((mask & d.EAST) && (mask & d.WEST)) {
            context.beginPath();
            context.moveTo(0, center);
            context.lineTo(size, center);
            context.stroke();
        }

        if ((mask & d.NORTH) && (mask & d.SOUTH)) {
            context.beginPath();
            context.moveTo(center, 0);
            context.lineTo(center, size);
            context.stroke();
        }

        context.restore();
    }

    drawWalkwayDetails(context, size) {
        context.save();
        context.strokeStyle = '#85877d';
        context.lineWidth = 1;

        for (let position = 4; position < size; position += 8) {
            context.beginPath();
            context.moveTo(0, position);
            context.lineTo(size, position);
            context.stroke();
        }

        context.restore();
    }

    drawHumpDetails(context, center, width, rotation) {
        context.save();

        const half = width / 2;

        if (rotation === 0) {
            context.fillStyle = '#333333';
            context.fillRect(center - 4, center - half, 8, width);

            for (let y = center - half; y < center + half; y += 8) {
                context.fillStyle = '#e0bd43';
                context.fillRect(center - 3, y, 6, 4);
            }
        } else {
            context.fillStyle = '#333333';
            context.fillRect(center - half, center - 4, width, 8);

            for (let x = center - half; x < center + half; x += 8) {
                context.fillStyle = '#e0bd43';
                context.fillRect(x, center - 3, 4, 6);
            }
        }

        context.restore();
    }

    getConnectionGroup(type) {
<<<<<<< Updated upstream
        if (type === 'road' || type === 'hump') return 'road';
=======
        if (type === 'road' || type === 'hump' || (type && type.startsWith('road-'))) return 'road';
>>>>>>> Stashed changes
        if (type === 'pedestrian') return 'pedestrian';
        return null;
    }

    canConnect(first, second) {
        if (!first || !second) return false;

        const firstGroup = this.getConnectionGroup(first.type);
        const secondGroup = this.getConnectionGroup(second.type);

        return firstGroup !== null && firstGroup === secondGroup;
    }

    getConnectionMask(tileX, tileY) {
        const current = this.roads.get(`${tileX},${tileY}`);

        if (!current) return 0;

        const neighbors = [
            { x: tileX, y: tileY - 1, direction: this.DIRECTIONS.NORTH },
            { x: tileX + 1, y: tileY, direction: this.DIRECTIONS.EAST },
            { x: tileX, y: tileY + 1, direction: this.DIRECTIONS.SOUTH },
            { x: tileX - 1, y: tileY, direction: this.DIRECTIONS.WEST }
        ];

        let mask = 0;

        for (const neighbor of neighbors) {
            const adjacent = this.roads.get(`${neighbor.x},${neighbor.y}`);

            if (this.canConnect(current, adjacent)) {
                mask |= neighbor.direction;
            }
        }

        return mask;
    }

    getRoadType(mask) {
        const directions = Object.values(this.DIRECTIONS);
        const count = directions.filter(direction => mask & direction).length;

        if (count === 0) return 'isolated';
        if (count === 1) return 'dead-end';

        if (count === 2) {
            return mask === 5 || mask === 10
                ? 'straight'
                : 'corner';
        }

        if (count === 3) return 't-junction';
        if (count === 4) return 'four-way';

        return 'isolated';
    }

    getTextureKey(road) {
        if (road.type === 'hump') {
            return `road-hump-${road.mask}-${road.rotation}`;
        }

        return `road-${road.type}-${road.mask}`;
    }

<<<<<<< Updated upstream
    placeAt(tileX, tileY, type = 'road', rotation = 0) {
        if (!['road', 'pedestrian', 'hump'].includes(type)) {
            return false;
        }

        const key = `${tileX},${tileY}`;
        const existing = this.roads.get(key);
        const normalizedRotation = type === 'hump'
            ? Math.abs(rotation) % 2
            : 0;

        if (
            existing &&
            existing.type === type &&
            existing.rotation === normalizedRotation
        ) {
            return false;
        }

        if (existing?.sprite) {
            existing.sprite.destroy();
        }

        this.roads.set(key, {
            x: tileX,
            y: tileY,
            type,
            rotation: normalizedRotation,
            mask: 0,
            connectionType: 'isolated',
            sprite: null
        });

        this.updateRoadsAround(tileX, tileY);
        return true;
=======
    rotateOffset([ox, oy], rot) {
        if (rot === 1) return [-oy, ox];
        if (rot === 2) return [-ox, -oy];
        if (rot === 3) return [oy, -ox];
        return [ox, oy];
    }

    rotateMask(mask, rot) {
        if (mask == null) return null;
        let m = mask;
        for (let i = 0; i < rot; i++) {
            let next = 0;
            if (m & this.DIRECTIONS.NORTH) next |= this.DIRECTIONS.EAST;
            if (m & this.DIRECTIONS.EAST) next |= this.DIRECTIONS.SOUTH;
            if (m & this.DIRECTIONS.SOUTH) next |= this.DIRECTIONS.WEST;
            if (m & this.DIRECTIONS.WEST) next |= this.DIRECTIONS.NORTH;
            m = next;
        }
        return m;
    }

    getStampForPlacement(type, rotation = 0) {
        const normalizedRotation = type === 'hump'
            ? Math.abs(Math.round(rotation / 90)) % 2
            : type && type.startsWith('road-')
                ? ((Math.round(rotation / 90) % 4) + 4) % 4
                : 0;

        let stamp = [{ ox: 0, oy: 0, fixedMask: null }];
        if (type === 'road-straight') {
            stamp = [
                {
                    ox: 0,
                    oy: 0,
                    fixedMask: this.DIRECTIONS.EAST | this.DIRECTIONS.WEST
                }
            ];
        } else if (type === 'road-turn') {
            stamp = [
                { ox: 0, oy: 0, fixedMask: this.DIRECTIONS.WEST | this.DIRECTIONS.SOUTH },
                { ox: -1, oy: 0, fixedMask: this.DIRECTIONS.EAST | this.DIRECTIONS.WEST },
                { ox: 0, oy: 1, fixedMask: this.DIRECTIONS.NORTH | this.DIRECTIONS.SOUTH }
            ];
        } else if (type === 'road-t-intersection') {
            stamp = [
                { ox: 0, oy: -2, fixedMask: this.DIRECTIONS.NORTH | this.DIRECTIONS.SOUTH },
                { ox: 0, oy: -1, fixedMask: this.DIRECTIONS.NORTH | this.DIRECTIONS.SOUTH },
                { ox: 0, oy: 0, fixedMask: 7 }, // N + E + S
                { ox: 0, oy: 1, fixedMask: this.DIRECTIONS.NORTH | this.DIRECTIONS.SOUTH },
                { ox: 0, oy: 2, fixedMask: this.DIRECTIONS.NORTH | this.DIRECTIONS.SOUTH },
                { ox: 1, oy: 0, fixedMask: this.DIRECTIONS.EAST | this.DIRECTIONS.WEST },
                { ox: 2, oy: 0, fixedMask: this.DIRECTIONS.EAST | this.DIRECTIONS.WEST }
            ];
        } else if (type === 'road-intersection') {
            stamp = [
                { ox: 0, oy: -2, fixedMask: this.DIRECTIONS.NORTH | this.DIRECTIONS.SOUTH },
                { ox: 0, oy: -1, fixedMask: this.DIRECTIONS.NORTH | this.DIRECTIONS.SOUTH },
                { ox: 0, oy: 0, fixedMask: 15 },
                { ox: 0, oy: 1, fixedMask: this.DIRECTIONS.NORTH | this.DIRECTIONS.SOUTH },
                { ox: 0, oy: 2, fixedMask: this.DIRECTIONS.NORTH | this.DIRECTIONS.SOUTH },
                { ox: -2, oy: 0, fixedMask: this.DIRECTIONS.EAST | this.DIRECTIONS.WEST },
                { ox: -1, oy: 0, fixedMask: this.DIRECTIONS.EAST | this.DIRECTIONS.WEST },
                { ox: 1, oy: 0, fixedMask: this.DIRECTIONS.EAST | this.DIRECTIONS.WEST },
                { ox: 2, oy: 0, fixedMask: this.DIRECTIONS.EAST | this.DIRECTIONS.WEST }
            ];
        }

        return {
            normalizedRotation,
            tiles: stamp.map(item => {
                const [rx, ry] = type && type.startsWith('road-')
                    ? this.rotateOffset([item.ox, item.oy], normalizedRotation)
                    : [item.ox, item.oy];
                return {
                    ox: rx,
                    oy: ry,
                    fixedMask: this.rotateMask(item.fixedMask, normalizedRotation)
                };
            })
        };
    }

    placeAt(tileX, tileY, type = 'road', rotation = 0, skipAutoOrient = false) {
        const allowedTypes = [
            'road',
            'road-straight',
            'road-turn',
            'road-t-intersection',
            'road-intersection',
            'pedestrian',
            'hump'
        ];
        if (!allowedTypes.includes(type)) {
            return false;
        }

        let effectiveRotation = rotation;

        // Auto-orient turn road to connect with adjacent straight road or mirror an adjacent turn road
        if (!skipAutoOrient && type === 'road-turn' && rotation === 0) {
            const left = this.roads.get(`${tileX - 1},${tileY}`) || this.roads.get(`${tileX - 2},${tileY}`);
            const right = this.roads.get(`${tileX + 1},${tileY}`) || this.roads.get(`${tileX + 2},${tileY}`);
            const top = this.roads.get(`${tileX},${tileY - 1}`) || this.roads.get(`${tileX},${tileY - 2}`);
            const bottom = this.roads.get(`${tileX},${tileY + 1}`) || this.roads.get(`${tileX},${tileY + 2}`);

            let autoRot = 0;
            if (top && top.type === 'road-turn') {
                // Mirror vertically when placed below an existing turn road (W+S -> W+N, E+S -> E+N)
                autoRot = (top.rotation === 0) ? 1 : (top.rotation === 3) ? 2 : (top.rotation === 1) ? 0 : 3;
            } else if (bottom && bottom.type === 'road-turn') {
                // Mirror vertically when placed above an existing turn road
                autoRot = (bottom.rotation === 1) ? 0 : (bottom.rotation === 2) ? 3 : (bottom.rotation === 0) ? 1 : 2;
            } else if (left && left.type === 'road-turn') {
                // Mirror horizontally when placed to the right of an existing turn road
                autoRot = (left.rotation === 0) ? 3 : (left.rotation === 1) ? 2 : (left.rotation === 3) ? 0 : 1;
            } else if (right && right.type === 'road-turn') {
                // Mirror horizontally when placed to the left of an existing turn road
                autoRot = (right.rotation === 3) ? 0 : (right.rotation === 2) ? 1 : (right.rotation === 0) ? 3 : 2;
            } else if (left && !right) {
                autoRot = top && !bottom ? 1 : 0;
            } else if (right && !left) {
                autoRot = top && !bottom ? 2 : 3;
            } else if (top && !bottom) {
                autoRot = 1;
            } else if (bottom && !top) {
                autoRot = 0;
            }
            effectiveRotation = autoRot * 90;
        }

        const { normalizedRotation, tiles: stampTiles } = this.getStampForPlacement(type, effectiveRotation);

        let anyPlaced = false;
        const placedTiles = [];
        const groupId = stampTiles.length > 1 ? this.nextGroupId++ : null;

        for (const item of stampTiles) {
            const tx = tileX + item.ox;
            const ty = tileY + item.oy;
            if (tx < 0 || ty < 0) continue;

            const tKey = `${tx},${ty}`;
            const existing = this.roads.get(tKey);
            if (
                existing &&
                existing.type === type &&
                existing.rotation === normalizedRotation &&
                stampTiles.length === 1
            ) {
                continue;
            }
            this.destroyRoadSprites(existing);

            this.roads.set(tKey, {
                x: tx,
                y: ty,
                type,
                rotation: normalizedRotation,
                groupId,
                anchorX: tileX,
                anchorY: tileY,
                mask: 0,
                fixedMask: item.fixedMask,
                connectionType: 'isolated',
                sprite: null,
                curbSprite: null,
                whiteSprite: null,
                crosswalkSprite: null,
                barrierSprite: null
            });
            placedTiles.push([tx, ty]);
            anyPlaced = true;
        }

        for (const [tx, ty] of placedTiles) {
            this.updateRoadsAround(tx, ty);
        }

        return anyPlaced;
    }

    destroyRoadSprites(road) {
        if (!road) return;
        if (road.sprite) { road.sprite.destroy(); road.sprite = null; }
        if (road.curbSprite) { road.curbSprite.destroy(); road.curbSprite = null; }
        if (road.whiteSprite) { road.whiteSprite.destroy(); road.whiteSprite = null; }
        if (road.crosswalkSprite) { road.crosswalkSprite.destroy(); road.crosswalkSprite = null; }
        if (road.barrierSprite) { road.barrierSprite.destroy(); road.barrierSprite = null; }
    }

    removeGroupAt(tileX, tileY) {
        const key = `${tileX},${tileY}`;
        const target = this.roads.get(key);
        if (!target) return null;

        const { type, rotation, groupId, anchorX, anchorY } = target;
        const toRemove = [];

        if (groupId != null) {
            for (const [k, road] of this.roads.entries()) {
                if (road.groupId === groupId) {
                    toRemove.push([k, road]);
                }
            }
        } else {
            toRemove.push([key, target]);
        }

        for (const [k, road] of toRemove) {
            this.destroyRoadSprites(road);
            this.roads.delete(k);
        }

        for (const [, road] of toRemove) {
            this.updateRoadsAround(road.x, road.y);
        }

        return {
            type,
            rotation,
            anchorX: anchorX != null ? anchorX : tileX,
            anchorY: anchorY != null ? anchorY : tileY,
            removedCount: toRemove.length,
            removedTiles: toRemove.map(([, r]) => ({ x: r.x, y: r.y }))
        };
>>>>>>> Stashed changes
    }

    removeAt(tileX, tileY) {
        const key = `${tileX},${tileY}`;
        const road = this.roads.get(key);

        if (!road) return false;

<<<<<<< Updated upstream
        if (road.sprite) road.sprite.destroy();

=======
        if (road.groupId != null) {
            return Boolean(this.removeGroupAt(tileX, tileY));
        }

        this.destroyRoadSprites(road);
>>>>>>> Stashed changes
        this.roads.delete(key);
        this.updateRoadsAround(tileX, tileY);

        return true;
    }

    rotateAt(tileX, tileY) {
        const road = this.roads.get(`${tileX},${tileY}`);

        if (!road || road.type !== 'hump') return false;

        road.rotation = road.rotation === 0 ? 1 : 0;
        this.updateRoadsAround(tileX, tileY);

        return true;
    }

<<<<<<< Updated upstream
=======
    getSeamlessRoadTextures(mask) {
        const curbKey = `seamless-curb-v7-${mask}`;
        const whiteKey = `seamless-white-v7-${mask}`;
        const roadKey = `seamless-road-v7-${mask}`;
        const crosswalkKey = `seamless-crosswalk-v7-${mask}`;
        if (
            this.scene.textures.exists(curbKey) &&
            this.scene.textures.exists(whiteKey) &&
            this.scene.textures.exists(roadKey) &&
            this.scene.textures.exists(crosswalkKey)
        ) {
            return { curbKey, whiteKey, roadKey, crosswalkKey };
        }

        // 2 grids wide = 64x64 canvas; tile owns [16..48] along its axis
        const s = this.tileSize * 2;
        const c = s / 2;

        const hasN = Boolean(mask & this.DIRECTIONS.NORTH);
        const hasE = Boolean(mask & this.DIRECTIONS.EAST);
        const hasS = Boolean(mask & this.DIRECTIONS.SOUTH);
        const hasW = Boolean(mask & this.DIRECTIONS.WEST);
        const count = [hasN, hasE, hasS, hasW].filter(Boolean).length;

        const isCorner =
            count === 2 &&
            !(hasN && hasS) &&
            !(hasE && hasW);

        // Exact tangent-matched corner arc centered on the inner tile boundary
        const drawCornerBand = (ctx, hw, color) => {
            ctx.save();
            ctx.fillStyle = color;
            ctx.beginPath();
            if (hasW && hasS) {
                // Pivot (16, 48): outer radius 16 + hw
                ctx.moveTo(16, 32 - hw);
                ctx.arc(16, 48, 16 + hw, -Math.PI / 2, 0, false);
                ctx.lineTo(32 - hw, 48);
                ctx.lineTo(32 - hw, 32 + hw);
                ctx.lineTo(16, 32 + hw);
            } else if (hasW && hasN) {
                // Pivot (16, 16): outer radius 16 + hw
                ctx.moveTo(32 + hw, 16);
                ctx.arc(16, 16, 16 + hw, 0, Math.PI / 2, false);
                ctx.lineTo(16, 32 - hw);
                ctx.lineTo(32 - hw, 32 - hw);
                ctx.lineTo(32 - hw, 16);
            } else if (hasE && hasN) {
                // Pivot (48, 16): outer radius 16 + hw
                ctx.moveTo(48, 32 + hw);
                ctx.arc(48, 16, 16 + hw, Math.PI / 2, Math.PI, false);
                ctx.lineTo(32 + hw, 16);
                ctx.lineTo(32 + hw, 32 - hw);
                ctx.lineTo(48, 32 - hw);
            } else {
                // hasE && hasS: Pivot (48, 48)
                ctx.moveTo(32 - hw, 48);
                ctx.arc(48, 48, 16 + hw, Math.PI, Math.PI * 1.5, false);
                ctx.lineTo(48, 32 + hw);
                ctx.lineTo(32 + hw, 32 + hw);
                ctx.lineTo(32 + hw, 48);
            }
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        };

        const drawRoadPath = (ctx, lineW, color) => {
            const hw = lineW / 2;
            if (isCorner) {
                drawCornerBand(ctx, hw, color);
                return;
            }
            ctx.save();
            ctx.fillStyle = color;
            if (count === 1) {
                ctx.fillRect(16, c - hw, 32, lineW);
                if (hasN || hasS) {
                    ctx.clearRect(0, 0, s, s);
                    ctx.fillRect(c - hw, 16, lineW, 32);
                }
            } else {
                ctx.fillRect(c - hw, c - hw, lineW, lineW);
                if (hasN) ctx.fillRect(c - hw, 16, lineW, c - 16);
                if (hasS) ctx.fillRect(c - hw, c, lineW, 48 - c);
                if (hasW) ctx.fillRect(16, c - hw, c - 16, lineW);
                if (hasE) ctx.fillRect(c, c - hw, 48 - c, lineW);
                if (count === 0) ctx.fillRect(16, c - hw, 32, lineW);
            }
            ctx.restore();
        };

        // 1. Curb texture (outer black + dark gray curb)
        if (!this.scene.textures.exists(curbKey)) {
            const curbTex = this.scene.textures.createCanvas(curbKey, s, s);
            const cctx = curbTex.getContext();
            cctx.imageSmoothingEnabled = false;
            cctx.clearRect(0, 0, s, s);
            drawRoadPath(cctx, s - 4, '#000000');
            drawRoadPath(cctx, s - 8, '#5c5c5c');
            curbTex.refresh();
        }

        // 2. White edge stripe texture
        if (!this.scene.textures.exists(whiteKey)) {
            const whiteTex = this.scene.textures.createCanvas(whiteKey, s, s);
            const wctx = whiteTex.getContext();
            wctx.imageSmoothingEnabled = false;
            wctx.clearRect(0, 0, s, s);
            drawRoadPath(wctx, s - 12, '#ffffff');
            whiteTex.refresh();
        }

        // 3. Asphalt + clean dashed center lines + crosswalks texture
        if (!this.scene.textures.exists(roadKey)) {
            const roadTex = this.scene.textures.createCanvas(roadKey, s, s);
            const rctx = roadTex.getContext();
            rctx.imageSmoothingEnabled = false;
            rctx.clearRect(0, 0, s, s);
            drawRoadPath(rctx, s - 16, '#969696');

            // Subtle asphalt speckles
            rctx.fillStyle = '#808080';
            rctx.fillRect(c - 8, c - 6, 2, 2);
            rctx.fillRect(c + 6, c + 5, 2, 2);
            rctx.fillStyle = '#acacac';
            rctx.fillRect(c + 7, c - 7, 2, 2);
            rctx.fillRect(c - 7, c + 7, 2, 2);

            // Clean, aligned white dashed center lines
            rctx.save();
            rctx.strokeStyle = '#ffffff';
            rctx.lineWidth = 3;
            rctx.setLineDash([6, 6.5]);
            rctx.lineDashOffset = -1;
            if (isCorner) {
                rctx.beginPath();
                if (hasW && hasS) rctx.arc(16, 48, 16, -Math.PI / 2, 0, false);
                else if (hasW && hasN) rctx.arc(16, 16, 16, 0, Math.PI / 2, false);
                else if (hasE && hasN) rctx.arc(48, 16, 16, Math.PI / 2, Math.PI, false);
                else rctx.arc(48, 48, 16, Math.PI, Math.PI * 1.5, false);
                rctx.stroke();
            } else if (count >= 3) {
                // Crosswalks are rendered on their own top layer (depth 2.2) so neighbors never cover them
            } else {
                rctx.fillStyle = '#ffffff';
                if (hasN || hasS) {
                    rctx.fillRect(c - 1, 18, 3, 8);
                    rctx.fillRect(c - 1, 34, 3, 8);
                } else {
                    rctx.fillRect(18, c - 1, 8, 3);
                    rctx.fillRect(34, c - 1, 8, 3);
                }
            }
            rctx.restore();
            roadTex.refresh();
        }

        // 4. Dedicated crosswalk layer (depth 2.2) with crisp asphalt pad so stripes never clash with dashes
        if (!this.scene.textures.exists(crosswalkKey)) {
            const cwTex = this.scene.textures.createCanvas(crosswalkKey, s, s);
            const cwCtx = cwTex.getContext();
            cwCtx.imageSmoothingEnabled = false;
            cwCtx.clearRect(0, 0, s, s);
            if (count >= 3) {
                if (hasN) {
                    cwCtx.fillStyle = '#969696';
                    cwCtx.fillRect(10, 0, s - 20, 10);
                    cwCtx.fillStyle = '#ffffff';
                    for (let x = 12; x <= s - 15; x += 6) cwCtx.fillRect(x, 1, 3, 8);
                }
                if (hasS) {
                    cwCtx.fillStyle = '#969696';
                    cwCtx.fillRect(10, s - 10, s - 20, 10);
                    cwCtx.fillStyle = '#ffffff';
                    for (let x = 12; x <= s - 15; x += 6) cwCtx.fillRect(x, s - 9, 3, 8);
                }
                if (hasW) {
                    cwCtx.fillStyle = '#969696';
                    cwCtx.fillRect(0, 10, 10, s - 20);
                    cwCtx.fillStyle = '#ffffff';
                    for (let y = 12; y <= s - 15; y += 6) cwCtx.fillRect(1, y, 8, 3);
                }
                if (hasE) {
                    cwCtx.fillStyle = '#969696';
                    cwCtx.fillRect(s - 10, 10, 10, s - 20);
                    cwCtx.fillStyle = '#ffffff';
                    for (let y = 12; y <= s - 15; y += 6) cwCtx.fillRect(s - 9, y, 8, 3);
                }
            }
            cwTex.refresh();
        }

        return { curbKey, whiteKey, roadKey, crosswalkKey };
    }

    getAutoRoadVisual(road) {
        const rot = road.rotation || 0;
        let effectiveMask = road.fixedMask != null ? road.fixedMask : road.mask;

        if (road.type === 'road-straight') {
            effectiveMask = (rot % 2 === 0)
                ? (this.DIRECTIONS.EAST | this.DIRECTIONS.WEST)
                : (this.DIRECTIONS.NORTH | this.DIRECTIONS.SOUTH);
        } else if (road.fixedMask == null) {
            if (road.type === 'road-turn') {
                const turnMasks = [
                    this.DIRECTIONS.SOUTH | this.DIRECTIONS.WEST,
                    this.DIRECTIONS.NORTH | this.DIRECTIONS.WEST,
                    this.DIRECTIONS.NORTH | this.DIRECTIONS.EAST,
                    this.DIRECTIONS.EAST | this.DIRECTIONS.SOUTH
                ];
                effectiveMask = turnMasks[rot % 4];
            } else if (road.type === 'road-t-intersection') {
                const tMasks = [7, 14, 13, 11];
                effectiveMask = tMasks[rot % 4];
            } else if (road.type === 'road-intersection') {
                effectiveMask = 15;
            }
        }
        return this.getSeamlessRoadTextures(effectiveMask);
    }

>>>>>>> Stashed changes
    updateRoadsAround(tileX, tileY) {
        const positions = [
            [tileX, tileY],
            [tileX, tileY - 1],
            [tileX + 1, tileY],
            [tileX, tileY + 1],
            [tileX - 1, tileY]
        ];

        for (const [x, y] of positions) {
            const road = this.roads.get(`${x},${y}`);
            if (!road) continue;

            road.mask = this.getConnectionMask(x, y);
            road.connectionType = this.getRoadType(road.mask);

            if (road.sprite) road.sprite.destroy();
<<<<<<< Updated upstream

            road.sprite = this.scene.add.image(
                x * this.tileSize + this.tileSize / 2,
                y * this.tileSize + this.tileSize / 2,
                this.getTextureKey(road)
            );

            road.sprite
                .setDisplaySize(this.tileSize, this.tileSize)
                .setOrigin(0.5)
                .setDepth(2);
=======
            if (road.curbSprite) {
                road.curbSprite.destroy();
                road.curbSprite = null;
            }
            if (road.whiteSprite) {
                road.whiteSprite.destroy();
                road.whiteSprite = null;
            }
            if (road.crosswalkSprite) {
                road.crosswalkSprite.destroy();
                road.crosswalkSprite = null;
            }
            if (road.barrierSprite) {
                road.barrierSprite.destroy();
                road.barrierSprite = null;
            }

            const isCustomRoad =
                road.type.startsWith('road-') &&
                this.scene.textures.exists(road.type);

            const cx = x * this.tileSize + this.tileSize / 2;
            const cy = y * this.tileSize + this.tileSize / 2;

            if (isCustomRoad) {
                const visual = this.getAutoRoadVisual(road);
                const roadDisplaySize = this.tileSize * 2;
                road.curbSprite = this.scene.add.image(cx, cy, visual.curbKey);
                road.curbSprite
                    .setDisplaySize(roadDisplaySize, roadDisplaySize)
                    .setOrigin(0.5)
                    .setDepth(1.8);

                road.whiteSprite = this.scene.add.image(cx, cy, visual.whiteKey);
                road.whiteSprite
                    .setDisplaySize(roadDisplaySize, roadDisplaySize)
                    .setOrigin(0.5)
                    .setDepth(1.9);

                road.sprite = this.scene.add.image(cx, cy, visual.roadKey);
                road.sprite
                    .setDisplaySize(roadDisplaySize, roadDisplaySize)
                    .setOrigin(0.5)
                    .setDepth(2.0);

                if (visual.crosswalkKey) {
                    road.crosswalkSprite = this.scene.add.image(cx, cy, visual.crosswalkKey);
                    road.crosswalkSprite
                        .setDisplaySize(roadDisplaySize, roadDisplaySize)
                        .setOrigin(0.5)
                        .setDepth(2.2);
                }
            } else {
                road.sprite = this.scene.add.image(cx, cy, this.getTextureKey(road));
                road.sprite
                    .setDisplaySize(this.tileSize, this.tileSize)
                    .setOrigin(0.5)
                    .setDepth(2);
            }
>>>>>>> Stashed changes
        }
    }

    getDriveableRoadTiles() {
        return Array.from(this.roads.values())
<<<<<<< Updated upstream
            .filter(road => road.type === 'road' || road.type === 'hump')
=======
            .filter(
                road =>
                    road.type === 'road' ||
                    road.type === 'hump' ||
                    road.type.startsWith('road-')
            )
>>>>>>> Stashed changes
            .map(road => ({
                x: road.x,
                y: road.y,
                key: `${road.x},${road.y}`
            }));
    }

    destroy() {
        for (const road of this.roads.values()) {
<<<<<<< Updated upstream
            if (road.sprite) road.sprite.destroy();
=======
            this.destroyRoadSprites(road);
>>>>>>> Stashed changes
        }

        this.roads.clear();
    }
}
