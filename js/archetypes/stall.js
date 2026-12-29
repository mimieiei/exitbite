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
} from '../core/toon.js?v=2026.12.29-1';
import { createPottedPlant, hashString } from './parts.js?v=2026.12.29-1';

const VALID_STALL_VARIANTS = new Set([
  'stall-fry',
  'stall-grill',
  'stall-soup',
  'stall-steam',
]);

const STALL_VARIANT_LIST = ['stall-fry', 'stall-grill', 'stall-soup', 'stall-steam'];

/**
 * Resolve a store into one of 4 unmistakable Taiwanese street-food stall sub-archetypes:
 * - stall-fry   (炸物／滷味玻璃櫃攤)
 * - stall-grill (炭烤／鐵板快炒攤)
 * - stall-soup  (熱湯／麵線／黑白切攤)
 * - stall-steam (蒸籠／米食／點心攤)
 * Honors explicit storefrontStyle / archetype first, with smart keyword fallback for bare 'stall'.
 */
export function resolveStallVariant(store, seed = 0) {
  if (typeof store?.storefrontStyle === 'string' && VALID_STALL_VARIANTS.has(store.storefrontStyle)) {
    return store.storefrontStyle;
  }
  if (typeof store?.archetype === 'string' && VALID_STALL_VARIANTS.has(store.archetype)) {
    return store.archetype;
  }

  const text = [
    store?.name || '',
    store?.cuisine || '',
    store?.category || '',
    ...(Array.isArray(store?.tags) ? store.tags : []),
  ].join(' ');

  if (/鹹酥雞|鹽酥雞|炸物|雞排|臭豆腐|加熱滷味|滷味|甜不辣|花枝丸|地瓜球|薯條|炸雞|天婦羅/.test(text)) {
    return 'stall-fry';
  }
  if (/串燒|碳烤|炭烤|燒烤|烤肉|蚵仔煎|蔥抓餅|蔥油餅|胡椒餅|鐵板|快炒|炒羊肉|炒麵|蛋餅|燒餅|大腸包小腸|香腸|烤玉米/.test(text)) {
    return 'stall-grill';
  }
  if (/刈包|割包|油飯|潤餅|春捲|水餃|蒸餃|小籠包|湯圓|雞捲|關東煮|肉圓|碗粿|米糕|草仔粿|包子|饅頭|豆花|粉圓|點心/.test(text)) {
    return 'stall-steam';
  }
  if (/麵線|藥燉排骨|四神湯|米粉湯|肉粥|鮮魚湯|牛肉麵|黑白切|切仔麵|羹|湯|粥|陽春麵|滷肉飯|乾麵/.test(text)) {
    return 'stall-soup';
  }
  return STALL_VARIANT_LIST[Math.abs(seed) % STALL_VARIANT_LIST.length];
}

function getVariantTheme(variant, store) {
  const customAwning = store?.awningColor || null;
  const customAccent = store?.accentColor || null;

  switch (variant) {
    case 'stall-fry':
      return {
        canopyPrimary: customAwning || '#d4632f',
        canopySecondary: '#f8ecd4',
        valanceColor: customAwning || '#c9572a',
        valanceTrim: '#e09b3d',
        postColor: '#393d42',
        cartBodyColor: '#cfd6dc',
        cartApronColor: '#c96a38',
        vendorColor: '#c95c34',
        lanternOpenHex: 0xe87338,
        lanternClosedHex: 0x8f6b5c,
        lanternEmissive: '#ff9044',
        accentHex: customAccent || customAwning || '#d4632f',
      };
    case 'stall-grill':
      return {
        canopyPrimary: customAwning || '#b33f31',
        canopySecondary: '#f2e6d3',
        valanceColor: '#363940',
        valanceTrim: '#c44636',
        postColor: '#2f3339',
        cartBodyColor: '#3f434a',
        cartApronColor: '#2e3137',
        vendorColor: '#3b3e45',
        lanternOpenHex: 0xdc3d2d,
        lanternClosedHex: 0x7d4c48,
        lanternEmissive: '#ff522e',
        accentHex: customAccent || customAwning || '#b84232',
      };
    case 'stall-steam':
      return {
        canopyPrimary: customAwning || '#4b7355',
        canopySecondary: '#f7f0de',
        valanceColor: '#456a4f',
        valanceTrim: '#c44736',
        postColor: '#3d3731',
        cartBodyColor: '#c8965d',
        cartApronColor: '#b5824a',
        vendorColor: '#527358',
        lanternOpenHex: 0xf4e4c1,
        lanternClosedHex: 0x9c927e,
        lanternEmissive: '#ffd478',
        accentHex: customAccent || customAwning || '#4b7355',
      };
    case 'stall-soup':
    default:
      return {
        canopyPrimary: customAwning || '#c24d3e',
        canopySecondary: '#f7f0e2',
        valanceColor: customAwning || '#b8483a',
        valanceTrim: '#e5cf9c',
        postColor: '#393d42',
        cartBodyColor: '#d2d8dd',
        cartApronColor: '#c44b3c',
        vendorColor: '#3e6a8c',
        lanternOpenHex: 0xe65f3c,
        lanternClosedHex: 0x8f6b63,
        lanternEmissive: '#ff8844',
        accentHex: customAccent || customAwning || '#c24d3e',
      };
  }
}

/**
 * Helper: add classic Taiwanese red/blue round plastic stools (塑膠圓凳) strictly inside the pad.
 */
