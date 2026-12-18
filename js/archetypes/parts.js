import * as THREE from 'three';
import {
  INK_LINE_MAT,
  SOFT_INK_LINE_MAT,
  createToonMaterial,
  createInkBox,
  createInkCylinder,
  createInkSphere,
  addInkEdges,
  addSilhouetteHull,
  createGlowPoolTexture,
  createSignTexture,
} from '../core/toon.js?v=2026.12.18-5';

export function hashString(str) {
  let h = 2166136261;
  const s = String(str || 'store');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

let sharedGlowPoolTex = null;
function getGlowPoolTex() {
  if (!sharedGlowPoolTex) {
    sharedGlowPoolTex = createGlowPoolTexture();
    if (sharedGlowPoolTex) {
      sharedGlowPoolTex.userData = { ...(sharedGlowPoolTex.userData || {}), shared: true };
    }
  }
  return sharedGlowPoolTex;
}

/**
 * Editorial rounded street tree matching nh-food.goquite.online's spherical trees.
 */
export function createStreetTree(variant = 0) {
  const g = new THREE.Group();

  // Planter pit curb + soil
  const curb = createInkBox(0.92, 0.1, 0.92, '#dcd2c0', { castShadow: false });
  curb.position.y = 0.05;
  g.add(curb);

  const soil = createInkBox(0.76, 0.05, 0.76, '#876b50', { edges: false, castShadow: false });
  soil.position.y = 0.09;
  g.add(soil);

  // Trunk
  const trunkH = variant % 3 === 1 ? 0.92 : 0.78;
  const trunk = createInkCylinder(0.08, 0.11, trunkH, 8, '#7a593c', {
    silhouette: true,
    silhouetteScale: 1.15,
  });
  trunk.position.y = 0.08 + trunkH / 2;
  g.add(trunk);

  // Foliage palette (muted matcha/sage editorial greens)
  const greens = ['#77a658', '#6a984e', '#85b064'];
  const leafColor = greens[Math.abs(variant) % greens.length];
  const r = variant % 2 === 0 ? 0.56 : 0.62;

  const crown = createInkSphere(r, 14, 12, leafColor, { silhouette: true, silhouetteScale: 1.075 });
  crown.scale.set(1.0, 0.94, 1.0);
  crown.position.y = 0.08 + trunkH + r * 0.72;
  g.add(crown);

  if (variant % 3 === 2) {
    // Secondary cozy side puff for lush campus/plaza trees
    const puff = createInkSphere(r * 0.68, 12, 10, '#88b366', { silhouette: true, silhouetteScale: 1.08 });
    puff.position.set(r * 0.45, 0.08 + trunkH + r * 0.55, -r * 0.2);
    g.add(puff);
  }

  g.userData.crownTopY = 0.08 + trunkH + r * 0.72 + r * 0.94;
  return g;
}

/**
 * Tiny, adorable rounded chibi Taipei birds: 麻雀 (sparrow) & 白頭翁 (light-vented bulbul).
 * Smooth SphereGeometry/ConeGeometry wrapped in addSilhouetteHull (castShadow = false, edges = false).
 */
export function createTreeBird(seed = 0, isGliding = false) {
  const g = new THREE.Group();
  const isSparrow = Math.abs(seed) % 2 === 0;
  const bodyColor = isSparrow ? '#9e6b43' : '#7e8c69';
  const bellyColor = isSparrow ? '#f2e8d4' : '#f0ece0';
  const capColor = isSparrow ? '#6e4426' : '#24262a';

  const makeRound = (geo, col, hull = 1.16) => {
    const m = new THREE.Mesh(geo, createToonMaterial(col));
    m.castShadow = false;
    m.receiveShadow = false;
    if (hull > 1) addSilhouetteHull(m, hull);
    return m;
  };

  if (isGliding) {
    // Tiny soaring skyline bird (+X forward)
    const body = makeRound(new THREE.SphereGeometry(0.055, 8, 6), bodyColor, 1.15);
    body.scale.set(1.65, 0.75, 0.85);
    g.add(body);

    const wingGeo = new THREE.BoxGeometry(0.11, 0.018, 0.22);
    const leftWing = makeRound(wingGeo, capColor, 1.12);
    leftWing.position.set(0, 0.02, -0.14);
    g.add(leftWing);

    const rightWing = makeRound(wingGeo, capColor, 1.12);
    rightWing.position.set(0, 0.02, 0.14);
    g.add(rightWing);

    return { group: g, headGroup: null, leftWing, rightWing, isGliding: true, species: isSparrow ? 'sparrow' : 'bulbul' };
  }

  // Perched chibi bird (+X forward)
  const body = makeRound(new THREE.SphereGeometry(0.072, 10, 8), bodyColor, 1.15);
  body.scale.set(1.22, 0.92, 0.95);
  body.position.set(0, 0.068, 0);
  g.add(body);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 6), createToonMaterial(bellyColor));
  belly.scale.set(1.05, 0.82, 0.88);
  belly.position.set(0.018, 0.055, 0);
  belly.castShadow = false;
  g.add(belly);

  const headGroup = new THREE.Group();
  headGroup.position.set(0.072, 0.135, 0);
  const head = makeRound(new THREE.SphereGeometry(0.055, 10, 8), bodyColor, 1.15);
  headGroup.add(head);

  if (isSparrow) {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 6), createToonMaterial(capColor));
    cap.scale.set(1.0, 0.55, 1.0);
    cap.position.set(-0.004, 0.028, 0);
    cap.castShadow = false;
    headGroup.add(cap);
  } else {
    // Iconic 白頭翁 black cap + crisp white crown patch!
    const blackCap = new THREE.Mesh(new THREE.SphereGeometry(0.053, 8, 6), createToonMaterial(capColor));
    blackCap.scale.set(1.02, 0.65, 1.02);
    blackCap.position.set(0.004, 0.024, 0);
    blackCap.castShadow = false;
    headGroup.add(blackCap);

    const whiteCrown = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 6), createToonMaterial('#faf8f2'));
    whiteCrown.scale.set(0.95, 0.52, 0.92);
    whiteCrown.position.set(-0.018, 0.036, 0);
    whiteCrown.castShadow = false;
    headGroup.add(whiteCrown);
  }

  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.045, 5), createToonMaterial('#2b2824'));
  beak.rotation.z = -Math.PI / 2;
  beak.position.set(0.068, -0.004, 0);
  beak.castShadow = false;
  headGroup.add(beak);

  g.add(headGroup);

  const tail = makeRound(new THREE.ConeGeometry(0.022, 0.1, 6), capColor, 1.15);
  tail.rotation.z = 0.85;
  tail.position.set(-0.105, 0.088, 0);
  g.add(tail);

  return { group: g, headGroup, leftWing: null, rightWing: null, isGliding: false, species: isSparrow ? 'sparrow' : 'bulbul' };
}

/**
 * Iconic NTU Royal Palm (大王椰子) for 椰林大道.
 */
