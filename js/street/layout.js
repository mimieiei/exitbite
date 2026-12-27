import * as THREE from 'three';
import {
  INK_LINE_MAT,
  SOFT_INK_LINE_MAT,
  createToonMaterial,
  createInkBox,
  addInkEdges,
} from '../core/toon.js?v=2026.12.26-2';
import {
  createStreetTree,
  createTreeBird,
  createBusShelter,
  createStreetLamp,
  createCrosswalk,
  createTrafficLight,
  createBench,
  createPedestrian,
  createSidewalkPet,
  createCyclist,
  createVehicle,
  createTaipeiBus,
  createMrtTrain,
} from '../archetypes/parts.js?v=2026.12.26-2';
import { createShopfront } from '../archetypes/shopfront.js?v=2026.12.26-2';
import { createStall } from '../archetypes/stall.js?v=2026.12.26-2';
import { createLandmark } from '../archetypes/landmarks.js?v=2026.12.26-2';

/**
 * Build the elevated Taipei MRT double-track viaduct behind MRT zones.
 */
function buildElevatedViaduct(startX, endX, mrtZones, lineColor = '#008659') {
  const g = new THREE.Group();
  const len = Math.max(4, endX - startX);
  const centerX = (startX + endX) / 2;
  const trackZ = -6.2;
  const deckY = 2.75;

  // Main concrete box-girder viaduct beam (widened cleanly for dual non-clipping tracks)
  const girder = createInkBox(len, 0.42, 2.55, '#ded7c9');
  girder.position.set(centerX, deckY, trackZ);
  g.add(girder);

  // Twin side safety parapets along viaduct
  for (const dz of [-1.2, 1.2]) {
    const parapet = createInkBox(len, 0.32, 0.14, '#e9e3d5');
    parapet.position.set(centerX, deckY + 0.34, trackZ + dz);
    g.add(parapet);
  }

  // Dual-track metallic running rail strips (eastbound z=-5.9, westbound z=-6.5)
  for (const railCenterZ of [-5.9, -6.5]) {
    for (const dz of [-0.15, 0.15]) {
      const rail = createInkBox(len - 0.4, 0.05, 0.06, '#73797f', { edges: false, castShadow: false });
      rail.position.set(centerX, deckY + 0.23, railCenterZ + dz);
      g.add(rail);
    }
  }

  // Concrete support piers every ~7.5 units (skipping right inside station pier zones)
  for (let px = startX + 2.5; px <= endX - 2.0; px += 7.5) {
    const insideStation = mrtZones.some((z) => Math.abs(px - z.centerX) < 5.0);
    if (insideStation) continue;

    const pier = createInkBox(0.68, deckY - 0.15, 0.84, '#cfc7b8');
    pier.position.set(px, (deckY - 0.15) / 2, trackZ);
    g.add(pier);

    const pierCap = createInkBox(0.92, 0.22, 2.0, '#d8d0c1');
    pierCap.position.set(px, deckY - 0.26, trackZ);
    g.add(pierCap);
  }

  // Neat line-colored terminal bumper at viaduct ends
  for (const ex of [startX + 0.12, endX - 0.12]) {
    const cap = createInkBox(0.24, 0.56, 2.64, lineColor || '#008659');
    cap.position.set(ex, deckY + 0.08, trackZ);
    g.add(cap);
  }

  return g;
}

/**
 * Build the continuous editorial diorama ground slab, Roosevelt Road asphalt,
 * sidewalks, expansion joints, and front cross-section rim.
 */
