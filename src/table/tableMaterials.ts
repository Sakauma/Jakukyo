import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { TableTheme } from './themes';
import { themeArtKey } from './themes';
import { contactTexture, feltShadeTexture, pixelBackTexture, tileSurface } from './tileTextures';
import { BACK_CAP_U, BACK_CAP_V0, BACK_SEAM_V, tileBackSurface, tileFaceSurface } from './tileFace';

/** The front plane of the face and the far end of the coloured layer. */
const TILE_FRONT = .185, TILE_BACK = -.21;
/** Two plates: an ivory face plate close to half the tile, then the coloured layer behind it. */
const BODY_DEPTH = .19, BACK_DEPTH = .235, BACK_WIDTH = .534, BACK_HEIGHT = .744, BACK_RADIUS = .03;

/** Two draw groups: the continuous engraved front and all five ivory sides. */
function createTileBody(original: THREE.BufferGeometry, offset: number) {
  const geometry = new THREE.BufferGeometry();
  const front = original.groups[4], others = original.groups.filter((_, index) => index !== 4);
  const groups = [front, ...others];
  for (const name of ['position', 'normal', 'uv']) {
    const attribute = original.getAttribute(name), data = new Float32Array(attribute.array.length);
    let offset = 0;
    for (const group of groups) {
      const slice = attribute.array.slice(group.start * attribute.itemSize, (group.start + group.count) * attribute.itemSize);
      data.set(slice, offset); offset += slice.length;
    }
    geometry.setAttribute(name, new THREE.BufferAttribute(data, attribute.itemSize));
  }
  geometry.addGroup(0, front.count, 1);
  geometry.addGroup(front.count, original.getAttribute('position').count - front.count, 0);
  geometry.translate(0, 0, offset); geometry.computeBoundingSphere(); original.dispose();
  return geometry;
}

/**
 * The back layer carries one texture: the motif panel lands on the rear cap
 * and a plain band wraps the four sides, with the seam hairline at the front
 * edge of that band. Both zones live in the same canvas, so the layer keeps
 * drawing in a single call.
 */
function createTileBack() {
  const geometry = new RoundedBoxGeometry(BACK_WIDTH, BACK_HEIGHT, BACK_DEPTH, 3, BACK_RADIUS);
  geometry.translate(0, 0, TILE_BACK + BACK_DEPTH / 2);
  geometry.clearGroups();
  const position = geometry.getAttribute('position'), uv = geometry.getAttribute('uv');
  const perFace = position.count / 6;
  const capHalfWidth = BACK_WIDTH / 2 - BACK_RADIUS, capHalfHeight = BACK_HEIGHT / 2 - BACK_RADIUS;
  for (let index = 0; index < position.count; index += 3) {
    const face = Math.floor(index / perFace);
    for (let corner = 0; corner < 3; corner++) {
      const vertex = index + corner;
      const x = position.getX(vertex), y = position.getY(vertex), z = position.getZ(vertex);
      if (face === 5) {
        const across = Math.min(Math.max((x + capHalfWidth) / (2 * capHalfWidth), 0), 1);
        const up = Math.min(Math.max((y + capHalfHeight) / (2 * capHalfHeight), 0), 1);
        uv.setXY(vertex, across * BACK_CAP_U, BACK_CAP_V0 + up * (1 - BACK_CAP_V0));
      } else if (face === 4) {
        uv.setXY(vertex, .5, .12);
      } else {
        const along = face < 2 ? (y + BACK_HEIGHT / 2) / BACK_HEIGHT : (x + BACK_WIDTH / 2) / BACK_WIDTH;
        const depth = Math.min(Math.max((z - TILE_BACK) / BACK_DEPTH, 0), 1) * BACK_SEAM_V;
        uv.setXY(vertex, along, depth);
      }
    }
  }
  uv.needsUpdate = true; geometry.computeBoundingSphere();
  return geometry;
}