export function createRoyalPalm(height = 3.8) {
  const g = new THREE.Group();
  const h = Number.isFinite(height) ? height : 3.8;

  // Soil ring
  const planter = createInkCylinder(0.42, 0.46, 0.14, 10, '#d8ceb8', { castShadow: false });
  planter.position.y = 0.07;
  g.add(planter);

  // Slightly bulbous iconic pale concrete-gray trunk
  const lowerH = h * 0.52;
  const upperH = h * 0.34;
  const lowerTrunk = createInkCylinder(0.16, 0.21, lowerH, 10, '#c8c2b6', {
    silhouette: true,
    silhouetteScale: 1.12,
  });
  lowerTrunk.position.y = 0.12 + lowerH / 2;
  g.add(lowerTrunk);

  const upperTrunk = createInkCylinder(0.11, 0.16, upperH, 10, '#d2ccc0', {
    silhouette: true,
    silhouetteScale: 1.12,
  });
  upperTrunk.position.y = 0.12 + lowerH + upperH / 2;
  g.add(upperTrunk);

  // Bright green crownshaft
  const shaftH = h * 0.16;
  const shaft = createInkCylinder(0.1, 0.12, shaftH, 8, '#5f9448', {
    silhouette: true,
    silhouetteScale: 1.14,
  });
  shaft.position.y = 0.12 + lowerH + upperH + shaftH / 2;
  g.add(shaft);

  // Crown of 8 arching tropical fronds
  const crownTopY = 0.12 + lowerH + upperH + shaftH;
  const frondGroup = new THREE.Group();
  frondGroup.position.y = crownTopY;

  const frondCount = 8;
  for (let i = 0; i < frondCount; i++) {
    const angle = (i / frondCount) * Math.PI * 2 + 0.2;
    const arm = new THREE.Group();
    arm.rotation.y = angle;

    const blade1 = createInkBox(0.28, 0.05, 0.92, i % 2 === 0 ? '#6ca14d' : '#7cb05c', {
      threshold: 25,
    });
    blade1.position.set(0, 0.14, 0.42);
    blade1.rotation.x = -0.32;
    arm.add(blade1);

    const blade2 = createInkBox(0.2, 0.04, 0.72, '#5c9142', { threshold: 25 });
    blade2.position.set(0, 0.04, 1.12);
    blade2.rotation.x = 0.42;
    arm.add(blade2);

    frondGroup.add(arm);
  }

  // Top tuft
  const topTuft = createInkSphere(0.18, 8, 8, '#6ca14d', { silhouette: true, silhouetteScale: 1.1 });
  topTuft.position.y = 0.14;
  frondGroup.add(topTuft);

  g.add(frondGroup);
  return g;
}

/**
 * Small potted shopfront plant (like the doorway bushes in final_step_21.png).
 */
export function createPottedPlant(variant = 0) {
  const g = new THREE.Group();
  const pot = createInkCylinder(0.18, 0.14, 0.24, 8, variant % 2 === 0 ? '#b86843' : '#9e7c5a', {
    edges: true,
    threshold: 30,
  });
  pot.position.y = 0.12;
  g.add(pot);

  const bush = createInkSphere(0.22, 10, 8, variant % 2 === 0 ? '#6fa152' : '#7ead5f', {
    silhouette: true,
    silhouetteScale: 1.1,
  });
  bush.position.y = 0.34;
  g.add(bush);
  return g;
}

/**
 * Row of Taipei YouBike 2.0 orange/yellow bicycles outside MRT stations.
 */
export function createYouBikeRack(count = 6) {
  const g = new THREE.Group();
  const n = Math.max(2, Math.min(8, Math.floor(count)));
  const spacing = 0.46;
  const totalW = (n - 1) * spacing + 0.5;

  // Concrete dock rail
  const baseRail = createInkBox(totalW, 0.07, 0.26, '#c7bfb0', { castShadow: false });
  baseRail.position.set(0, 0.035, -0.25);
  g.add(baseRail);

  const bikeBodies = [];

  for (let i = 0; i < n; i++) {
    const x = -((n - 1) * spacing) / 2 + i * spacing;
    const slot = new THREE.Group();
    slot.position.set(x, 0, 0);

    // Dock pillar (always visible — shows as an empty dock when no bike is parked)
    const pillar = createInkBox(0.08, 0.36, 0.08, '#f0f0ec', { castShadow: false });
    pillar.position.set(0, 0.18, -0.26);
    slot.add(pillar);

    // Bicycle body (toggled dynamically to match real-time available YouBike count!)
    const bikeBody = new THREE.Group();

    // Rear & front tiny dark wheels
    const wheelGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.05, 10);
    wheelGeo.rotateZ(Math.PI / 2);
    const wheelMat = createToonMaterial('#2b2d30');

    const rearW = new THREE.Mesh(wheelGeo, wheelMat);
    rearW.position.set(0, 0.14, 0.2);
    addSilhouetteHull(rearW, 1.14);
    bikeBody.add(rearW);

    const frontW = new THREE.Mesh(wheelGeo, wheelMat);
    frontW.position.set(0, 0.14, -0.14);
    addSilhouetteHull(frontW, 1.14);
    bikeBody.add(frontW);

    // Iconic YouBike 2.0 warm yellow-orange body frame & basket
    const frameColor = i % 2 === 0 ? '#f2a81d' : '#ea8c1e';
    const frame = createInkBox(0.08, 0.16, 0.34, frameColor, { castShadow: false });
    frame.position.set(0, 0.28, 0.03);
    bikeBody.add(frame);

    const seat = createInkBox(0.12, 0.06, 0.14, '#2f3033', { castShadow: false });
    seat.position.set(0, 0.4, 0.16);
    bikeBody.add(seat);

    const handle = createInkBox(0.22, 0.05, 0.06, '#33363a', { castShadow: false });
    handle.position.set(0, 0.42, -0.14);
    bikeBody.add(handle);

    const basket = createInkBox(0.16, 0.12, 0.14, '#f5d24c', { castShadow: false });
    basket.position.set(0, 0.36, -0.2);
    bikeBody.add(basket);

    slot.add(bikeBody);
    bikeBodies.push(bikeBody);
    g.add(slot);
  }

  g.userData.rackSlots = n;
  g.userData.setBikeCount = (available) => {
    const num = Number(available);
    if (!Number.isFinite(num)) return;
    const visibleCount = Math.max(0, Math.min(n, Math.round(num)));
    for (let i = 0; i < bikeBodies.length; i++) {
      bikeBodies[i].visible = i < visibleCount;
    }
  };

  return g;
}

/**
 * Editorial Taipei sidewalk bus shelter with route map poster, glowing LED arrival strip,
 * compact bench, and classic white-green Taipei bus stop totem pole.
 */
