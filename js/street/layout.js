import * as THREE from 'three';
import {
  INK_LINE_MAT,
  SOFT_INK_LINE_MAT,
  createToonMaterial,
  createInkBox,
  addInkEdges,
} from '../core/toon.js?v=2026.12.13-2';
import {
  createStreetTree,
  createBusShelter,
  createStreetLamp,
  createBench,
  createPedestrian,
  createSidewalkPet,
  createCyclist,
  createVehicle,
  createTaipeiBus,
  createMrtTrain,
} from '../archetypes/parts.js?v=2026.12.13-2';
import { createShopfront } from '../archetypes/shopfront.js?v=2026.12.13-2';
import { createStall } from '../archetypes/stall.js?v=2026.12.13-2';
import { createLandmark } from '../archetypes/landmarks.js?v=2026.12.13-2';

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
  const totalZ = 15.8; // z from -9.2 to +6.6
  const baseZ = -1.3;
  const baseSlab = createInkBox(len, 0.82, totalZ, '#c8a77e', { castShadow: false });
  baseSlab.position.set(cx, -0.46, baseZ);
  g.add(baseSlab);

  // 2. Back sidewalk & building deck (z = -9.2 to +0.6, width 9.8)
  const backDeck = createInkBox(len, 0.1, 9.8, '#ece4d4', { castShadow: false });
  backDeck.position.set(cx, -0.05, -4.3);
  g.add(backDeck);

  // 3. Front sidewalk deck (z = +4.4 to +6.6, width 2.2)
  const frontDeck = createInkBox(len, 0.1, 2.2, '#ece4d4', { castShadow: false });
  frontDeck.position.set(cx, -0.05, 5.5);
  g.add(frontDeck);

  // 4. Roadway asphalt (z = +0.6 to +4.4, width 3.8, slightly recessed)
  const road = createInkBox(len, 0.08, 3.8, '#9b958b', { castShadow: false });
  road.position.set(cx, -0.1, 2.5);
  g.add(road);

  // 5. Crisp solid curb edge lines along asphalt
  for (const lz of [0.78, 4.22]) {
    const edgeLine = createInkBox(len - 0.6, 0.015, 0.09, '#e9e2d4', {
      edges: false,
      castShadow: false,
    });
    edgeLine.position.set(cx, -0.052, lz);
    g.add(edgeLine);
  }

  // 6. Dashed white lane markings down center of Roosevelt Road (z = 2.5)
  const dashLen = 1.65;
  const dashStep = 3.2;
  const dashGeo = new THREE.BoxGeometry(dashLen, 0.016, 0.11);
  const dashMat = createToonMaterial('#f4f0e6');
  for (let dx = startX + 1.8; dx < endX - 1.8; dx += dashStep) {
    const dash = new THREE.Mesh(dashGeo, dashMat);
    dash.receiveShadow = true;
    dash.position.set(dx, -0.05, 2.5);
    g.add(dash);
  }

  // 7. Subtle sidewalk concrete expansion joint lines (matches architectural drawing look!)
  const jointVerts = [];
  for (let jx = startX + 2.0; jx < endX - 1.5; jx += 2.6) {
    // Front sidewalk joints
    jointVerts.push(jx, 0.006, 4.44, jx, 0.006, 6.56);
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
  const pedestrians = [];
  const pets = [];
  const cyclists = [];
  const vehicles = [];
  const buses = [];
  const trains = [];

  let cursorX = 3.2;
  const startX = -3.5;
  let lastMrtEndX = null;

  for (let zi = 0; zi < activeZones.length; zi++) {
    const zone = activeZones[zi];
    const landmarkObj = createLandmark(zone);
    const lmCenterX = cursorX + landmarkObj.width / 2;

    landmarkObj.group.position.set(lmCenterX, 0, 0);
    root.add(landmarkObj.group);
    pickables.push({ x: lmCenterX, group: landmarkObj.group });

    const anchorWorld = landmarkObj.anchorLocal.clone().add(new THREE.Vector3(lmCenterX, 0, 0));
    const zoneStartX = cursorX;

    cursorX += landmarkObj.width + 1.55;

    // Place all curated stores for this zone
    const zStores = storesByZone.get(zone.id) || [];
    for (let si = 0; si < zStores.length; si++) {
      const store = zStores[si];
      const isStall = store?.archetype === 'stall' || store?.roofStyle === 'canopy';
      const shopObj = isStall ? createStall(store, si) : createShopfront(store, si);

      const cx = cursorX + shopObj.width / 2;
      const cz = isStall ? -2.68 : -2.85;
      shopObj.group.position.set(cx, 0, cz);
      root.add(shopObj.group);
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
        root.add(pocketTree);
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
      root.add(dividerTree);
      cursorX += 2.8;
    }
  }

  const endX = Math.max(30, cursorX + 5.5);

  // === 1. CONTINUOUS GROUND SLAB & ROOSEVELT ROAD ===
  root.add(buildRoadAndDioramaBase(startX, endX));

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
    root.add(buildElevatedViaduct(viaductMinX, viaductMaxX, mrtZoneEntries, mrtLineColor));

    // Spawn 1–4 animated Taipei MRT trains on dual opposing tracks (z=-5.9 for +1, z=-6.5 for -1)
    const trainCount = viaductLen > 320 ? 4 : viaductLen > 150 ? 3 : viaductLen > 70 ? 2 : 1;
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
  // Bus shelters near each zone along front curb
  const busXs = [];
  for (const zEntry of zoneEntries) {
    const bx = Math.min(endX - 3.5, zEntry.centerX + 5.2);
    busXs.push(bx);
    const shelter = createBusShelter(zEntry.zone.busStopLabel || zEntry.zone.name || '公車站');
    shelter.position.set(bx, 0, 4.95);
    root.add(shelter);
    if (typeof shelter.userData?.setNight === 'function') {
      lamps.push({ setNight: shelter.userData.setNight });
    }
  }
  const busStopXs = [...busXs].sort((a, b) => a - b);

  // Front sidewalk street trees (skipping bus shelter footprints)
  let treeIdx = 0;
  for (let tx = startX + 2.4; tx < endX - 2.0; tx += 6.2) {
    const nearShelter = busXs.some((bx) => Math.abs(tx - bx) < 2.4);
    if (nearShelter) continue;
    const tree = createStreetTree(treeIdx++);
    tree.position.set(tx, 0, 5.42);
    root.add(tree);
  }

  // Wooden benches on front sidewalk
  for (let bx = startX + 5.6; bx < endX - 3.0; bx += 12.8) {
    const nearShelter = busXs.some((sx) => Math.abs(bx - sx) < 3.0);
    if (nearShelter) continue;
    const bench = createBench();
    bench.position.set(bx, 0, 5.88);
    root.add(bench);
  }

  // Editorial streetlamps along BOTH curbs for warm rhythmic night light pools
  for (let lx = startX + 3.2; lx < endX - 2.0; lx += 8.6) {
    const backLamp = createStreetLamp(1);
    backLamp.group.position.set(lx, 0, 0.34);
    root.add(backLamp.group);
    lamps.push(backLamp);
  }
  for (let lx = startX + 7.5; lx < endX - 2.0; lx += 10.4) {
    const nearShelter = busXs.some((sx) => Math.abs(lx - sx) < 2.2);
    if (nearShelter) continue;
    const frontLamp = createStreetLamp(-1);
    frontLamp.group.position.set(lx, 0, 4.62);
    root.add(frontLamp.group);
    lamps.push(frontLamp);
  }

  // === 4. ANIMATED STROLLING PEDESTRIANS ===
  const streetSpan = Math.max(20, endX - startX - 4);
  const pedCount = Math.max(10, Math.min(64, Math.round(streetSpan / 10.5)));
  for (let p = 0; p < pedCount; p++) {
    const ped = createPedestrian(p);
    const onFrontSidewalk = p % 3 === 0;
    const z = onFrontSidewalk ? 5.92 + ((p % 2) * 0.22 - 0.11) : -0.35 + ((p % 3) * 0.25);
    const x = startX + 2.5 + ((p + 0.35) / pedCount) * (endX - startX - 5);
    const dir = p % 2 === 0 ? 1 : -1;
    ped.group.position.set(x, 0, z);
    ped.group.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    root.add(ped.group);

    pedestrians.push({
      obj: ped,
      x,
      z,
      dir,
      speed: 0.72 + (p % 5) * 0.14,
      phase: p * 1.37,
      minX: startX + 1.5,
      maxX: endX - 1.5,
    });
  }

  // === 4B. SPARSE SIDEWALK PETS (SHIBA/CORGI & NEIGHBORHOOD CATS) ===
  const petCount = Math.max(3, Math.min(8, activeZones.length));
  for (let p = 0; p < petCount; p++) {
    const pet = createSidewalkPet(p);
    const zZone = activeZones[p % activeZones.length];
    const zEntry = zoneEntries.find((z) => z.id === zZone.id);
    const baseX = zEntry
      ? zEntry.spanStart + (zEntry.spanEnd - zEntry.spanStart) * (0.28 + (p % 3) * 0.22)
      : startX + 6 + ((p + 0.5) / petCount) * (endX - startX - 12);
    const z = pet.isLounging ? -0.92 : p % 2 === 0 ? -0.58 : 5.65;
    const dir = p % 2 === 0 ? 1 : -1;
    pet.group.position.set(baseX, 0, z);
    pet.group.rotation.y = dir > 0 ? 0 : Math.PI;
    root.add(pet.group);

    pets.push({
      obj: pet,
      x: baseX,
      z,
      dir,
      speed: pet.isLounging ? 0 : 0.48 + (p % 3) * 0.1,
      phase: p * 1.9,
      minX: Math.max(startX + 2.0, baseX - 9),
      maxX: Math.min(endX - 2.0, baseX + 9),
    });
  }

  // === 4C. SPARSE TAIPEI CYCLISTS (YOUBIKE & COMMUTER BIKES ON OUTER ROAD EDGE) ===
  const cyclistCount = Math.max(3, Math.min(8, Math.round(streetSpan / 92)));
  for (let c = 0; c < cyclistCount; c++) {
    const cyc = createCyclist(c);
    const dir = c % 2 === 0 ? 1 : -1;
    const z = dir > 0 ? 4.02 : 0.98;
    const x = startX + 6 + ((c + 0.4) / cyclistCount) * (endX - startX - 12);
    cyc.group.position.set(x, -0.05, z);
    cyc.group.rotation.y = dir > 0 ? 0 : Math.PI;
    root.add(cyc.group);

    cyclists.push({
      obj: cyc,
      x,
      z,
      dir,
      speed: 2.15 + (c % 3) * 0.28,
      phase: c * 1.5,
      minX: startX + 1.5,
      maxX: endX - 1.5,
    });
  }

  // === 5. ANIMATED TAIPEI VEHICLES (TAXIS, CARS, SCOOTERS) ===
  const vehicleSpecs = [
    { kind: 'taxi', color: '#f2be22', lane: 1 },
    { kind: 'scooter', color: '#4f867d', lane: -1 },
    { kind: 'car', color: '#d87c62', lane: 1 },
    { kind: 'scooter', color: '#d99838', lane: 1 },
    { kind: 'car', color: '#6b8ba4', lane: -1 },
    { kind: 'taxi', color: '#f2be22', lane: -1 },
    { kind: 'scooter', color: '#b5564d', lane: 1 },
  ];
  const vehCount = Math.max(4, Math.min(18, Math.round(streetSpan / 38)));
  for (let v = 0; v < vehCount; v++) {
    const spec = vehicleSpecs[v % vehicleSpecs.length];
    const veh = createVehicle(spec.kind, spec.color);
    const z = spec.lane > 0 ? 3.45 : 1.55;
    const x = startX + 4 + (v / vehCount) * (endX - startX - 8);
    veh.group.position.set(x, -0.05, z);
    veh.group.rotation.y = spec.lane > 0 ? 0 : Math.PI;
    root.add(veh.group);

    vehicles.push({
      obj: veh,
      x,
      dir: spec.lane,
      speed: (spec.kind === 'scooter' ? 3.8 : 3.0) + (v % 3) * 0.45,
      minX: startX + 1.2,
      maxX: endX - 1.2,
    });
  }

  // === 5B. ANIMATED TAIPEI CITY BUSES (236 / 251 / 606 / 0南 / 644) ===
  const busCount = Math.max(2, Math.min(5, Math.round(streetSpan / 135)));
  for (let b = 0; b < busCount; b++) {
    const bus = createTaipeiBus(b);
    const dir = b % 2 === 0 ? 1 : -1;
    const z = dir > 0 ? 3.45 : 1.55;
    const x = startX + 12 + ((b + 0.5) / busCount) * (endX - startX - 24);
    bus.group.position.set(x, -0.05, z);
    bus.group.rotation.y = dir > 0 ? 0 : Math.PI;
    root.add(bus.group);

    const cruiseSpeed = 2.55 + (b % 2) * 0.25;
    buses.push({
      obj: bus,
      x,
      dir,
      speed: cruiseSpeed,
      currentSpeed: cruiseSpeed,
      minX: startX + 2.0,
      maxX: endX - 2.0,
      dwellTimer: 0,
      lastStopX: null,
    });
  }

  return {
    root,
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
    pedestrians,
    pets,
    cyclists,
    vehicles,
    buses,
    busStopXs,
    trains,
    mrtStopXs,
  };
}