export const tileBody = createTileBody(new RoundedBoxGeometry(.55, .77, BODY_DEPTH, 3, .055), TILE_FRONT - BODY_DEPTH / 2);
export const tileBack = createTileBack();
export const pixelTileBody = createTileBody(new THREE.BoxGeometry(.55, .77, .30).toNonIndexed(), .035);
export const pixelTileBack = new THREE.BoxGeometry(.548, .768, .14);
pixelTileBack.clearGroups(); pixelTileBack.addGroup(0, 30, 0); pixelTileBack.addGroup(30, 6, 1); pixelTileBack.translate(0, 0, -.14);
export const contactPlane = new THREE.PlaneGeometry(1, 1);
/** Flat, bright rim follows the tile face; it never changes a river tile's pose. */
function createTileMatchOutline() {
  const rounded = (path: THREE.Path, width: number, height: number, radius: number) => {
    const x = -width / 2, y = -height / 2;
    path.moveTo(x + radius, y); path.lineTo(x + width - radius, y); path.quadraticCurveTo(x + width, y, x + width, y + radius);
    path.lineTo(x + width, y + height - radius); path.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    path.lineTo(x + radius, y + height); path.quadraticCurveTo(x, y + height, x, y + height - radius);
    path.lineTo(x, y + radius); path.quadraticCurveTo(x, y, x + radius, y);
  };
  const shape = new THREE.Shape(), hole = new THREE.Path();
  rounded(shape, .60, .82, .055); rounded(hole, .52, .74, .025); shape.holes.push(hole);
  return new THREE.ShapeGeometry(shape, 5);
}
export const tileMatchOutline = createTileMatchOutline();
export const tileMatchMaterial = new THREE.MeshBasicMaterial({ color: '#ffe08a', toneMapped: false });
export const tileHoverMaterial = new THREE.MeshBasicMaterial({ color: '#c6e7d8', toneMapped: false });
export const tileDropMaterial = new THREE.MeshBasicMaterial({ color: '#79dfb2', toneMapped: false });
const latestDiscardShape = new THREE.Shape();
latestDiscardShape.moveTo(-.065, .045); latestDiscardShape.lineTo(.065, .045); latestDiscardShape.lineTo(0, -.065); latestDiscardShape.closePath();
export const latestDiscardMarker = new THREE.ShapeGeometry(latestDiscardShape);
export const latestDiscardMarkerBorder = new THREE.MeshBasicMaterial({ color: '#214e48', toneMapped: false });
export const latestDiscardMarkerFill = new THREE.MeshBasicMaterial({ color: '#a3f2e4', toneMapped: false });
export const handHitGeometry = new THREE.BoxGeometry(1, 1, 1);
export const handHitMaterial = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, colorWrite: false, depthWrite: false });
export const tableBody = new RoundedBoxGeometry(14.46, .72, 14, 3, .19);
export const tableInlay = new RoundedBoxGeometry(13.56, .14, 12.96, 3, .075);
export const FELT_HALF_X=6.68, FELT_HALF_Z=6.38;
export const tableFelt = new RoundedBoxGeometry(2*FELT_HALF_X, .12, 2*FELT_HALF_Z, 3, .055);
/** The frame: wider and taller than the old rails, so it reads as a board, not a trim. */
export const RAIL_X = 6.915, RAIL_Z = 6.685, RAIL_Y = .045, RAIL_TOP = RAIL_Y + .2;
export const longRail = new RoundedBoxGeometry(14.2, .4, .56, 3, .12);
export const shortRail = new RoundedBoxGeometry(13.4, .4, .56, 3, .12);
/** A brass line let into the top of each rail, on the felt side. */
export const longRailInlay = new THREE.BoxGeometry(13.3, .014, .05);
export const shortRailInlay = new THREE.BoxGeometry(12.75, .014, .05);
export const centerBase = new RoundedBoxGeometry(2.58, .2, 2.58, 3, .07);
/** Brass brackets that finish the four rail joints. */
export const cornerCap = new RoundedBoxGeometry(.66, .43, .66, 3, .1);
for (const geometry of [tableBody, tableInlay, tableFelt, longRail, shortRail, longRailInlay, shortRailInlay, centerBase, cornerCap]) geometry.clearGroups();
/** Contact darkening where the cloth meets the rails, drawn without a light pass. */
export const feltShade = new THREE.PlaneGeometry(2 * FELT_HALF_X, 2 * FELT_HALF_Z);
export const feltShadeMaterial = new THREE.MeshBasicMaterial({ map: feltShadeTexture(), transparent: true, depthWrite: false, toneMapped: false });

type BodyMaterial = THREE.MeshPhysicalMaterial | THREE.MeshLambertMaterial;
const palettes = new Map<string, { ivory: BodyMaterial; back: BodyMaterial; selected: BodyMaterial; marker: THREE.MeshBasicMaterial }>();
const faces = new Map<string, THREE.MeshPhysicalMaterial | THREE.MeshBasicMaterial>();
const backPrints = new Map<string, THREE.MeshBasicMaterial>();
let contact: THREE.MeshBasicMaterial | undefined;
const restHeights = new Map<string, number>();
const hitBounds = new Map<string, { position: [number, number, number]; size: [number, number, number] }>();

/** Covers both the resting card and its selected lift, while staying in the same slot. */
export function handHitBox(rotation: [number, number, number], scale: number) {
  const key = `${rotation.join(':')}:${scale}`;
  if (!hitBounds.has(key)) {
    const matrix = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rotation)).scale(new THREE.Vector3(scale, scale, scale));
    const bounds = new THREE.Box3(), point = new THREE.Vector3();
    for (const geometry of [tileBody, tileBack]) { const vertices = geometry.getAttribute('position'); for (let i = 0; i < vertices.count; i++) bounds.expandByPoint(point.fromBufferAttribute(vertices, i).applyMatrix4(matrix)); }
    bounds.max.y += .22;
    const center = bounds.getCenter(new THREE.Vector3()), size = bounds.getSize(new THREE.Vector3());
    center.y += tileRestHeight(rotation, scale);
    hitBounds.set(key, { position: center.toArray() as [number, number, number], size: size.toArray() as [number, number, number] });
  }
  return hitBounds.get(key)!;
}