export function createBusShelter(label = '公車站') {
  const g = new THREE.Group();
  const ledMats = [];

  // Dark-slate cantilevered canopy roof + subtle fascia trim
  const roof = createInkBox(2.35, 0.1, 0.96, '#38414a');
  roof.position.set(0, 1.24, 0.02);
  roof.rotation.x = 0.1;
  g.add(roof);

  const roofTrim = createInkBox(2.38, 0.04, 0.08, '#008659', { edges: false, castShadow: false });
  roofTrim.position.set(0, 1.18, -0.44);
  g.add(roofTrim);

  // Back frame + frosted translucent glass panel
  const frame = createInkBox(1.96, 1.12, 0.08, '#38414a', { castShadow: false });
  frame.position.set(-0.08, 0.58, 0.28);
  g.add(frame);

  const glass = createInkBox(1.82, 0.92, 0.1, '#c8d6dc', {
    edges: false,
    castShadow: false,
    matOpts: { transparent: true, opacity: 0.62 },
  });
  glass.position.set(-0.08, 0.6, 0.28);
  g.add(glass);

  // Route map poster mounted on left half of back glass
  const posterBg = createInkBox(0.56, 0.64, 0.03, '#f7f2e5', { castShadow: false });
  posterBg.position.set(-0.62, 0.66, 0.22);
  g.add(posterBg);

  const routeColors = ['#008659', '#d8603a', '#3b6ea5'];
  for (let r = 0; r < routeColors.length; r++) {
    const line = createInkBox(0.42, 0.04, 0.02, routeColors[r], { edges: false, castShadow: false });
    line.position.set(-0.62, 0.82 - r * 0.14, 0.2);
    g.add(line);
  }

  // Glowing warm-amber LED bus-arrival display under canopy fascia
  const ledBox = createInkBox(1.02, 0.16, 0.08, '#1e2226', { castShadow: false });
  ledBox.position.set(0.18, 1.08, -0.34);
  g.add(ledBox);

  const ledMat = new THREE.MeshBasicMaterial({ color: 0xe6a23c });
  ledMats.push(ledMat);
  const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.075, 0.09), ledMat);
  ledStrip.position.set(0.18, 1.08, -0.34);
  g.add(ledStrip);

  // Slim dark-steel support posts
  for (const sx of [-0.98, 0.82]) {
    const post = createInkBox(0.07, 1.18, 0.07, '#2d3338', { castShadow: false });
    post.position.set(sx, 0.59, 0.26);
    g.add(post);
  }

  // Compact wooden waiting bench inside shelter
  const seat = createInkBox(1.18, 0.06, 0.28, '#b57b4a', { castShadow: false });
  seat.position.set(0.06, 0.3, 0.02);
  g.add(seat);

  for (const bx of [-0.42, 0.54]) {
    const bLeg = createInkBox(0.06, 0.28, 0.24, '#2d3338', { castShadow: false });
    bLeg.position.set(bx, 0.14, 0.02);
    g.add(bLeg);
  }

  // Crisp white-green Taipei bus stop totem pole on right end
  const poleBase = createInkCylinder(0.1, 0.12, 0.08, 8, '#38414a', { castShadow: false });
  poleBase.position.set(1.32, 0.04, 0.02);
  g.add(poleBase);

  const pole = createInkCylinder(0.032, 0.036, 1.32, 8, '#f3f0e6', { castShadow: false });
  pole.position.set(1.32, 0.72, 0.02);
  g.add(pole);

  const poleCap = createInkBox(0.32, 0.08, 0.1, '#008659', { castShadow: false });
  poleCap.position.set(1.32, 1.4, 0.02);
  g.add(poleCap);

  const signTex = createSignTexture({
    text: label,
    badgeText: '公車',
    badgeBg: '#008659',
    badgeColor: '#ffffff',
    bgColor: '#fbf8f1',
    textColor: '#1a1a1a',
    borderColor: '#1a1a1a',
    accentColor: '#008659',
    width: 256,
    height: 112,
    align: 'left',
  });
  const signFrameMat = createToonMaterial('#fbf8f1');
  const signFaceMat = signTex
    ? new THREE.MeshBasicMaterial({ map: signTex })
    : signFrameMat;
  const signPlaque = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.22, 0.06),
    [signFrameMat, signFrameMat, signFrameMat, signFrameMat, signFaceMat, signFaceMat]
  );
  signPlaque.position.set(1.32, 1.24, 0.02);
  addInkEdges(signPlaque, 22, INK_LINE_MAT);
  g.add(signPlaque);

  g.userData.setNight = (factor) => {
    const f = Math.max(0, Math.min(1, Number.isFinite(factor) ? factor : 0));
    for (const m of ledMats) {
      m.color.setHex(f > 0.25 ? 0xffcc66 : 0xd69638);
    }
  };

  return g;
}

/**
 * Wooden sidewalk bench.
 */
export function createBench() {
  const g = new THREE.Group();
  const seat = createInkBox(1.15, 0.07, 0.38, '#b57b4a', { castShadow: false });
  seat.position.y = 0.3;
  g.add(seat);

  const back = createInkBox(1.15, 0.28, 0.06, '#a86e3e', { castShadow: false });
  back.position.set(0, 0.48, 0.16);
  back.rotation.x = -0.15;
  g.add(back);

  for (const sx of [-0.46, 0.46]) {
    const leg = createInkBox(0.08, 0.3, 0.34, '#36383b', { castShadow: false });
    leg.position.set(sx, 0.15, 0);
    g.add(leg);
  }
  return g;
}

/**
 * Editorial L-shaped streetlamp with warm circular ground pool for nighttime glow.
 */
export function createStreetLamp(facingSign = 1) {
  const g = new THREE.Group();

  // Base plinth
  const plinth = createInkCylinder(0.09, 0.12, 0.18, 8, '#3f4348', { castShadow: false });
  plinth.position.y = 0.09;
  g.add(plinth);

  // Pole
  const pole = createInkCylinder(0.045, 0.055, 1.95, 8, '#44484d', { castShadow: false });
  pole.position.y = 1.06;
  g.add(pole);

  // Horizontal arm extending toward road
  const armDir = facingSign >= 0 ? 1 : -1;
  const arm = createInkBox(0.08, 0.07, 0.62, '#44484d', { castShadow: false });
  arm.position.set(0, 2.0, armDir * 0.28);
  g.add(arm);

  // Lamp housing
  const head = createInkBox(0.18, 0.07, 0.26, '#34383d', { castShadow: false });
  head.position.set(0, 1.98, armDir * 0.56);
  g.add(head);

  // Emissive bulb
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xf7eed7 });
  const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.18), bulbMat);
  bulb.position.set(0, 1.94, armDir * 0.56);
  g.add(bulb);

  // Soft warm circular light pool on road/sidewalk (visible at dusk/night)
  const poolTex = getGlowPoolTex();
  const poolMat = new THREE.MeshBasicMaterial({
    map: poolTex,
    color: 0xffd27d,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 3.5), poolMat);
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(0, 0.02, armDir * 0.85);
  pool.raycast = () => {};
  g.add(pool);

  // Soft halo around bulb at night
  const haloMat = new THREE.MeshBasicMaterial({
    map: poolTex,
    color: 0xffe09c,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), haloMat);
  halo.position.set(0, 1.9, armDir * 0.56);
  halo.rotation.set(-0.4, Math.PI / 4, 0);
  halo.raycast = () => {};
  g.add(halo);

  function setNight(factor) {
    const f = Math.max(0, Math.min(1, Number.isFinite(factor) ? factor : 0));
    const glow = Math.pow(f, 0.85);
    poolMat.opacity = glow * 0.62;
    haloMat.opacity = glow * 0.55;
    bulbMat.color.setHex(f > 0.25 ? 0xffe39b : 0xf4eee0);
  }

  return { group: g, setNight };
}

/**
 * Crisp Taipei zebra crosswalk + dual approach stop bars (停止線) across the widened 4-lane road.
 */