function buildRoadAndDioramaBase(startX, endX) {
  const g = new THREE.Group();
  const len = Math.max(20, endX - startX);
  const cx = (startX + endX) / 2;

  // 1. Cutaway earth/wood architectural diorama base slab (warm tan rim at bottom!)
  const totalZ = 18.1; // z from -9.2 to +8.9
  const baseZ = -0.15;
  const baseSlab = createInkBox(len, 0.82, totalZ, '#c8a77e', { castShadow: false });
  baseSlab.position.set(cx, -0.46, baseZ);
  g.add(baseSlab);

  // 2. Back sidewalk & building deck (z = -9.2 to +0.6, width 9.8)
  const backDeck = createInkBox(len, 0.1, 9.8, '#ece4d4', { castShadow: false });
  backDeck.position.set(cx, -0.05, -4.3);
  g.add(backDeck);

  // 3. Front sidewalk deck (widened to z = +5.8 to +8.9, width 3.1, center 7.35 — umbrella-safe!)
  const frontDeck = createInkBox(len, 0.1, 3.1, '#ece4d4', { castShadow: false });
  frontDeck.position.set(cx, -0.05, 7.35);
  g.add(frontDeck);

  // 4. Widened 4-lane roadway asphalt (z = +0.6 to +5.8, width 5.2, slightly recessed)
  const road = createInkBox(len, 0.08, 5.2, '#9b958b', { castShadow: false });
  road.position.set(cx, -0.1, 3.2);
  g.add(road);

  // 5. Crisp solid curb edge lines along asphalt (z = 0.78 and z = 5.62)
  for (const lz of [0.78, 5.62]) {
    const edgeLine = createInkBox(len - 0.6, 0.015, 0.09, '#e9e2d4', {
      edges: false,
      castShadow: false,
    });
    edgeLine.position.set(cx, -0.052, lz);
    g.add(edgeLine);
  }

  // 5B. Subtle fast/slow lane separator lines (z = 1.92 westbound, z = 4.48 eastbound)
  for (const sz of [1.92, 4.48]) {
    const sepLine = createInkBox(len - 0.6, 0.012, 0.06, '#d9d2c3', {
      edges: false,
      castShadow: false,
    });
    sepLine.position.set(cx, -0.053, sz);
    g.add(sepLine);
  }

  // 6. Dashed white center lane markings down Roosevelt Road (z = 3.2) — single InstancedMesh (1 draw call!)
  const dashLen = 1.65;
  const dashStep = 3.2;
  const dashGeo = new THREE.BoxGeometry(dashLen, 0.016, 0.11);
  const dashMat = createToonMaterial('#f4f0e6');
  const dashCount = Math.max(0, Math.floor((endX - 1.8 - (startX + 1.8)) / dashStep) + 1);
  if (dashCount > 0) {
    const dashInst = new THREE.InstancedMesh(dashGeo, dashMat, dashCount);
    dashInst.receiveShadow = true;
    dashInst.castShadow = false;
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let dx = startX + 1.8; dx < endX - 1.8 && idx < dashCount; dx += dashStep) {
      dummy.position.set(dx, -0.05, 3.2);
      dummy.updateMatrix();
      dashInst.setMatrixAt(idx++, dummy.matrix);
    }
    dashInst.count = idx;
    dashInst.instanceMatrix.needsUpdate = true;
    dashInst.frustumCulled = false;
    g.add(dashInst);
  }

  // 7. Subtle sidewalk concrete expansion joint lines (matches architectural drawing look!)
  const jointVerts = [];
  for (let jx = startX + 2.0; jx < endX - 1.5; jx += 2.6) {
    // Front sidewalk joints (z = 5.84..8.86)
    jointVerts.push(jx, 0.006, 5.84, jx, 0.006, 8.86);
    // Back promenade joints
    jointVerts.push(jx, 0.006, -1.2, jx, 0.006, 0.56);
  }
  if (jointVerts.length > 0) {
    const jointGeo = new THREE.BufferGeometry();
    jointGeo.setAttribute('position', new THREE.Float32BufferAttribute(jointVerts, 3));
    const joints = new THREE.LineSegments(jointGeo, SOFT_INK_LINE_MAT);
    joints.raycast = () => {};
    g.add(joints);
  }

  return g;
}

/**
 * Lay out the entire Roosevelt & Campus Food Street 3D scene for the requested phaseFilter.
 * phaseFilter: 1 = Phase 1 (MRT Green Line 3 stations), 2 = All Phase 1 + Phase 2 (incl. NTNU & NTU).
 */