/** Follow horizontal reordering while keeping the click slot's height and depth fixed. */
export function alignHandHitBox(target: THREE.Object3D, slot: [number, number, number], bounds: ReturnType<typeof handHitBox>, visualX: number) {
  target.position.set(visualX + bounds.position[0], bounds.position[1], slot[2] + bounds.position[2]);
}

export const FELT_TOP = .086;
/** Rest on the cloth using actual rotated vertices, including the rounded back cap. */
export function tileRestHeight(rotation: [number, number, number], scale: number) {
  const key = `${rotation.join(':')}:${scale}`;
  if (!restHeights.has(key)) {
    const transform = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rotation)), point = new THREE.Vector3();
    let minimum = Infinity;
    for (const geometry of [tileBody, tileBack]) {
      const positions = geometry.getAttribute('position');
      for (let index = 0; index < positions.count; index++) {
        point.fromBufferAttribute(positions, index).applyMatrix4(transform); minimum = Math.min(minimum, point.y);
      }
    }
    restHeights.set(key, FELT_TOP - minimum * scale);
  }
  return restHeights.get(key)!;
}

export function tileMaterials(theme: TableTheme, code?: string, faded = false, river = false, readTurns = 0, quietRim = false) {
  const key = `${themeArtKey(theme)}:${faded}:${river}:${quietRim}`;
  if (!palettes.has(key)) {
    // Both long ivory stripes (wall and closed opponent rack) recede.
    // The dora face and all revealed/owned hands keep their reading contrast.
    // The glaze carries the brightness: the body is fired a shade below paper
    // white, so a lamp's reflection can read on it instead of clipping.
    const edge = quietRim ? new THREE.Color(theme.tileFace).lerp(new THREE.Color(theme.tileBack), theme.pixel ? .48 : .42) : new THREE.Color(theme.boneFace ?? theme.tileFace);
    if (!theme.pixel) edge.multiplyScalar(.67);
    const ivory = theme.pixel ? new THREE.MeshLambertMaterial({ color: faded ? '#cdc8b7' : edge }) : new THREE.MeshPhysicalMaterial({
      color: faded ? river ? '#efede5' : '#c8c4b7' : edge, roughness: quietRim ? .6 : .26, metalness: 0,
      clearcoat: quietRim ? .3 : 1, clearcoatRoughness: quietRim ? .3 : .06, ior: 1.5, envMapIntensity: quietRim ? .5 : 1.3,
    });
    // The colour layer is glazed, not painted: it carries its own relief, so the
    // lamp picks out the weave and the motif instead of a flat dark block.
    const print = theme.pixel ? null : tileBackSurface(theme);
    const back = theme.pixel ? new THREE.MeshLambertMaterial({ color: theme.tileBack }) : new THREE.MeshPhysicalMaterial({
      map: print!.map, bumpMap: print!.bump, bumpScale: .03, color: '#ffffff', roughness: .36, metalness: 0,
      clearcoat: 1, clearcoatRoughness: .12, ior: 1.45, envMapIntensity: 1.1,
    });
    const selected = back.clone(); selected.color.set(theme.trim);
    const marker = new THREE.MeshBasicMaterial({ color: theme.ui.accent, transparent: true, opacity: .78, depthWrite: false });
    palettes.set(key, { ivory, back, selected, marker });
  }
  const palette = palettes.get(key)!;
  let face: THREE.Material = palette.ivory;
  if (code) {
    const faceKey = `${key}:${code}${theme.pixel && river ? ':' + readTurns : ''}`;
    if (!faces.has(faceKey)) {
      const surface = theme.pixel ? tileSurface(code, theme, river, readTurns) : tileFaceSurface(code, theme, river, readTurns);
      faces.set(faceKey, theme.pixel ? new THREE.MeshBasicMaterial({
        map: surface.map, color: faded ? river ? '#e7e3d3' : '#b5b4a8' : '#ffffff', toneMapped: false,
      }) : new THREE.MeshPhysicalMaterial({
        // The bump map doubles as the glaze mask: the cut letter is matte, so a
        // reflection brightens the china around it and never the ink itself.
        map: surface.map, bumpMap: surface.bump, bumpScale: river ? .06 : .2, clearcoatMap: surface.bump,
        roughnessMap: surface.roughness, roughness: river ? .7 : .34,
        color: faded ? river ? '#c9c7c1' : '#a09e94' : '#d6d6d6', metalness: 0,
        clearcoat: river ? .5 : .7, clearcoatRoughness: river ? .3 : .08,
        ior: 1.5, envMapIntensity: river ? .8 : 1.2,
      }));
    }
    face = faces.get(faceKey)!;
  }
  contact ??= new THREE.MeshBasicMaterial({ map: contactTexture(), transparent: true, depthWrite: false, opacity: .65, toneMapped: false });
  if (theme.pixel) {
    if (!backPrints.has(theme.id)) backPrints.set(theme.id, new THREE.MeshBasicMaterial({ map: pixelBackTexture(theme), toneMapped:false }));
    const print = backPrints.get(theme.id)!;
    return { ...palette, back: [palette.back, print], selected: [palette.selected, print], body: [palette.ivory, face], contact };
  }
  return { ...palette, body: [palette.ivory, face], contact };
}