export function createCrosswalk() {
  const g = new THREE.Group();
  const stripeMat = createToonMaterial('#f4f0e6');

  // 7 crisp zebra stripes spanning road z = +0.92..+5.48
  const stripeGeo = new THREE.BoxGeometry(2.35, 0.016, 0.34);
  for (let i = 0; i < 7; i++) {
    const z = 1.16 + i * 0.68;
    const stripe = new THREE.Mesh(stripeGeo, stripeMat);
    stripe.position.set(0, -0.048, z);
    stripe.receiveShadow = true;
    stripe.castShadow = false;
    g.add(stripe);
  }

  // Eastbound (+1) stop bar on left approach (x = -2.15, z = 3.35..5.55)
  const stopBarGeo = new THREE.BoxGeometry(0.18, 0.016, 2.2);
  const stopPos = new THREE.Mesh(stopBarGeo, stripeMat);
  stopPos.position.set(-2.15, -0.048, 4.45);
  stopPos.receiveShadow = true;
  stopPos.castShadow = false;
  g.add(stopPos);

  // Westbound (-1) stop bar on right approach (x = +2.15, z = 0.85..3.05)
  const stopNeg = new THREE.Mesh(stopBarGeo, stripeMat);
  stopNeg.position.set(2.15, -0.048, 1.95);
  stopNeg.receiveShadow = true;
  stopNeg.castShadow = false;
  g.add(stopNeg);

  return g;
}

/**
 * Compact Japanese-editorial Taipei traffic signal pole with 3-lens vehicle head
 * + mini pedestrian signal box (小綠人 / 小紅人).
 */
export function createTrafficLight(side = 1) {
  const g = new THREE.Group();
  const armDir = side >= 0 ? 1 : -1;

  // Base plinth & slim dark steel pole
  const plinth = createInkCylinder(0.08, 0.1, 0.14, 8, '#34393f', { castShadow: false });
  plinth.position.y = 0.07;
  g.add(plinth);

  const pole = createInkCylinder(0.04, 0.046, 2.38, 8, '#34393f', { castShadow: false });
  pole.position.y = 1.26;
  g.add(pole);

  // Short horizontal cantilever arm extending toward roadway
  const arm = createInkBox(0.065, 0.065, 0.66, '#34393f', { castShadow: false });
  arm.position.set(0, 2.38, armDir * 0.32);
  g.add(arm);

  // 3-lens vertical vehicle traffic light housing
  const headZ = armDir * 0.62;
  const housing = createInkBox(0.2, 0.62, 0.18, '#23272c', { castShadow: false });
  housing.position.set(0, 2.24, headZ);
  g.add(housing);

  const redMat = new THREE.MeshBasicMaterial({ color: 0x4a201d });
  const amberMat = new THREE.MeshBasicMaterial({ color: 0x4d3c18 });
  const greenMat = new THREE.MeshBasicMaterial({ color: 0x2ee67a });

  const lensGeo = new THREE.SphereGeometry(0.058, 8, 6);
  const lensSpecs = [
    [2.42, redMat],
    [2.24, amberMat],
    [2.06, greenMat],
  ];
  for (const [ly, mat] of lensSpecs) {
    for (const sx of [-0.1, 0.1]) {
      const lens = new THREE.Mesh(lensGeo, mat);
      lens.position.set(sx, ly, headZ);
      lens.castShadow = false;
      g.add(lens);
    }
  }

  // Mini pedestrian signal box (小紅人 / 小綠人) mounted lower on pole facing crosswalk
  const pedBox = createInkBox(0.16, 0.28, 0.14, '#23272c', { castShadow: false });
  pedBox.position.set(0, 1.52, armDir * 0.08);
  g.add(pedBox);

  const pedRedMat = new THREE.MeshBasicMaterial({ color: 0xff4d3d });
  const pedGreenMat = new THREE.MeshBasicMaterial({ color: 0x164229 });
  const pedDotGeo = new THREE.SphereGeometry(0.04, 6, 5);

  const pedRed = new THREE.Mesh(pedDotGeo, pedRedMat);
  pedRed.position.set(0, 1.58, armDir * 0.16);
  pedRed.castShadow = false;
  g.add(pedRed);

  const pedGreen = new THREE.Mesh(pedDotGeo, pedGreenMat);
  pedGreen.position.set(0, 1.46, armDir * 0.16);
  pedGreen.castShadow = false;
  g.add(pedGreen);

  function setPhase(phase) {
    const isRed = phase === 'red';
    const isAmber = phase === 'amber';
    const isGreen = !isRed && !isAmber;

    redMat.color.setHex(isRed ? 0xff4738 : 0x4a201d);
    amberMat.color.setHex(isAmber ? 0xffbe2e : 0x4d3c18);
    greenMat.color.setHex(isGreen ? 0x2ee67a : 0x164229);

    // Pedestrian signal: 小綠人 when vehicles have RED!
    pedRedMat.color.setHex(isRed ? 0x4a201d : 0xff4d3d);
    pedGreenMat.color.setHex(isRed ? 0x2ee67a : 0x164229);
  }

  setPhase('green');
  return { group: g, setPhase };
}

/**
 * Cute cel-shaded capsule pedestrian with inverted-hull ink outline (matches reference screenshot!).
 */
const COAT_PALETTE = [
  '#d8a43b', // mustard coat
  '#5d8aa8', // denim blue
  '#599684', // sage teal
  '#c96b54', // warm terracotta
  '#7e6d9a', // muted plum
  '#d98b5f', // autumn peach
  '#4e6e58', // forest green
  '#b5535c', // berry red
];

const UMBRELLA_PALETTE = [
  '#c85442', // warm vermilion
  '#d9a638', // mustard ochre
  '#6d946e', // muted sage
  '#3d5573', // editorial navy
  '#ede5d2', // warm cream
  '#c27a82', // dusty rose
  '#527a82', // slate teal
  '#b36d4b', // terracotta
];

export function createPedestrian(seed = 0) {
  const g = new THREE.Group();
  const coatColor = COAT_PALETTE[Math.abs(seed) % COAT_PALETTE.length];
  const pantColor = seed % 2 === 0 ? '#3b4252' : '#4a4640';

  // Legs container for gentle walking bob
  const leftLeg = createInkBox(0.08, 0.22, 0.08, pantColor, { edges: false, castShadow: false });
  leftLeg.position.set(-0.06, 0.11, 0);
  addSilhouetteHull(leftLeg, 1.2);
  g.add(leftLeg);

  const rightLeg = createInkBox(0.08, 0.22, 0.08, pantColor, { edges: false, castShadow: false });
  rightLeg.position.set(0.06, 0.11, 0);
  addSilhouetteHull(rightLeg, 1.2);
  g.add(rightLeg);

  // Coat torso (tapered capsule-like cylinder)
  const torso = createInkCylinder(0.11, 0.15, 0.38, 10, coatColor, {
    silhouette: true,
    silhouetteScale: 1.14,
    castShadow: false,
  });
  torso.position.y = 0.39;
  g.add(torso);

  // Head
  const head = createInkSphere(0.115, 10, 8, '#f5dec2', {
    silhouette: true,
    silhouetteScale: 1.16,
    castShadow: false,
  });
  head.position.y = 0.67;
  g.add(head);

  // Hair cap
  const hairColors = ['#242220', '#3d2e24', '#1d1d22'];
  const hair = createInkSphere(0.12, 10, 6, hairColors[Math.abs(seed) % hairColors.length], {
    silhouette: false,
    castShadow: false,
  });
  hair.scale.set(1.02, 0.72, 1.02);
  hair.position.set(0, 0.72, -0.01);
  g.add(hair);

  // Rainy-day editorial umbrella (initially hidden, shown automatically on rainy weather)
  const umbrella = new THREE.Group();
  umbrella.position.set(0.04, 0.56, 0.05);
  umbrella.rotation.x = 0.12;
  umbrella.visible = false;

  const handle = createInkCylinder(0.014, 0.014, 0.44, 6, '#2b2d30', { edges: false, castShadow: false });
  handle.position.y = 0.22;
  umbrella.add(handle);

  const umbrellaColor = UMBRELLA_PALETTE[Math.abs(seed * 3 + 1) % UMBRELLA_PALETTE.length];
  const canopyGeo = new THREE.SphereGeometry(0.32, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.54);
  const canopyMat = createToonMaterial(umbrellaColor, { side: THREE.DoubleSide });
  const canopy = new THREE.Mesh(canopyGeo, canopyMat);
  canopy.position.y = 0.28;
  canopy.castShadow = false;
  canopy.receiveShadow = true;
  addInkEdges(canopy, 22, INK_LINE_MAT);
  umbrella.add(canopy);

  const finial = createInkCylinder(0.011, 0.018, 0.06, 6, '#2b2d30', { edges: false, castShadow: false });
  finial.position.y = 0.61;
  umbrella.add(finial);

  g.add(umbrella);

  return { group: g, leftLeg, rightLeg, umbrella };
}