function addPlasticStools(g, { count, span, zPos, seed, palette, centerX = 0 }) {
  const colors = palette || ['#c84638', '#3a6996', '#c84638', '#3a6996'];
  const seatGeo = new THREE.CylinderGeometry(0.14, 0.135, 0.044, 10);
  const holeGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.048, 8);
  const legGeo = new THREE.CylinderGeometry(0.017, 0.015, 0.3, 6);
  const holeMat = createToonMaterial('#2a2926');

  for (let s = 0; s < count; s++) {
    const t = count === 1 ? 0 : (s / (count - 1)) * 2 - 1;
    const sx = centerX + t * (span * 0.5);
    const stoolColor = colors[(s + seed) % colors.length];
    const stoolMat = createToonMaterial(stoolColor);

    const seat = new THREE.Mesh(seatGeo, stoolMat);
    seat.position.set(sx, 0.33, zPos);
    seat.castShadow = false;
    seat.receiveShadow = false;
    addInkEdges(seat, 30, INK_LINE_MAT);
    g.add(seat);

    const hole = new THREE.Mesh(holeGeo, holeMat);
    hole.position.set(sx, 0.333, zPos);
    hole.castShadow = false;
    g.add(hole);

    for (let l = 0; l < 4; l++) {
      const ang = (l / 4) * Math.PI * 2 + Math.PI / 4;
      const leg = new THREE.Mesh(legGeo, stoolMat);
      leg.position.set(sx + Math.cos(ang) * 0.086, 0.165, zPos + Math.sin(ang) * 0.086);
      leg.rotation.z = -Math.cos(ang) * 0.14;
      leg.rotation.x = Math.sin(ang) * 0.14;
      leg.castShadow = false;
      leg.receiveShadow = false;
      g.add(leg);
    }
  }
}

/**
 * Helper: add subtle translucent steam puffs into steamGroup.
 */
function addSteamPuffs(steamGroup, specs, colorHex = 0xfbf7ee, opacity = 0.42) {
  const steamMat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const steamGeo = new THREE.SphereGeometry(0.072, 7, 6);
  for (const [px, py, pz, ps] of specs) {
    const puff = new THREE.Mesh(steamGeo, steamMat);
    puff.position.set(px, py, pz);
    puff.scale.set(ps, ps * 0.86, ps);
    puff.castShadow = false;
    steamGroup.add(puff);
  }
}

/**
 * Variant 1: stall-fry (炸物／滷味玻璃櫃攤 — 鹽酥雞、臭豆腐、加熱滷味、甜不辣)
 * Slanted transparent acrylic food vitrine with colorful fried/braised ingredient trays,
 * stainless deep-fryer basket + oil-drain rack, and stacked red/blue plastic baskets.
 */
