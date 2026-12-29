import * as THREE from 'three';
import { getDayPeriod, getStoreStatus } from '../core/clock.js?v=2026.12.29-2';
import { disposeObject3D } from '../core/toon.js?v=2026.12.29-2';
import { buildStreetLayout } from './layout.js?v=2026.12.29-2';
import { createWeatherFX } from './weatherfx.js?v=2026.12.29-2';

// Mathematically tuned isometric offset matching nh-food.goquite.online's exact street slope (~22° along +X, ~32° along +Z)
const CAM_OFFSET = new THREE.Vector3(24, 22, 30);
const LOOK_Y = 0.95;
const LOOK_Z = -1.15;

const DAY_SUN_COLOR = new THREE.Color('#fff8e8');
const DUSK_SUN_COLOR = new THREE.Color('#ffad6b');
const NIGHT_SUN_COLOR = new THREE.Color('#6a8bc4');

const DAY_HEMI_SKY = new THREE.Color('#fffcf5');
const DUSK_HEMI_SKY = new THREE.Color('#f7c39c');
const NIGHT_HEMI_SKY = new THREE.Color('#2c4166');

const DAY_HEMI_GND = new THREE.Color('#d9c9af');
const NIGHT_HEMI_GND = new THREE.Color('#131d30');

const DAY_AMB_COLOR = new THREE.Color('#fff6e5');
const NIGHT_AMB_COLOR = new THREE.Color('#263959');

const tmpColor = new THREE.Color();
const tmpVec = new THREE.Vector3();

// Shared ghost outline material for closed stores when "只看營業中" 3D Ghost Mode is active (never mutates INK_LINE_MAT)
const GHOST_INK_LINE_MAT = new THREE.LineBasicMaterial({
  color: 0x1a1a1a,
  transparent: true,
  opacity: 0.15,
  depthWrite: false,
});
GHOST_INK_LINE_MAT.userData = { shared: true };

/**
 * Restore a store group from 3D Ghost Mode back to its exact original opacity, line materials, and shadows.
 */
function unghostStoreGroup(group) {
  if (!group || !group.userData.__isGhosted) return;
  group.userData.__isGhosted = false;
  group.traverse((obj) => {
    if (obj.isLineSegments || obj.isLine) {
      if (obj.userData.__origLineMat) {
        obj.material = obj.userData.__origLineMat;
        delete obj.userData.__origLineMat;
      }
      return;
    }
    if (!obj.isMesh) return;
    if (obj.userData._isInkEdge) {
      obj.visible = true;
      return;
    }
    if (obj.userData.__origCastShadow !== undefined) {
      obj.castShadow = obj.userData.__origCastShadow;
      delete obj.userData.__origCastShadow;
    }
    const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
    for (const mat of mats) {
      if (!mat || !mat.userData?.__origGhost) continue;
      mat.transparent = mat.userData.__origGhost.transparent;
      mat.opacity = mat.userData.__origGhost.opacity;
      mat.depthWrite = mat.userData.__origGhost.depthWrite;
      delete mat.userData.__origGhost;
      mat.needsUpdate = true;
    }
  });
}

/**
 * Turn a closed store group into a soft ~18% opacity architectural ghost silhouette.
 */
function ghostStoreGroup(group) {
  if (!group || group.userData.__isGhosted) return;
  group.userData.__isGhosted = true;
  group.traverse((obj) => {
    if (obj.isLineSegments || obj.isLine) {
      if (!obj.userData.__origLineMat) {
        obj.userData.__origLineMat = obj.material;
      }
      obj.material = GHOST_INK_LINE_MAT;
      return;
    }
    if (!obj.isMesh) return;
    if (obj.userData._isInkEdge) {
      obj.visible = false;
      return;
    }
    if (obj.userData.__origCastShadow === undefined) {
      obj.userData.__origCastShadow = obj.castShadow;
    }
    obj.castShadow = false;
    const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
    for (const mat of mats) {
      if (!mat || mat.userData?.shared === true) continue;
      if (!mat.userData.__origGhost) {
        mat.userData.__origGhost = {
          opacity: mat.opacity,
          transparent: mat.transparent,
          depthWrite: mat.depthWrite,
        };
      }
      mat.transparent = true;
      mat.opacity = mat.userData.__origGhost.opacity * 0.18;
      mat.depthWrite = false;
      mat.needsUpdate = true;
    }
  });
}

// Smooth 24-hour ambient street activity knots: [minutes, pedRatio, vehRatio, vehSpeedMult]
const TRAFFIC_KNOTS = [
  [0, 0.25, 0.25, 1.05],    // 00:00 late-night
  [45, 0.25, 0.25, 1.05],   // 00:45 late-night
  [75, 0.12, 0.14, 1.10],   // 01:15 deep night
  [315, 0.12, 0.14, 1.10],  // 05:15 deep night
  [345, 0.35, 0.35, 1.04],  // 05:45 early morning
  [450, 0.65, 0.65, 0.85],  // 07:30 morning ramp
  [480, 1.00, 1.00, 0.58],  // 08:00 morning rush peak
  [570, 1.00, 1.00, 0.58],  // 09:30 morning rush end
  [600, 0.45, 0.45, 1.00],  // 10:00 off-peak daytime
  [660, 0.45, 0.45, 1.00],  // 11:00 off-peak daytime
  [690, 1.00, 1.00, 0.58],  // 11:30 lunch peak
  [810, 1.00, 1.00, 0.58],  // 13:30 lunch peak end
  [840, 0.45, 0.45, 1.00],  // 14:00 afternoon off-peak
  [1020, 0.45, 0.45, 1.00], // 17:00 afternoon off-peak
  [1050, 1.00, 1.00, 0.58], // 17:30 evening rush / dinner peak
  [1230, 1.00, 1.00, 0.58], // 20:30 dinner peak end
  [1260, 0.45, 0.45, 1.00], // 21:00 evening off-peak
  [1320, 0.25, 0.25, 1.05], // 22:00 late-night
  [1440, 0.25, 0.25, 1.05], // 24:00 wrap
];

function getTrafficActivityProfile(minutes) {
  const m = ((Number.isFinite(minutes) ? minutes : 780) % 1440 + 1440) % 1440;
  for (let i = 0; i < TRAFFIC_KNOTS.length - 1; i++) {
    const a = TRAFFIC_KNOTS[i];
    const b = TRAFFIC_KNOTS[i + 1];
    if (m >= a[0] && m <= b[0]) {
      const span = Math.max(1, b[0] - a[0]);
      const t = (m - a[0]) / span;
      return {
        pedRatio: a[1] + (b[1] - a[1]) * t,
        vehRatio: a[2] + (b[2] - a[2]) * t,
        vehSpeedMult: a[3] + (b[3] - a[3]) * t,
      };
    }
  }
  return { pedRatio: 0.6, vehRatio: 0.6, vehSpeedMult: 1.0 };
}

// Golden-ratio low-discrepancy rank so visible actors stay evenly distributed across all 8 zones
function actorSpreadRank(index) {
  return (index * 0.6180339887498949) % 1;
}

function isRainCondition(condition) {
  const c = String(condition || '').toLowerCase();
  return c === 'rain' || c === 'drizzle' || c === 'showers' || c === 'storm' || c.includes('rain');
}

/**
 * Staggered dusk (17:15–18:10) & reverse dawn (05:30–06:15) light-up curve
 * so streetlamps & open shop signboards turn on/off one-by-one along Roosevelt Road.
 */
function computeStaggeredNightFactor(minutes, staggerNorm) {
  const m = ((Number.isFinite(minutes) ? minutes : 780) % 1440 + 1440) % 1440;
  const s = Math.max(0, Math.min(1, Number.isFinite(staggerNorm) ? staggerNorm : 0));
  // Full daytime (06:20–17:10): 100% off
  if (m >= 380 && m <= 1030) return 0;
  // Full night (18:15–05:25): 100% on
  if (m >= 1095 || m <= 325) return 1;
  // Dusk wave (17:10–18:15): staggered start 17:15..17:47, 18-min smooth ramp
  if (m > 1030 && m < 1095) {
    const startM = 1035 + s * 32;
    return Math.max(0, Math.min(1, (m - startM) / 18));
  }
  // Reverse dawn fade (05:25–06:20): staggered fade 05:30..05:58, 15-min smooth fade
  const fadeStartM = 330 + (1 - s) * 28;
  return Math.max(0, Math.min(1, 1 - (m - fadeStartM) / 15));
}

/**
 * Resolve any bumper-to-bumper overlaps in a single 1D circular lane (e.g., after time-slider visibility pop-in).
 */