/**
 * Charming Japanese-editorial sidewalk pets (6 breeds × 3 poses: strolling, sitting, lounging).
 */
const PET_BREEDS = [
  { breed: 'shiba', kind: 'dog', body: '#d8a35c', belly: '#f4ecd8', accent: '#c48d48', shortLegs: false, floppyEars: false, curledTail: true },
  { breed: 'orange-cat', kind: 'cat', body: '#d88848', belly: '#f5ead4', accent: '#b8682e', tabby: true },
  { breed: 'corgi', kind: 'dog', body: '#c98847', belly: '#f6f2e8', accent: '#b47438', shortLegs: true, floppyEars: false, stubTail: true },
  { breed: 'gray-cat', kind: 'cat', body: '#9ea4ab', belly: '#f4efe4', accent: '#7f868e' },
  { breed: 'yellow-dog', kind: 'dog', body: '#d4a24e', belly: '#ede0c0', accent: '#bc8a3b', shortLegs: false, floppyEars: true, curledTail: false },
  { breed: 'black-cat', kind: 'cat', body: '#2a2c32', belly: '#34373e', accent: '#d9a43b', collar: true },
  { breed: 'cream-cat', kind: 'cat', body: '#f4ede0', belly: '#faf6ee', accent: '#cfa676', creamCat: true },
];

const DOG_BREEDS = PET_BREEDS.filter((b) => b.kind === 'dog');
const CAT_BREEDS = PET_BREEDS.filter((b) => b.kind === 'cat');

