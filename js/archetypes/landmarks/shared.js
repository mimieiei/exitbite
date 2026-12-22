import * as THREE from 'three';
import {
  INK_LINE_MAT,
  createToonMaterial,
  createInkBox,
  createInkSphere,
  addInkEdges,
  createSignTexture,
} from '../../core/toon.js?v=2026.12.22-1';

export const MRT_GREEN = '#008659';
export const MRT_ORANGE = '#f0a61a';
export const MRT_RED = '#e3002c';
export const MRT_YELLOW = '#f5b800';
export const MRT_BLUE = '#0070bd';
export const LIBERTY_BLUE = '#1e4e8c';
export const LIBERTY_BLUE_LIGHT = '#2761ad';
export const MARBLE_WHITE = '#f6f3eb';

/**
 * Tag all non-edge meshes in a landmark with zone metadata for click raycasting.
 */
export function tagLandmarkMeshes(group, zone) {
  group.userData = {
    kind: 'zone',
    zoneId: zone.id,
    zone,
  };
  group.traverse((obj) => {
    if (obj.isMesh && !obj.userData._isInkEdge) {
      obj.userData.kind = 'zone';
      obj.userData.zoneId = zone.id;
      obj.userData.zone = zone;
    }
  });
}

/**
 * Create an illuminated high-DPI 6-face signboard plaque mesh + its emissive front material.
 */
export function createSignPlaque({
  width,
  height,
  depth = 0.12,
  frameColor = '#fbf8f1',
  emissiveColor = '#fff1cc',
  emissiveIntensity = 0.08,
  gradientMap = null,
  edgeThreshold = 20,
  castShadow = true,
  textureOptions,
}) {
  const tex = createSignTexture(textureOptions);
  const matOpts = {
    color: 0xffffff,
    map: tex || null,
    emissive: new THREE.Color(emissiveColor),
    emissiveMap: tex || null,
    emissiveIntensity,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  };
  if (gradientMap) {
    matOpts.gradientMap = gradientMap;
  }
  const signMat = new THREE.MeshToonMaterial(matOpts);
  const frameMat = createToonMaterial(frameColor);
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    [frameMat, frameMat, frameMat, frameMat, signMat, frameMat]
  );
  mesh.castShadow = castShadow;
  addInkEdges(mesh, edgeThreshold, INK_LINE_MAT);
  return { mesh, signMat };
}

/**
 * Create a landscaped stone/concrete planter box with lush foliage puffs.
 */
export function createPlanterBox(
  parent,
  {
    x,
    y,
    z,
    width,
    height = 0.44,
    depth,
    boxColor = '#d8cab4',
    rimColor = '#ebe2d1',
    rimHeight = 0.08,
    rimOverhang = 0.08,
    withSoil = false,
    greens = ['#5a8f46', '#72a858', '#4a7a3b'],
    puffCount = null,
    foliageSeed = 0,
  }
) {
  const box = createInkBox(width, height, depth, boxColor);
  box.position.set(x, y + height / 2, z);
  parent.add(box);

  if (rimColor) {
    const rim = createInkBox(width + rimOverhang, rimHeight, depth + rimOverhang, rimColor);
    rim.position.set(x, y + height + rimHeight * 0.125, z);
    parent.add(rim);
  }

  if (withSoil) {
    const soil = createInkBox(width - 0.12, 0.06, depth - 0.12, '#695340', { edges: false });
    soil.position.set(x, y + height + 0.03, z);
    parent.add(soil);
  }

  const count = puffCount ?? Math.max(2, Math.round(width * 2.1));
  for (let k = 0; k < count; k++) {
    const t = count === 1 ? 0 : k / (count - 1) - 0.5;
    const r = 0.24 + ((k + foliageSeed) % 3) * 0.045;
    const puff = createInkSphere(r, 10, 8, greens[(k + foliageSeed) % greens.length]);
    puff.scale.set(1.1, 0.85, 1.0);
    puff.position.set(
      x + t * (width - 0.42),
      y + height + 0.18 + ((k + foliageSeed) % 2) * 0.08,
      z + (((k + foliageSeed) % 2) * 0.08 - 0.04)
    );
    parent.add(puff);
  }
}