function resolveLaneOverlaps(list, dir, minGap = 0.6) {
  const vis = (list || []).filter((a) => a.obj.group.visible);
  if (vis.length < 2) return;
  const minX = vis[0].minX;
  const maxX = vis[0].maxX;
  const span = Math.max(1, maxX - minX);

  vis.sort((a, b) => (a.x - b.x) * dir);

  // Up to 2 passes: if any actor overlaps the one ahead, relocate it cleanly into the largest gap in the lane
  for (let pass = 0; pass < 2; pass++) {
    let anyFixed = false;
    for (let i = 0; i < vis.length; i++) {
      const a = vis[i];
      const ahead = vis[(i + 1) % vis.length];
      let dx = (ahead.x - a.x) * dir;
      if (dx <= 0) dx += span;
      const gap = dx - (a.len * 0.5 + ahead.len * 0.5);
      if (gap < minGap) {
        // Find the largest clear gap among all other pairs and place `a` at its midpoint
        let bestGap = -Infinity;
        let bestMidX = a.x;
        for (let j = 0; j < vis.length; j++) {
          if (j === i) continue;
          const p1 = vis[j];
          const p2 = vis[(j + 1) % vis.length] === a ? vis[(j + 2) % vis.length] : vis[(j + 1) % vis.length];
          let d = (p2.x - p1.x) * dir;
          if (d <= 0) d += span;
          const g = d - (p1.len * 0.5 + p2.len * 0.5);
          if (g > bestGap) {
            bestGap = g;
            let mid = p1.x + dir * (p1.len * 0.5 + g * 0.5);
            if (mid > maxX) mid -= span;
            if (mid < minX) mid += span;
            bestMidX = mid;
          }
        }
        a.x = bestMidX;
        a.obj.group.position.x = a.x;
        a.dwellTimer = 0;
        a.lastStopX = null;
        anyFixed = true;
        vis.sort((u, v) => (u.x - v.x) * dir);
      }
    }
    if (!anyFixed) break;
  }
}

/**
 * Count any bumper-to-bumper overlaps across all 6 separated road tracks (for live QA diagnostics).
 */
function countLaneOverlaps(lanes) {
  if (!lanes) return 0;
  let overlaps = 0;
  const pairs = [
    [lanes.innerPos, 1],
    [lanes.innerNeg, -1],
    [lanes.scooterPos, 1],
    [lanes.scooterNeg, -1],
    [lanes.cyclistPos, 1],
    [lanes.cyclistNeg, -1],
  ];
  for (const [list, dir] of pairs) {
    const vis = (list || []).filter((a) => a.obj.group.visible);
    if (vis.length < 2) continue;
    vis.sort((a, b) => (a.x - b.x) * dir);
    const span = Math.max(1, vis[0].maxX - vis[0].minX);
    for (let i = 0; i < vis.length; i++) {
      const a = vis[i];
      const b = vis[(i + 1) % vis.length];
      let dx = (b.x - a.x) * dir;
      if (dx <= 0) dx += span;
      const gap = dx - (a.len * 0.5 + b.len * 0.5);
      if (gap < 0) overlaps++;
    }
  }
  return overlaps;
}

/**
 * Count any 2D bounding overlaps across all visible sidewalk actors (ped↔ped, ped↔pet, pet↔pet).
 */
function countSidewalkOverlaps(layout) {
  if (!layout) return 0;
  const peds = (layout.pedestrians || []).filter((p) => p.obj.group.visible);
  const pets = (layout.pets || []).filter((p) => p.obj.group.visible);
  let overlaps = 0;

  // Ped vs Ped
  for (let i = 0; i < peds.length; i++) {
    const a = peds[i];
    for (let j = i + 1; j < peds.length; j++) {
      const b = peds[j];
      if (Math.abs(a.z - b.z) < 0.24 && Math.abs(a.x - b.x) < 0.36) overlaps++;
    }
  }
  // Ped vs Pet
  for (let i = 0; i < peds.length; i++) {
    const a = peds[i];
    for (let j = 0; j < pets.length; j++) {
      const b = pets[j];
      if (Math.abs(a.z - b.z) < 0.24 && Math.abs(a.x - b.x) < 0.4) overlaps++;
    }
  }
  // Pet vs Pet
  for (let i = 0; i < pets.length; i++) {
    const a = pets[i];
    for (let j = i + 1; j < pets.length; j++) {
      const b = pets[j];
      if (Math.abs(a.z - b.z) < 0.24 && Math.abs(a.x - b.x) < 0.45) overlaps++;
    }
  }
  return overlaps;
}

/**
 * Create the interactive 3D WebGL Roosevelt & Campus Food Street world.
 *
 * Exported Contract:
 *   createStreetWorld(canvas, options = {}) -> {
 *     buildStreet({ zones, stores, phaseFilter }),
 *     setTime(dayIndex, minutes, weather),
 *     focusZone(zoneId, { instant = false } = {}),
 *     focusStore(storeId, { instant = false } = {}),
 *     setSelectedStore(storeId),
 *     getProjectedAnchors(),
 *     onStoreClick(fn),
 *     onZoneClick(fn),
 *     onCameraMove(fn),
 *     resize(),
 *     dispose(),
 *   }
 */