export function createSidewalkPet(seed = 0, forcedSpecies = null) {
  const g = new THREE.Group();
  const s = Math.abs(seed);
  let spec;
  if (forcedSpecies === 'cat') {
    spec = CAT_BREEDS[s % CAT_BREEDS.length];
  } else if (forcedSpecies === 'dog') {
    spec = DOG_BREEDS[s % DOG_BREEDS.length];
  } else if (typeof forcedSpecies === 'string') {
    spec = PET_BREEDS.find((b) => b.breed === forcedSpecies) || PET_BREEDS[s % PET_BREEDS.length];
  } else {
    spec = PET_BREEDS[s % PET_BREEDS.length];
  }
  const isDog = spec.kind === 'dog';
  const pose = ['strolling', 'sitting', 'lounging'][(s + Math.floor(s / 3)) % 3];
  const legs = [];

  // Rounded Chibi helper: smooth organic geometry + inverted-hull ink silhouette (ZERO noisy internal edge lines!)
  const makeRound = (geo, color, hullScale = 1.14) => {
    const m = new THREE.Mesh(geo, createToonMaterial(color));
    m.castShadow = false;
    m.receiveShadow = true;
    if (hullScale > 1) addSilhouetteHull(m, hullScale);
    return m;
  };

  // Shared rounded chibi head: instant cat (round face + tall pointed ears) vs. dog (projecting cream snout + breed ears)
  const attachChibiHead = (headGroup, headR) => {
    const head = makeRound(new THREE.SphereGeometry(headR, 12, 10), spec.body, 1.13);
    headGroup.add(head);

    // Cute tiny dark dot eyes
    const eyeGeo = new THREE.SphereGeometry(0.017, 6, 5);
    const eyeMat = createToonMaterial('#1b1b1e');
    for (const ez of [-0.048, 0.048]) {
      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.position.set(headR * 0.84, 0.024, ez);
      eye.castShadow = false;
      headGroup.add(eye);
    }

    if (isDog) {
      // Distinct projecting rounded cream oval muzzle/snout + crisp black nose tip!
      const snout = makeRound(new THREE.SphereGeometry(0.062, 8, 6), spec.belly, 1.12);
      snout.scale.set(1.18, 0.82, 0.94);
      snout.position.set(headR * 0.85, -0.022, 0);
      headGroup.add(snout);

      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 5), eyeMat);
      nose.position.set(headR * 0.85 + 0.066, -0.008, 0);
      nose.castShadow = false;
      headGroup.add(nose);
    } else {
      // Soft cat nose dot
      const nose = new THREE.Mesh(
        new THREE.SphereGeometry(0.017, 6, 5),
        createToonMaterial(spec.breed === 'black-cat' ? '#525660' : '#d98c84')
      );
      nose.position.set(headR * 0.98, -0.008, 0);
      nose.castShadow = false;
      headGroup.add(nose);
    }

    // Prominent, smooth ears (tall pointed cones for cats/Shiba/Corgi; rounded drooping ovals for yellow mix dog)
    for (const ez of [-0.064, 0.064]) {
      if (spec.floppyEars) {
        const ear = makeRound(new THREE.SphereGeometry(0.042, 8, 6), '#a8762c', 1.14);
        ear.scale.set(0.82, 1.45, 0.56);
        ear.position.set(-0.012, 0.005, ez * 1.48);
        ear.rotation.x = ez > 0 ? 0.28 : -0.28;
        headGroup.add(ear);
      } else {
        const earH = spec.breed === 'corgi' ? 0.135 : isDog ? 0.106 : 0.105;
        const earColor = spec.creamCat ? spec.accent : spec.body;
        const earMesh = makeRound(new THREE.ConeGeometry(0.046, earH, 8), earColor, 1.14);
        earMesh.position.set(-0.006, headR + earH * 0.28, ez);
        earMesh.rotation.x = ez > 0 ? 0.18 : -0.18;
        headGroup.add(earMesh);

        // Warm pink/cream inner ear accent
        const innerMesh = new THREE.Mesh(
          new THREE.ConeGeometry(0.024, earH * 0.6, 6),
          createToonMaterial(isDog ? '#f3dfc8' : '#ebb6ad')
        );
        innerMesh.position.set(0.018, headR + earH * 0.24, ez);
        innerMesh.rotation.x = ez > 0 ? 0.18 : -0.18;
        innerMesh.castShadow = false;
        headGroup.add(innerMesh);
      }
    }
  };

  const tailColor = spec.creamCat ? spec.accent : spec.body;

  if (pose === 'lounging') {
    // Cozy curled rounded furball nap pose (NEVER a boxy butter loaf!)
    const body = makeRound(new THREE.SphereGeometry(0.155, 12, 8), spec.body, 1.12);
    body.scale.set(isDog ? 1.32 : 1.22, 0.72, 1.06);
    body.position.set(-0.01, 0.105, 0);
    g.add(body);

    if (spec.tabby) {
      const stripe = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), createToonMaterial(spec.accent));
      stripe.scale.set(0.6, 0.3, 0.92);
      stripe.position.set(-0.03, 0.195, 0);
      stripe.castShadow = false;
      g.add(stripe);
    }

    const headGroup = new THREE.Group();
    headGroup.position.set(0.15, 0.185, 0);
    attachChibiHead(headGroup, isDog ? 0.12 : 0.112);
    g.add(headGroup);

    // Soft wrapped curved tail
    const tail = makeRound(
      new THREE.CylinderGeometry(0.022, 0.03, spec.stubTail ? 0.08 : 0.24, 8),
      tailColor,
      1.15
    );
    tail.rotation.z = Math.PI / 2 - 0.18;
    tail.position.set(-0.21, 0.11, 0.07);
    g.add(tail);

    g.scale.setScalar(1.16);
    return { group: g, kind: spec.kind, species: spec.kind, breed: spec.breed, pose, isLounging: true, isSitting: false, tail, headGroup, legs };
  }

  if (pose === 'sitting') {
    // Adorable upright rounded chibi sitting pose watching passersby
    const torso = makeRound(new THREE.SphereGeometry(0.135, 12, 8), spec.body, 1.13);
    torso.scale.set(0.96, isDog ? 1.28 : 1.18, 0.96);
    torso.position.set(-0.02, 0.165, 0);
    torso.rotation.z = -0.18;
    g.add(torso);

    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 6), createToonMaterial(spec.belly));
    chest.scale.set(0.75, 1.05, 0.85);
    chest.position.set(0.055, 0.165, 0);
    chest.castShadow = false;
    g.add(chest);

    if (spec.collar) {
      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.078, 0.085, 0.032, 10),
        createToonMaterial(spec.accent)
      );
      collar.position.set(0.015, 0.285, 0);
      collar.castShadow = false;
      g.add(collar);
    }

    // Two cute rounded front paws planted neatly
    for (const lz of [-0.048, 0.048]) {
      const paw = makeRound(new THREE.SphereGeometry(0.036, 8, 6), spec.belly, 1.15);
      paw.scale.set(1.15, 1.4, 0.88);
      paw.position.set(0.095, 0.052, lz);
      g.add(paw);
    }

    const headGroup = new THREE.Group();
    headGroup.position.set(0.035, isDog ? 0.36 : 0.335, 0);
    attachChibiHead(headGroup, isDog ? 0.122 : 0.114);
    g.add(headGroup);

    const tail = makeRound(
      new THREE.CylinderGeometry(0.02, 0.028, spec.stubTail ? 0.08 : 0.23, 8),
      tailColor,
      1.15
    );
    tail.position.set(-0.15, 0.12, 0.04);
    tail.rotation.z = 0.82;
    g.add(tail);

    g.scale.setScalar(1.16);
    return { group: g, kind: spec.kind, species: spec.kind, breed: spec.breed, pose, isLounging: false, isSitting: true, tail, headGroup, legs };
  }

  // Strolling rounded chibi dog or cat (+X forward)
  const legH = spec.shortLegs ? 0.075 : isDog ? 0.115 : 0.105;
  const torsoScaleX = spec.breed === 'corgi' ? 1.62 : isDog ? 1.38 : 1.24;
  const torsoR = isDog ? 0.132 : 0.118;

  const body = makeRound(new THREE.SphereGeometry(torsoR, 12, 8), spec.body, 1.13);
  body.scale.set(torsoScaleX, 0.88, 0.86);
  body.position.set(0, legH + torsoR * 0.82, 0);
  g.add(body);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(torsoR * 0.85, 8, 6), createToonMaterial(spec.belly));
  belly.scale.set(torsoScaleX * 0.82, 0.65, 0.82);
  belly.position.set(0.02, legH + torsoR * 0.62, 0);
  belly.castShadow = false;
  g.add(belly);

  if (spec.tabby) {
    for (const sx of [-0.06, 0.02]) {
      const stripe = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 5), createToonMaterial(spec.accent));
      stripe.scale.set(0.55, 0.35, 1.55);
      stripe.position.set(sx, legH + torsoR * 1.52, 0);
      stripe.castShadow = false;
      g.add(stripe);
    }
  } else if (spec.collar) {
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.082, 0.032, 10),
      createToonMaterial(spec.accent)
    );
    collar.rotation.z = Math.PI / 2 - 0.35;
    collar.position.set(torsoR * torsoScaleX * 0.72, legH + torsoR * 0.95, 0);
    collar.castShadow = false;
    g.add(collar);
  }

  // Four cute rounded capsule legs
  const legSpanX = torsoR * torsoScaleX * 0.58;
  const legSpanZ = torsoR * 0.48;
  for (const [lx, lz] of [[legSpanX, -legSpanZ], [legSpanX, legSpanZ], [-legSpanX, -legSpanZ], [-legSpanX, legSpanZ]]) {
    const leg = makeRound(new THREE.CylinderGeometry(0.028, 0.024, legH, 6), spec.belly, 1.16);
    leg.position.set(lx, legH / 2, lz);
    g.add(leg);
    legs.push(leg);
  }

  const headGroup = new THREE.Group();
  headGroup.position.set(torsoR * torsoScaleX * 0.84, legH + torsoR * 1.38, 0);
  attachChibiHead(headGroup, isDog ? 0.124 : 0.114);
  g.add(headGroup);

  // Breed-authentic rounded tail (cinnamon-roll Shiba curl, stubby Corgi puff, upright cat J-tail)
  let tail;
  if (spec.curledTail) {
    tail = makeRound(new THREE.SphereGeometry(0.058, 8, 6), tailColor, 1.15);
    tail.scale.set(0.85, 1.15, 0.85);
    tail.position.set(-torsoR * torsoScaleX * 0.88, legH + torsoR * 1.36, 0);
  } else if (spec.stubTail) {
    tail = makeRound(new THREE.SphereGeometry(0.048, 8, 6), spec.belly, 1.15);
    tail.position.set(-torsoR * torsoScaleX * 0.94, legH + torsoR * 1.02, 0);
  } else {
    tail = makeRound(
      new THREE.CylinderGeometry(0.02, 0.028, isDog ? 0.19 : 0.25, 8),
      tailColor,
      1.15
    );
    tail.position.set(-torsoR * torsoScaleX * 0.88, legH + torsoR * 1.35, 0);
    tail.rotation.z = isDog ? 0.45 : 0.24;
  }
  g.add(tail);

  g.scale.setScalar(1.16);
  return { group: g, kind: spec.kind, species: spec.kind, breed: spec.breed, pose, isLounging: false, isSitting: false, tail, headGroup, legs };
}

/**
 * Sparse Taipei cyclist (YouBike yellow or muted commuter bicycle) cruising the outer road edge.
 */
const CYCLIST_FRAMES = ['#e5b93a', '#ea9a2c', '#527a82', '#5e7a5e', '#e5b93a', '#b85648'];