function buildFryStallProps(g, { W, D, cartW, cartZ, seed, steamGroup }) {
  const topY = 0.97;

  // --- Slanted transparent acrylic food vitrine (left-center) ---
  const vitW = cartW * 0.54;
  const vitX = -cartW * 0.19;
  const vitZ = cartZ + 0.04;
  const vitH = 0.38;

  // Stainless vitrine base tray
  const vitBase = createInkBox(vitW, 0.04, 0.44, '#cfd6dc', { castShadow: false });
  vitBase.position.set(vitX, topY + 0.02, vitZ);
  g.add(vitBase);

  // Back acrylic wall
  const glassOpts = {
    castShadow: false,
    receiveShadow: false,
    lineMat: SOFT_INK_LINE_MAT,
    matOpts: { transparent: true, opacity: 0.44, depthWrite: false },
  };
  const backPane = createInkBox(vitW, vitH, 0.02, '#d8eef4', glassOpts);
  backPane.position.set(vitX, topY + 0.04 + vitH / 2, vitZ - 0.2);
  g.add(backPane);

  // Top narrow acrylic shelf
  const topPane = createInkBox(vitW, 0.02, 0.2, '#d8eef4', glassOpts);
  topPane.position.set(vitX, topY + 0.04 + vitH, vitZ - 0.1);
  g.add(topPane);

  // Slanted front acrylic sneeze-guard pane
  const frontPane = createInkBox(vitW, 0.43, 0.02, '#dceff5', glassOpts);
  frontPane.position.set(vitX, topY + 0.04 + vitH * 0.49, vitZ + 0.11);
  frontPane.rotation.x = -0.5;
  g.add(frontPane);

  // Left & right side glass cheeks
  for (const dir of [-1, 1]) {
    const cheek = createInkBox(0.02, vitH * 0.9, 0.36, '#d8eef4', glassOpts);
    cheek.position.set(vitX + dir * (vitW / 2 - 0.01), topY + 0.04 + vitH * 0.45, vitZ - 0.02);
    g.add(cheek);
  }

  // Warm under-vitrine food-warmer light strip (glows warmly at night)
  const vitrineLightMat = new THREE.MeshBasicMaterial({ color: 0xffe4a0 });
  const lightStrip = new THREE.Mesh(new THREE.BoxGeometry(vitW - 0.08, 0.025, 0.03), vitrineLightMat);
  lightStrip.position.set(vitX, topY + vitH + 0.01, vitZ - 0.08);
  lightStrip.castShadow = false;
  g.add(lightStrip);

  // 2 tiered rows of colorful fried / braised ingredient trays (6 trays total)
  const trayPalette = [
    ['#d9923b', '#6e4830', '#6c9b4b'], // rear tier: crispy chicken, braised tofu/kelp, green beans
    ['#e0b04c', '#c4523b', '#ebe1cb'], // front tier: tempura/fries, red sausage, fishballs/daikon
  ];
  const trayW = (vitW - 0.12) / 3;
  for (let row = 0; row < 2; row++) {
    const ty = topY + (row === 0 ? 0.12 : 0.075);
    const tz = vitZ + (row === 0 ? -0.09 : 0.09);
    for (let col = 0; col < 3; col++) {
      const tx = vitX + (col - 1) * (trayW + 0.02);
      // Stainless pan rim
      const pan = createInkBox(trayW - 0.02, 0.035, 0.15, '#c8d0d6', {
        edges: false,
        castShadow: false,
        receiveShadow: false,
      });
      pan.position.set(tx, ty - 0.01, tz);
      g.add(pan);
      // Colorful fried/braised heap
      const heap = createInkBox(trayW - 0.05, 0.055, 0.12, trayPalette[row][col], {
        edges: false,
        castShadow: false,
        receiveShadow: false,
      });
      heap.position.set(tx, ty + 0.025, tz);
      g.add(heap);
    }
  }

  // --- Stainless deep-fryer bay + lifted wire basket + oil-drain rack (right) ---
  const fryerX = cartW * 0.28;
  const fryerZ = cartZ - 0.02;

  const fryerRim = createInkBox(0.5, 0.09, 0.44, '#c7cfd5', { castShadow: false });
  fryerRim.position.set(fryerX, topY + 0.045, fryerZ);
  g.add(fryerRim);

  const fryOilMat = createToonMaterial('#b87424', {
    emissive: new THREE.Color('#e08a24'),
    emissiveIntensity: 0.04,
  });
  const oilSurface = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.02, 0.34), fryOilMat);
  oilSurface.position.set(fryerX, topY + 0.095, fryerZ);
  oilSurface.castShadow = false;
  g.add(oilSurface);

  // Lifted stainless wire fryer basket resting on rim
  const basket = createInkBox(0.24, 0.14, 0.22, '#aeb7be', {
    castShadow: false,
    threshold: 18,
  });
  basket.position.set(fryerX + 0.02, topY + 0.17, fryerZ - 0.02);
  basket.rotation.x = -0.18;
  g.add(basket);

  // Golden crispy morsels inside lifted basket
  const morselColors = ['#dfa142', '#cc7f32', '#e5b254'];
  for (let m = 0; m < 3; m++) {
    const morsel = createInkSphere(0.036, 6, 5, morselColors[m], {
      castShadow: false,
      silhouette: false,
    });
    morsel.position.set(fryerX - 0.04 + m * 0.06, topY + 0.23, fryerZ - 0.02 + (m % 2 ? 0.03 : -0.02));
    g.add(morsel);
  }

  // Angled black fryer basket handle
  const basketHandle = createInkBox(0.035, 0.035, 0.22, '#2d3036', {
    edges: false,
    castShadow: false,
  });
  basketHandle.position.set(fryerX + 0.02, topY + 0.26, fryerZ + 0.16);
  basketHandle.rotation.x = 0.48;
  g.add(basketHandle);

  // Oil-drain rack (瀝油架) + pepper-salt shaker beside fryer
  const drainRack = createInkBox(0.24, 0.04, 0.22, '#bcc5cc', { castShadow: false });
  drainRack.position.set(fryerX - 0.06, topY + 0.05, fryerZ + 0.31);
  drainRack.rotation.x = 0.16;
  g.add(drainRack);

  const drainedBatch = createInkBox(0.16, 0.045, 0.14, '#d9963c', {
    edges: false,
    castShadow: false,
  });
  drainedBatch.position.set(fryerX - 0.06, topY + 0.085, fryerZ + 0.31);
  g.add(drainedBatch);

  const shaker = createInkCylinder(0.028, 0.03, 0.09, 8, '#e3dfd5', { castShadow: false });
  shaker.position.set(fryerX + 0.17, topY + 0.045, fryerZ + 0.3);
  g.add(shaker);

  // Rising fryer heat-steam puffs
  addSteamPuffs(steamGroup, [
    [fryerX - 0.03, topY + 0.38, fryerZ, 0.85],
    [fryerX + 0.06, topY + 0.54, fryerZ - 0.03, 1.05],
  ]);

  // --- Stacked red/blue plastic customer picking baskets (strictly inside pad) ---
  const stackX = -W / 2 + 0.44;
  const stackZ = D / 2 - 0.24; // outer edge <= 1.37 < D/2 (1.475)
  const basketColors = ['#cc4637', '#386796', '#cc4637', '#386796'];
  for (let b = 0; b < 4; b++) {
    const pb = createInkBox(0.32, 0.11, 0.24, basketColors[(b + seed) % basketColors.length], {
      castShadow: false,
      threshold: 25,
    });
    pb.position.set(stackX, 0.195 + b * 0.105, stackZ);
    pb.rotation.y = (b % 2 === 0 ? 1 : -1) * 0.05;
    g.add(pb);
  }
  // Tiny stainless tongs resting on top of basket stack
  const tongs = createInkBox(0.18, 0.02, 0.04, '#cfd6dc', { edges: false, castShadow: false });
  tongs.position.set(stackX + 0.02, 0.59, stackZ);
  tongs.rotation.y = 0.35;
  g.add(tongs);

  // 2 compact waiting stools on front-right (strictly inside pad, balanced opposite basket stack)
  addPlasticStools(g, {
    count: 2,
    span: 0.56,
    centerX: 0.32,
    zPos: D / 2 - 0.21,
    seed: seed + 1,
  });

  return {
    onStateChange(isOpen, nf) {
      vitrineLightMat.color.setHex(isOpen ? (nf > 0.2 ? 0xffe49c : 0xfaf0d2) : 0x73706a);
      fryOilMat.emissiveIntensity = isOpen ? 0.04 + nf * 0.38 : 0.0;
    },
  };
}

/**
 * Variant 2: stall-grill (炭烤／鐵板快炒攤 — 串燒、碳烤、蚵仔煎、蔥抓餅、胡椒餅、夜市炒羊肉)
 * Long charcoal grill trough with warm ember glow at night OR flat dark-iron griddle,
 * overhead brushed-steel exhaust hood, side sauce jars, and warm red paper lantern.
 */