export function buildStreetLayout({ zones = [], stores = [], phaseFilter = null } = {}) {
  const root = new THREE.Group();
  const maxZonePhase = zones.reduce((acc, z) => Math.max(acc, Number(z?.phase ?? 1) || 1), 1);
  const parsedPhase = Number(phaseFilter);
  const maxPhase = Number.isFinite(parsedPhase) && parsedPhase > 0 ? parsedPhase : maxZonePhase;

  const activeZones = zones.filter((z) => Number(z?.phase ?? 1) <= maxPhase);
  const activeZoneIds = new Set(activeZones.map((z) => z.id));
  const activeStores = stores.filter(
    (s) => Number(s?.phase ?? 1) <= maxPhase && activeZoneIds.has(s?.zoneId)
  );

  // Group stores by zoneId preserving curated order
  const storesByZone = new Map();
  for (const z of activeZones) storesByZone.set(z.id, []);
  for (const s of activeStores) {
    const bucket = storesByZone.get(s.zoneId);
    if (bucket) bucket.push(s);
  }

  const zoneEntries = [];
  const storeEntries = [];
  const pickables = [];
  const lamps = [];
  const crosswalks = [];
  const pedestrians = [];
  const pets = [];
  const birds = [];
  const cyclists = [];
  const scooters = [];
  const vehicles = [];
  const buses = [];
  const trains = [];

  // Spatial X-chunk buckets (~48u wide) so world.js can frustum-cull entire offscreen street sections in O(chunks)
  const CHUNK_SIZE = 48;
  const chunkMap = new Map();
  const addToChunk = (x, obj, halfWidth = 3.5) => {
    const key = Math.floor(x / CHUNK_SIZE);
    let chunk = chunkMap.get(key);
    if (!chunk) {
      const group = new THREE.Group();
      root.add(group);
      chunk = { group, minX: x - halfWidth, maxX: x + halfWidth };
      chunkMap.set(key, chunk);
    } else {
      if (x - halfWidth < chunk.minX) chunk.minX = x - halfWidth;
      if (x + halfWidth > chunk.maxX) chunk.maxX = x + halfWidth;
    }
    chunk.group.add(obj);
  };
  const freezeStaticMatrices = (obj) => {
    obj.updateMatrixWorld(true);
    obj.traverse((child) => {
      child.matrixAutoUpdate = false;
    });
  };

  let cursorX = 3.2;
  const startX = -3.5;
  let lastMrtEndX = null;

  for (let zi = 0; zi < activeZones.length; zi++) {
    const zone = activeZones[zi];
    const landmarkObj = createLandmark(zone);
    const lmCenterX = cursorX + landmarkObj.width / 2;

    landmarkObj.group.position.set(lmCenterX, 0, 0);
    addToChunk(lmCenterX, landmarkObj.group, landmarkObj.width * 0.5 + 1.2);
    pickables.push({ x: lmCenterX, group: landmarkObj.group });

    const anchorWorld = landmarkObj.anchorLocal.clone().add(new THREE.Vector3(lmCenterX, 0, 0));
    const zoneStartX = cursorX;

    cursorX += landmarkObj.width + 1.55;

    // Place all curated stores for this zone
    const zStores = storesByZone.get(zone.id) || [];
    for (let si = 0; si < zStores.length; si++) {
      const store = zStores[si];
      const isStall =
        store?.archetype === 'stall' ||
        store?.roofStyle === 'canopy' ||
        (typeof store?.storefrontStyle === 'string' && store.storefrontStyle.startsWith('stall'));
      const shopObj = isStall ? createStall(store, si) : createShopfront(store, si);

      const cx = cursorX + shopObj.width / 2;
      const cz = isStall ? -2.68 : -2.85;
      shopObj.group.position.set(cx, 0, cz);
      addToChunk(cx, shopObj.group, shopObj.width * 0.5 + 0.5);
      pickables.push({ x: cx, group: shopObj.group });

      const storeAnchorWorld = shopObj.anchorLocal.clone().add(new THREE.Vector3(cx, 0, cz));
      storeEntries.push({
        id: store.id,
        zoneId: zone.id,
        store,
        x: cx,
        z: cz,
        anchorWorld: storeAnchorWorld,
        shopObj,
      });

      cursorX += shopObj.width + 0.42;

      // Occasional cozy pocket trees between groups of shops (5+5+4+4 for 18 stores, 4+4+4 for 12, 3+4+3 for 10, 3+3 for 6)
      const isPocketTreeSlot =
        zStores.length >= 16
          ? si === 4 || si === 9 || si === 13
          : zStores.length >= 11
            ? si === 3 || si === 7
            : (si === 2 && zStores.length >= 5) || (si === 6 && zStores.length >= 9);
      if (isPocketTreeSlot) {
        const pocketTree = createStreetTree(zi * 3 + si);
        pocketTree.position.set(cursorX + 0.55, 0, -2.0);
        freezeStaticMatrices(pocketTree);
        addToChunk(cursorX + 0.55, pocketTree, 1.4);
        cursorX += 1.35;
      }
    }

    const zoneEndX = cursorX;
    if (zone.kind === 'mrt' || Number(zone.phase ?? 1) === 1) {
      lastMrtEndX = zoneEndX + 0.8;
    }

    zoneEntries.push({
      id: zone.id,
      zone,
      x: lmCenterX,
      centerX: lmCenterX,
      spanStart: zoneStartX,
      spanEnd: zoneEndX,
      anchorWorld,
      landmarkObj,
    });

    // Breathing district plaza & tree between zones
    if (zi < activeZones.length - 1) {
      const dividerTree = createStreetTree(zi * 2 + 1);
      dividerTree.position.set(cursorX + 1.2, 0, -2.2);
      freezeStaticMatrices(dividerTree);
      addToChunk(cursorX + 1.2, dividerTree, 1.4);
      cursorX += 2.8;
    }
  }

  const endX = Math.max(30, cursorX + 5.5);

  // === 1. CONTINUOUS GROUND SLAB & ROOSEVELT ROAD ===
  const roadBase = buildRoadAndDioramaBase(startX, endX);
  freezeStaticMatrices(roadBase);
  root.add(roadBase);

  // === 2. ELEVATED MRT GREEN LINE VIADUCT (Phase 1 MRT Corridor) ===
  const mrtZoneEntries = zoneEntries.filter(
    (z) => z.zone.kind === 'mrt' || Number(z.zone.phase ?? 1) === 1
  );
  const mrtStopXs = mrtZoneEntries
    .map((z) => z.centerX)
    .filter((x) => Number.isFinite(x))
    .sort((a, b) => a - b);
  let viaductMinX = startX + 0.4;
  let viaductMaxX = lastMrtEndX !== null ? Math.min(endX - 0.6, lastMrtEndX) : endX - 0.6;
  const viaductLen = viaductMaxX - viaductMinX;

  const mrtLineColor =
    mrtZoneEntries[0]?.zone?.lineColor || mrtZoneEntries[0]?.zone?.accentColor || '#008659';

  if (mrtZoneEntries.length > 0 && viaductLen > 10) {
    const viaduct = buildElevatedViaduct(viaductMinX, viaductMaxX, mrtZoneEntries, mrtLineColor);
    freezeStaticMatrices(viaduct);
    root.add(viaduct);

    // Spawn 1–7 animated Taipei MRT trains on dual opposing tracks (z=-5.9 for +1, z=-6.5 for -1)
    const trainCount =
      viaductLen > 900 ? 7 : viaductLen > 680 ? 6 : viaductLen > 480 ? 5 : viaductLen > 320 ? 4 : viaductLen > 150 ? 3 : viaductLen > 70 ? 2 : 1;
    const patrolMinX = viaductMinX + 5.8;
    const patrolMaxX = viaductMaxX - 5.8;
    const patrolSpan = Math.max(2, patrolMaxX - patrolMinX);
    for (let t = 0; t < trainCount; t++) {
      const mrt = createMrtTrain(mrtLineColor);
      const startPos = patrolMinX + ((t + 0.5) / trainCount) * patrolSpan;
      const dir = t % 2 === 0 ? 1 : -1;
      const trackZ = dir > 0 ? -5.9 : -6.5;
      mrt.group.position.set(startPos, 2.98, trackZ);
      root.add(mrt.group);
      const cruiseSpeed = 4.8 + (t % 2) * 0.65;
      trains.push({
        obj: mrt,
        x: startPos,
        dir,
        speed: cruiseSpeed,
        currentSpeed: cruiseSpeed,
        minX: patrolMinX,
        maxX: patrolMaxX,
        dwellTimer: 0,
        lastStopX: null,
      });
    }
  }

  // === 3. STREET FURNITURE (TREES, BUS SHELTERS, BENCHES, STREETLAMPS) ===
  // Bus shelters near each zone along front curb (shifted +1.4 to z = 6.35)
  const busXs = [];
  for (const zEntry of zoneEntries) {
    const bx = Math.min(endX - 3.5, zEntry.centerX + 5.2);
    busXs.push(bx);
    const shelter = createBusShelter(zEntry.zone.busStopLabel || zEntry.zone.name || '公車站');
    shelter.position.set(bx, 0, 6.35);
    freezeStaticMatrices(shelter);
    addToChunk(bx, shelter, 2.2);
    if (typeof shelter.userData?.setNight === 'function') {
      lamps.push({ setNight: shelter.userData.setNight, x: bx });
    }
  }
  const busStopXs = [...busXs].sort((a, b) => a - b);

  // Front sidewalk street trees (skipping bus shelter footprints, shifted +1.4 to z = 6.82)
  // Place 1–2 restrained perched birds on ~38% of street trees!
  const frontTreeXs = [];
  let treeIdx = 0;
  let birdIdx = 0;
  for (let tx = startX + 2.4; tx < endX - 2.0; tx += 6.2) {
    const nearShelter = busXs.some((bx) => Math.abs(tx - bx) < 2.4);
    if (nearShelter) continue;
    frontTreeXs.push(tx);
    const curTreeIdx = treeIdx++;
    const tree = createStreetTree(curTreeIdx);
    tree.position.set(tx, 0, 6.46);
    freezeStaticMatrices(tree);
    addToChunk(tx, tree, 1.4);

    if ((curTreeIdx * 37 + 11) % 100 < 38) {
      const count = curTreeIdx % 3 === 0 ? 2 : 1;
      const baseY = (tree.userData.crownTopY || 1.95) - 0.02;
      for (let k = 0; k < count; k++) {
        const bird = createTreeBird(birdIdx++, false);
        const ox = count === 2 ? (k === 0 ? -0.14 : 0.14) : 0;
        const oz = count === 2 ? (k === 0 ? 0.08 : -0.08) : 0;
        bird.group.position.set(tx + ox, baseY, 6.46 + oz);
        bird.group.rotation.y = (birdIdx % 2 === 0 ? 0.4 : Math.PI - 0.4);
        root.add(bird.group);
        birds.push({
          obj: bird,
          isGliding: false,
          baseY,
          phase: birdIdx * 1.73,
        });
      }
    }
  }

  // Wooden benches aligned cleanly into front facility strip (z = 6.86),
  // locked to the exact midpoint between tree bays (startX + 2.4 + 6.2k -> mid startX + 5.5, step 12.4)
  // plus explicit clearance guards against both bus shelters and street trees.
  const benchXs = [];
  for (let bx = startX + 5.5; bx < endX - 3.0; bx += 12.4) {
    const nearShelter = busXs.some((sx) => Math.abs(bx - sx) < 3.0);
    const nearTree = frontTreeXs.some((tx) => Math.abs(bx - tx) < 1.9);
    if (nearShelter || nearTree) continue;
    benchXs.push(bx);
    const bench = createBench();
    bench.position.set(bx, 0, 6.56);
    freezeStaticMatrices(bench);
    addToChunk(bx, bench, 1.2);
  }

  // Editorial streetlamps along BOTH curbs (back lamps at curb edge z = +0.46 so poles/arms NEVER clip shop awnings!)
  const backLampXs = [];
  for (let lx = startX + 3.2; lx < endX - 2.0; lx += 8.6) {
    backLampXs.push(lx);
    const backLamp = createStreetLamp(1);
    backLamp.group.position.set(lx, 0, 0.46);
    freezeStaticMatrices(backLamp.group);
    addToChunk(lx, backLamp.group, 1.2);
    lamps.push({ ...backLamp, x: lx });
  }
  const frontLampXs = [];
  for (let lx = startX + 7.5; lx < endX - 2.0; lx += 10.4) {
    const nearShelter = busXs.some((sx) => Math.abs(lx - sx) < 2.2);
    if (nearShelter) continue;
    frontLampXs.push(lx);
    const frontLamp = createStreetLamp(-1);
    frontLamp.group.position.set(lx, 0, 6.02);
    freezeStaticMatrices(frontLamp.group);
    addToChunk(lx, frontLamp.group, 1.2);
    lamps.push({ ...frontLamp, x: lx });
  }

  // === 3B. MINI TAIPEI TRAFFIC LIGHTS & ZEBRA CROSSWALKS (SCALES CLEANLY TO 14 ZONES, >= 2.8u CLEAR OF ALL PROPS) ===
  const preferredCwZones = ['guting', 'taipower', 'ntu', 'wanlong', 'dapinglin', 'qizhang', 'xindian'];
  let cwTargets = preferredCwZones
    .map((zid) => zoneEntries.find((z) => z.id === zid))
    .filter(Boolean);
  const desiredCwCount = Math.min(7, Math.max(2, Math.round(zoneEntries.length / 2.1)));
  if (cwTargets.length < desiredCwCount && zoneEntries.length >= desiredCwCount) {
    for (const z of zoneEntries) {
      if (cwTargets.length >= desiredCwCount) break;
      if (!cwTargets.includes(z) && z.id !== 'cksm') cwTargets.push(z);
    }
  }
  const allCurbObstacles = [...busXs, ...benchXs, ...frontTreeXs, ...frontLampXs, ...backLampXs];
  const findClearCrosswalkX = (candidateX) => {
    const ok = (x) =>
      allCurbObstacles.every((ox) => Math.abs(x - ox) >= 2.8) &&
      crosswalks.every((cw) => Math.abs(x - cw.x) >= 16);
    if (ok(candidateX)) return candidateX;
    for (let step = 0.5; step <= 14.0; step += 0.5) {
      if (candidateX + step < endX - 8 && ok(candidateX + step)) return candidateX + step;
      if (candidateX - step > startX + 8 && ok(candidateX - step)) return candidateX - step;
    }
    return candidateX;
  };
  const crosswalkXs = [];
  for (let ci = 0; ci < cwTargets.length; ci++) {
    const zEntry = cwTargets[ci];
    const cwX = findClearCrosswalkX(zEntry.centerX - 3.8);
    crosswalkXs.push(cwX);

    const cwMesh = createCrosswalk();
    cwMesh.position.set(cwX, 0, 0);
    freezeStaticMatrices(cwMesh);
    addToChunk(cwX, cwMesh, 2.2);

    const backLight = createTrafficLight(1);
    backLight.group.position.set(cwX + 1.55, 0, 0.46);
    freezeStaticMatrices(backLight.group);
    addToChunk(cwX + 1.55, backLight.group, 1.0);

    const frontLight = createTrafficLight(-1);
    frontLight.group.position.set(cwX - 1.55, 0, 6.02);
    freezeStaticMatrices(frontLight.group);
    addToChunk(cwX - 1.55, frontLight.group, 1.0);

    // 2 crossing pedestrians per crosswalk waiting cleanly at back/front curb edges
    const pedA = createPedestrian(700 + ci * 2);
    pedA.group.position.set(cwX - 0.55, 0, 0.24);
    pedA.group.rotation.y = 0; // facing +Z across road
    root.add(pedA.group);

    const pedB = createPedestrian(700 + ci * 2 + 1);
    pedB.group.position.set(cwX + 0.55, 0, 6.12);
    pedB.group.rotation.y = Math.PI; // facing -Z across road
    root.add(pedB.group);

    crosswalks.push({
      x: cwX,
      stopPosX: cwX - 2.15,
      stopNegX: cwX + 2.15,
      lights: [backLight, frontLight],
      phaseOffset: ci * 4.0,
      phase: 'green',
      crossingPeds: [
        { obj: pedA, x: cwX - 0.55, z: 0.24, startZ: 0.24, endZ: 6.12, dirZ: 1, crossing: false, phase: ci * 2.1 },
        { obj: pedB, x: cwX + 0.55, z: 6.12, startZ: 6.12, endZ: 0.24, dirZ: -1, crossing: false, phase: ci * 2.1 + 1.4 },
      ],
    });
  }

  // === 4. ANIMATED STROLLING PEDESTRIANS (4 STRICT NON-OVERLAPPING DIRECTIONAL Z LANES, SCALED FOR 14 ZONES) ===
  const streetSpan = Math.max(20, endX - startX - 4);
  const pedCount = Math.max(24, Math.min(196, Math.round(streetSpan / 4.8)));
  const pedMinX = startX + 1.5;
  const pedMaxX = endX - 1.5;
  const pedSpan = Math.max(10, pedMaxX - pedMinX);
  const pedLanes = {
    backPos: [],  // z = -0.52, dir = +1 (0.54u clear of backNeg for umbrellas!)
    backNeg: [],  // z = +0.02, dir = -1
    frontPos: [], // z = +7.42, dir = +1 (clear of front tree crown maxZ = 7.13!)
    frontNeg: [], // z = +7.96, dir = -1 (0.54u clear of frontPos for umbrellas!)
  };
  for (let p = 0; p < pedCount; p++) {
    const ped = createPedestrian(p);
    const onFrontSidewalk = p % 3 === 0;
    const dir = p % 2 === 0 ? 1 : -1;
    const z = onFrontSidewalk ? (dir > 0 ? 7.42 : 7.96) : (dir > 0 ? -0.52 : 0.02);
    const cruiseSpeed = 0.72 + (p % 5) * 0.14;
    ped.group.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    root.add(ped.group);

    const entry = {
      obj: ped,
      len: 0.42,
      x: 0,
      z,
      dir,
      speed: cruiseSpeed,
      currentSpeed: cruiseSpeed,
      phase: p * 1.37,
      minX: pedMinX,
      maxX: pedMaxX,
    };
    pedestrians.push(entry);
    if (onFrontSidewalk) {
      (dir > 0 ? pedLanes.frontPos : pedLanes.frontNeg).push(entry);
    } else {
      (dir > 0 ? pedLanes.backPos : pedLanes.backNeg).push(entry);
    }
  }
  for (const laneList of [pedLanes.backPos, pedLanes.backNeg, pedLanes.frontPos, pedLanes.frontNeg]) {
    const n = laneList.length;
    for (let i = 0; i < n; i++) {
      const entry = laneList[i];
      entry.x = pedMinX + ((i + 0.5) / Math.max(1, n)) * pedSpan;
      entry.obj.group.position.set(entry.x, 0, entry.z);
    }
  }

  // === 4B. SIDEWALK PETS (GUARANTEED 4 CATS + 4 DOGS PER ACTIVE ZONE = 64 PETS, STRICT NON-OVERLAPPING Z LANES!) ===
  const zonePetOrder = [
    { species: 'cat', breed: 'orange-cat' },
    { species: 'dog', breed: 'shiba' },
    { species: 'cat', breed: 'gray-cat' },
    { species: 'dog', breed: 'corgi' },
    { species: 'cat', breed: 'black-cat' },
    { species: 'dog', breed: 'yellow-dog' },
    { species: 'cat', breed: 'cream-cat' },
    { species: 'dog', breed: 'shiba' },
  ];
  const findClearPetX = (candidateX, minBound, maxBound, obstacles, minClear = 1.25) => {
    const isClear = (x) => obstacles.every((ox) => Math.abs(x - ox) >= minClear);
    if (isClear(candidateX)) return candidateX;
    for (let step = 0.5; step <= 6.0; step += 0.5) {
      if (candidateX + step <= maxBound && isClear(candidateX + step)) return candidateX + step;
      if (candidateX - step >= minBound && isClear(candidateX - step)) return candidateX - step;
    }
    return candidateX;
  };

  let petGlobalIdx = 0;
  for (let zi = 0; zi < zoneEntries.length; zi++) {
    const zEntry = zoneEntries[zi];
    const zSpan = Math.max(10, zEntry.spanEnd - zEntry.spanStart);
    for (let pi = 0; pi < zonePetOrder.length; pi++) {
      const slot = zonePetOrder[pi];
      const petSeed = zi * 11 + pi;
      const pet = createSidewalkPet(petSeed, slot.breed);
      let baseX = zEntry.spanStart + zSpan * (0.07 + (pi / zonePetOrder.length) * 0.85);

      const onFrontSidewalk = pi % 2 === 1;
      const isStaticPose = pet.isLounging || pet.isSitting;
      if (onFrontSidewalk) {
        if (isStaticPose) {
          baseX = findClearPetX(baseX, startX + 2.5, endX - 2.5, [...busXs, ...benchXs, ...frontTreeXs, ...frontLampXs, ...crosswalkXs], 1.8);
        }
      } else {
        if (isStaticPose) {
          baseX = findClearPetX(baseX, startX + 2.5, endX - 2.5, [...backLampXs, ...crosswalkXs], 1.8);
        }
      }

      // Back sidewalk: strolling z = +0.28 (clear of backNeg +0.02 & back lamps +0.46), sitting/lounging z = +0.34
      // Front sidewalk: strolling z = +8.42 (clear of frontNeg 7.96), sitting/lounging z = +8.62
      const z = onFrontSidewalk
        ? (isStaticPose ? 8.62 : 8.42)
        : (isStaticPose ? 0.34 : 0.28);
      const dir = (zi + pi) % 2 === 0 ? 1 : -1;
      pet.group.position.set(baseX, 0, z);
      pet.group.rotation.y = dir > 0 ? 0 : Math.PI;
      root.add(pet.group);

      pets.push({
        obj: pet,
        zoneId: zEntry.id,
        kind: pet.kind,
        breed: pet.breed,
        onFrontSidewalk,
        x: baseX,
        z,
        dir,
        speed: isStaticPose ? 0 : 0.48 + (petGlobalIdx % 3) * 0.1,
        phase: petGlobalIdx * 1.9,
        minX: Math.max(startX + 2.0, baseX - 9),
        maxX: Math.min(endX - 2.0, baseX + 9),
      });
      petGlobalIdx++;
    }
  }

  // === 5. 6-TRACK SEPARATED ROAD TRAFFIC (INNER: BUSES+CARS; SLOW: SCOOTERS; CURB: CYCLISTS) ===
  const roadMinX = startX + 1.8;
  const roadMaxX = endX - 1.8;
  const roadSpan = Math.max(12, roadMaxX - roadMinX);

  const lanes = {
    innerPos: [],   // z = 3.82, dir = +1 (buses + cars/taxis)
    innerNeg: [],   // z = 2.58, dir = -1 (buses + cars/taxis)
    scooterPos: [], // z = 4.86, dir = +1 (scooters)
    scooterNeg: [], // z = 1.54, dir = -1 (scooters)
    cyclistPos: [], // z = 5.46, dir = +1 (cyclists, curb-most)
    cyclistNeg: [], // z = 0.94, dir = -1 (cyclists, curb-most)
  };

  // Helper to evenly distribute all actors in a track so frame 0 has 0 bumper overlaps
  const assignLanePositions = (list, z, dir) => {
    const n = list.length;
    if (n === 0) return;
    const step = roadSpan / n;
    for (let i = 0; i < n; i++) {
      const a = list[i];
      const x = roadMinX + (i + 0.5) * step;
      a.x = x;
      a.z = z;
      a.dir = dir;
      a.minX = roadMinX;
      a.maxX = roadMaxX;
      a.obj.group.position.set(x, -0.05, z);
      a.obj.group.rotation.y = dir > 0 ? 0 : Math.PI;
    }
  };

  // 5A. Inner Fast Lane — Cars & Taxis (z = 3.82 eastbound, z = 2.58 westbound)
  const carSpecs = [
    { kind: 'taxi', color: '#f2be22' },
    { kind: 'car', color: '#d87c62' },
    { kind: 'car', color: '#6b8ba4' },
    { kind: 'taxi', color: '#f2be22' },
    { kind: 'car', color: '#6f8f72' },
    { kind: 'car', color: '#b8765c' },
  ];
  const carCount = Math.max(8, Math.min(46, Math.round(streetSpan / 21)));
  for (let v = 0; v < carCount; v++) {
    const spec = carSpecs[v % carSpecs.length];
    const dir = v % 2 === 0 ? 1 : -1;
    const veh = createVehicle(spec.kind, spec.color);
    root.add(veh.group);
    const cruiseSpeed = 3.1 + (v % 3) * 0.38;
    const entry = {
      obj: veh,
      actorType: 'car',
      lane: 'inner',
      len: 2.15,
      x: 0,
      z: dir > 0 ? 3.82 : 2.58,
      dir,
      speed: cruiseSpeed,
      currentSpeed: cruiseSpeed,
      minX: roadMinX,
      maxX: roadMaxX,
    };
    vehicles.push(entry);
    (dir > 0 ? lanes.innerPos : lanes.innerNeg).push(entry);
  }

  // 5B. Inner Fast Lane — Taipei City Buses (236 / 251 / 606 / 0南 / 644) interleaved with cars
  const busCount = Math.max(3, Math.min(14, Math.round(streetSpan / 76)));
  const insertInterleaved = (laneList, items) => {
    if (items.length === 0) return;
    const stride = Math.max(1, Math.floor(laneList.length / items.length));
    for (let k = items.length - 1; k >= 0; k--) {
      const idx = Math.min(laneList.length, k * stride);
      laneList.splice(idx, 0, items[k]);
    }
  };
  const busesPos = [];
  const busesNeg = [];
  for (let b = 0; b < busCount; b++) {
    const bus = createTaipeiBus(b);
    const dir = b % 2 === 0 ? 1 : -1;
    root.add(bus.group);
    const cruiseSpeed = 2.6 + (b % 2) * 0.22;
    const entry = {
      obj: bus,
      actorType: 'bus',
      isBus: true,
      lane: 'inner',
      len: 3.85,
      x: 0,
      z: dir > 0 ? 3.82 : 2.58,
      dir,
      speed: cruiseSpeed,
      currentSpeed: cruiseSpeed,
      minX: roadMinX,
      maxX: roadMaxX,
      dwellTimer: 0,
      lastStopX: null,
    };
    buses.push(entry);
    (dir > 0 ? busesPos : busesNeg).push(entry);
  }
  insertInterleaved(lanes.innerPos, busesPos);
  insertInterleaved(lanes.innerNeg, busesNeg);

  // 5C. Dedicated Scooter Slow Lane (z = 4.86 eastbound, z = 1.54 westbound)
  const scooterColors = ['#4f867d', '#d99838', '#b5564d', '#5c7a94', '#7a8f63'];
  const scooterCount = Math.max(8, Math.min(44, Math.round(streetSpan / 22)));
  for (let s = 0; s < scooterCount; s++) {
    const dir = s % 2 === 0 ? 1 : -1;
    const scooter = createVehicle('scooter', scooterColors[s % scooterColors.length]);
    root.add(scooter.group);
    const cruiseSpeed = 3.55 + (s % 3) * 0.35;
    const entry = {
      obj: scooter,
      actorType: 'scooter',
      lane: 'scooter',
      len: 1.05,
      x: 0,
      z: dir > 0 ? 4.86 : 1.54,
      dir,
      speed: cruiseSpeed,
      currentSpeed: cruiseSpeed,
      minX: roadMinX,
      maxX: roadMaxX,
    };
    scooters.push(entry);
    (dir > 0 ? lanes.scooterPos : lanes.scooterNeg).push(entry);
  }

  // 5D. Dedicated Curb-Most Cyclist Track (z = 5.46 eastbound, z = 0.94 westbound — never blocks scooters!)
  const cyclistCount = Math.max(4, Math.min(22, Math.round(streetSpan / 48)));
  for (let c = 0; c < cyclistCount; c++) {
    const cyc = createCyclist(c);
    const dir = c % 2 === 0 ? 1 : -1;
    root.add(cyc.group);
    const cruiseSpeed = 2.15 + (c % 3) * 0.24;
    const entry = {
      obj: cyc,
      actorType: 'cyclist',
      isCyclist: true,
      lane: 'cyclist',
      len: 0.95,
      x: 0,
      z: dir > 0 ? 5.46 : 0.94,
      dir,
      speed: cruiseSpeed,
      currentSpeed: cruiseSpeed,
      phase: c * 1.5,
      minX: roadMinX,
      maxX: roadMaxX,
    };
    cyclists.push(entry);
    (dir > 0 ? lanes.cyclistPos : lanes.cyclistNeg).push(entry);
  }

  // Place all 6 independent tracks evenly with guaranteed 0 overlaps at frame 0
  assignLanePositions(lanes.innerPos, 3.82, 1);
  assignLanePositions(lanes.innerNeg, 2.58, -1);
  assignLanePositions(lanes.scooterPos, 4.86, 1);
  assignLanePositions(lanes.scooterNeg, 1.54, -1);
  assignLanePositions(lanes.cyclistPos, 5.46, 1);
  assignLanePositions(lanes.cyclistNeg, 0.94, -1);

  // === 5E. TINY GLIDING SKYLINE BIRDS (3–5 HIGH ABOVE SKYLINE DURING DAYTIME) ===
  const glideCount = Math.max(3, Math.min(5, Math.round(zoneEntries.length / 3)));
  for (let gIdx = 0; gIdx < glideCount; gIdx++) {
    const gBird = createTreeBird(gIdx + 10, true);
    const dir = gIdx % 2 === 0 ? 1 : -1;
    const gx = startX + 20 + ((gIdx + 0.5) / glideCount) * (endX - startX - 40);
    const gy = 7.4 + gIdx * 0.9;
    const gz = -4.5 + gIdx * 3.2;
    gBird.group.position.set(gx, gy, gz);
    gBird.group.rotation.y = dir > 0 ? 0 : Math.PI;
    root.add(gBird.group);
    birds.push({
      obj: gBird,
      isGliding: true,
      x: gx,
      baseY: gy,
      baseZ: gz,
      dir,
      speed: 2.2 + gIdx * 0.35,
      phase: gIdx * 2.4,
      minX: startX + 5,
      maxX: endX - 5,
    });
  }

  return {
    root,
    chunks: Array.from(chunkMap.values()),
    bounds: {
      minX: startX + 6.5,
      maxX: endX - 6.0,
      startX,
      endX,
    },
    zoneEntries,
    storeEntries,
    pickables,
    lamps,
    crosswalks,
    pedestrians,
    pedLanes,
    pets,
    birds,
    cyclists,
    scooters,
    vehicles,
    buses,
    lanes,
    busStopXs,
    trains,
    mrtStopXs,
  };
}