export function createCyclist(seed = 0) {
  const g = new THREE.Group();
  const frameColor = CYCLIST_FRAMES[Math.abs(seed) % CYCLIST_FRAMES.length];
  const coatColor = COAT_PALETTE[Math.abs(seed * 2 + 3) % COAT_PALETTE.length];

  // Thin bicycle wheels (+X forward)
  const wheelGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.045, 12);
  wheelGeo.rotateX(Math.PI / 2);
  const wheelMat = createToonMaterial('#2b2d30');

  const rearWheel = new THREE.Mesh(wheelGeo, wheelMat);
  rearWheel.position.set(-0.34, 0.18, 0);
  addSilhouetteHull(rearWheel, 1.12);
  g.add(rearWheel);

  const frontWheel = new THREE.Mesh(wheelGeo, wheelMat);
  frontWheel.position.set(0.34, 0.18, 0);
  addSilhouetteHull(frontWheel, 1.12);
  g.add(frontWheel);

  // Frame, handlebar, front YouBike basket
  const frame = createInkBox(0.62, 0.08, 0.06, frameColor, { castShadow: false });
  frame.position.set(0, 0.34, 0);
  g.add(frame);

  const fork = createInkBox(0.06, 0.34, 0.06, frameColor, { castShadow: false });
  fork.position.set(0.28, 0.44, 0);
  fork.rotation.z = 0.22;
  g.add(fork);

  const handlebar = createInkBox(0.05, 0.05, 0.28, '#33363a', { castShadow: false });
  handlebar.position.set(0.24, 0.6, 0);
  g.add(handlebar);

  if (frameColor === '#e5b93a' || frameColor === '#ea9a2c') {
    const basket = createInkBox(0.16, 0.13, 0.18, '#f5d24c', { castShadow: false });
    basket.position.set(0.36, 0.52, 0);
    g.add(basket);
  }

  // Pedaling rider group
  const riderGroup = new THREE.Group();
  const torso = createInkCylinder(0.095, 0.13, 0.34, 8, coatColor, {
    silhouette: true,
    silhouetteScale: 1.14,
    castShadow: false,
  });
  torso.position.set(-0.04, 0.64, 0);
  torso.rotation.z = -0.18;
  riderGroup.add(torso);

  const head = createInkSphere(0.105, 8, 6, '#f5dec2', {
    silhouette: true,
    silhouetteScale: 1.15,
    castShadow: false,
  });
  head.position.set(0.02, 0.89, 0);
  riderGroup.add(head);

  const helmet = createInkSphere(0.112, 8, 6, '#f2ede0', { silhouette: false, castShadow: false });
  helmet.scale.set(1.04, 0.68, 1.04);
  helmet.position.set(0.02, 0.94, 0);
  riderGroup.add(helmet);

  g.add(riderGroup);

  return { group: g, frontWheel, rearWheel, riderGroup };
}

/**
 * Stylized miniature Taipei vehicle (compact car / yellow taxi / scooter).
 */
export function createVehicle(kind = 'car', color = '#f2be22') {
  const g = new THREE.Group();
  const headMats = [];
  const tailMats = [];

  if (kind === 'scooter') {
    // Classic Taipei scooter (機車)
    const body = createInkBox(0.76, 0.26, 0.34, color);
    body.position.set(0, 0.24, 0);
    g.add(body);

    const frontShield = createInkBox(0.14, 0.42, 0.34, color);
    frontShield.position.set(0.32, 0.38, 0);
    g.add(frontShield);

    const seat = createInkBox(0.36, 0.1, 0.28, '#2d2f33');
    seat.position.set(-0.1, 0.4, 0);
    g.add(seat);

    // Rider with helmet
    const riderBody = createInkCylinder(0.1, 0.13, 0.34, 8, '#4a6b82', { silhouette: true, silhouetteScale: 1.14 });
    riderBody.position.set(-0.04, 0.6, 0);
    g.add(riderBody);

    const helmet = createInkSphere(0.12, 10, 8, '#f4efe2', { silhouette: true, silhouetteScale: 1.14 });
    helmet.position.set(-0.02, 0.84, 0);
    g.add(helmet);

    const hMat = new THREE.MeshBasicMaterial({ color: 0xfff2c2 });
    headMats.push(hMat);
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.12), hMat);
    hl.position.set(0.4, 0.48, 0);
    g.add(hl);
  } else {
    // Compact car or Taipei Taxi (小黃)
    const chassis = createInkBox(1.65, 0.4, 0.88, color);
    chassis.position.set(0, 0.3, 0);
    g.add(chassis);

    const cabin = createInkBox(0.95, 0.34, 0.78, color);
    cabin.position.set(-0.06, 0.65, 0);
    g.add(cabin);

    // Tinted windows
    const glass = createInkBox(0.86, 0.24, 0.81, '#5d7385', { edges: false });
    glass.position.set(-0.06, 0.65, 0);
    g.add(glass);

    // Taxi roof lamp if yellow taxi
    if (kind === 'taxi') {
      const sign = createInkBox(0.24, 0.12, 0.34, '#fff8de', { castShadow: false });
      sign.position.set(-0.04, 0.88, 0);
      g.add(sign);
    }

    // Wheels
    const wheelGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.12, 10);
    wheelGeo.rotateX(Math.PI / 2);
    const wheelMat = createToonMaterial('#2b2d30');
    for (const wx of [-0.5, 0.5]) {
      for (const wz of [-0.42, 0.42]) {
        const w = new THREE.Mesh(wheelGeo, wheelMat);
        w.position.set(wx, 0.15, wz);
        addSilhouetteHull(w, 1.12);
        g.add(w);
      }
    }

    // Headlights (+X front) & Taillights (-X back)
    const hMat = new THREE.MeshBasicMaterial({ color: 0xfff0b8 });
    const tMat = new THREE.MeshBasicMaterial({ color: 0xd9453a });
    headMats.push(hMat);
    tailMats.push(tMat);

    for (const lz of [-0.28, 0.28]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.14), hMat);
      hl.position.set(0.84, 0.32, lz);
      g.add(hl);

      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.09, 0.14), tMat);
      tl.position.set(-0.84, 0.32, lz);
      g.add(tl);
    }
  }

  function setNight(factor) {
    const f = Math.max(0, Math.min(1, Number.isFinite(factor) ? factor : 0));
    for (const m of headMats) {
      m.color.setHex(f > 0.25 ? 0xfff5c0 : 0xe9e4d5);
    }
    for (const m of tailMats) {
      m.color.setHex(f > 0.25 ? 0xff4c3d : 0xb3473e);
    }
  }

  return { group: g, setNight };
}


/**
 * Iconic Taipei low-floor city bus (236 / 251 / 606 / 0南 / 644) cruising Roosevelt Road.
 */
const TAIPEI_BUS_SPECS = [
  { route: '236', stripe: '#008659' },
  { route: '251', stripe: '#c9543e' },
  { route: '606', stripe: '#008659' },
  { route: '0南', stripe: '#c9543e' },
  { route: '644', stripe: '#008659' },
];