function buildGrillStallProps(g, { W, D, H, cartW, cartZ, store, seed, steamGroup }) {
  const topY = 0.97;
  const text = [store?.name || '', store?.cuisine || '', ...(store?.tags || [])].join(' ');
  const isFlatGriddle = /蚵仔煎|蔥抓餅|蔥油餅|蛋餅|鐵板|快炒|炒羊肉|炒麵/.test(text);

  const grillX = cartW * 0.12;
  const grillZ = cartZ;
  const grillW = Math.min(1.36, cartW * 0.58);

  const emberMat = createToonMaterial('#d94826', {
    emissive: new THREE.Color('#ff4a1c'),
    emissiveIntensity: 0.22,
  });

  if (isFlatGriddle) {
    // --- Flat dark-iron griddle (鐵板) with stainless splashguard ---
    const griddlePlate = createInkBox(grillW, 0.06, 0.54, '#2d3036', { castShadow: false });
    griddlePlate.position.set(grillX, topY + 0.03, grillZ);
    g.add(griddlePlate);

    // Brushed-steel back & side splashguards
    const backGuard = createInkBox(grillW + 0.04, 0.14, 0.03, '#c7cfd5', { castShadow: false });
    backGuard.position.set(grillX, topY + 0.1, grillZ - 0.27);
    g.add(backGuard);
    for (const dir of [-1, 1]) {
      const sideGuard = createInkBox(0.03, 0.11, 0.54, '#c7cfd5', { castShadow: false });
      sideGuard.position.set(grillX + dir * (grillW / 2 + 0.01), topY + 0.085, grillZ);
      g.add(sideGuard);
    }

    // Subtle glowing heat strip along underside front lip (burner glow at night)
    const burnerGlow = new THREE.Mesh(new THREE.BoxGeometry(grillW - 0.1, 0.025, 0.03), emberMat);
    burnerGlow.position.set(grillX, topY + 0.015, grillZ + 0.275);
    burnerGlow.castShadow = false;
    g.add(burnerGlow);

    // Sizzling golden pancakes / oyster omelets + scallion flecks
    const itemColors = ['#d89643', '#cf7a38', '#e0ad52'];
    for (let i = 0; i < 3; i++) {
      const ix = grillX + (i - 1) * (grillW * 0.28);
      const iz = grillZ + (i % 2 === 0 ? -0.05 : 0.07);
      const disc = createInkCylinder(0.09, 0.095, 0.03, 9, itemColors[i], {
        edges: false,
        castShadow: false,
      });
      disc.position.set(ix, topY + 0.075, iz);
      g.add(disc);
      // Green scallion garnish dot
      const scallion = createInkBox(0.04, 0.015, 0.04, '#5f8f48', {
        edges: false,
        castShadow: false,
      });
      scallion.position.set(ix + 0.02, topY + 0.095, iz);
      g.add(scallion);
    }

    // Stainless spatula resting on right edge
    const spatula = createInkBox(0.06, 0.015, 0.22, '#d2d8dd', { edges: false, castShadow: false });
    spatula.position.set(grillX + grillW * 0.36, topY + 0.075, grillZ + 0.14);
    spatula.rotation.y = -0.3;
    g.add(spatula);
  } else {
    // --- Long charcoal grill trough (炭烤爐) with glowing ember bed & skewers ---
    const trough = createInkBox(grillW, 0.18, 0.44, '#34383f', { castShadow: false });
    trough.position.set(grillX, topY + 0.09, grillZ);
    g.add(trough);

    // Glowing charcoal ember bed inside trough
    const emberBed = new THREE.Mesh(new THREE.BoxGeometry(grillW - 0.1, 0.04, 0.34), emberMat);
    emberBed.position.set(grillX, topY + 0.18, grillZ);
    emberBed.castShadow = false;
    g.add(emberBed);

    // Thin dark-iron grill grate bars
    for (let b = -1; b <= 1; b++) {
      const bar = createInkBox(grillW - 0.06, 0.015, 0.018, '#23262b', {
        edges: false,
        castShadow: false,
      });
      bar.position.set(grillX, topY + 0.205, grillZ + b * 0.1);
      g.add(bar);
    }

    // 5 sizzling skewers (串燒) lined neatly across the charcoal grate
    const skewerCount = 5;
    const skewerSpan = grillW - 0.22;
    const meatColors = ['#a64b2b', '#c46a34', '#8f3f24', '#c97c3a', '#9e4728'];
    for (let k = 0; k < skewerCount; k++) {
      const kx = grillX - skewerSpan / 2 + (k / (skewerCount - 1)) * skewerSpan;
      // Bamboo stick
      const stick = createInkCylinder(0.008, 0.008, 0.34, 5, '#d8be8a', {
        edges: false,
        castShadow: false,
      });
      stick.rotation.x = Math.PI / 2;
      stick.position.set(kx, topY + 0.225, grillZ + 0.02);
      g.add(stick);
      // Glazed skewer morsels
      const meat = createInkBox(0.055, 0.038, 0.19, meatColors[k], {
        edges: false,
        castShadow: false,
      });
      meat.position.set(kx, topY + 0.23, grillZ - 0.02);
      g.add(meat);
    }
  }

  // --- Overhead brushed-steel exhaust hood (排油煙罩) ---
  // Positioned at z = cartZ - 0.04 (front edge <= 0.52) and y <= 1.90: NEVER obscures signboard!
  const hoodW = grillW + 0.14;
  const hoodZ = cartZ - 0.04;
  const hoodLower = createInkBox(hoodW, 0.14, 0.54, '#c3cbd1', { castShadow: false });
  hoodLower.position.set(grillX, 1.72, hoodZ);
  g.add(hoodLower);

  const hoodUpper = createInkBox(hoodW * 0.72, 0.12, 0.38, '#b4bdc4', { castShadow: false });
  hoodUpper.position.set(grillX, 1.84, hoodZ - 0.04);
  g.add(hoodUpper);

  // Vertical stainless exhaust duct rising neatly into the canopy underside
  const ductH = H - 1.86;
  const duct = createInkBox(0.28, ductH, 0.24, '#aeb7be', { castShadow: false });
  duct.position.set(grillX, 1.88 + ductH / 2, hoodZ - 0.06);
  g.add(duct);

  // Rising charcoal smoke/steam puffs curling up toward the exhaust hood
  addSteamPuffs(
    steamGroup,
    [
      [grillX - 0.16, topY + 0.36, grillZ, 0.9],
      [grillX + 0.08, topY + 0.48, grillZ - 0.03, 1.1],
      [grillX - 0.04, topY + 0.62, grillZ - 0.05, 1.15],
    ],
    0xf5f0e6,
    0.36
  );

  // --- Side sauce jars & basting brush caddy (left side of counter) ---
  const sauceX = -cartW * 0.33;
  const sauceZ = cartZ + 0.04;
  const caddy = createInkBox(0.42, 0.05, 0.28, '#8a5d3b', { castShadow: false });
  caddy.position.set(sauceX, topY + 0.025, sauceZ);
  g.add(caddy);

  const jarColors = ['#4a281a', '#b83728', '#d9b56e']; // soy BBQ glaze, chili paste, garlic-sesame
  for (let j = 0; j < 3; j++) {
    const jx = sauceX + (j - 1) * 0.12;
    const jar = createInkCylinder(0.042, 0.046, 0.13, 8, jarColors[j], { castShadow: false });
    jar.position.set(jx, topY + 0.11, sauceZ);
    g.add(jar);
    const lid = createInkCylinder(0.045, 0.045, 0.025, 8, '#d4cdc0', {
      edges: false,
      castShadow: false,
    });
    lid.position.set(jx, topY + 0.18, sauceZ);
    g.add(lid);
  }
  // Angled basting brush sticking out of BBQ glaze jar
  const brush = createInkCylinder(0.01, 0.01, 0.18, 6, '#c79a5e', {
    edges: false,
    castShadow: false,
  });
  brush.position.set(sauceX - 0.12, topY + 0.22, sauceZ + 0.02);
  brush.rotation.z = 0.35;
  g.add(brush);

  // 2 dark-red low stools neatly tucked along front edge (strictly inside pad)
  addPlasticStools(g, {
    count: 2,
    span: 0.92,
    zPos: D / 2 - 0.22,
    seed,
    palette: ['#b54032', '#3d424a'],
  });

  return {
    onStateChange(isOpen, nf) {
      emberMat.emissiveIntensity = isOpen ? 0.24 + nf * 1.45 : 0.0;
      emberMat.color.setHex(isOpen ? (nf > 0.2 ? 0xff5a28 : 0xd94826) : 0x474545);
    },
  };
}