export function createStreetWorld(canvas, options = {}) {
  if (!canvas) {
    throw new Error('createStreetWorld requires a canvas element');
  }

  const isMobileViewport = () => Math.min(width, height) < 768;
  const getTargetPixelRatio = () => Math.min(window.devicePixelRatio || 1, isMobileViewport() ? 1.5 : 2);
  let width = Math.max(1, canvas.clientWidth || window.innerWidth || 1280);
  let height = Math.max(1, canvas.clientHeight || window.innerHeight || 800);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(getTargetPixelRatio());
  renderer.setClearColor(0x000000, 0); // Transparent canvas over CSS graph-paper backdrop
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();

  // OrthographicCamera for crisp architectural isometric projection
  const camera = new THREE.OrthographicCamera(-12, 12, 8, -8, 0.5, 220);

  // === LIGHTING RIG (Day / Dusk / Night synchronized with single clock) ===
  const hemiLight = new THREE.HemisphereLight(0xfffcf5, 0xd9c9af, 0.92);
  scene.add(hemiLight);

  const ambientLight = new THREE.AmbientLight(0xfff6e5, 0.35);
  scene.add(ambientLight);

  const sunLight = new THREE.DirectionalLight(0xfff8e8, 1.32);
  sunLight.castShadow = true;
  const initShadowSize = isMobileViewport() ? 512 : 1024;
  sunLight.shadow.mapSize.width = initShadowSize;
  sunLight.shadow.mapSize.height = initShadowSize;
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 90;
  const shadowSpan = 22;
  sunLight.shadow.camera.left = -shadowSpan;
  sunLight.shadow.camera.right = shadowSpan;
  sunLight.shadow.camera.top = shadowSpan;
  sunLight.shadow.camera.bottom = -shadowSpan;
  sunLight.shadow.bias = -0.0008;
  scene.add(sunLight);
  scene.add(sunLight.target);

  // Weather FX overlay (clouds, Taipei drizzle, night stars)
  const weatherFX = createWeatherFX();
  scene.add(weatherFX.group);

  // Subtle warm-gold 3D selection highlight halo + corner brackets around the selected store
  const selHighlightGroup = new THREE.Group();
  selHighlightGroup.visible = false;
  const selHighlightMat = new THREE.MeshBasicMaterial({
    color: 0xf5c43d,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
  });
  const selBorderGeos = [];
  const selBars = [];
  for (let i = 0; i < 4; i++) {
    const geo = new THREE.BoxGeometry(1, 0.07, 1);
    selBorderGeos.push(geo);
    const bar = new THREE.Mesh(geo, selHighlightMat);
    bar.raycast = () => {};
    selHighlightGroup.add(bar);
    selBars.push(bar);
  }
  const selCornerGeo = new THREE.BoxGeometry(0.14, 0.28, 0.14);
  selBorderGeos.push(selCornerGeo);
  const selCorners = [];
  for (let i = 0; i < 4; i++) {
    const c = new THREE.Mesh(selCornerGeo, selHighlightMat);
    c.raycast = () => {};
    selHighlightGroup.add(c);
    selCorners.push(c);
  }
  scene.add(selHighlightGroup);

  function updateSelectionHighlight(entry) {
    if (!entry) {
      selHighlightGroup.visible = false;
      return;
    }
    const bw = (entry.shopObj?.width || 3.45) + 0.34;
    const bd = (entry.shopObj?.depth || 3.3) + 0.34;
    const thick = 0.12;
    selHighlightGroup.position.set(entry.x, 0.055, entry.z);
    // Front & back glowing border rails
    selBars[0].scale.set(bw, 1, thick);
    selBars[0].position.set(0, 0, bd / 2);
    selBars[1].scale.set(bw, 1, thick);
    selBars[1].position.set(0, 0, -bd / 2);
    // Left & right glowing border rails
    selBars[2].scale.set(thick, 1, bd);
    selBars[2].position.set(-bw / 2, 0, 0);
    selBars[3].scale.set(thick, 1, bd);
    selBars[3].position.set(bw / 2, 0, 0);
    // 4 subtle rising gold corner beacons
    const signs = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
    for (let i = 0; i < 4; i++) {
      selCorners[i].position.set(signs[i][0] * (bw / 2), 0.12, signs[i][1] * (bd / 2));
    }
    selHighlightGroup.visible = true;
  }

  // === INTERNAL STATE ===
  let layout = null;
  let lastYouBikeMap = null;
  let anchorsDirty = true;
  let cachedAnchors = { zones: [], stores: [] };
  const visScratch = [];

  let currentX = 12;
  let targetX = 12;
  let minX = 4;
  let maxX = 120;

  let currentZoom = 1.0;
  let targetZoom = 1.0;
  const MIN_ZOOM = 0.72;
  const MAX_ZOOM = 1.62;

  let currentDayIndex = 4; // Thursday default
  let currentMinutes = 820; // 13:40 default
  let currentWeather = { condition: 'sunny', label: '晴', tempC: 27, rainProb: 10 };
  let currentNightFactor = 0;
  let currentIsRaining = false;
  let openOnlyMode = false;
  let currentTrafficProfile = getTrafficActivityProfile(currentMinutes);
  let selectedStoreId = null;
  let activeZoneId = null;

  const storeClickListeners = new Set();
  const zoneClickListeners = new Set();
  const cameraMoveListeners = new Set();

  let rafId = null;
  let lastFrameTime = performance.now();
  let crosswalkClock = 0;
  let disposed = false;
  let needsCameraNotify = true;

  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();

  function getBaseFrustumSize() {
    const aspect = width / Math.max(1, height);
    if (aspect < 0.8) {
      // Mobile portrait: slightly taller frustum so station + 2 shops frame cleanly like reference!
      return 21.5;
    }
    if (aspect < 1.2) {
      return 18.0;
    }
    return 15.2;
  }

  function updateCameraMatrices() {
    const aspect = width / Math.max(1, height);
    const frustum = getBaseFrustumSize();
    camera.left = (-frustum * aspect) / 2;
    camera.right = (frustum * aspect) / 2;
    camera.top = frustum / 2;
    camera.bottom = -frustum / 2;
    camera.zoom = currentZoom;
    camera.position.set(
      currentX + CAM_OFFSET.x,
      LOOK_Y + CAM_OFFSET.y,
      LOOK_Z + CAM_OFFSET.z
    );
    camera.lookAt(currentX, LOOK_Y, LOOK_Z);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    // Keep directional sun shadow frustum centered on currently viewed street section
    sunLight.position.set(currentX + 18, 28, 16);
    sunLight.target.position.set(currentX, 0, -2);
    sunLight.target.updateMatrixWorld();

    // Spatial X-chunk culling: skip offscreen street chunks during matrix update, shadow map, and render passes
    if (layout && Array.isArray(layout.chunks)) {
      const cullHalf = Math.max(38, 38 / Math.max(0.6, currentZoom));
      const viewMin = currentX - cullHalf;
      const viewMax = currentX + cullHalf;
      for (let i = 0; i < layout.chunks.length; i++) {
        const ch = layout.chunks[i];
        ch.group.visible = ch.maxX >= viewMin && ch.minX <= viewMax;
      }
    }
    anchorsDirty = true;
  }

  function computeActiveZoneId() {
    if (!layout || layout.zoneEntries.length === 0) return null;
    for (const z of layout.zoneEntries) {
      if (currentX >= z.spanStart && currentX <= z.spanEnd) {
        return z.id;
      }
    }
    let best = layout.zoneEntries[0];
    let bestDist = Infinity;
    for (const z of layout.zoneEntries) {
      const dist = Math.min(Math.abs(currentX - z.spanStart), Math.abs(currentX - z.spanEnd));
      if (dist < bestDist) {
        bestDist = dist;
        best = z;
      }
    }
    return best ? best.id : null;
  }

  function notifyCameraMove() {
    activeZoneId = computeActiveZoneId();
    const payload = {
      targetX: currentX,
      zoom: currentZoom,
      activeZoneId,
    };
    for (const fn of cameraMoveListeners) {
      try {
        fn(payload);
      } catch (err) {
        console.error('[world] onCameraMove listener error:', err);
      }
    }
  }

  function applyLightingAndStates() {
    const period = getDayPeriod(currentMinutes);
    const nf = period.nightFactor;
    const df = period.duskFactor;
    currentNightFactor = nf;

    // 1. Directional sun/moon light color & intensity
    tmpColor.copy(DAY_SUN_COLOR);
    if (df > 0) tmpColor.lerp(DUSK_SUN_COLOR, df * 0.78);
    if (nf > 0) tmpColor.lerp(NIGHT_SUN_COLOR, nf);
    sunLight.color.copy(tmpColor);
    sunLight.intensity = 1.32 * (1 - nf * 0.62) - df * 0.1;

    // 2. Hemisphere & ambient fill
    tmpColor.copy(DAY_HEMI_SKY);
    if (df > 0) tmpColor.lerp(DUSK_HEMI_SKY, df * 0.55);
    if (nf > 0) tmpColor.lerp(NIGHT_HEMI_SKY, nf);
    hemiLight.color.copy(tmpColor);

    tmpColor.copy(DAY_HEMI_GND).lerp(NIGHT_HEMI_GND, nf);
    hemiLight.groundColor.copy(tmpColor);
    hemiLight.intensity = 0.94 * (1 - nf * 0.42);

    ambientLight.color.copy(DAY_AMB_COLOR).lerp(NIGHT_AMB_COLOR, nf);
    ambientLight.intensity = 0.34 + nf * 0.08;

    // 3. Weather FX
    const rawWeatherCond = currentWeather?.condition || (period.isNight ? 'clear-night' : 'sunny');
    currentIsRaining = isRainCondition(rawWeatherCond);
    weatherFX.setWeather(currentIsRaining ? 'drizzle' : rawWeatherCond, nf);

    if (!layout) return;

    // 4. Streetlamps (with staggered dusk/dawn wave), Landmarks, Vehicles, MRT Trains & ambient time-of-day traffic density
    const boundsStart = layout.bounds?.startX ?? 0;
    const boundsSpan = Math.max(1, (layout.bounds?.endX ?? 100) - boundsStart);
    for (let li = 0; li < layout.lamps.length; li++) {
      const lamp = layout.lamps[li];
      const lx = Number.isFinite(lamp.x) ? lamp.x : boundsStart + (li / Math.max(1, layout.lamps.length)) * boundsSpan;
      const xProg = Math.max(0, Math.min(1, (lx - boundsStart) / boundsSpan));
      const stagger = (actorSpreadRank(li) * 0.65 + xProg * 0.35) % 1;
      const lampNf = computeStaggeredNightFactor(currentMinutes, stagger);
      lamp._litFactor = lampNf;
      lamp.setNight(lampNf);
    }
    for (const cw of layout.crosswalks || []) {
      for (const cp of cw.crossingPeds || []) {
        if (cp.obj.umbrella) cp.obj.umbrella.visible = currentIsRaining;
      }
    }
    for (const zEntry of layout.zoneEntries) {
      zEntry.landmarkObj.setNight(nf);
    }
    currentTrafficProfile = getTrafficActivityProfile(currentMinutes);
    const { pedRatio, vehRatio } = currentTrafficProfile;

    for (let i = 0; i < layout.pedestrians.length; i++) {
      const p = layout.pedestrians[i];
      p.obj.group.visible = pedRatio >= 0.999 || actorSpreadRank(i) < pedRatio;
      if (p.obj.umbrella) {
        p.obj.umbrella.visible = currentIsRaining;
      }
    }
    if (layout.pedLanes) {
      resolveLaneOverlaps(layout.pedLanes.backPos, 1, 0.65);
      resolveLaneOverlaps(layout.pedLanes.backNeg, -1, 0.65);
      resolveLaneOverlaps(layout.pedLanes.frontPos, 1, 0.65);
      resolveLaneOverlaps(layout.pedLanes.frontNeg, -1, 0.65);
    }
    // Sidewalk pets & cyclists: sparse daytime/evening life (shelter indoors during rain or deep night)
    const petRatio = currentIsRaining ? 0 : pedRatio < 0.2 ? 0 : Math.min(1, pedRatio * 1.15);
    const cyclistRatio = currentIsRaining ? 0 : vehRatio < 0.2 ? 0 : vehRatio;
    for (let i = 0; i < (layout.pets || []).length; i++) {
      layout.pets[i].obj.group.visible = petRatio >= 0.999 || actorSpreadRank(i) < petRatio;
    }
    const birdsAwake = !currentIsRaining && nf < 0.35;
    for (const b of layout.birds || []) {
      b.obj.group.visible = birdsAwake;
    }
    for (let i = 0; i < (layout.cyclists || []).length; i++) {
      layout.cyclists[i].obj.group.visible = cyclistRatio >= 0.999 || actorSpreadRank(i) < cyclistRatio;
    }
    for (let i = 0; i < (layout.scooters || []).length; i++) {
      const sc = layout.scooters[i];
      sc.obj.setNight(nf);
      sc.obj.group.visible = vehRatio >= 0.999 || actorSpreadRank(i) < vehRatio;
    }
    for (let i = 0; i < layout.vehicles.length; i++) {
      const v = layout.vehicles[i];
      v.obj.setNight(nf);
      v.obj.group.visible = vehRatio >= 0.999 || actorSpreadRank(i) < vehRatio;
    }
    const busRatio = Math.max(0.35, vehRatio);
    for (let i = 0; i < (layout.buses || []).length; i++) {
      const b = layout.buses[i];
      b.obj.setNight(nf);
      b.obj.group.visible = busRatio >= 0.999 || actorSpreadRank(i) < busRatio;
    }
    if (layout.lanes) {
      resolveLaneOverlaps(layout.lanes.innerPos, 1);
      resolveLaneOverlaps(layout.lanes.innerNeg, -1);
      resolveLaneOverlaps(layout.lanes.scooterPos, 1);
      resolveLaneOverlaps(layout.lanes.scooterNeg, -1);
      resolveLaneOverlaps(layout.lanes.cyclistPos, 1);
      resolveLaneOverlaps(layout.lanes.cyclistNeg, -1);
    }
    for (const tr of layout.trains) tr.obj.setNight(nf);

    // 5. Store open/closed, staggered dusk signboard glow, selection & 3D Ghost Mode states
    for (let si = 0; si < layout.storeEntries.length; si++) {
      const sEntry = layout.storeEntries[si];
      const status = getStoreStatus(sEntry.store, currentDayIndex, currentMinutes);
      sEntry.isOpen = status.isOpen;
      const isSelected = selectedStoreId === sEntry.id;
      const shouldGhost = openOnlyMode && !status.isOpen && !isSelected;

      const xProg = Math.max(0, Math.min(1, (sEntry.x - boundsStart) / boundsSpan));
      const stagger = (actorSpreadRank(si + 17) * 0.65 + xProg * 0.35) % 1;
      const storeNf = computeStaggeredNightFactor(currentMinutes, stagger);

      unghostStoreGroup(sEntry.shopObj.group);
      sEntry.shopObj.setState({
        isOpen: status.isOpen,
        nightFactor: storeNf,
        selected: isSelected,
      });
      if (shouldGhost) {
        ghostStoreGroup(sEntry.shopObj.group);
      }
    }
    anchorsDirty = true;
  }

  // === POINTER DRAG, WHEEL PAN/ZOOM, CLICK RAYCASTING, KEYBOARD ===
  let isDragging = false;
  let pointerId = null;
  let startClientX = 0;
  let startClientY = 0;
  let lastClientX = 0;
  let lastClientY = 0;
  let dragDistance = 0;
  let lastHoverRaycastMs = 0;

  function clampTargetX(x) {
    if (!Number.isFinite(x)) return minX;
    return Math.max(minX, Math.min(maxX, x));
  }

  function screenDeltaToWorldX(dx, dy) {
    // Camera right aligns mostly with (+X, -Z) and +X goes right & slightly down on screen.
    // Combining dx and dy along the street slope makes dragging along the angled boulevard feel 1:1!
    const frustum = getBaseFrustumSize();
    const unitsPerPx = frustum / Math.max(1, height * currentZoom);
    // Screen projection of +X unit vector is roughly (+0.78, +0.31) in screen pixels (x right, y down)
    const alongStreetPx = dx * 0.92 + dy * 0.36;
    return -alongStreetPx * unitsPerPx * 1.25;
  }

  function findClickableMeta(clientX, clientY) {
    if (!layout) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(pointerNdc, camera);
    const allPickables = Array.isArray(layout.pickables) ? layout.pickables : null;
    let targets;
    if (allPickables && allPickables.length > 0) {
      const range = Math.max(36, 36 / Math.max(0.5, currentZoom));
      const nearby = [];
      for (let i = 0; i < allPickables.length; i++) {
        const entry = allPickables[i];
        if (Math.abs(entry.x - currentX) <= range) {
          nearby.push(entry.group);
        }
      }
      targets = nearby.length > 0 ? nearby : allPickables.map((e) => e.group);
    } else {
      targets = layout.root.children;
    }

    const hits = raycaster.intersectObjects(targets, true);
    for (const hit of hits) {
      let obj = hit.object;
      while (obj && obj !== layout.root) {
        if (obj.userData && (obj.userData.kind === 'store' || obj.userData.kind === 'zone')) {
          if (openOnlyMode && obj.userData.kind === 'store' && obj.userData.__isGhosted) {
            break;
          }
          return obj.userData;
        }
        obj = obj.parent;
      }
    }
    return null;
  }

  function onPointerDown(e) {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    isDragging = true;
    pointerId = e.pointerId;
    startClientX = e.clientX;
    startClientY = e.clientY;
    lastClientX = e.clientX;
    lastClientY = e.clientY;
    dragDistance = 0;
    canvas.style.cursor = 'grabbing';
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // ignore if unsupported
    }
  }

  function onPointerMove(e) {
    if (isDragging && e.pointerId === pointerId) {
      const dx = e.clientX - lastClientX;
      const dy = e.clientY - lastClientY;
      lastClientX = e.clientX;
      lastClientY = e.clientY;
      dragDistance += Math.hypot(dx, dy);

      targetX = clampTargetX(targetX + screenDeltaToWorldX(dx, dy));
      return;
    }

    // Hover cursor feedback on mouse move (throttled to 50ms)
    if (e.pointerType === 'mouse' && !isDragging) {
      const now = performance.now();
      if (now - lastHoverRaycastMs >= 50) {
        lastHoverRaycastMs = now;
        const hit = findClickableMeta(e.clientX, e.clientY);
        canvas.style.cursor = hit ? 'pointer' : 'grab';
      }
    }
  }

  function onPointerUp(e) {
    if (!isDragging || e.pointerId !== pointerId) return;
    isDragging = false;
    try {
      canvas.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    const totalDist = Math.hypot(e.clientX - startClientX, e.clientY - startClientY);
    if (dragDistance < 7 && totalDist < 7) {
      const hit = findClickableMeta(e.clientX, e.clientY);
      if (hit?.kind === 'store' && hit.storeId) {
        for (const fn of storeClickListeners) {
          try {
            fn(hit.storeId, hit.store);
          } catch (err) {
            console.error('[world] onStoreClick error:', err);
          }
        }
      } else if (hit?.kind === 'zone' && hit.zoneId) {
        for (const fn of zoneClickListeners) {
          try {
            fn(hit.zoneId, hit.zone);
          } catch (err) {
            console.error('[world] onZoneClick error:', err);
          }
        }
      }
    }

    canvas.style.cursor = 'grab';
    pointerId = null;
  }

  function onWheel(e) {
    e.preventDefault();
    if (e.ctrlKey || e.metaKey) {
      // Pinch-to-zoom or Ctrl+wheel zoom
      const zoomFactor = Math.exp(-e.deltaY * 0.0028);
      targetZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, targetZoom * zoomFactor));
    } else {
      // Smooth street panning via vertical or horizontal scroll
      const dominant = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY * 0.85;
      const frustum = getBaseFrustumSize();
      const panStep = (dominant * frustum) / Math.max(400, width * currentZoom) * 1.15;
      targetX = clampTargetX(targetX + panStep);
    }
  }

  function onKeyDown(e) {
    const tag = (document.activeElement?.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      targetX = clampTargetX(targetX - 5.5);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      targetX = clampTargetX(targetX + 5.5);
    } else if (e.key === '+' || e.key === '=') {
      targetZoom = Math.min(MAX_ZOOM, targetZoom * 1.12);
    } else if (e.key === '-' || e.key === '_') {
      targetZoom = Math.max(MIN_ZOOM, targetZoom / 1.12);
    }
  }

  canvas.style.touchAction = 'none';
  canvas.style.cursor = 'grab';
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('keydown', onKeyDown);

  // === ANIMATION LOOP ===
  function onVisibilityChange() {
    if (!document.hidden) {
      lastFrameTime = performance.now();
    }
  }
  document.addEventListener('visibilitychange', onVisibilityChange);

  function animate(now) {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);
    if (document.hidden) return;

    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
    lastFrameTime = now;

    // Smooth critically-damped camera glide
    const lerpAlpha = 1 - Math.exp(-9.5 * dt);
    const prevX = currentX;
    const prevZoom = currentZoom;

    currentX += (targetX - currentX) * lerpAlpha;
    currentZoom += (targetZoom - currentZoom) * lerpAlpha;

    if (Math.abs(targetX - currentX) < 0.004) currentX = targetX;
    if (Math.abs(targetZoom - currentZoom) < 0.0005) currentZoom = targetZoom;

    const moved =
      needsCameraNotify ||
      Math.abs(currentX - prevX) > 0.001 ||
      Math.abs(currentZoom - prevZoom) > 0.0003;

    if (moved) {
      updateCameraMatrices();
      needsCameraNotify = false;
      notifyCameraMove();
    }

    // Animate lively street actors
    if (layout) {
      const tSec = now * 0.001;
      const animCullHalf = Math.max(36, 36 / Math.max(0.6, currentZoom));

      // Pedestrians strolling in 4 strict non-overlapping directional Z lanes (reused scratch array, zero per-frame GC!)
      const stepPedLane = (laneList, dir) => {
        if (!laneList || laneList.length === 0) return;
        visScratch.length = 0;
        for (let i = 0; i < laneList.length; i++) {
          if (laneList[i].obj.group.visible) visScratch.push(laneList[i]);
        }
        if (visScratch.length === 0) return;
        const pMinX = visScratch[0].minX;
        const pMaxX = visScratch[0].maxX;
        const pSpan = Math.max(1, pMaxX - pMinX);
        visScratch.sort((a, b) => (a.x - b.x) * dir);

        for (let i = 0; i < visScratch.length; i++) {
          const p = visScratch[i];
          const ahead = visScratch.length > 1 ? visScratch[(i + 1) % visScratch.length] : null;
          let gap = Infinity;
          if (ahead) {
            let dx = (ahead.x - p.x) * dir;
            if (dx <= 0) dx += pSpan;
            gap = dx - 0.42;
          }

          let targetSpeed = p.speed;
          if (ahead && gap < 1.1) {
            targetSpeed = gap <= 0.65 ? 0 : Math.min(targetSpeed, ahead.currentSpeed);
          }
          p.currentSpeed += (targetSpeed - p.currentSpeed) * (1 - Math.exp(-6.0 * dt));
          let step = p.currentSpeed * dt;
          if (ahead) {
            const maxStep = Math.max(0, gap - 0.65);
            if (step > maxStep) {
              step = maxStep;
              p.currentSpeed = Math.min(p.currentSpeed, maxStep / Math.max(0.001, dt));
            }
          }

          let nextX = p.x + dir * step;
          if (dir > 0 && nextX > pMaxX) nextX = pMinX + (nextX - pMaxX);
          else if (dir < 0 && nextX < pMinX) nextX = pMaxX - (pMinX - nextX);
          p.x = nextX;

          if (Math.abs(p.x - currentX) <= animCullHalf) {
            const stride = tSec * 7.5 + p.phase;
            const speedFrac = Math.min(1, p.currentSpeed / Math.max(0.2, p.speed));
            p.obj.group.position.set(p.x, Math.abs(Math.sin(stride)) * 0.045 * speedFrac, p.z);
            p.obj.leftLeg.rotation.x = Math.sin(stride) * 0.32 * speedFrac;
            p.obj.rightLeg.rotation.x = -Math.sin(stride) * 0.32 * speedFrac;
            if (p.obj.umbrella && p.obj.umbrella.visible) {
              p.obj.umbrella.rotation.z = Math.sin(stride * 0.5) * 0.075;
              p.obj.umbrella.rotation.x = 0.12 + Math.cos(stride) * 0.035;
            }
          }
        }
      };

      if (layout.pedLanes) {
        stepPedLane(layout.pedLanes.backPos, 1);
        stepPedLane(layout.pedLanes.backNeg, -1);
        stepPedLane(layout.pedLanes.frontPos, 1);
        stepPedLane(layout.pedLanes.frontNeg, -1);
      }

      // Sidewalk pets gently strolling (with pet-vs-pet collision avoidance), sitting (head turn), or lounging (tail twitch)
      const allPets = layout.pets || [];
      for (let i = 0; i < allPets.length; i++) {
        const pet = allPets[i];
        if (!pet.obj.group.visible) continue;
        const nearCam = Math.abs(pet.x - currentX) <= animCullHalf;
        if (pet.obj.isLounging) {
          if (nearCam) pet.obj.tail.rotation.y = Math.sin(tSec * 2.4 + pet.phase) * 0.25;
        } else if (pet.obj.isSitting) {
          if (nearCam) {
            if (pet.obj.headGroup) {
              pet.obj.headGroup.rotation.y = Math.sin(tSec * 1.15 + pet.phase) * 0.35;
            }
            pet.obj.tail.rotation.y = Math.sin(tSec * 2.8 + pet.phase) * 0.22;
          }
        } else {
          // Reverse smoothly if approaching ANY other visible pet on the same sidewalk within 0.85u
          let blockedAhead = false;
          for (let j = 0; j < allPets.length; j++) {
            if (i === j) continue;
            const other = allPets[j];
            if (!other.obj.group.visible || Math.abs(other.x - pet.x) > 1.0 || Math.abs(other.z - pet.z) >= 0.25) continue;
            const signedDx = (other.x - pet.x) * pet.dir;
            if (signedDx > -0.1 && signedDx < 0.85) {
              blockedAhead = true;
              break;
            }
          }
          if (blockedAhead) {
            pet.dir = -pet.dir;
            pet.obj.group.rotation.y = pet.dir > 0 ? 0 : Math.PI;
          } else {
            pet.x += pet.dir * pet.speed * dt;
            if (pet.x > pet.maxX) {
              pet.x = pet.maxX;
              pet.dir = -1;
              pet.obj.group.rotation.y = Math.PI;
            } else if (pet.x < pet.minX) {
              pet.x = pet.minX;
              pet.dir = 1;
              pet.obj.group.rotation.y = 0;
            }
          }
          if (nearCam) {
            const trot = tSec * 9.5 + pet.phase;
            pet.obj.group.position.set(pet.x, Math.abs(Math.sin(trot)) * 0.025, pet.z);
            pet.obj.tail.rotation.x = Math.sin(tSec * 8 + pet.phase) * 0.28;
            for (let li = 0; li < pet.obj.legs.length; li++) {
              pet.obj.legs[li].rotation.z = Math.sin(trot + (li % 2 === 0 ? 0 : Math.PI)) * 0.35;
            }
          }
        }
      }

      // Charming treetop perched birds (subtle head tilt / tiny hop) & high gliding skyline birds
      for (const b of layout.birds || []) {
        if (!b.obj.group.visible) continue;
        if (b.isGliding) {
          b.x += b.dir * b.speed * dt;
          if (b.dir > 0 && b.x > b.maxX) b.x = b.minX;
          if (b.dir < 0 && b.x < b.minX) b.x = b.maxX;
          if (Math.abs(b.x - currentX) <= animCullHalf) {
            const yOff = Math.sin(tSec * 0.9 + b.phase) * 0.45;
            const zOff = Math.cos(tSec * 0.6 + b.phase) * 1.1;
            b.obj.group.position.set(b.x, b.baseY + yOff, b.baseZ + zOff);
            const flap = Math.sin(tSec * 7.5 + b.phase) * 0.48;
            if (b.obj.leftWing) b.obj.leftWing.rotation.x = flap;
            if (b.obj.rightWing) b.obj.rightWing.rotation.x = -flap;
          }
        } else if (Math.abs(b.obj.group.position.x - currentX) <= animCullHalf) {
          if (b.obj.headGroup) {
            b.obj.headGroup.rotation.y = Math.sin(tSec * 1.4 + b.phase) * 0.42;
            b.obj.headGroup.rotation.z = Math.sin(tSec * 0.9 + b.phase * 1.3) * 0.14;
          }
          const hopWave = Math.sin(tSec * 2.1 + b.phase);
          const hopY = hopWave > 0.88 ? (hopWave - 0.88) * 0.55 : 0;
          b.obj.group.position.y = b.baseY + hopY;
        }
      }

      // === CROSSWALK TRAFFIC LIGHTS (16s staggered cycle: 9.5s green -> 1.5s amber -> 5.0s red/ped-green) ===
      crosswalkClock += dt;
      const crosswalks = layout.crosswalks || [];
      for (let ci = 0; ci < crosswalks.length; ci++) {
        const cw = crosswalks[ci];
        const cycleT = (crosswalkClock + cw.phaseOffset) % 16.0;
        const nextPhase = cycleT < 9.5 ? 'green' : cycleT < 11.0 ? 'amber' : 'red';
        if (nextPhase !== cw.phase) {
          cw.phase = nextPhase;
          for (const l of cw.lights) l.setPhase(nextPhase);
        }

        // Crossing pedestrians walk down the sidewalk, wait at red light, cross once, then stroll away (no ping-pong!)
        const minPedX = (layout.bounds?.startX ?? 0) + 1.8;
        const maxPedX = (layout.bounds?.endX ?? 100) - 1.8;
        const laneZFor = (onFront, dirX) => (onFront ? (dirX > 0 ? 7.42 : 7.96) : (dirX > 0 ? -0.52 : 0.02));
        const applyStride = (cp, speedScale = 1) => {
          const stride = tSec * 7.8 * speedScale + cp.phase;
          cp.obj.group.position.set(cp.x, Math.abs(Math.sin(stride)) * 0.04, cp.z);
          cp.obj.leftLeg.rotation.x = Math.sin(stride) * 0.32;
          cp.obj.rightLeg.rotation.x = -Math.sin(stride) * 0.32;
          if (cp.obj.umbrella && cp.obj.umbrella.visible) {
            cp.obj.umbrella.rotation.z = Math.sin(stride * 0.5) * 0.07;
            cp.obj.umbrella.rotation.x = 0.1 + Math.cos(stride) * 0.03;
          }
        };

        for (let cpi = 0; cpi < (cw.crossingPeds || []).length; cpi++) {
          const cp = cw.crossingPeds[cpi];
          if (!cp.state) {
            cp.crossX = cp.x;
            cp.crossCount = 0;
            cp.walkDirX = cpi % 2 === 0 ? 1 : -1;
            cp.departDist = 24 + ((ci * 7 + cpi * 5) % 14);
            if (cpi === 0) {
              cp.state = 'waiting';
            } else {
              // Stagger second pedestrian so they stroll in from down the block
              const onFront = cp.startZ > 3.0;
              cp.state = 'approaching';
              cp.z = laneZFor(onFront, cp.walkDirX);
              cp.x = Math.max(minPedX, Math.min(maxPedX, cp.crossX - cp.walkDirX * (10 + (ci % 3) * 4)));
              cp.obj.group.rotation.y = cp.walkDirX > 0 ? Math.PI / 2 : -Math.PI / 2;
              cp.obj.group.position.set(cp.x, 0, cp.z);
            }
          }

          if (cp.state === 'waiting') {
            if (cw.phase === 'red' && cycleT < 12.2) {
              cp.state = 'crossing';
              cp.crossing = true;
            }
          } else if (cp.state === 'crossing') {
            cp.z += cp.dirZ * 1.55 * dt;
            const reached = cp.dirZ > 0 ? cp.z >= cp.endZ : cp.z <= cp.endZ;
            if (reached) {
              cp.z = cp.endZ;
              cp.crossing = false;
              cp.crossCount = (cp.crossCount || 0) + 1;
              cp.walkDirX = (cp.crossCount + ci + cpi) % 2 === 0 ? 1 : -1;
              cp.state = 'stepping_out';
              cp.targetLaneZ = laneZFor(cp.endZ > 3.0, cp.walkDirX);
            }
            applyStride(cp, 1.05);
          } else if (cp.state === 'stepping_out') {
            const dz = cp.targetLaneZ - cp.z;
            const step = Math.sign(dz) * 1.35 * dt;
            if (Math.abs(dz) <= Math.abs(step)) {
              cp.z = cp.targetLaneZ;
              cp.state = 'leaving';
              cp.obj.group.rotation.y = cp.walkDirX > 0 ? Math.PI / 2 : -Math.PI / 2;
            } else {
              cp.z += step;
            }
            applyStride(cp, 0.9);
          } else if (cp.state === 'leaving') {
            cp.x += cp.walkDirX * 1.25 * dt;
            const farEnough = Math.abs(cp.x - cp.crossX) >= cp.departDist || cp.x <= minPedX || cp.x >= maxPedX;
            if (farEnough) {
              // Flip side & enter fresh from down the block toward the crosswalk
              const prevStart = cp.startZ;
              cp.startZ = cp.endZ;
              cp.endZ = prevStart;
              cp.dirZ = -cp.dirZ;
              cp.walkDirX = -cp.walkDirX;
              const onFront = cp.startZ > 3.0;
              cp.z = laneZFor(onFront, cp.walkDirX);
              cp.x = Math.max(minPedX, Math.min(maxPedX, cp.crossX - cp.walkDirX * cp.departDist));
              cp.obj.group.rotation.y = cp.walkDirX > 0 ? Math.PI / 2 : -Math.PI / 2;
              cp.state = 'approaching';
            }
            applyStride(cp, 0.85);
          } else if (cp.state === 'approaching') {
            const dx = cp.crossX - cp.x;
            const step = Math.sign(dx) * 1.25 * dt;
            if (Math.abs(dx) <= Math.abs(step)) {
              cp.x = cp.crossX;
              cp.state = 'stepping_in';
              cp.obj.group.rotation.y = cp.dirZ > 0 ? 0 : Math.PI;
            } else {
              cp.x += step;
            }
            applyStride(cp, 0.85);
          } else if (cp.state === 'stepping_in') {
            const dz = cp.startZ - cp.z;
            const step = Math.sign(dz) * 1.35 * dt;
            if (Math.abs(dz) <= Math.abs(step)) {
              cp.z = cp.startZ;
              cp.state = 'waiting';
              cp.obj.group.rotation.y = cp.dirZ > 0 ? 0 : Math.PI;
              cp.obj.group.position.set(cp.x, 0, cp.z);
              cp.obj.leftLeg.rotation.x = 0;
              cp.obj.rightLeg.rotation.x = 0;
            } else {
              cp.z += step;
              applyStride(cp, 0.9);
            }
          }
        }
      }

      // 1D Car-Following across all 6 separated lanes (mathematical anti-clipping + bus dwell + red-light stops)
      const vehSpeedMult = currentTrafficProfile.vehSpeedMult;
      const busStopXs = layout.busStopXs || [];
      const BUS_BRAKE_DIST = 3.6;
      const BUS_STOP_TOL = 0.18;
      const BUS_DWELL = 1.5;
      const BUS_CLEAR_DIST = 2.4;

      const stepLane = (laneList, dir, isInner) => {
        if (!laneList || laneList.length === 0) return;
        visScratch.length = 0;
        for (let i = 0; i < laneList.length; i++) {
          if (laneList[i].obj.group.visible) visScratch.push(laneList[i]);
        }
        if (visScratch.length === 0) return;
        const minX = visScratch[0].minX;
        const maxX = visScratch[0].maxX;
        const span = Math.max(1, maxX - minX);
        const brakeGap = isInner ? 2.6 : 1.8;
        const safeGap = isInner ? 1.0 : 0.7;
        const stopGap = 0.35;
        const minHardGap = 0.25;
        const redBrakeDist = isInner ? 4.2 : 2.8;

        visScratch.sort((a, b) => (a.x - b.x) * dir);

        for (let i = 0; i < visScratch.length; i++) {
          const a = visScratch[i];
          const ahead = visScratch.length > 1 ? visScratch[(i + 1) % visScratch.length] : null;
          let gap = Infinity;
          if (ahead) {
            let dx = (ahead.x - a.x) * dir;
            if (dx <= 0) dx += span;
            gap = dx - (a.len * 0.5 + ahead.len * 0.5);
          }

          // Dwelling bus at front-curb shelter
          if (a.isBus && a.dwellTimer > 0) {
            a.dwellTimer = Math.max(0, a.dwellTimer - dt);
            a.currentSpeed = 0;
            continue;
          }
          if (a.isBus && a.lastStopX !== null && Math.abs(a.x - a.lastStopX) > BUS_CLEAR_DIST) {
            a.lastStopX = null;
          }

          const baseSpeed = a.isCyclist
            ? a.speed * (0.78 + 0.22 * vehSpeedMult)
            : a.speed * vehSpeedMult;
          let targetSpeed = baseSpeed;

          // Red/Amber traffic light stopping ahead of crosswalk stop bar (vehicles already inside clear out!)
          let nearestRedDist = Infinity;
          const frontBumperX = a.x + dir * (a.len * 0.5);
          for (let ci = 0; ci < crosswalks.length; ci++) {
            const cw = crosswalks[ci];
            if (cw.phase !== 'red' && cw.phase !== 'amber') continue;
            const stopLineX = dir > 0 ? cw.stopPosX : cw.stopNegX;
            const rDist = (stopLineX - frontBumperX) * dir;
            if (rDist >= -0.05 && rDist < nearestRedDist) {
              nearestRedDist = Math.max(0, rDist);
            }
          }
          if (nearestRedDist <= redBrakeDist) {
            if (nearestRedDist <= 0.14) {
              targetSpeed = 0;
            } else {
              const frac = Math.max(0, Math.min(1, nearestRedDist / redBrakeDist));
              targetSpeed = Math.min(targetSpeed, Math.max(0.25, baseSpeed * Math.sqrt(frac)));
            }
          }

          // Bus approach braking for front-curb (+1) shelters
          let nextStop = null;
          let nextDist = Infinity;
          if (a.isBus && dir > 0 && busStopXs.length > 0) {
            for (let s = 0; s < busStopXs.length; s++) {
              const sx = busStopXs[s];
              if (a.lastStopX !== null && Math.abs(sx - a.lastStopX) < 0.5) continue;
              const dist = sx - a.x;
              if (dist >= -0.05 && dist < nextDist) {
                nextDist = Math.max(0, dist);
                nextStop = sx;
              }
            }
            if (nextStop !== null && nextDist <= BUS_BRAKE_DIST) {
              const frac = Math.max(0, Math.min(1, nextDist / BUS_BRAKE_DIST));
              targetSpeed = Math.min(targetSpeed, Math.max(0.4, baseSpeed * Math.sqrt(frac)));
            }
          }

          // 1D Car-Following braking / speed-matching behind `ahead`
          if (ahead) {
            if (gap <= stopGap) {
              targetSpeed = 0;
            } else if (gap < safeGap) {
              const frac = (gap - stopGap) / (safeGap - stopGap);
              targetSpeed = Math.min(targetSpeed, ahead.currentSpeed * frac);
            } else if (gap < brakeGap) {
              const frac = (gap - safeGap) / (brakeGap - safeGap);
              const followSpeed = ahead.currentSpeed + (targetSpeed - ahead.currentSpeed) * frac;
              targetSpeed = Math.min(targetSpeed, followSpeed);
            }
          }

          const accelRate = targetSpeed < a.currentSpeed ? 6.5 : 3.0;
          a.currentSpeed += (targetSpeed - a.currentSpeed) * (1 - Math.exp(-accelRate * dt));
          if ((ahead && gap <= stopGap) || nearestRedDist <= 0.14) {
            a.currentSpeed = 0;
          }

          let step = a.currentSpeed * dt;
          if (nearestRedDist <= redBrakeDist) {
            const maxRedStep = Math.max(0, nearestRedDist - 0.04);
            if (step > maxRedStep) {
              step = maxRedStep;
              a.currentSpeed = Math.min(a.currentSpeed, maxRedStep / Math.max(0.001, dt));
            }
          }
          if (ahead) {
            const maxAllowedStep = Math.max(0, gap - minHardGap);
            if (step > maxAllowedStep) {
              step = maxAllowedStep;
              a.currentSpeed = Math.min(a.currentSpeed, maxAllowedStep / Math.max(0.001, dt));
            }
          }

          if (a.isBus && nextStop !== null && nextDist <= Math.max(BUS_STOP_TOL, step) && (!ahead || nextDist <= Math.max(0, gap - minHardGap))) {
            a.x = nextStop;
            a.dwellTimer = BUS_DWELL;
            a.lastStopX = nextStop;
            a.currentSpeed = 0;
            step = 0;
          } else {
            let nextX = a.x + dir * step;
            if (dir > 0 && nextX > maxX) {
              nextX = minX + (nextX - maxX);
              a.lastStopX = null;
            } else if (dir < 0 && nextX < minX) {
              nextX = maxX - (minX - nextX);
              a.lastStopX = null;
            }
            a.x = nextX;
          }

          a.obj.group.position.x = a.x;

          if (a.isCyclist && Math.abs(a.x - currentX) <= animCullHalf) {
            const spin = step / 0.18;
            a.obj.frontWheel.rotation.z -= spin;
            a.obj.rearWheel.rotation.z -= spin;
            const speedFrac = Math.min(1, a.currentSpeed / Math.max(0.5, a.speed));
            a.obj.riderGroup.position.y = Math.sin(tSec * 7.5 + a.phase) * 0.02 * speedFrac;
          }
        }
      };

      if (layout.lanes) {
        stepLane(layout.lanes.innerPos, 1, true);
        stepLane(layout.lanes.innerNeg, -1, true);
        stepLane(layout.lanes.scooterPos, 1, false);
        stepLane(layout.lanes.scooterNeg, -1, false);
        stepLane(layout.lanes.cyclistPos, 1, false);
        stepLane(layout.lanes.cyclistNeg, -1, false);
      }

      // Taipei MRT Green Line trains gliding along elevated viaduct with smooth station deceleration & 2s dwell
      const stopXs = layout.mrtStopXs || [];
      const BRAKE_DIST = 4.6;
      const STOP_TOL = 0.16;
      const DWELL_DURATION = 2.0;
      const CLEAR_DIST = 2.2;

      for (const tr of layout.trains) {
        if (tr.dwellTimer > 0) {
          tr.dwellTimer = Math.max(0, tr.dwellTimer - dt);
          tr.currentSpeed = 0;
          continue;
        }

        if (tr.lastStopX !== null && Math.abs(tr.x - tr.lastStopX) > CLEAR_DIST) {
          tr.lastStopX = null;
        }

        let nextStop = null;
        let nextDist = Infinity;
        for (let s = 0; s < stopXs.length; s++) {
          const sx = stopXs[s];
          if (tr.lastStopX !== null && Math.abs(sx - tr.lastStopX) < 0.5) continue;
          const dist = (sx - tr.x) * tr.dir;
          if (dist >= -0.05 && dist < nextDist) {
            nextDist = Math.max(0, dist);
            nextStop = sx;
          }
        }

        let targetSpeed = tr.speed;
        if (nextStop !== null && nextDist <= BRAKE_DIST) {
          const frac = Math.max(0, Math.min(1, nextDist / BRAKE_DIST));
          targetSpeed = Math.max(0.55, tr.speed * Math.sqrt(frac));
        }

        const accelRate = targetSpeed < tr.currentSpeed ? 5.5 : 3.2;
        const speedAlpha = 1 - Math.exp(-accelRate * dt);
        tr.currentSpeed += (targetSpeed - tr.currentSpeed) * speedAlpha;

        const step = tr.currentSpeed * dt;
        if (nextStop !== null && nextDist <= Math.max(STOP_TOL, step)) {
          tr.x = nextStop;
          tr.dwellTimer = DWELL_DURATION;
          tr.lastStopX = nextStop;
          tr.currentSpeed = 0;
        } else {
          tr.x += tr.dir * step;
          if (tr.x >= tr.maxX) {
            tr.x = tr.maxX;
            tr.dir = -1;
            tr.lastStopX = null;
            tr.obj.group.position.z = -6.5;
          } else if (tr.x <= tr.minX) {
            tr.x = tr.minX;
            tr.dir = 1;
            tr.lastStopX = null;
            tr.obj.group.position.z = -5.9;
          }
        }

        tr.obj.group.position.x = tr.x;
      }
    }

    weatherFX.update(dt, currentX);
    if (selHighlightGroup.visible) {
      selHighlightMat.opacity = 0.54 + 0.24 * Math.sin(now * 0.0042);
    }
    renderer.render(scene, camera);
  }

  // === PUBLIC API ===
  function resize() {
    const rect = canvas.getBoundingClientRect();
    const nextW = Math.max(1, Math.round(rect.width || window.innerWidth || 1280));
    const nextH = Math.max(1, Math.round(rect.height || window.innerHeight || 800));
    width = nextW;
    height = nextH;
    renderer.setPixelRatio(getTargetPixelRatio());
    renderer.setSize(width, height, false);
    const desiredShadow = isMobileViewport() ? 512 : 1024;
    if (sunLight.shadow.mapSize.width !== desiredShadow) {
      sunLight.shadow.mapSize.set(desiredShadow, desiredShadow);
      if (sunLight.shadow.map) {
        sunLight.shadow.map.dispose();
        sunLight.shadow.map = null;
      }
    }
    updateCameraMatrices();
    needsCameraNotify = true;
  }

  function buildStreet({ zones = [], stores = [], phaseFilter = null, lineColor = null, resetCamera = false } = {}) {
    if (layout) {
      scene.remove(layout.root);
      disposeObject3D(layout.root);
      renderer.renderLists.dispose();
      layout = null;
    }

    isDragging = false;
    pointerId = null;
    const resolvedZones =
      typeof lineColor === 'string' && lineColor.trim()
        ? zones.map((z) => (z?.kind === 'mrt' ? { ...z, lineColor: lineColor.trim() } : z))
        : zones;
    layout = buildStreetLayout({ zones: resolvedZones, stores, phaseFilter });
    scene.add(layout.root);
    layout.root.updateMatrixWorld(true);

    minX = layout.bounds.minX;
    maxX = layout.bounds.maxX;

    // Detect segment change: if previous activeZoneId/selectedStoreId no longer exist, clear stale state & frame first zone
    const hasPrevZone = activeZoneId && layout.zoneEntries.some((z) => z.id === activeZoneId);
    const hasPrevStore = selectedStoreId && layout.storeEntries.some((s) => s.id === selectedStoreId);
    if (!hasPrevZone) activeZoneId = null;
    if (!hasPrevStore) {
      selectedStoreId = null;
      updateSelectionHighlight(null);
    }

    // Frame first zone nicely on initial build / segment switch, or clamp current position if still valid
    const firstZone = layout.zoneEntries[0];
    const defaultX = firstZone ? firstZone.centerX + 3.2 : minX + 4;
    if (resetCamera || !hasPrevZone || currentX < minX || currentX > maxX) {
      currentX = clampTargetX(defaultX);
      targetX = currentX;
    }

    if (lastYouBikeMap) {
      applyYouBikeToLayout(lastYouBikeMap);
    }
    applyLightingAndStates();
    updateCameraMatrices();
    needsCameraNotify = true;
    notifyCameraMove();
  }

  function applyYouBikeToLayout(youbikeMap) {
    if (!layout || !youbikeMap) return;
    for (const z of layout.zoneEntries) {
      const yb = youbikeMap.get(z.id);
      if (yb && z.landmarkObj?.setYouBikeCount) {
        z.landmarkObj.setYouBikeCount(yb.bikes);
      }
    }
  }

  function setYouBikeData(youbikeMap) {
    lastYouBikeMap = youbikeMap || null;
    if (lastYouBikeMap) {
      applyYouBikeToLayout(lastYouBikeMap);
    }
  }

  function setTime(dayIndex, minutes, weather) {
    if (Number.isFinite(dayIndex)) currentDayIndex = dayIndex;
    if (Number.isFinite(minutes)) currentMinutes = minutes;
    if (weather && typeof weather === 'object') currentWeather = weather;
    applyLightingAndStates();
  }

  function setWeather(weatherOrCondition) {
    if (typeof weatherOrCondition === 'string') {
      currentWeather = { ...(currentWeather || {}), condition: weatherOrCondition };
    } else if (weatherOrCondition && typeof weatherOrCondition === 'object') {
      currentWeather = { ...(currentWeather || {}), ...weatherOrCondition };
    }
    applyLightingAndStates();
  }

  function focusZone(zoneId, { instant = false } = {}) {
    if (!layout) return;
    const entry = layout.zoneEntries.find((z) => z.id === zoneId);
    if (!entry) return;
    // Slight +2.8 offset frames the landmark on upper-left and its first 2 shops beside it (like reference screenshot!)
    const dest = clampTargetX(entry.centerX + 2.8);
    targetX = dest;
    if (instant) {
      currentX = dest;
      updateCameraMatrices();
      notifyCameraMove();
    }
  }

  function focusStore(storeId, { instant = false } = {}) {
    if (!layout) return;
    const entry = layout.storeEntries.find((s) => s.id === storeId);
    if (!entry) return;
    const dest = clampTargetX(entry.x);
    targetX = dest;
    // Gently ease camera slightly closer if zoomed out (never fighting user manual closer zoom)
    const focusZoom = isMobileViewport() ? 1.18 : 1.24;
    if (targetZoom < focusZoom) {
      targetZoom = Math.min(MAX_ZOOM, focusZoom);
    }
    if (instant) {
      currentX = dest;
      currentZoom = targetZoom;
      updateCameraMatrices();
      notifyCameraMove();
    }
  }

  function setSelectedStore(storeId) {
    selectedStoreId = storeId || null;
    if (!layout) {
      updateSelectionHighlight(null);
      return;
    }
    let matchedEntry = null;
    for (const sEntry of layout.storeEntries) {
      const isOpen = sEntry.isOpen !== undefined ? sEntry.isOpen : true;
      const isSelected = selectedStoreId === sEntry.id;
      if (isSelected) matchedEntry = sEntry;
      const shouldGhost = openOnlyMode && !isOpen && !isSelected;

      unghostStoreGroup(sEntry.shopObj.group);
      sEntry.shopObj.setState({
        isOpen,
        nightFactor: currentNightFactor,
        selected: isSelected,
      });
      if (shouldGhost) {
        ghostStoreGroup(sEntry.shopObj.group);
      }
    }
    updateSelectionHighlight(matchedEntry);
    anchorsDirty = true;
  }

  function setOpenOnly(enabled) {
    const next = Boolean(enabled);
    if (next === openOnlyMode) return;
    openOnlyMode = next;
    applyLightingAndStates();
  }

  function getProjectedAnchors() {
    if (!layout) return { zones: [], stores: [] };
    if (!anchorsDirty) return cachedAnchors;
    camera.updateMatrixWorld();

    const margin = 120;
    const cullHalf = Math.max(40, 40 / Math.max(0.55, currentZoom));
    const projectPoint = (worldVec) => {
      tmpVec.copy(worldVec).project(camera);
      const sx = (tmpVec.x * 0.5 + 0.5) * width;
      const sy = (-tmpVec.y * 0.5 + 0.5) * height;
      const visible =
        Number.isFinite(sx) &&
        Number.isFinite(sy) &&
        tmpVec.z >= -1 &&
        tmpVec.z <= 1 &&
        sx >= -margin &&
        sx <= width + margin &&
        sy >= -margin &&
        sy <= height + margin;
      return { sx, sy, visible };
    };

    const zones = layout.zoneEntries.map((z) => {
      if (Math.abs(z.centerX - currentX) > cullHalf + 10) {
        return { id: z.id, zone: z.zone, x: -9999, y: -9999, anchorX: -9999, anchorY: -9999, visible: false };
      }
      const { sx, sy, visible } = projectPoint(z.anchorWorld);
      return {
        id: z.id,
        zone: z.zone,
        x: sx,
        y: sy,
        anchorX: sx,
        anchorY: sy,
        visible,
      };
    });

    const stores = layout.storeEntries.map((s) => {
      if (Math.abs(s.x - currentX) > cullHalf) {
        return { id: s.id, store: s.store, x: -9999, y: -9999, anchorX: -9999, anchorY: -9999, visible: false, isOpen: Boolean(s.isOpen) };
      }
      const { sx, sy, visible } = projectPoint(s.anchorWorld);
      return {
        id: s.id,
        store: s.store,
        x: sx,
        y: sy,
        anchorX: sx,
        anchorY: sy,
        visible,
        isOpen: Boolean(s.isOpen),
      };
    });

    cachedAnchors = { zones, stores };
    anchorsDirty = false;
    return cachedAnchors;
  }

  function onStoreClick(fn) {
    if (typeof fn === 'function') storeClickListeners.add(fn);
    return () => storeClickListeners.delete(fn);
  }

  function onZoneClick(fn) {
    if (typeof fn === 'function') zoneClickListeners.add(fn);
    return () => zoneClickListeners.delete(fn);
  }

  function onCameraMove(fn) {
    if (typeof fn === 'function') cameraMoveListeners.add(fn);
    return () => cameraMoveListeners.delete(fn);
  }

  function dispose() {
    disposed = true;
    if (rafId !== null) cancelAnimationFrame(rafId);
    canvas.removeEventListener('pointerdown', onPointerDown);
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerup', onPointerUp);
    canvas.removeEventListener('pointercancel', onPointerUp);
    canvas.removeEventListener('wheel', onWheel);
    window.removeEventListener('keydown', onKeyDown);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    if (layout) {
      scene.remove(layout.root);
      disposeObject3D(layout.root);
      renderer.renderLists.dispose();
      layout = null;
    }
    weatherFX.dispose();
    for (const geo of selBorderGeos) geo.dispose();
    selHighlightMat.dispose();
    sunLight.dispose();
    renderer.dispose();
    storeClickListeners.clear();
    zoneClickListeners.clear();
    cameraMoveListeners.clear();
  }

  function getTrafficStats() {
    const totalPeds = layout ? layout.pedestrians.length : 0;
    const visiblePeds = layout
      ? layout.pedestrians.reduce((acc, p) => acc + (p.obj.group.visible ? 1 : 0), 0)
      : 0;
    const totalVehicles = layout ? layout.vehicles.length : 0;
    const visibleVehicles = layout
      ? layout.vehicles.reduce((acc, v) => acc + (v.obj.group.visible ? 1 : 0), 0)
      : 0;
    return {
      minutes: currentMinutes,
      pedRatio: currentTrafficProfile.pedRatio,
      vehRatio: currentTrafficProfile.vehRatio,
      vehSpeedMult: currentTrafficProfile.vehSpeedMult,
      visiblePeds,
      totalPeds,
      visibleVehicles,
      totalVehicles,
    };
  }

  function getAmbianceStats() {
    const totalPeds = layout ? layout.pedestrians.length : 0;
    let visiblePedestrians = 0;
    let umbrellaVisibleCount = 0;
    if (layout) {
      for (const p of layout.pedestrians) {
        if (p.obj.group.visible) {
          visiblePedestrians++;
          if (p.obj.umbrella?.visible) umbrellaVisibleCount++;
        }
      }
    }
    const mrtStopCount = layout && Array.isArray(layout.mrtStopXs) ? layout.mrtStopXs.length : 0;
    let dwellingTrains = 0;
    if (layout) {
      for (const tr of layout.trains) {
        if (tr.dwellTimer > 0) dwellingTrains++;
      }
    }
    let visiblePets = 0;
    let totalCats = 0;
    let visibleCats = 0;
    let totalDogs = 0;
    let visibleDogs = 0;
    const petsPerZone = {};
    let visibleCyclists = 0;
    let visibleScooters = 0;
    let visibleVehicles = 0;
    let visibleBuses = 0;
    if (layout) {
      for (const pet of layout.pets || []) {
        const isVis = Boolean(pet.obj.group.visible);
        if (isVis) visiblePets++;
        const isCat = pet.kind === 'cat' || pet.obj.kind === 'cat';
        if (isCat) {
          totalCats++;
          if (isVis) visibleCats++;
        } else {
          totalDogs++;
          if (isVis) visibleDogs++;
        }
        const zid = pet.zoneId || 'unknown';
        if (!petsPerZone[zid]) petsPerZone[zid] = { cats: 0, dogs: 0, visibleCats: 0, visibleDogs: 0 };
        if (isCat) {
          petsPerZone[zid].cats++;
          if (isVis) petsPerZone[zid].visibleCats++;
        } else {
          petsPerZone[zid].dogs++;
          if (isVis) petsPerZone[zid].visibleDogs++;
        }
      }
      for (const cyc of layout.cyclists || []) {
        if (cyc.obj.group.visible) visibleCyclists++;
      }
      for (const sc of layout.scooters || []) {
        if (sc.obj.group.visible) visibleScooters++;
      }
      for (const v of layout.vehicles || []) {
        if (v.obj.group.visible) visibleVehicles++;
      }
      for (const b of layout.buses || []) {
        if (b.obj.group.visible) visibleBuses++;
      }
    }
    let ghostedStores = 0;
    const cuisineThemes = {};
    if (layout) {
      for (const sEntry of layout.storeEntries || []) {
        if (sEntry.shopObj?.group?.userData?.__isGhosted) ghostedStores++;
        const theme =
          sEntry.shopObj?.group?.userData?.cuisineTheme ||
          (sEntry.store?.archetype === 'stall' || sEntry.store?.roofStyle === 'canopy' ? 'stall' : 'taipei-classic');
        cuisineThemes[theme] = (cuisineThemes[theme] || 0) + 1;
      }
    }
    const crosswalkCount = (layout?.crosswalks || []).length;
    let activeRedLights = 0;
    for (const cw of layout?.crosswalks || []) {
      if (cw.phase === 'red') activeRedLights++;
    }
    const totalLampCount = (layout?.lamps || []).length;
    let litLampCount = 0;
    for (const lamp of layout?.lamps || []) {
      if ((lamp._litFactor || 0) > 0.25) litLampCount++;
    }
    const totalBirds = (layout?.birds || []).length;
    let visibleBirds = 0;
    for (const b of layout?.birds || []) {
      if (b.obj.group.visible) visibleBirds++;
    }
    return {
      isRaining: currentIsRaining,
      openOnly: openOnlyMode,
      ghostedStores,
      cuisineThemes,
      crosswalkCount,
      activeRedLights,
      litLampCount,
      totalLampCount,
      totalBirds,
      visibleBirds,
      umbrellaVisibleCount,
      totalPeds,
      visiblePedestrians,
      totalPedestrians: totalPeds,
      mrtStopCount,
      dwellingTrains,
      visiblePets,
      totalPets: (layout?.pets || []).length,
      totalCats,
      visibleCats,
      totalDogs,
      visibleDogs,
      petsPerZone,
      visibleCyclists,
      totalCyclists: (layout?.cyclists || []).length,
      visibleScooters,
      totalScooters: (layout?.scooters || []).length,
      visibleVehicles,
      totalVehicles: (layout?.vehicles || []).length,
      visibleBuses,
      totalBuses: (layout?.buses || []).length,
      laneOverlapCount: countLaneOverlaps(layout?.lanes),
      sidewalkOverlapCount: countSidewalkOverlaps(layout),
    };
  }

  function getRenderStats() {
    return {
      memory: {
        geometries: renderer.info.memory.geometries,
        textures: renderer.info.memory.textures,
      },
      render: {
        calls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        lines: renderer.info.render.lines,
        points: renderer.info.render.points,
      },
      pixelRatio: renderer.getPixelRatio(),
      shadowMapSize: sunLight.shadow.mapSize.width,
      sceneChildren: scene.children.length,
    };
  }

  // Initial sizing & start loop
  resize();
  rafId = requestAnimationFrame(animate);

  return {
    buildStreet,
    rebuild: buildStreet,
    setTime,
    setWeather,
    setYouBikeData,
    setOpenOnly,
    focusZone,
    focusStore,
    setSelectedStore,
    getProjectedAnchors,
    getTrafficStats,
    getAmbianceStats,
    getRenderStats,
    onStoreClick,
    onZoneClick,
    onCameraMove,
    resize,
    dispose,
  };
}