export function createTaipeiBus(seed = 0) {
  const g = new THREE.Group();
  const spec = TAIPEI_BUS_SPECS[Math.abs(seed) % TAIPEI_BUS_SPECS.length];
  const winMats = [];
  const headMats = [];
  const tailMats = [];
  const ledMats = [];

  const L = 3.35;
  const H = 1.24;
  const W = 0.98;

  // Main warm-cream low-floor bus body (+X front)
  const body = createInkBox(L, H, W, '#f5f1e6');
  body.position.set(0, 0.22 + H / 2, 0);
  g.add(body);

  // Signature Taipei green or classic red-orange lower livery stripe & thin roof trim
  const lowerStripe = createInkBox(L + 0.02, 0.34, W + 0.02, spec.stripe, {
    edges: false,
    castShadow: false,
  });
  lowerStripe.position.set(0, 0.42, 0);
  g.add(lowerStripe);

  const roofBand = createInkBox(L + 0.02, 0.08, W + 0.02, spec.stripe, {
    edges: false,
    castShadow: false,
  });
  roofBand.position.set(0, 0.22 + H - 0.07, 0);
  g.add(roofBand);

  // Roof AC pod
  const acPod = createInkBox(1.48, 0.16, 0.68, '#dcd7ca', { castShadow: false });
  acPod.position.set(-0.08, 0.22 + H + 0.08, 0);
  g.add(acPod);

  // Wrap-around tinted windows (glow warmly at night!)
  const winMat = createToonMaterial('#516475', {
    emissive: new THREE.Color('#ffda8f'),
    emissiveIntensity: 0.05,
  });
  winMats.push(winMat);

  // Side windows (4 bays along both sides)
  for (let i = 0; i < 4; i++) {
    const wx = -1.08 + i * 0.72;
    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.44, W + 0.03), winMat);
    sideWin.position.set(wx, 0.96, 0);
    addInkEdges(sideWin, 25, SOFT_INK_LINE_MAT);
    g.add(sideWin);
  }

  // Wide front panoramic windshield
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.56, W - 0.14), winMat);
  windshield.position.set(L / 2 + 0.01, 0.9, 0);
  addInkEdges(windshield, 25, SOFT_INK_LINE_MAT);
  g.add(windshield);

  // Glowing amber front LED destination sign (236 / 251 / 606 / 0南 / 644)
  const routeTex = createSignTexture({
    text: spec.route,
    bgColor: '#181b1e',
    textColor: '#ffbe4d',
    borderColor: '#2d3238',
    width: 160,
    height: 72,
  });
  const routeLedMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    map: routeTex || null,
  });
  ledMats.push(routeLedMat);

  const frontLed = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.22), routeLedMat);
  frontLed.rotation.y = Math.PI / 2;
  frontLed.position.set(L / 2 + 0.04, 1.28, 0);
  g.add(frontLed);

  // Side amber route badge near front door so route number is legible from isometric view
  const sideLed = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.17), routeLedMat);
  sideLed.position.set(0.98, 1.27, W / 2 + 0.03);
  g.add(sideLed);

  const sideLedBack = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.17), routeLedMat);
  sideLedBack.rotation.y = Math.PI;
  sideLedBack.position.set(0.98, 1.27, -W / 2 - 0.03);
  g.add(sideLedBack);

  // 4 Wheels (castShadow = false on tiny wheels)
  const wheelGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.12, 12);
  wheelGeo.rotateX(Math.PI / 2);
  const wheelMat = createToonMaterial('#2b2d30');
  for (const wx of [-1.02, 1.05]) {
    for (const wz of [-0.46, 0.46]) {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(wx, 0.18, wz);
      addSilhouetteHull(w, 1.12);
      g.add(w);
    }
  }

  // Headlights (+X front) & Taillights (-X back)
  const hMat = new THREE.MeshBasicMaterial({ color: 0xfff0b8 });
  const tMat = new THREE.MeshBasicMaterial({ color: 0xd9453a });
  headMats.push(hMat);
  tailMats.push(tMat);

  for (const lz of [-0.34, 0.34]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.11, 0.16), hMat);
    hl.position.set(L / 2 + 0.02, 0.36, lz);
    g.add(hl);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.11, 0.16), tMat);
    tl.position.set(-L / 2 - 0.02, 0.38, lz);
    g.add(tl);
  }

  function setNight(factor) {
    const f = Math.max(0, Math.min(1, Number.isFinite(factor) ? factor : 0));
    for (const m of winMats) {
      m.emissiveIntensity = 0.05 + f * 0.92;
      m.color.setHex(f > 0.4 ? 0xf2d79c : 0x516475);
    }
    for (const m of headMats) {
      m.color.setHex(f > 0.25 ? 0xfff7c7 : 0xe9e4d5);
    }
    for (const m of tailMats) {
      m.color.setHex(f > 0.25 ? 0xff4c3d : 0xb3473e);
    }
  }

  return { group: g, setNight, route: spec.route };
}

/**
 * Stylized 3-car Taipei MRT Green Line (松山新店線 #008659) train running on elevated viaduct!
 */
export function createMrtTrain(lineColor = '#008659') {
  const g = new THREE.Group();
  const winMats = [];
  const headMats = [];

  const carLen = 3.2;
  const carGap = 0.22;
  const carCount = 3;

  for (let i = 0; i < carCount; i++) {
    const cx = (i - 1) * (carLen + carGap);
    const car = new THREE.Group();
    car.position.x = cx;

    // Main silver-white train shell
    const body = createInkBox(carLen, 1.02, 0.96, '#eef0ec');
    body.position.y = 0.56;
    car.add(body);

    // Iconic Taipei MRT line-colored side & lower stripe
    const greenStripe = createInkBox(carLen + 0.02, 0.2, 0.99, lineColor || '#008659', { edges: false, castShadow: false });
    greenStripe.position.y = 0.36;
    car.add(greenStripe);

    // Roof HVAC unit
    const hvac = createInkBox(1.4, 0.14, 0.6, '#d4d8d2');
    hvac.position.y = 1.14;
    car.add(hvac);

    // Passenger windows (glow warm cream at night!)
    const winMat = createToonMaterial('#5c6f7e', {
      emissive: new THREE.Color('#ffda91'),
      emissiveIntensity: 0.05,
    });
    winMats.push(winMat);

    for (let w = -1; w <= 1; w++) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.34, 1.0), winMat);
      win.position.set(w * 0.92, 0.72, 0);
      addInkEdges(win, 25, SOFT_INK_LINE_MAT);
      car.add(win);
    }

    // End cab windshield & headlights on first/last cars
    if (i === 0 || i === carCount - 1) {
      const dir = i === carCount - 1 ? 1 : -1;
      const cab = createInkBox(0.06, 0.42, 0.76, '#2b3945', { edges: false });
      cab.position.set(dir * (carLen / 2 + 0.01), 0.72, 0);
      car.add(cab);

      const hMat = new THREE.MeshBasicMaterial({ color: 0xfff0b8 });
      headMats.push(hMat);
      for (const lz of [-0.28, 0.28]) {
        const light = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 0.12), hMat);
        light.position.set(dir * (carLen / 2 + 0.02), 0.36, lz);
        car.add(light);
      }
    }

    // Flexible coupler between cars
    if (i < carCount - 1) {
      const coupler = createInkBox(carGap + 0.06, 0.82, 0.76, '#4c5156', { edges: false });
      coupler.position.set(carLen / 2 + carGap / 2, 0.54, 0);
      car.add(coupler);
    }

    g.add(car);
  }

  function setNight(factor) {
    const f = Math.max(0, Math.min(1, Number.isFinite(factor) ? factor : 0));
    for (const mat of winMats) {
      mat.emissiveIntensity = 0.05 + f * 0.92;
      mat.color.setHex(f > 0.4 ? 0xf2d79c : 0x5c6f7e);
    }
    for (const mat of headMats) {
      mat.color.setHex(f > 0.25 ? 0xfff7c7 : 0xded9ca);
    }
  }

  return { group: g, setNight };
}