/**
 * Variant 3: stall-soup (熱湯／麵線／黑白切攤 — 麵線、藥燉排骨、四神湯、米粉湯、肉粥、黑白切)
 * Wide stainless stockpot with ladle + translucent steam puffs, side glass cut-meat/黑白切
 * display case, and 3-4 classic Taiwanese red/blue plastic round stools along the front edge.
 */
function buildSoupStallProps(g, { W, D, cartW, cartZ, seed, steamGroup }) {
  const topY = 0.97;

  // --- Wide stainless stockpot with ladle (right side) ---
  const potX = cartW * 0.22;
  const potZ = cartZ;
  const soupPot = createInkCylinder(0.26, 0.245, 0.28, 14, '#cfd6dc', { castShadow: false });
  soupPot.position.set(potX, topY + 0.14, potZ);
  g.add(soupPot);

  // Rim ring around stockpot
  const potRim = createInkCylinder(0.275, 0.275, 0.028, 14, '#dfe5e9', {
    edges: false,
    castShadow: false,
  });
  potRim.position.set(potX, topY + 0.275, potZ);
  g.add(potRim);

  // Rich amber broth surface
  const broth = createInkCylinder(0.23, 0.23, 0.025, 12, '#9c622e', {
    edges: false,
    castShadow: false,
  });
  broth.position.set(potX, topY + 0.265, potZ);
  g.add(broth);

  // Angled stainless ladle (大湯勺)
  const ladle = createInkCylinder(0.015, 0.015, 0.3, 6, '#bfc8ce', {
    edges: false,
    castShadow: false,
  });
  ladle.position.set(potX + 0.15, topY + 0.34, potZ - 0.04);
  ladle.rotation.z = -0.48;
  g.add(ladle);

  // Neat stack of ceramic soup bowls right beside the pot
  const bowlX = Math.min(cartW * 0.44, potX + 0.35);
  for (let b = 0; b < 3; b++) {
    const bowl = createInkCylinder(0.075, 0.052, 0.048, 10, '#f6f2e9', {
      edges: false,
      castShadow: false,
    });
    bowl.position.set(bowlX, topY + 0.025 + b * 0.042, potZ + 0.18);
    g.add(bowl);
    const blueStripe = createInkCylinder(0.077, 0.072, 0.012, 10, '#446e99', {
      edges: false,
      castShadow: false,
    });
    blueStripe.position.set(bowlX, topY + 0.042 + b * 0.042, potZ + 0.18);
    g.add(blueStripe);
  }

  // Translucent rising steam puffs above the stockpot
  addSteamPuffs(steamGroup, [
    [potX - 0.06, topY + 0.42, potZ + 0.02, 0.95],
    [potX + 0.07, topY + 0.56, potZ - 0.04, 1.2],
    [potX - 0.01, topY + 0.72, potZ - 0.02, 1.05],
  ]);

  // --- Side glass cut-meat / 黑白切 display case (left side) ---
  const caseW = cartW * 0.43;
  const caseX = -cartW * 0.24;
  const caseZ = cartZ + 0.02;
  const caseH = 0.42;

  const caseBox = createInkBox(caseW, caseH, 0.38, '#d9edf2', {
    castShadow: false,
    receiveShadow: false,
    lineMat: SOFT_INK_LINE_MAT,
    matOpts: { transparent: true, opacity: 0.48, depthWrite: false },
  });
  caseBox.position.set(caseX, topY + caseH / 2, caseZ);
  g.add(caseBox);

  // Interior wooden mid-shelf
  const midShelf = createInkBox(caseW - 0.04, 0.02, 0.32, '#c79a62', {
    edges: false,
    castShadow: false,
  });
  midShelf.position.set(caseX, topY + caseH * 0.52, caseZ);
  g.add(midShelf);

  // Cut-meat / 黑白切 platters on lower and upper shelves
  const cutColors = [
    ['#d8b394', '#8c583a'], // lower: sliced pork belly, braised pork ear/tofu
    ['#769e52', '#e3cfa8'], // upper: blanched greens, tripe/ginger platter
  ];
  for (let row = 0; row < 2; row++) {
    const py = topY + (row === 0 ? 0.055 : caseH * 0.52 + 0.055);
    for (let col = 0; col < 2; col++) {
      const px = caseX + (col === 0 ? -caseW * 0.23 : caseW * 0.23);
      const platter = createInkBox(caseW * 0.36, 0.06, 0.22, cutColors[row][col], {
        edges: false,
        castShadow: false,
      });
      platter.position.set(px, py, caseZ);
      g.add(platter);
    }
  }

  // Mini wooden chopping block (砧板) + cleaver beside glass case
  const board = createInkBox(0.24, 0.035, 0.18, '#c7995e', { castShadow: false });
  board.position.set(caseX + caseW / 2 + 0.14, topY + 0.018, caseZ + 0.16);
  g.add(board);

  // --- 3-4 classic Taiwanese red/blue plastic round stools along the front edge ---
  const stoolCount = W > 3.15 ? 4 : 3;
  const stoolSpan = Math.min(W - 0.72, stoolCount === 4 ? 2.15 : 1.56);
  addPlasticStools(g, {
    count: stoolCount,
    span: stoolSpan,
    zPos: D / 2 - 0.2, // outer edge <= 1.415 < D/2 (1.475)
    seed,
  });

  return null;
}

