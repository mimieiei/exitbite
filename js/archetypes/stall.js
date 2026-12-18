import * as THREE from 'three';
import {
  INK_LINE_MAT,
  SOFT_INK_LINE_MAT,
  createToonMaterial,
  createInkBox,
  createInkCylinder,
  createInkSphere,
  addInkEdges,
  createSignTexture,
} from '../core/toon.js?v=2026.12.18-6';
import { createPottedPlant, hashString } from './parts.js?v=2026.12.18-6';

/**
 * Build an editorial Taiwanese street food stall / night-market kiosk (`archetype: 'stall'`).
 * Open-air striped canopy, glowing paper lantern, stainless prep cart, steaming baskets,
 * vitrine food display, and folding stools — with dynamic open/closed tarp & night glow.
 */
export function createStall(store, index = 0) {
  const g = new THREE.Group();
  const seed = hashString(store?.id || store?.slug || String(index));

  const rawScale = Number(store?.widthScale);
  const widthScale = Number.isFinite(rawScale) ? Math.max(0.86, Math.min(1.2, rawScale)) : 0.96;

  const W = Number((3.15 * widthScale).toFixed(3));
  const D = 2.95;
  const H = 2.25;

  const awningHex = store?.awningColor || store?.accentColor || '#c95c3c';
  const accentHex = store?.accentColor || awningHex;
  const signLabel = store?.signShort || store?.name || '特色小攤';

  g.userData = {
    kind: 'store',
    storeId: store?.id || `stall-${index}`,
    store,
  };

  // === 1. TILED STALL PAD & REAR BACKSPLASH WALL ===
  const floorMat = createToonMaterial('#e5dac6', {
    emissive: new THREE.Color('#ffd084'),
    emissiveIntensity: 0,
  });
  const basePad = new THREE.Mesh(new THREE.BoxGeometry(W, 0.14, D), floorMat);
  basePad.position.y = 0.07;
  basePad.receiveShadow = true;
  addInkEdges(basePad, 22, INK_LINE_MAT);
  g.add(basePad);

  // Cozy cream tiled rear wall (keeps sides open so the food cart pops visually!)
  const rearWallMat = createToonMaterial('#f3ecdd', {
    emissive: new THREE.Color('#ffd691'),
    emissiveIntensity: 0,
  });
  const rearWall = new THREE.Mesh(new THREE.BoxGeometry(W, 1.88, 0.16), rearWallMat);
  rearWall.position.set(0, 1.0, -D / 2 + 0.08);
  rearWall.castShadow = true;
  rearWall.receiveShadow = true;
  addInkEdges(rearWall, 20, INK_LINE_MAT);
  g.add(rearWall);

  // Warm terracotta lower wainscot along rear wall
  const wainscot = createInkBox(W - 0.08, 0.72, 0.04, '#d8c8ad', { edges: false });
  wainscot.position.set(0, 0.44, -D / 2 + 0.18);
  g.add(wainscot);

  // Hanging wooden menu plaques along back wall (classic Taipei snack stall vibe!)
  const plaqueColors = ['#f5ebd6', '#f2e4c7', '#f5ebd6', '#ebd8b7'];
  const plaqueCount = 4;
  for (let i = 0; i < plaqueCount; i++) {
    const px = -W * 0.34 + i * (W * 0.225);
    const plaque = createInkBox(0.24, 0.44, 0.04, plaqueColors[i % plaqueColors.length], {
      castShadow: false,
    });
    plaque.position.set(px, 1.44, -D / 2 + 0.19);
    g.add(plaque);
  }

  // === 2. SLIM IRON CANOPY POSTS & STRIPED PITCHED CANOPY ===
  const postPositions = [
    [-W / 2 + 0.12, -D / 2 + 0.14],
    [W / 2 - 0.12, -D / 2 + 0.14],
    [-W / 2 + 0.12, D / 2 - 0.14],
    [W / 2 - 0.12, D / 2 - 0.14],
  ];
  for (const [px, pz] of postPositions) {
    const post = createInkBox(0.09, H, 0.09, '#393d42');
    post.position.set(px, H / 2, pz);
    g.add(post);
  }

  // Sloped striped canopy roof (leaves the front & right nicely visible in isometric cutaway!)
  const canopyW = W + 0.28;
  const canopyD = D * 0.72;
  const stripeCount = 5;
  const stripeW = canopyW / stripeCount;

  const canopyGroup = new THREE.Group();
  canopyGroup.position.set(0, H + 0.08, -0.18);
  canopyGroup.rotation.x = 0.18;

  for (let i = 0; i < stripeCount; i++) {
    const col = i % 2 === 0 ? awningHex : '#f8f2e4';
    const strip = createInkBox(stripeW, 0.1, canopyD, col, { threshold: 25 });
    strip.position.x = -canopyW / 2 + stripeW / 2 + i * stripeW;
    canopyGroup.add(strip);
  }
  g.add(canopyGroup);

  // Front valance border under canopy
  const valance = createInkBox(canopyW, 0.16, 0.06, awningHex);
  valance.position.set(0, H - 0.12, D / 2 - 0.12);
  g.add(valance);

  // === 3. HIGH-DPI 1:1 ASPECT HANGING SIGNBOARD ===
  const signW = Math.max(1.7, W - 0.34);
  const signH = 0.46;
  const signTexH = 160;
  const signTexW = Math.round(signTexH * (signW / signH));
  const signTex = createSignTexture({
    text: signLabel,
    bgColor: '#fff9eb',
    textColor: '#1a1a1a',
    borderColor: '#1a1a1a',
    accentColor: accentHex,
    width: signTexW,
    height: signTexH,
  });

  const signMat = new THREE.MeshToonMaterial({
    color: 0xffffff,
    map: signTex || null,
    gradientMap: floorMat.gradientMap,
    emissive: new THREE.Color('#ffe8ad'),
    emissiveMap: signTex || null,
    emissiveIntensity: 0.06,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  const signFrameMat = createToonMaterial('#fff9eb');
  const signBox = new THREE.Mesh(
    new THREE.BoxGeometry(signW, signH, 0.09),
    [signFrameMat, signFrameMat, signFrameMat, signFrameMat, signMat, signFrameMat]
  );
  signBox.position.set(0, H + 0.24, D / 2 - 0.08);
  addInkEdges(signBox, 20, INK_LINE_MAT);
  g.add(signBox);

  // === 4. TAIWANESE FOOD CART / PREP COUNTER ===
  const cartW = W - 0.56;
  const cart = createInkBox(cartW, 0.78, 0.88, '#c7955e');
  cart.position.set(0, 0.52, 0.34);
  g.add(cart);

  // Stainless steel counter surface
  const steelTop = createInkBox(cartW + 0.06, 0.06, 0.94, '#d9dfe3');
  steelTop.position.set(0, 0.94, 0.34);
  g.add(steelTop);

  // Glass food vitrine case with colorful ingredients inside
  const vitrineW = cartW * 0.48;
  const vitrine = createInkBox(vitrineW, 0.36, 0.42, '#dcecf2', {
    matOpts: { transparent: true, opacity: 0.62 },
  });
  vitrine.position.set(-cartW * 0.22, 1.15, 0.42);
  g.add(vitrine);

  // Tiny bowls / toppings inside vitrine
  const trayColors = ['#d46c43', '#7ca355', '#e3b548'];
  for (let i = 0; i < 3; i++) {
    const tray = createInkBox(vitrineW * 0.26, 0.09, 0.26, trayColors[i], {
      edges: false,
      castShadow: false,
      receiveShadow: false,
    });
    tray.position.set(-cartW * 0.22 + (i - 1) * (vitrineW * 0.3), 1.02, 0.42);
    g.add(tray);
  }

  // Stainless-steel steaming soup pot OR sizzling griddle on right side of prep counter
  const stallText = [store?.name || '', store?.cuisine || '', ...(store?.tags || [])].join(' ');
  const isGriddle = /煎|炸|烤|鐵板|臭豆腐|蔥油餅|胡椒餅|潤餅|串燒|蛋餅|燒餅|雞排/.test(stallText)
    || (!/麵|湯|滷|鍋|肉圓|四神|羹|粥|豆花|粉圓/.test(stallText) && seed % 2 === 1);

  const steamGroup = new THREE.Group();
  const cookX = cartW * 0.25;
  const cookZ = 0.36;

  if (isGriddle) {
    // Sizzling cast-iron griddle plate with stainless rim
    const griddleRim = createInkBox(0.62, 0.06, 0.48, '#cfd6da', {
      castShadow: false,
      receiveShadow: false,
    });
    griddleRim.position.set(cookX, 1.0, cookZ);
    g.add(griddleRim);

    const griddlePlate = createInkBox(0.54, 0.04, 0.4, '#36393e', {
      edges: false,
      castShadow: false,
      receiveShadow: false,
    });
    griddlePlate.position.set(cookX, 1.035, cookZ);
    g.add(griddlePlate);

    // Sizzling golden morsels on griddle
    const morselColors = ['#d48a46', '#c96f3b', '#e0a955'];
    for (let m = 0; m < 3; m++) {
      const morsel = createInkCylinder(0.055, 0.06, 0.035, 7, morselColors[m], {
        edges: false,
        castShadow: false,
        receiveShadow: false,
      });
      morsel.position.set(cookX - 0.14 + m * 0.14, 1.07, cookZ + (m % 2 === 0 ? -0.05 : 0.06));
      g.add(morsel);
    }
  } else {
    // Gleaming stainless-steel deep steaming soup pot + ladle
    const soupPot = createInkCylinder(0.21, 0.2, 0.26, 12, '#cfd6db', {
      castShadow: false,
    });
    soupPot.position.set(cookX, 1.1, cookZ);
    g.add(soupPot);

    const broth = createInkCylinder(0.185, 0.185, 0.03, 10, '#b57b42', {
      edges: false,
      castShadow: false,
      receiveShadow: false,
    });
    broth.position.set(cookX, 1.225, cookZ);
    g.add(broth);

    const ladle = createInkCylinder(0.014, 0.014, 0.24, 6, '#bfc7cc', {
      edges: false,
      castShadow: false,
      receiveShadow: false,
    });
    ladle.position.set(cookX + 0.12, 1.29, cookZ - 0.04);
    ladle.rotation.z = -0.45;
    g.add(ladle);
  }

  // Subtle translucent rising steam puffs above pot/griddle (hidden when closed)
  const steamMat = new THREE.MeshBasicMaterial({
    color: 0xfbf7ee,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const steamGeo = new THREE.SphereGeometry(0.075, 7, 6);
  const puffSpecs = [
    [cookX - 0.04, 1.38, cookZ, 0.9],
    [cookX + 0.05, 1.54, cookZ - 0.03, 1.15],
  ];
  for (const [px, py, pz, ps] of puffSpecs) {
    const puff = new THREE.Mesh(steamGeo, steamMat);
    puff.position.set(px, py, pz);
    puff.scale.set(ps, ps * 0.85, ps);
    puff.castShadow = false;
    steamGroup.add(puff);
  }
  g.add(steamGroup);

  // Mini vendor behind cart
  const vendorHead = createInkSphere(0.11, 8, 8, '#f5dec2', {
    silhouette: true,
    silhouetteScale: 1.15,
    castShadow: false,
  });
  vendorHead.position.set(0.1, 1.24, -0.36);
  g.add(vendorHead);

  const vendorBody = createInkCylinder(0.12, 0.14, 0.4, 8, awningHex, {
    silhouette: true,
    silhouetteScale: 1.14,
    castShadow: false,
  });
  vendorBody.position.set(0.1, 0.96, -0.36);
  g.add(vendorBody);

  // 2-3 iconic red/blue Taiwanese folding plastic stools (圓凳) in front of stall
  const stoolColors = ['#c84b3b', '#3d6b94', '#c84b3b'];
  const stoolCount = W > 3.0 ? 3 : 2;
  const stoolSpan = stoolCount === 3 ? 0.62 : 0.72;
  const seatGeo = new THREE.CylinderGeometry(0.145, 0.14, 0.045, 10);
  const holeGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.05, 8);
  const legGeo = new THREE.CylinderGeometry(0.018, 0.016, 0.31, 6);
  const holeMat = createToonMaterial('#2a2926');

  for (let s = 0; s < stoolCount; s++) {
    const sx = stoolCount === 3 ? -stoolSpan + s * stoolSpan : (s === 0 ? -stoolSpan * 0.5 : stoolSpan * 0.5);
    const sz = D / 2 - 0.16;
    const stoolColor = stoolColors[(s + seed) % stoolColors.length];
    const stoolMat = createToonMaterial(stoolColor);

    const seat = new THREE.Mesh(seatGeo, stoolMat);
    seat.position.set(sx, 0.34, sz);
    seat.castShadow = false;
    seat.receiveShadow = false;
    addInkEdges(seat, 30, INK_LINE_MAT);
    g.add(seat);

    const hole = new THREE.Mesh(holeGeo, holeMat);
    hole.position.set(sx, 0.343, sz);
    hole.castShadow = false;
    g.add(hole);

    // 4 slightly splayed plastic legs
    for (let l = 0; l < 4; l++) {
      const ang = (l / 4) * Math.PI * 2 + Math.PI / 4;
      const leg = new THREE.Mesh(legGeo, stoolMat);
      leg.position.set(sx + Math.cos(ang) * 0.09, 0.17, sz + Math.sin(ang) * 0.09);
      leg.rotation.z = -Math.cos(ang) * 0.14;
      leg.rotation.x = Math.sin(ang) * 0.14;
      leg.castShadow = false;
      leg.receiveShadow = false;
      g.add(leg);
    }
  }

  // === 5. HANGING PAPER LANTERN & OVERHEAD BARE-BULB LIGHT BAR ===
  const lanternMat = createToonMaterial('#e8613c', {
    emissive: new THREE.Color('#ff8844'),
    emissiveIntensity: 0.12,
  });
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.165, 10, 8), lanternMat);
  lantern.scale.set(0.85, 1.25, 0.85);
  lantern.position.set(W / 2 - 0.12, H - 0.46, D / 2 - 0.08);
  lantern.castShadow = false;
  addInkEdges(lantern, 35, INK_LINE_MAT);
  g.add(lantern);

  // Overhead bare-bulb light bar suspended beneath the front canopy valance
  const barW = W - 0.42;
  const barY = H - 0.24;
  const barZ = D / 2 - 0.16;
  const lightBar = createInkBox(barW, 0.04, 0.04, '#363a40', {
    edges: false,
    castShadow: false,
    receiveShadow: false,
  });
  lightBar.position.set(0, barY + 0.04, barZ);
  g.add(lightBar);

  const workBulbMat = new THREE.MeshBasicMaterial({ color: 0xffe49c });
  const bulbGeo = new THREE.SphereGeometry(0.052, 7, 6);
  const bulbCount = 5;
  for (let b = 0; b < bulbCount; b++) {
    const bx = -barW / 2 + 0.14 + (b / (bulbCount - 1)) * (barW - 0.28);
    const bulb = new THREE.Mesh(bulbGeo, workBulbMat);
    bulb.position.set(bx, barY - 0.02, barZ);
    bulb.castShadow = false;
    g.add(bulb);
  }

  // === 6. CLOSED TARP COVER (Appears neatly when stall is closed) ===
  const closedTarp = createInkBox(cartW + 0.14, 0.86, 1.02, '#7d8a96');
  closedTarp.position.set(0, 0.62, 0.34);
  closedTarp.visible = false;
  g.add(closedTarp);

  // Potted herb plant beside stall
  const plant = createPottedPlant(seed + 1);
  plant.position.set(-W / 2 + 0.22, 0, D / 2 + 0.22);
  g.add(plant);

  // Selection highlight base ring
  const selectMat = new THREE.MeshBasicMaterial({
    color: 0xc9a227,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const selectRing = new THREE.Mesh(new THREE.BoxGeometry(W + 0.22, 0.08, D + 0.22), selectMat);
  selectRing.position.y = 0.04;
  selectRing.raycast = () => {};
  g.add(selectRing);

  g.traverse((obj) => {
    if (obj.isMesh && !obj.userData._isInkEdge) {
      obj.userData.kind = 'store';
      obj.userData.storeId = g.userData.storeId;
      obj.userData.store = store;
    }
  });

  function setState({ isOpen = true, nightFactor = 0, selected = false } = {}) {
    const nf = Math.max(0, Math.min(1, Number.isFinite(nightFactor) ? nightFactor : 0));

    const warmGlow = isOpen ? 0.05 + nf * 0.82 : 0.0;
    floorMat.emissiveIntensity = warmGlow * 0.65;
    rearWallMat.emissiveIntensity = warmGlow * 0.6;

    lanternMat.emissiveIntensity = isOpen ? 0.18 + nf * 1.15 : 0.0;
    lanternMat.color.setHex(isOpen ? 0xeb643f : 0x8f6b63);
    workBulbMat.color.setHex(isOpen ? (nf > 0.2 ? 0xffe9a6 : 0xfbf2d6) : 0x73706a);

    signMat.emissiveIntensity = isOpen ? 0.06 + nf * 0.65 : 0.0;
    signMat.color.setHex(isOpen ? 0xffffff : 0xc5bfb3);

    closedTarp.visible = !isOpen;
    steamGroup.visible = isOpen;
    vendorHead.visible = isOpen;
    vendorBody.visible = isOpen;

    selectMat.opacity = selected ? 0.88 : 0;
  }

  const anchorLocal = new THREE.Vector3(0, H + 0.42, -0.15);

  return {
    group: g,
    width: W,
    depth: D,
    anchorLocal,
    setState,
  };
}