/**
 * Variant 4: stall-steam (蒸籠／米食／點心攤 — 刈包、油飯、潤餅、手工水餃、客家湯圓)
 * Stacked bamboo steamer tiers (2-3 tiers), hinoki wooden rice bucket (油飯木桶),
 * and vintage cream/red mini fabric noren/flag accents beneath the canopy valance.
 */
function buildSteamStallProps(g, { W, D, H, cartW, cartZ, seed, steamGroup }) {
  const topY = 0.97;

  // --- Stacked bamboo steamer tiers (竹蒸籠) on right-center ---
  const buildSteamerStack = (sx, sz, radius, tiers, hasLid) => {
    const tierH = 0.11;
    for (let t = 0; t < tiers; t++) {
      const ty = topY + tierH / 2 + t * tierH;
      const tier = createInkCylinder(radius, radius, tierH, 14, '#d6a868', { castShadow: false });
      tier.position.set(sx, ty, sz);
      g.add(tier);

      // Darker woven rattan hoop band around each tier
      const hoop = createInkCylinder(radius + 0.008, radius + 0.008, 0.022, 14, '#966632', {
        edges: false,
        castShadow: false,
      });
      hoop.position.set(sx, ty + tierH * 0.35, sz);
      g.add(hoop);
    }

    const stackTopY = topY + tiers * tierH;
    if (hasLid) {
      const lid = createInkCylinder(radius * 0.86, radius + 0.01, 0.055, 14, '#cca05e', {
        castShadow: false,
      });
      lid.position.set(sx, stackTopY + 0.028, sz);
      g.add(lid);
      const handle = createInkBox(0.08, 0.025, 0.025, '#8c5e2c', {
        edges: false,
        castShadow: false,
      });
      handle.position.set(sx, stackTopY + 0.065, sz);
      g.add(handle);
    } else {
      // Open top steamer revealing plump cream-white bao / dumplings
      const baoOffsets = [
        [-0.055, -0.04],
        [0.055, -0.035],
        [-0.04, 0.055],
        [0.05, 0.05],
      ];
      for (const [bx, bz] of baoOffsets) {
        const bao = createInkSphere(0.042, 7, 6, '#f8f2e4', {
          castShadow: false,
          silhouette: false,
        });
        bao.scale.set(1.0, 0.72, 1.0);
        bao.position.set(sx + bx, stackTopY + 0.018, sz + bz);
        g.add(bao);
      }
    }
  };

  // Tall 3-tier lidded bamboo steamer stack
  const tallX = cartW * 0.25;
  const tallZ = cartZ - 0.02;
  buildSteamerStack(tallX, tallZ, 0.2, 3, true);

  // Shorter 2-tier open bamboo steamer stack right beside it
  const shortX = tallX - 0.4;
  const shortZ = cartZ + 0.06;
  buildSteamerStack(shortX, shortZ, 0.165, 2, false);

  // Rising steam puffs above both bamboo steamer stacks
  addSteamPuffs(steamGroup, [
    [tallX, topY + 0.5, tallZ, 1.05],
    [tallX + 0.06, topY + 0.66, tallZ - 0.02, 1.2],
    [shortX, topY + 0.38, shortZ, 0.9],
  ]);

  // --- Hinoki wooden rice bucket (油飯木桶) on left side ---
  const tubX = -cartW * 0.31;
  const tubZ = cartZ;
  const tubH = 0.27;
  const tub = createInkCylinder(0.19, 0.155, tubH, 12, '#c99355', { castShadow: false });
  tub.position.set(tubX, topY + tubH / 2, tubZ);
  g.add(tub);

  // Two dark-bronze metal hoop bands around hinoki bucket
  for (const hy of [0.08, 0.2]) {
    const r = 0.155 + (hy / tubH) * (0.19 - 0.155) + 0.007;
    const band = createInkCylinder(r, r, 0.02, 12, '#785233', {
      edges: false,
      castShadow: false,
    });
    band.position.set(tubX, topY + hy, tubZ);
    g.add(band);
  }

  // Savory glutinous oil-rice surface inside bucket
  const rice = createInkCylinder(0.172, 0.172, 0.02, 10, '#a66c38', {
    edges: false,
    castShadow: false,
  });
  rice.position.set(tubX, topY + tubH - 0.01, tubZ);
  g.add(rice);

  // Half-open wooden lid resting on back rim + angled wooden rice paddle
  const halfLid = createInkBox(0.32, 0.022, 0.15, '#d19d60', { castShadow: false });
  halfLid.position.set(tubX, topY + tubH + 0.02, tubZ - 0.08);
  halfLid.rotation.x = -0.18;
  g.add(halfLid);

  const paddle = createInkBox(0.045, 0.2, 0.015, '#e0bc84', {
    edges: false,
    castShadow: false,
  });
  paddle.position.set(tubX + 0.07, topY + tubH + 0.07, tubZ + 0.05);
  paddle.rotation.z = -0.4;
  g.add(paddle);

  // Small porcelain topping bowls (peanut powder & pickled greens)
  const toppingColors = ['#d8b26e', '#6e8544'];
  for (let i = 0; i < 2; i++) {
    const bx = tubX - 0.07 + i * 0.15;
    const bowl = createInkCylinder(0.052, 0.042, 0.045, 8, '#f5efe2', {
      edges: false,
      castShadow: false,
    });
    bowl.position.set(bx, topY + 0.024, tubZ + 0.26);
    g.add(bowl);
    const fill = createInkCylinder(0.042, 0.042, 0.016, 8, toppingColors[i], {
      edges: false,
      castShadow: false,
    });
    fill.position.set(bx, topY + 0.046, tubZ + 0.26);
    g.add(fill);
  }

  // --- Vintage cream/red mini fabric noren / flag accents under front canopy valance ---
  // Positioned at y = H - 0.28 (well below signboard at y = H + 0.24)
  const flagCount = W > 3.1 ? 6 : 5;
  const flagSpan = W - 0.56;
  const flagW = (flagSpan / flagCount) * 0.78;
  for (let f = 0; f < flagCount; f++) {
    const fx = -flagSpan / 2 + (f + 0.5) * (flagSpan / flagCount);
    const flagColor = f % 2 === 0 ? '#f7efe0' : '#c44736';
    const flag = createInkBox(flagW, 0.21, 0.02, flagColor, {
      castShadow: false,
      receiveShadow: false,
      threshold: 25,
    });
    flag.position.set(fx, H - 0.28, D / 2 - 0.13);
    g.add(flag);
  }

  // 2 warm-toned stools tucked neatly inside front edge
  addPlasticStools(g, {
    count: 2,
    span: 0.96,
    zPos: D / 2 - 0.22,
    seed,
    palette: ['#c44736', '#4b7355'],
  });

  return null;
}

/**
 * Build an editorial Taiwanese street food stall / night-market kiosk.
 * Supports 4 distinct visual sub-archetypes (`stall-fry`, `stall-grill`, `stall-soup`, `stall-steam`)
 * while preserving bare `'stall'` as smart keyword fallback.
 */
export function createStall(store, index = 0) {
  const g = new THREE.Group();
  const seed = hashString(store?.id || store?.slug || String(index));
  const variant = resolveStallVariant(store, seed);
  const theme = getVariantTheme(variant, store);

  const rawScale = Number(store?.widthScale);
  const widthScale = Number.isFinite(rawScale) ? Math.max(0.86, Math.min(1.2, rawScale)) : 0.96;

  const W = Number((3.15 * widthScale).toFixed(3));
  const D = 2.95;
  const H = 2.25;

  const signLabel = store?.signShort || store?.name || '特色小攤';

  g.userData = {
    kind: 'store',
    storeId: store?.id || `stall-${index}`,
    stallVariant: variant,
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

  // Warm lower wainscot along rear wall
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
    const post = createInkBox(0.09, H, 0.09, theme.postColor);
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
    const col = i % 2 === 0 ? theme.canopyPrimary : theme.canopySecondary;
    const strip = createInkBox(stripeW, 0.1, canopyD, col, { threshold: 25 });
    strip.position.x = -canopyW / 2 + stripeW / 2 + i * stripeW;
    canopyGroup.add(strip);
  }
  g.add(canopyGroup);

  // Front valance border under canopy + editorial bottom accent trim
  const valance = createInkBox(canopyW, 0.15, 0.06, theme.valanceColor);
  valance.position.set(0, H - 0.11, D / 2 - 0.12);
  g.add(valance);

  const valanceTrim = createInkBox(canopyW + 0.02, 0.032, 0.068, theme.valanceTrim, {
    edges: false,
    castShadow: false,
  });
  valanceTrim.position.set(0, H - 0.195, D / 2 - 0.12);
  g.add(valanceTrim);

  // === 3. HIGH-DPI 1:1 ASPECT HANGING SIGNBOARD (100% UNOBSCURED) ===
  const signW = Math.max(1.7, W - 0.34);
  const signH = 0.46;
  const signTexH = 160;
  const signTexW = Math.round(signTexH * (signW / signH));
  const signTex = createSignTexture({
    text: signLabel,
    bgColor: '#fff9eb',
    textColor: '#1a1a1a',
    borderColor: '#1a1a1a',
    accentColor: theme.accentHex,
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
  const cartZ = 0.28;
  const cart = createInkBox(cartW, 0.78, 0.86, theme.cartBodyColor);
  cart.position.set(0, 0.52, cartZ);
  g.add(cart);

  // Front accent apron panel on cart face
  const cartApron = createInkBox(cartW - 0.12, 0.46, 0.03, theme.cartApronColor, {
    edges: false,
    castShadow: false,
  });
  cartApron.position.set(0, 0.5, cartZ + 0.435);
  g.add(cartApron);

  // Stainless steel counter surface (top at y = 0.97)
  const steelTop = createInkBox(cartW + 0.06, 0.06, 0.92, '#d9dfe3');
  steelTop.position.set(0, 0.94, cartZ);
  g.add(steelTop);

  // === 5. SUB-ARCHETYPE FOCAL PROPS ===
  const steamGroup = new THREE.Group();
  let variantHook = null;

  const propCtx = { W, D, H, cartW, cartZ, store, seed, steamGroup };
  if (variant === 'stall-fry') {
    variantHook = buildFryStallProps(g, propCtx);
  } else if (variant === 'stall-grill') {
    variantHook = buildGrillStallProps(g, propCtx);
  } else if (variant === 'stall-steam') {
    variantHook = buildSteamStallProps(g, propCtx);
  } else {
    variantHook = buildSoupStallProps(g, propCtx);
  }
  g.add(steamGroup);

  // Mini vendor behind cart
  const vendorHead = createInkSphere(0.11, 8, 8, '#f5dec2', {
    silhouette: true,
    silhouetteScale: 1.15,
    castShadow: false,
  });
  vendorHead.position.set(0.08, 1.24, -0.4);
  g.add(vendorHead);

  const vendorBody = createInkCylinder(0.12, 0.14, 0.4, 8, theme.vendorColor, {
    silhouette: true,
    silhouetteScale: 1.14,
    castShadow: false,
  });
  vendorBody.position.set(0.08, 0.96, -0.4);
  g.add(vendorBody);

  // === 6. HANGING PAPER LANTERN & OVERHEAD BARE-BULB LIGHT BAR ===
  const lanternMat = createToonMaterial(theme.lanternOpenHex, {
    emissive: new THREE.Color(theme.lanternEmissive),
    emissiveIntensity: 0.14,
  });
  const isGrillLantern = variant === 'stall-grill';
  const lanternR = isGrillLantern ? 0.18 : 0.155;
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(lanternR, 10, 8), lanternMat);
  lantern.scale.set(0.86, isGrillLantern ? 1.32 : 1.22, 0.86);
  const lanternX = W / 2 - 0.14;
  const lanternY = H - (isGrillLantern ? 0.52 : 0.46);
  const lanternZ = D / 2 - 0.14;
  lantern.position.set(lanternX, lanternY, lanternZ);
  lantern.castShadow = false;
  addInkEdges(lantern, 35, INK_LINE_MAT);
  g.add(lantern);

  // Top & bottom lantern caps (adds crisp Japanese-editorial silhouette to the red grill lantern too)
  const capH = 0.032;
  const capOffset = lanternR * (isGrillLantern ? 1.32 : 1.22);
  for (const dir of [-1, 1]) {
    const cap = createInkCylinder(0.065, 0.065, capH, 8, '#2b2a29', {
      edges: false,
      castShadow: false,
    });
    cap.position.set(lanternX, lanternY + dir * capOffset, lanternZ);
    g.add(cap);
  }
  if (isGrillLantern) {
    // Classic red/gold lantern tassel
    const tassel = createInkCylinder(0.014, 0.022, 0.12, 6, '#d99e36', {
      edges: false,
      castShadow: false,
    });
    tassel.position.set(lanternX, lanternY - capOffset - 0.07, lanternZ);
    g.add(tassel);
  }

  // Overhead bare-bulb light bar suspended beneath the front canopy valance
  const barW = W - 0.42;
  const barY = H - 0.25;
  const barZ = D / 2 - 0.17;
  const lightBar = createInkBox(barW, 0.035, 0.035, '#363a40', {
    edges: false,
    castShadow: false,
    receiveShadow: false,
  });
  lightBar.position.set(0, barY + 0.035, barZ);
  g.add(lightBar);

  const workBulbMat = new THREE.MeshBasicMaterial({ color: 0xffe49c });
  const bulbGeo = new THREE.SphereGeometry(0.048, 7, 6);
  const bulbCount = 5;
  for (let b = 0; b < bulbCount; b++) {
    const bx = -barW / 2 + 0.14 + (b / (bulbCount - 1)) * (barW - 0.28);
    const bulb = new THREE.Mesh(bulbGeo, workBulbMat);
    bulb.position.set(bx, barY - 0.02, barZ);
    bulb.castShadow = false;
    g.add(bulb);
  }

  // === 7. CLOSED TARP COVER (Appears neatly when stall is closed) ===
  const closedTarp = createInkBox(cartW + 0.14, 0.96, 1.0, '#7d8a96');
  closedTarp.position.set(0, 0.66, cartZ);
  closedTarp.visible = false;
  g.add(closedTarp);

  // Subtle potted herb tucked strictly inside the pad beside cart (never clips stools or sidewalk!)
  if (variant !== 'stall-fry') {
    const plant = createPottedPlant(seed + 1);
    plant.scale.setScalar(0.8);
    plant.position.set(-W / 2 + 0.22, 0.12, 0.72);
    g.add(plant);
  }

  // Selection / hover highlight base ring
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

  // === 8. STATE MANAGEMENT (setState + setOpen/setNight/setHovered/setSelected) ===
  const state = {
    isOpen: true,
    nightFactor: 0,
    selected: false,
    hovered: false,
  };

  function applyState() {
    const isOpen = state.isOpen;
    const nf = Math.max(0, Math.min(1, Number.isFinite(state.nightFactor) ? state.nightFactor : 0));

    const warmGlow = isOpen ? 0.05 + nf * 0.82 : 0.0;
    floorMat.emissiveIntensity = warmGlow * 0.65;
    rearWallMat.emissiveIntensity = warmGlow * 0.6;

    lanternMat.emissiveIntensity = isOpen ? (isGrillLantern ? 0.22 + nf * 1.35 : 0.18 + nf * 1.15) : 0.0;
    lanternMat.color.setHex(isOpen ? theme.lanternOpenHex : theme.lanternClosedHex);
    workBulbMat.color.setHex(isOpen ? (nf > 0.2 ? 0xffe9a6 : 0xfbf2d6) : 0x73706a);

    signMat.emissiveIntensity = isOpen ? 0.06 + nf * 0.65 : 0.0;
    signMat.color.setHex(isOpen ? 0xffffff : 0xc5bfb3);

    closedTarp.visible = !isOpen;
    steamGroup.visible = isOpen;
    vendorHead.visible = isOpen;
    vendorBody.visible = isOpen;

    if (variantHook && typeof variantHook.onStateChange === 'function') {
      variantHook.onStateChange(isOpen, nf);
    }

    selectMat.opacity = state.selected ? 0.88 : state.hovered ? 0.42 : 0;
  }

  function setState({ isOpen = true, nightFactor = 0, selected = false, hovered = state.hovered } = {}) {
    state.isOpen = Boolean(isOpen);
    state.nightFactor = nightFactor;
    state.selected = Boolean(selected);
    state.hovered = Boolean(hovered);
    applyState();
  }

  function setOpen(flag) {
    state.isOpen = Boolean(flag);
    applyState();
  }

  function setNight(factor) {
    state.nightFactor = factor;
    applyState();
  }

  function setSelected(flag) {
    state.selected = Boolean(flag);
    applyState();
  }

  function setHovered(flag) {
    state.hovered = Boolean(flag);
    applyState();
  }

  const anchorLocal = new THREE.Vector3(0, H + 0.42, -0.15);

  return {
    group: g,
    width: W,
    depth: D,
    variant,
    anchorLocal,
    setState,
    setOpen,
    setNight,
    setHovered,
    setSelected,
  };
}
