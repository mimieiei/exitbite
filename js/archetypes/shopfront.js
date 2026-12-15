import * as THREE from 'three';
import {
  INK_LINE_MAT,
  SOFT_INK_LINE_MAT,
  safeColor,
  createToonMaterial,
  createInkBox,
  createInkCylinder,
  createInkSphere,
  addInkEdges,
  createSignTexture,
} from '../core/toon.js?v=2026.12.15-3';
import { createPottedPlant, hashString } from './parts.js?v=2026.12.15-3';

const WALL_PALETTE = ['#f4efe2', '#efe7d6', '#f6efe4', '#ebe2d0', '#f1e6d5'];

const VALID_STOREFRONT_STYLES = new Set([
  'taipei-classic',
  'jp-machiya',
  'bistro-cafe',
  'exotic-casual',
  'korean-bbq',
  'hk-roast',
  'chinese-banquet',
  'hotpot-large',
]);

/**
 * Resolve a store into one of 8 authentic Taipei storefront styles:
 * honors explicit store.storefrontStyle first, falling back gracefully to smart detection.
 */
function resolveStorefrontStyle(store) {
  if (!store) return 'taipei-classic';
  if (typeof store.storefrontStyle === 'string' && VALID_STOREFRONT_STYLES.has(store.storefrontStyle)) {
    return store.storefrontStyle;
  }
  const text = [
    store.name || '',
    store.cuisine || '',
    store.category || '',
    ...(Array.isArray(store.tags) ? store.tags : []),
  ].join(' ');

  if (/麻辣鍋|麻辣火鍋|酸菜白肉|涮涮鍋|和牛涮|火鍋|鍋物|肉多多|辛殿|馬辣|肉之間|吃到飽/.test(text)) {
    return 'hotpot-large';
  }
  if (/港式|燒臘|冰室|茶餐廳|菠蘿包|煲仔飯|燒鵝|叉燒|鴨莊/.test(text)) {
    return 'hk-roast';
  }
  if (/韓式|韓國|韓天閣|韓庭州|金家飯捲|飯館兒|豆腐鍋|石鍋拌飯|部隊鍋|銅盤烤肉|韓式炸雞/.test(text)) {
    return 'korean-bbq';
  }
  if (/拉麵|日式|居酒屋|豬排|丼飯|牛丼|壽司|烏龍麵|定食|和食|和牛|すき家|昭和|天婦羅|串燒|湯咖哩|黑咖哩|日式咖哩/.test(text)) {
    return 'jp-machiya';
  }
  if (/泰式|泰國|泰街頭|泰船屋|馬來西亞|大馬|池先生|星馬|南洋|印度|中東|阿拉伯|墨式|墨西哥/.test(text)) {
    return 'exotic-casual';
  }
  if (/義式|義大利麵|義麵|披薩|牛排|餐酒館|漢堡|早午餐|歐陸|法式|美式|咖啡|Cafe|Bistro|Burger|Bar|PASTA/i.test(text)) {
    return 'bistro-cafe';
  }
  if (/上海食府|酒家菜|江浙|川菜|客家菜|合菜|餐廳|熱炒|桶仔雞|小籠包|鼎泰豐|點心樓/.test(text)) {
    return 'chinese-banquet';
  }
  return 'taipei-classic';
}

/**
 * Build a cutaway open-top Japanese editorial shopfront (shopfront | cafe | bistro).
 * Closely matches 飯BAR & 合點壽司 from the nh-food.goquite.online reference screenshot:
 * - Warm cream cutaway shell with crisp black ink outlines
 * - High-DPI Traditional Chinese signboard + colored fabric awning with rib lines
 * - Open-top interior with wooden tables, counter, framed wall art, steaming pots / espresso bar, pendant lamps
 * - Dynamic open/closed rolling shutter & warm night interior illumination
 */
export function createShopfront(store, index = 0) {
  const g = new THREE.Group();
  const seed = hashString(store?.id || store?.slug || String(index));

  const rawScale = Number(store?.widthScale);
  const style = resolveStorefrontStyle(store);
  const defaultScale = style === 'hotpot-large' ? 1.35 : 1.0;
  const widthScale = Number.isFinite(rawScale) ? Math.max(0.88, Math.min(1.45, rawScale)) : defaultScale;

  const W = Number((3.45 * widthScale).toFixed(3));
  const D = 3.3; // Depth: back at -D/2 (-1.65), front at +D/2 (+1.65)
  const H = style === 'hotpot-large' ? 2.48 : 2.28; // Taller grand header for hotpot/AYCE dining halls
  const wallT = 0.16;

  const archetype = store?.archetype || 'shopfront';
  const cuisineTheme = style;
  const roofStyle = store?.roofStyle || 'cutaway';
  const wallColor =
    store?.wallTone ||
    (style === 'exotic-casual'
      ? (seed % 2 === 0 ? '#e9c6b0' : '#cfe0d3')
      : style === 'jp-machiya'
        ? '#efe7d8'
        : style === 'korean-bbq'
          ? '#f1ece2'
          : style === 'bistro-cafe'
            ? (seed % 2 === 0 ? '#eef0e8' : '#f5f0e4')
            : style === 'hotpot-large'
              ? '#eae2d3'
              : WALL_PALETTE[seed % WALL_PALETTE.length]);
  const awningHex =
    store?.awningColor ||
    (style === 'hk-roast'
      ? '#b83b32'
      : style === 'exotic-casual'
        ? '#267a73'
        : style === 'hotpot-large'
          ? '#5c2c28'
          : store?.accentColor || '#c99330');
  const accentHex = store?.accentColor || awningHex;
  const signLabel = store?.signShort || store?.name || '美食店';

  // Tag group for raycasting & QA inspection
  g.userData = {
    kind: 'store',
    storeId: store?.id || `store-${index}`,
    store,
    cuisineTheme,
  };

  // === 1. INTERIOR FLOOR ===
  const floorColor =
    archetype === 'cafe' ? '#dec49c' : archetype === 'bistro' ? '#c8a882' : '#e4d8c2';
  const floorMat = createToonMaterial(floorColor, {
    emissive: new THREE.Color('#ffca7a'),
    emissiveIntensity: 0,
  });
  const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(W - 0.06, 0.14, D - 0.06), floorMat);
  floorMesh.position.y = 0.07;
  floorMesh.receiveShadow = true;
  addInkEdges(floorMesh, 25, INK_LINE_MAT);
  g.add(floorMesh);

  // Subtle floor tile grid lines inside
  const tileLines = [];
  for (let tx = -W / 2 + 0.6; tx < W / 2 - 0.3; tx += 0.65) {
    tileLines.push(tx, 0.145, -D / 2 + 0.2, tx, 0.145, D / 2 - 0.2);
  }
  if (tileLines.length > 0) {
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(tileLines, 3));
    const lines = new THREE.LineSegments(lineGeo, SOFT_INK_LINE_MAT);
    lines.raycast = () => {};
    g.add(lines);
  }

  // === 2. CUTAWAY SHELL WALLS ===
  const interiorWallMat = createToonMaterial(wallColor, {
    emissive: new THREE.Color('#ffcf86'),
    emissiveIntensity: 0,
  });

  // Back wall (-Z, interior faces +Z toward camera!)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(W, H, wallT), interiorWallMat);
  backWall.position.set(0, H / 2, -D / 2 + wallT / 2);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  addInkEdges(backWall, 20, INK_LINE_MAT);
  g.add(backWall);

  // Left wall (-X, interior faces +X toward camera!)
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, H, D), interiorWallMat);
  leftWall.position.set(-W / 2 + wallT / 2, H / 2, 0);
  leftWall.castShadow = true;
  leftWall.receiveShadow = true;
  addInkEdges(leftWall, 20, INK_LINE_MAT);
  g.add(leftWall);

  // Right wall (+X, exterior visible from camera)
  const rightWall = createInkBox(wallT, H, D, wallColor);
  rightWall.position.set(W / 2 - wallT / 2, H / 2, 0);
  g.add(rightWall);

  // Front facade header beam & pillars (+Z facing road)
  const headerH = 0.72;
  const frontHeader = createInkBox(W, headerH, wallT + 0.04, wallColor);
  frontHeader.position.set(0, H - headerH / 2, D / 2 - wallT / 2);
  g.add(frontHeader);

  // Side front pilasters
  const pilasterW = 0.28;
  const pilasterH = H - headerH;
  for (const sx of [-1, 1]) {
    const pil = createInkBox(pilasterW, pilasterH, wallT + 0.02, wallColor);
    pil.position.set(sx * (W / 2 - pilasterW / 2), pilasterH / 2, D / 2 - wallT / 2);
    g.add(pil);
  }

  // Crisp top architectural coping lip around cutaway perimeter (signature nh-food detail!)
  const copingColor = '#ebe3d3';
  const backCoping = createInkBox(W + 0.08, 0.09, wallT + 0.1, copingColor);
  backCoping.position.set(0, H + 0.045, -D / 2 + wallT / 2);
  g.add(backCoping);

  const leftCoping = createInkBox(wallT + 0.1, 0.09, D + 0.08, copingColor);
  leftCoping.position.set(-W / 2 + wallT / 2, H + 0.045, 0);
  g.add(leftCoping);

  const rightCoping = createInkBox(wallT + 0.1, 0.09, D + 0.08, copingColor);
  rightCoping.position.set(W / 2 - wallT / 2, H + 0.045, 0);
  g.add(rightCoping);

  // Front roofline / fascia tailored cleanly to each of the 8 storefront styles!
  if (cuisineTheme === 'chinese-banquet') {
    // Dark redwood pitched cornice / eave fascia (#6e2c22)
    const redwoodCornice = createInkBox(W + 0.16, 0.18, 0.36, '#6e2c22');
    redwoodCornice.position.set(0, H + 0.1, D / 2 - 0.02);
    redwoodCornice.rotation.x = 0.22;
    g.add(redwoodCornice);
  } else if (cuisineTheme === 'korean-bbq') {
    // Hanok dark blue-gray curved tile roof trim (#3c4756) with upturned corner eave tips
    const hanokRoof = createInkBox(W + 0.18, 0.16, 0.48, '#3c4756');
    hanokRoof.position.set(0, H + 0.12, D / 2 + 0.04);
    hanokRoof.rotation.x = 0.25;
    g.add(hanokRoof);
    for (const sx of [-1, 1]) {
      const tip = createInkBox(0.32, 0.1, 0.46, '#3c4756', { castShadow: false });
      tip.position.set(sx * (W / 2 + 0.16), H + 0.17, D / 2 + 0.04);
      tip.rotation.z = sx * 0.28;
      g.add(tip);
    }
  } else if (cuisineTheme === 'bistro-cafe') {
    // Clean European low stepped parapet cornice trim
    const parapet = createInkBox(W + 0.12, 0.2, 0.24, '#e7e2d5');
    parapet.position.set(0, H + 0.12, D / 2 - 0.04);
    g.add(parapet);
    const crown = createInkBox(W + 0.18, 0.07, 0.3, '#cfc8b8', { castShadow: false });
    crown.position.set(0, H + 0.24, D / 2 - 0.04);
    g.add(crown);
  } else if (cuisineTheme === 'hotpot-large') {
    // Grand double-tier architectural cornice + warm brass accent bar for Hotpot / AYCE halls
    const grandCornice = createInkBox(W + 0.18, 0.2, 0.34, '#3a2e2a');
    grandCornice.position.set(0, H + 0.1, D / 2 - 0.02);
    g.add(grandCornice);
    const brassStrip = createInkBox(W + 0.2, 0.06, 0.36, '#d4a84b', { edges: false, castShadow: false });
    brassStrip.position.set(0, H + 0.22, D / 2 - 0.02);
    g.add(brassStrip);
  } else {
    const fasciaColor =
      cuisineTheme === 'exotic-casual'
        ? '#8c5d38'
        : cuisineTheme === 'hk-roast'
          ? '#1f6e50'
          : '#3b3c3f';
    const fasciaBar = createInkBox(W + 0.12, 0.14, 0.26, fasciaColor);
    fasciaBar.position.set(0, H + 0.06, D / 2 - 0.04);
    g.add(fasciaBar);
  }

  // Optional partial roof accent if gable style (leaves cutaway interior 80% open!)
  if (roofStyle === 'gable' && cuisineTheme !== 'korean-bbq' && cuisineTheme !== 'chinese-banquet' && cuisineTheme !== 'hotpot-large') {
    const gableRidge = createInkBox(W + 0.14, 0.12, 0.56, accentHex);
    gableRidge.position.set(0, H + 0.18, D / 2 - 0.26);
    gableRidge.rotation.x = 0.26;
    g.add(gableRidge);
  }

  // === 3. SIGNBOARD (Respects explicit store.signBg / store.signText with cohesive style defaults) ===
  const signW = Math.max(1.8, W - 0.32);
  const signH = cuisineTheme === 'hotpot-large' ? 0.56 : 0.46;
  let signBg = archetype === 'bistro' ? '#2c2f36' : '#faf6ec';
  let signFg = archetype === 'bistro' ? '#f7f1e3' : '#1a1a1a';
  let signBorder = '#1a1a1a';
  let signAccent = archetype === 'cafe' ? accentHex : '';
  if (cuisineTheme === 'chinese-banquet') {
    signBg = '#7a2620';
    signFg = '#ffe6a3';
    signBorder = '#d9a944';
    signAccent = '#d9a944';
  } else if (cuisineTheme === 'hk-roast') {
    signBg = '#1f6e50';
    signFg = '#ffe8a3';
    signBorder = '#e8be5a';
    signAccent = '#e8be5a';
  } else if (cuisineTheme === 'exotic-casual') {
    signBg = '#2c5e58';
    signFg = '#fff5dc';
    signBorder = '#1a1a1a';
    signAccent = awningHex;
  } else if (cuisineTheme === 'korean-bbq') {
    signBg = seed % 2 === 0 ? '#8e333a' : '#2d425c';
    signFg = '#faf6ec';
    signBorder = '#1a1a1a';
    signAccent = seed % 2 === 0 ? '#2e5a88' : '#b53838';
  } else if (cuisineTheme === 'jp-machiya') {
    signBg = '#c99c66';
    signFg = '#231a12';
    signBorder = '#5c3d22';
    signAccent = '#8f342b';
  } else if (cuisineTheme === 'hotpot-large') {
    signBg = '#4a2320';
    signFg = '#fff2d1';
    signBorder = '#d4a84b';
    signAccent = '#d4a84b';
  }
  if (store?.signBg) signBg = store.signBg;
  if (store?.signText) signFg = store.signText;
  const signTexH = 160;
  const signTexW = Math.round(signTexH * (signW / signH));

  const signTex = createSignTexture({
    text: signLabel,
    bgColor: signBg,
    textColor: signFg,
    borderColor: signBorder,
    accentColor: signAccent,
    width: signTexW,
    height: signTexH,
  });

  const signMat = new THREE.MeshToonMaterial({
    color: 0xffffff,
    map: signTex || null,
    gradientMap: floorMat.gradientMap,
    emissive: new THREE.Color('#ffedc2'),
    emissiveMap: signTex || null,
    emissiveIntensity: 0.06,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  const signFrameMat = createToonMaterial(signBg);
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(signW, signH, 0.08),
    [signFrameMat, signFrameMat, signFrameMat, signFrameMat, signMat, signFrameMat]
  );
  signBoard.position.set(0, H - (cuisineTheme === 'hotpot-large' ? 0.36 : 0.32), D / 2 + 0.06);
  addInkEdges(signBoard, 22, INK_LINE_MAT);
  g.add(signBoard);

  // === 4. SLOPED AWNING / JAPANESE MACHIYA TILED EAVE ===
  const awningW = W - 0.12;
  const awningD = 0.92;
  const awningGroup = new THREE.Group();
  awningGroup.position.set(0, H - (cuisineTheme === 'hotpot-large' ? 0.72 : 0.62), D / 2 + 0.42);

  if (cuisineTheme === 'jp-machiya') {
    // Deep charcoal pitched Japanese tiled machiya eave (no fabric awning)
    const tileEave = createInkBox(awningW + 0.16, 0.12, awningD + 0.08, '#3b4046');
    tileEave.rotation.x = 0.3;
    awningGroup.add(tileEave);

    const tileLip = createInkBox(awningW + 0.18, 0.08, 0.08, '#2b2f34', { castShadow: false });
    tileLip.position.set(0, -0.17, (awningD + 0.08) / 2 - 0.04);
    awningGroup.add(tileLip);

    // Crisp parallel machiya roof tile ribs
    const tileRibVerts = [];
    const tileCount = Math.max(7, Math.round(awningW / 0.28));
    for (let i = 1; i < tileCount; i++) {
      const rx = -(awningW + 0.12) / 2 + (i / tileCount) * (awningW + 0.12);
      tileRibVerts.push(rx, 0.075, -awningD / 2, rx, 0.075, awningD / 2);
    }
    const tileGeo = new THREE.BufferGeometry();
    tileGeo.setAttribute('position', new THREE.Float32BufferAttribute(tileRibVerts, 3));
    const tileRibs = new THREE.LineSegments(tileGeo, INK_LINE_MAT);
    tileRibs.rotation.x = 0.3;
    tileRibs.raycast = () => {};
    awningGroup.add(tileRibs);
  } else {
    const awningSlab = createInkBox(awningW, 0.1, awningD, awningHex);
    awningSlab.rotation.x = 0.34;
    awningGroup.add(awningSlab);

    // Front valance flap
    const valance = createInkBox(awningW, 0.14, 0.05, awningHex);
    valance.position.set(0, -0.22, awningD / 2 - 0.04);
    awningGroup.add(valance);

    // Subtle dark ink fabric rib seams on top of awning
    const ribPositions = [];
    const ribCount = Math.max(4, Math.round(awningW / 0.45));
    for (let i = 1; i < ribCount; i++) {
      const rx = -awningW / 2 + (i / ribCount) * awningW;
      ribPositions.push(rx, 0.06, -awningD / 2 + 0.03, rx, 0.06, awningD / 2 - 0.03);
    }
    if (ribPositions.length > 0) {
      const ribGeo = new THREE.BufferGeometry();
      ribGeo.setAttribute('position', new THREE.Float32BufferAttribute(ribPositions, 3));
      const ribs = new THREE.LineSegments(ribGeo, SOFT_INK_LINE_MAT);
      ribs.rotation.x = 0.34;
      ribs.raycast = () => {};
      awningGroup.add(ribs);
    }

    // Striped awnings ONLY for hk-roast (red-white) and bistro-cafe (awningColor + cream)
    if (cuisineTheme === 'hk-roast' || cuisineTheme === 'bistro-cafe') {
      const stripeTotal = 7;
      const stripeW = awningW / stripeTotal;
      for (let s = 1; s < stripeTotal; s += 2) {
        const stripe = createInkBox(stripeW * 0.94, 0.025, awningD - 0.06, '#f6efe0', {
          edges: false,
          castShadow: false,
          receiveShadow: false,
        });
        stripe.position.set(-awningW / 2 + (s + 0.5) * stripeW, 0.056, 0);
        stripe.rotation.x = 0.34;
        awningGroup.add(stripe);
      }
    }
  }
  g.add(awningGroup);

  // === 5. STOREFRONT GLASS + DOORWAY + ROLLING SHUTTER (CLOSED STATE) ===
  const openingW = W - pilasterW * 2 - 0.06;
  const openingH = pilasterH - 0.08;

  const glassMat = new THREE.MeshToonMaterial({
    color: 0xd9e8ee,
    gradientMap: floorMat.gradientMap,
    transparent: true,
    opacity: 0.42,
    emissive: new THREE.Color('#ffd891'),
    emissiveIntensity: 0.08,
  });
  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(openingW, openingH, 0.05), glassMat);
  frontGlass.position.set(0, openingH / 2 + 0.06, D / 2 - wallT / 2);
  addInkEdges(frontGlass, 25, INK_LINE_MAT);
  g.add(frontGlass);

  // Doorway frame on right side of front facade
  const doorFrame = createInkBox(0.76, openingH - 0.04, 0.09, '#7a583b');
  doorFrame.position.set(openingW / 2 - 0.44, openingH / 2 + 0.04, D / 2 - wallT / 2 + 0.02);
  g.add(doorFrame);

  const doorGlass = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, openingH - 0.34, 0.11),
    glassMat
  );
  doorGlass.position.set(openingW / 2 - 0.44, openingH / 2 + 0.12, D / 2 - wallT / 2 + 0.02);
  g.add(doorGlass);

  // Corrugated security shutter (lowers cleanly when store is CLOSED!)
  const shutterGroup = new THREE.Group();
  shutterGroup.position.set(0, openingH + 0.04, D / 2 - 0.02);

  const shutterPanel = createInkBox(openingW + 0.04, openingH, 0.07, '#9c988e');
  shutterPanel.position.y = -openingH / 2;
  shutterGroup.add(shutterPanel);

  // Horizontal slat lines on shutter
  const slatVerts = [];
  for (let sy = -openingH + 0.18; sy < -0.1; sy += 0.2) {
    slatVerts.push(-openingW / 2 + 0.04, sy, 0.04, openingW / 2 - 0.04, sy, 0.04);
  }
  const slatGeo = new THREE.BufferGeometry();
  slatGeo.setAttribute('position', new THREE.Float32BufferAttribute(slatVerts, 3));
  const slatLines = new THREE.LineSegments(slatGeo, SOFT_INK_LINE_MAT);
  slatLines.raycast = () => {};
  shutterGroup.add(slatLines);

  shutterGroup.scale.y = 0.06; // tucked up when open
  shutterGroup.visible = false;
  g.add(shutterGroup);

  // === 6. CUTAWAY INTERIOR DETAILS (Visible looking down into the room!) ===
  // Back wall framed art / menu board (exactly like the yellow artwork in 飯BAR!)
  const artW = Math.min(1.05, W * 0.32);
  const artFrame = createInkBox(artW, 0.52, 0.06, '#3a342e');
  artFrame.position.set(-W * 0.12, 1.38, -D / 2 + wallT + 0.03);
  g.add(artFrame);

  const artCanvas = createInkBox(artW - 0.1, 0.42, 0.07, accentHex, { edges: false });
  artCanvas.position.set(-W * 0.12, 1.38, -D / 2 + wallT + 0.04);
  g.add(artCanvas);

  // Second small wall menu plaque on back wall
  const menuBoard = createInkBox(0.56, 0.44, 0.05, '#2f353b');
  menuBoard.position.set(W * 0.22, 1.36, -D / 2 + wallT + 0.03);
  g.add(menuBoard);

  // Service counter along back-left interior
  const counterW = Math.max(1.3, W * 0.48);
  const counterColor = archetype === 'cafe' ? '#c99c6d' : archetype === 'bistro' ? '#6e4e37' : '#b88a5a';
  const counter = createInkBox(counterW, 0.62, 0.56, counterColor);
  counter.position.set(-W / 2 + wallT + counterW / 2 + 0.12, 0.44, -D / 2 + wallT + 0.56);
  g.add(counter);

  const counterTop = createInkBox(counterW + 0.06, 0.06, 0.62, '#f5efe2');
  counterTop.position.set(-W / 2 + wallT + counterW / 2 + 0.12, 0.78, -D / 2 + wallT + 0.56);
  g.add(counterTop);

  // Archetype-specific counter appliance
  if (archetype === 'cafe') {
    // Shiny retro espresso machine + pastry dome
    const espresso = createInkBox(0.36, 0.28, 0.26, '#c45b47');
    espresso.position.set(-W / 2 + wallT + 0.42, 0.94, -D / 2 + wallT + 0.52);
    g.add(espresso);

    const pastryCase = createInkBox(0.46, 0.24, 0.28, '#e3eef2', {
      matOpts: { transparent: true, opacity: 0.75 },
    });
    pastryCase.position.set(-W / 2 + wallT + 0.96, 0.92, -D / 2 + wallT + 0.56);
    g.add(pastryCase);
  } else if (archetype === 'bistro') {
    // Bar shelf + tiny glowing wine bottles
    const bottleColors = ['#3b6b4c', '#8c3b3b', '#d49a2a'];
    for (let b = 0; b < 3; b++) {
      const bottle = createInkCylinder(0.035, 0.04, 0.22, 6, bottleColors[b], { edges: false });
      bottle.position.set(-W / 2 + wallT + 0.35 + b * 0.18, 0.92, -D / 2 + wallT + 0.48);
      g.add(bottle);
    }
  } else {
    // Taiwanese noodle steamer / bamboo dumpling baskets!
    const steamerBase = createInkCylinder(0.18, 0.19, 0.16, 10, '#cfd4d8');
    steamerBase.position.set(-W / 2 + wallT + 0.42, 0.89, -D / 2 + wallT + 0.54);
    g.add(steamerBase);

    const bambooBasket = createInkCylinder(0.16, 0.16, 0.12, 10, '#d9b578', { castShadow: false });
    bambooBasket.position.set(-W / 2 + wallT + 0.42, 1.03, -D / 2 + wallT + 0.54);
    g.add(bambooBasket);

    if (cuisineTheme === 'chinese-banquet') {
      const bambooBasketTop = createInkCylinder(0.155, 0.16, 0.11, 10, '#cfb070', { castShadow: false });
      bambooBasketTop.position.set(-W / 2 + wallT + 0.42, 1.15, -D / 2 + wallT + 0.54);
      g.add(bambooBasketTop);
    }

    const pot2 = createInkCylinder(0.14, 0.15, 0.16, 10, '#c0c7cc', { castShadow: false });
    pot2.position.set(-W / 2 + wallT + 0.86, 0.89, -D / 2 + wallT + 0.54);
    g.add(pot2);
  }

  // Interior dining tables + tiny stools (1 or 2 tables depending on shop width)
  const tableCount = W > 3.6 ? 2 : 1;
  for (let t = 0; t < tableCount; t++) {
    const tx = tableCount === 2 ? -0.58 + t * 1.38 : 0.36;
    const tz = 0.36;
    const table = createInkBox(0.72, 0.06, 0.56, '#c79663');
    table.position.set(tx, 0.52, tz);
    g.add(table);

    const leg = createInkBox(0.12, 0.4, 0.12, '#5a4331');
    leg.position.set(tx, 0.32, tz);
    g.add(leg);

    // Mini stools flanking table
    for (const sz of [-0.42, 0.42]) {
      const stool = createInkCylinder(0.12, 0.12, 0.32, 8, '#8a6142');
      stool.position.set(tx, 0.28, tz + sz);
      g.add(stool);
    }

    // Little ceramic bowl/cup on the table!
    const dish = createInkCylinder(0.09, 0.07, 0.07, 8, '#faf6ec', { edges: false });
    dish.position.set(tx - 0.12, 0.58, tz);
    g.add(dish);
  }

  // Cozy chef/patron silhouette inside (just like 合點壽司 in reference screenshot!)
  if (seed % 2 === 0) {
    const patronHead = createInkSphere(0.11, 8, 8, '#f5dec2', { silhouette: true, silhouetteScale: 1.15 });
    patronHead.position.set(-W / 2 + wallT + 0.65, 1.05, -D / 2 + wallT + 0.22);
    g.add(patronHead);

    const patronBody = createInkCylinder(0.11, 0.13, 0.34, 8, '#faf6ec', {
      silhouette: true,
      silhouetteScale: 1.14,
    });
    patronBody.position.set(-W / 2 + wallT + 0.65, 0.8, -D / 2 + wallT + 0.22);
    g.add(patronBody);
  }

  // Warm interior glowing pendant lamps hanging along back wall
  const lampBulbMats = [];
  const pendantPositions = cuisineTheme === 'hotpot-large' ? [-W * 0.28, 0, W * 0.28] : [-W * 0.22, W * 0.18];
  for (const px of pendantPositions) {
    const shade = createInkCylinder(0.05, 0.14, 0.12, 8, '#3b3c3f', { castShadow: false });
    shade.position.set(px, H - 0.4, -0.35);
    g.add(shade);

    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe49e });
    lampBulbMats.push(bulbMat);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), bulbMat);
    bulb.position.set(px, H - 0.48, -0.35);
    g.add(bulb);
  }

  // === 7. DATA-DRIVEN 8-STYLE STOREFRONT ACCENTS (Compact, editorial, castShadow = false) ===
  const warmGlowProps = [];
  const fairyBulbMats = [];

  if (cuisineTheme === 'chinese-banquet') {
    // 1) 2x larger unmistakable flanking red round lanterns (radius 0.23, warm night glow!)
    const lanternGeo = new THREE.SphereGeometry(0.23, 12, 8);
    const lanternMat = createToonMaterial('#cc3828', {
      emissive: new THREE.Color('#ff7a3d'),
      emissiveIntensity: 0.16,
    });
    warmGlowProps.push({
      mat: lanternMat,
      openHex: 0xcc3828,
      closedHex: 0x8f4e45,
      baseEmissive: 0.14,
      nightEmissive: 1.15,
    });
    const capGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.05, 8);
    const capMat = createToonMaterial('#d9a944');

    for (const sx of [-1, 1]) {
      const lx = sx * (W / 2 - 0.32);
      const ly = H - 0.96;
      const lz = D / 2 + 0.64;

      const body = new THREE.Mesh(lanternGeo, lanternMat);
      body.scale.set(0.95, 1.14, 0.95);
      body.position.set(lx, ly, lz);
      body.castShadow = false;
      addInkEdges(body, 38, INK_LINE_MAT);
      g.add(body);

      const topCap = new THREE.Mesh(capGeo, capMat);
      topCap.position.set(lx, ly + 0.24, lz);
      topCap.castShadow = false;
      g.add(topCap);

      const botCap = new THREE.Mesh(capGeo, capMat);
      botCap.position.set(lx, ly - 0.24, lz);
      botCap.castShadow = false;
      g.add(botCap);
    }

    // 1B) Warm brick/terracotta lower wall accent on front pilasters
    for (const sx of [-1, 1]) {
      const brickBase = createInkBox(pilasterW + 0.04, 0.72, wallT + 0.05, '#b55d42', {
        castShadow: false,
        receiveShadow: false,
      });
      brickBase.position.set(sx * (W / 2 - pilasterW / 2), 0.36, D / 2 - wallT / 2);
      g.add(brickBase);
    }

    // 2) Dark redwood doorframe trim (#6b3228) & wooden lattice window
    const winW = Math.max(0.85, openingW - 0.95);
    const winCenterX = -openingW / 2 + winW / 2 + 0.06;
    const winZ = D / 2 - wallT / 2 + 0.036;
    const redwood = '#6b3228';
    for (const fy of [0.58, 1.08]) {
      const hBar = createInkBox(winW, 0.04, 0.03, redwood, {
        edges: false,
        castShadow: false,
        receiveShadow: false,
      });
      hBar.position.set(winCenterX, fy, winZ);
      g.add(hBar);
    }
    for (const fx of [-winW * 0.25, winW * 0.25]) {
      const vBar = createInkBox(0.04, openingH - 0.14, 0.03, redwood, {
        edges: false,
        castShadow: false,
        receiveShadow: false,
      });
      vBar.position.set(winCenterX + fx, openingH / 2 + 0.06, winZ);
      g.add(vBar);
    }
    // Redwood doorway jambs & lintel
    const chDoorX = openingW / 2 - 0.44;
    const chLintel = createInkBox(0.88, 0.07, 0.06, redwood, { castShadow: false, receiveShadow: false });
    chLintel.position.set(chDoorX, openingH + 0.01, winZ);
    g.add(chLintel);
    for (const dx of [-0.41, 0.41]) {
      const jamb = createInkBox(0.06, openingH, 0.06, redwood, { castShadow: false, receiveShadow: false });
      jamb.position.set(chDoorX + dx, openingH / 2, winZ);
      g.add(jamb);
    }

    // 3) Bamboo steamer stack (蒸籠) at entrance counter
    const steamX = winCenterX + winW * 0.34;
    const steamZ = D / 2 + 0.22;
    for (let st = 0; st < 3; st++) {
      const tier = createInkCylinder(0.13, 0.13, 0.09, 10, '#d6b376', { castShadow: false, receiveShadow: false });
      tier.position.set(steamX, 0.56 + st * 0.095, steamZ);
      g.add(tier);
    }
    const steamPedestal = createInkBox(0.32, 0.5, 0.28, '#966b46', { castShadow: false, receiveShadow: false });
    steamPedestal.position.set(steamX, 0.25, steamZ);
    g.add(steamPedestal);
  } else if (cuisineTheme === 'korean-bbq') {
    // 1) Large unmistakable shiny silver cylindrical BBQ exhaust duct/hood dropping into CENTER of cutaway!
    const bbqX = 0.16;
    const bbqZ = 0.18;
    const ductCrossBeam = createInkBox(W - 0.32, 0.07, 0.07, '#9aa3ab', { castShadow: false, receiveShadow: false });
    ductCrossBeam.position.set(0, H - 0.04, bbqZ);
    g.add(ductCrossBeam);
    const ductPipe = createInkCylinder(0.11, 0.11, 1.08, 10, '#d6dde3', { castShadow: false, receiveShadow: false });
    ductPipe.position.set(bbqX, 1.72, bbqZ);
    g.add(ductPipe);
    const ductHood = createInkCylinder(0.12, 0.3, 0.28, 12, '#bcc5cc', { castShadow: false, receiveShadow: false });
    ductHood.position.set(bbqX, 1.12, bbqZ);
    g.add(ductHood);
    const bbqTable = createInkCylinder(0.48, 0.48, 0.06, 14, '#d6dde3', { castShadow: false, receiveShadow: false });
    bbqTable.position.set(bbqX, 0.56, bbqZ);
    g.add(bbqTable);
    const bbqGrill = createInkCylinder(0.22, 0.22, 0.035, 12, '#2a2d31', { edges: false, castShadow: false, receiveShadow: false });
    bbqGrill.position.set(bbqX, 0.6, bbqZ);
    g.add(bbqGrill);
    for (const [sx, sz] of [[-0.54, 0.08], [0.54, 0.08], [0, 0.56]]) {
      const kStool = createInkCylinder(0.12, 0.13, 0.34, 8, '#c5cdd4', { castShadow: false, receiveShadow: false });
      kStool.position.set(bbqX + sx, 0.28, bbqZ + sz);
      g.add(kStool);
    }

    // 2) Red-blue geometric Taegeuk-inspired signet emblem on left front pilaster + dark slate plinth
    for (const sx of [-1, 1]) {
      const stoneBase = createInkBox(pilasterW + 0.04, 0.54, wallT + 0.05, '#4d5560', { castShadow: false, receiveShadow: false });
      stoneBase.position.set(sx * (W / 2 - pilasterW / 2), 0.27, D / 2 - wallT / 2);
      g.add(stoneBase);
    }
    const plaqueX = -W / 2 + 0.15;
    const plaqueY = 1.18;
    const plaqueZ = D / 2 + 0.04;
    const redHalf = createInkBox(0.22, 0.13, 0.04, '#b53838', { edges: false, castShadow: false, receiveShadow: false });
    redHalf.position.set(plaqueX, plaqueY + 0.065, plaqueZ);
    g.add(redHalf);
    const blueHalf = createInkBox(0.22, 0.13, 0.04, '#2e5a88', { edges: false, castShadow: false, receiveShadow: false });
    blueHalf.position.set(plaqueX, plaqueY - 0.065, plaqueZ);
    g.add(blueHalf);

    // 3) Sidewalk A-frame stand
    const standX = W / 2 - 0.36;
    const standZ = D / 2 + 0.46;
    const standF = createInkBox(0.34, 0.52, 0.04, '#2d425c', { castShadow: false, receiveShadow: false });
    standF.position.set(standX, 0.26, standZ + 0.06);
    standF.rotation.x = -0.18;
    g.add(standF);
    const standB = createInkBox(0.34, 0.52, 0.04, '#8e333a', { castShadow: false, receiveShadow: false });
    standB.position.set(standX, 0.26, standZ - 0.06);
    standB.rotation.x = 0.18;
    g.add(standB);
  } else if (cuisineTheme === 'exotic-casual') {
    // Tasteful, varied international casual restaurant — NO cookie-cutter triangle flags!
    // 1) Warm timber doorframe trim
    const winZ = D / 2 - wallT / 2 + 0.036;
    const timber = '#8c5d38';
    const exDoorX = openingW / 2 - 0.44;
    const exLintel = createInkBox(0.86, 0.07, 0.06, timber, { castShadow: false, receiveShadow: false });
    exLintel.position.set(exDoorX, openingH + 0.01, winZ);
    g.add(exLintel);
    for (const dx of [-0.4, 0.4]) {
      const jamb = createInkBox(0.06, openingH, 0.06, timber, { castShadow: false, receiveShadow: false });
      jamb.position.set(exDoorX + dx, openingH / 2, winZ);
      g.add(jamb);
    }

    // 2) Single warm woven rattan pendant lantern glowing gently under eave
    const rattanMat = createToonMaterial('#e0ae63', {
      emissive: new THREE.Color('#ffbe5c'),
      emissiveIntensity: 0.14,
    });
    warmGlowProps.push({
      mat: rattanMat,
      openHex: 0xe0ae63,
      closedHex: 0x9c825a,
      baseEmissive: 0.14,
      nightEmissive: 1.05,
    });
    const rLantern = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), rattanMat);
    rLantern.position.set(W / 2 - 0.36, H - 1.02, D / 2 + 0.56);
    rLantern.castShadow = false;
    addInkEdges(rLantern, 35, INK_LINE_MAT);
    g.add(rLantern);

    // 3) One lush tropical/herb potted plant beside entrance
    const px = W / 2 - 0.32;
    const pz = D / 2 + 0.42;
    const pot = createInkCylinder(0.19, 0.14, 0.32, 8, '#c26946', { castShadow: false, receiveShadow: false });
    pot.position.set(px, 0.16, pz);
    g.add(pot);
    for (let lf = 0; lf < 5; lf++) {
      const ang = (lf / 5) * Math.PI * 2 + 0.3;
      const leaf = createInkBox(0.22, 0.04, 0.4, lf % 2 === 0 ? '#448c50' : '#5aa65e', {
        castShadow: false,
        receiveShadow: false,
      });
      leaf.position.set(px + Math.cos(ang) * 0.14, 0.44 + (lf % 2) * 0.07, pz + Math.sin(ang) * 0.14);
      leaf.rotation.y = -ang;
      leaf.rotation.x = 0.4;
      g.add(leaf);
    }
  } else if (cuisineTheme === 'hk-roast') {
    // 1) Large rooftop-mounted elevated HK neon signboard frame ABOVE roof coping (never blocked by neighbors!)
    const neonY = H + 0.62;
    const neonZ = D / 2 - 0.02;
    for (const sx of [-0.72, 0.72]) {
      const stanchion = createInkBox(0.06, 0.56, 0.06, '#2b2f34', { castShadow: false, receiveShadow: false });
      stanchion.position.set(sx, H + 0.28, neonZ);
      g.add(stanchion);
    }
    const neonOuter = createInkBox(1.88, 0.68, 0.14, '#1f6e50', { castShadow: false, receiveShadow: false });
    neonOuter.position.set(0, neonY, neonZ);
    g.add(neonOuter);
    const neonGoldTrim = createInkBox(1.74, 0.54, 0.16, '#e8be5a', { edges: false, castShadow: false, receiveShadow: false });
    neonGoldTrim.position.set(0, neonY, neonZ);
    g.add(neonGoldTrim);

    const hkFaceMat = createToonMaterial('#f9f1df', {
      emissive: new THREE.Color('#ffdfa0'),
      emissiveIntensity: 0.14,
    });
    warmGlowProps.push({
      mat: hkFaceMat,
      openHex: 0xf9f1df,
      closedHex: 0xb5afa3,
      baseEmissive: 0.12,
      nightEmissive: 1.05,
    });
    const neonFace = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.44, 0.18), hkFaceMat);
    neonFace.position.set(0, neonY, neonZ);
    neonFace.castShadow = false;
    addInkEdges(neonFace, 25, INK_LINE_MAT);
    g.add(neonFace);

    // 1B) Mint-green / cream checkered lower tile wainscot on front pilasters
    for (const sx of [-1, 1]) {
      for (let row = 0; row < 3; row++) {
        const tile = createInkBox(pilasterW + 0.04, 0.24, wallT + 0.05, (row + (sx > 0 ? 1 : 0)) % 2 === 0 ? '#5ea88d' : '#f5f0e3', {
          edges: false,
          castShadow: false,
          receiveShadow: false,
        });
        tile.position.set(sx * (W / 2 - pilasterW / 2), 0.14 + row * 0.24, D / 2 - wallT / 2);
        g.add(tile);
      }
    }

    // 2) Hanging roast meats (燒臘) silhouette behind front glass display
    const winW = Math.max(0.85, openingW - 0.95);
    const winCenterX = -openingW / 2 + winW / 2 + 0.06;
    const railZ = D / 2 - wallT - 0.16;
    const meatRail = createInkCylinder(0.015, 0.015, winW * 0.72, 6, '#c2c7cc', { edges: false, castShadow: false });
    meatRail.rotation.z = Math.PI / 2;
    meatRail.position.set(winCenterX, 1.32, railZ);
    g.add(meatRail);
    for (let m = -1; m <= 1; m++) {
      const roast = createInkCylinder(0.055, 0.075, 0.28, 7, m === 0 ? '#a84424' : '#b85a2e', {
        edges: false,
        castShadow: false,
        receiveShadow: false,
      });
      roast.position.set(winCenterX + m * 0.22, 1.14, railZ);
      g.add(roast);
    }

    // 3) Classic black-and-white checkered floor accent strip at entrance
    const tileCount = 6;
    const tileW = (W - 0.4) / tileCount;
    for (let t = 0; t < tileCount; t++) {
      const tile = createInkBox(tileW, 0.02, 0.24, t % 2 === 0 ? '#2b2d30' : '#f5f2ea', {
        edges: false,
        castShadow: false,
        receiveShadow: false,
      });
      tile.position.set(-(W - 0.4) / 2 + (t + 0.5) * tileW, 0.15, D / 2 - 0.34);
      g.add(tile);
    }
  } else if (cuisineTheme === 'jp-machiya') {
    // 1) Dark charred-cedar lower wainscot + warm cedar timber-lattice doorframe
    for (const sx of [-1, 1]) {
      const wainscot = createInkBox(pilasterW + 0.04, 0.68, wallT + 0.05, '#4a3b31', { castShadow: false, receiveShadow: false });
      wainscot.position.set(sx * (W / 2 - pilasterW / 2), 0.34, D / 2 - wallT / 2);
      g.add(wainscot);
    }

    const doorX = openingW / 2 - 0.44;
    const norenY = openingH - 0.14;
    const norenZ = D / 2 + 0.06;
    const cedar = '#9c6b43';
    for (const dx of [-0.42, 0.42]) {
      const post = createInkBox(0.06, openingH, 0.06, cedar, { castShadow: false, receiveShadow: false });
      post.position.set(doorX + dx, openingH / 2, D / 2 - wallT / 2 + 0.03);
      g.add(post);
    }
    const winW = Math.max(0.85, openingW - 0.95);
    const winCenterX = -openingW / 2 + winW / 2 + 0.06;
    for (let k = -2; k <= 2; k++) {
      const slat = createInkBox(0.03, openingH - 0.16, 0.03, cedar, { edges: false, castShadow: false, receiveShadow: false });
      slat.position.set(winCenterX + k * (winW * 0.18), openingH / 2 + 0.06, D / 2 - wallT / 2 + 0.036);
      g.add(slat);
    }

    // 2) Large 3-panel deep indigo or dark crimson Noren curtain
    const norenColor = seed % 2 === 0 ? '#2e4663' : '#8f342b';
    const rod = createInkCylinder(0.02, 0.02, 0.96, 6, '#9c7a4c', {
      edges: false,
      castShadow: false,
      receiveShadow: false,
    });
    rod.rotation.z = Math.PI / 2;
    rod.position.set(doorX, norenY + 0.2, norenZ);
    g.add(rod);

    for (let p = -1; p <= 1; p++) {
      const panel = createInkBox(0.25, 0.38, 0.028, norenColor, {
        castShadow: false,
        receiveShadow: false,
      });
      panel.position.set(doorX + p * 0.28, norenY, norenZ);
      g.add(panel);

      const mon = createInkBox(0.09, 0.07, 0.034, '#f5eedc', {
        edges: false,
        castShadow: false,
        receiveShadow: false,
      });
      mon.position.set(doorX + p * 0.28, norenY + 0.02, norenZ);
      g.add(mon);
    }

    // 3) Large hanging red-white elongated chōchin lantern at front-right corner!
    const chochinX = W / 2 - 0.28;
    const chochinY = H - 0.98;
    const chochinZ = D / 2 + 0.58;

    const chochinMat = createToonMaterial('#f6ebd4', {
      emissive: new THREE.Color('#ffbe66'),
      emissiveIntensity: 0.18,
    });
    warmGlowProps.push({
      mat: chochinMat,
      openHex: 0xf6ebd4,
      closedHex: 0xb3aa9b,
      baseEmissive: 0.16,
      nightEmissive: 1.2,
    });
    const chochinBody = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), chochinMat);
    chochinBody.scale.set(0.86, 1.52, 0.86);
    chochinBody.position.set(chochinX, chochinY, chochinZ);
    chochinBody.castShadow = false;
    addInkEdges(chochinBody, 38, INK_LINE_MAT);
    g.add(chochinBody);

    const band = createInkCylinder(0.135, 0.135, 0.085, 10, '#c44132', {
      edges: false,
      castShadow: false,
      receiveShadow: false,
    });
    band.position.set(chochinX, chochinY, chochinZ);
    g.add(band);

    for (const cy of [chochinY + 0.24, chochinY - 0.24]) {
      const cap = createInkCylinder(0.068, 0.068, 0.045, 8, '#2b2926', {
        edges: false,
        castShadow: false,
        receiveShadow: false,
      });
      cap.position.set(chochinX, cy, chochinZ);
      g.add(cap);
    }
  } else if (cuisineTheme === 'bistro-cafe') {
    // 1) Compact sidewalk bistro table + 2 chairs on front-left sidewalk
    const bistroX = -W / 2 + 0.94;
    const bistroZ = D / 2 + 0.48;

    const tableTop = createInkCylinder(0.24, 0.24, 0.04, 10, '#b88655', {
      castShadow: false,
      receiveShadow: false,
    });
    tableTop.position.set(bistroX, 0.5, bistroZ);
    g.add(tableTop);

    const tableStem = createInkCylinder(0.03, 0.035, 0.48, 6, '#35383d', {
      edges: false,
      castShadow: false,
      receiveShadow: false,
    });
    tableStem.position.set(bistroX, 0.25, bistroZ);
    g.add(tableStem);

    const tableBase = createInkCylinder(0.14, 0.16, 0.03, 8, '#35383d', {
      edges: false,
      castShadow: false,
      receiveShadow: false,
    });
    tableBase.position.set(bistroX, 0.02, bistroZ);
    g.add(tableBase);

    for (const cx of [-0.34, 0.34]) {
      const seat = createInkCylinder(0.11, 0.11, 0.035, 8, '#7a583b', {
        castShadow: false,
        receiveShadow: false,
      });
      seat.position.set(bistroX + cx, 0.3, bistroZ);
      g.add(seat);

      const post = createInkCylinder(0.025, 0.03, 0.28, 6, '#35383d', {
        edges: false,
        castShadow: false,
        receiveShadow: false,
      });
      post.position.set(bistroX + cx, 0.15, bistroZ);
      g.add(post);

      const back = createInkBox(0.035, 0.22, 0.18, '#35383d', {
        edges: false,
        castShadow: false,
        receiveShadow: false,
      });
      back.position.set(bistroX + cx + Math.sign(cx) * 0.1, 0.42, bistroZ);
      g.add(back);
    }

    // 2) Blackboard A-frame menu stand on right sidewalk
    const boardX = W / 2 - 0.38;
    const boardZ = D / 2 + 0.46;
    const boardFrame = createInkBox(0.32, 0.48, 0.05, '#8c623d', { castShadow: false, receiveShadow: false });
    boardFrame.position.set(boardX, 0.24, boardZ);
    boardFrame.rotation.x = -0.16;
    g.add(boardFrame);
    const chalkFace = createInkBox(0.24, 0.36, 0.06, '#2a2d32', { edges: false, castShadow: false, receiveShadow: false });
    chalkFace.position.set(boardX, 0.25, boardZ + 0.005);
    chalkFace.rotation.x = -0.16;
    g.add(chalkFace);

    // 3) Subtle warm fairy-bulb strip tucked under front awning valance
    const stripW = awningW - 0.34;
    const stripY = H - 0.9;
    const stripZ = D / 2 + 0.8;

    const wire = createInkBox(stripW, 0.02, 0.02, '#2f3237', {
      edges: false,
      castShadow: false,
      receiveShadow: false,
    });
    wire.position.set(0, stripY + 0.025, stripZ);
    g.add(wire);

    const fairyGeo = new THREE.SphereGeometry(0.038, 6, 5);
    const fairyMat = new THREE.MeshBasicMaterial({ color: 0xffe494 });
    fairyBulbMats.push(fairyMat);
    const bulbCount = 5;
    for (let i = 0; i < bulbCount; i++) {
      const bx = -stripW / 2 + (i / (bulbCount - 1)) * stripW;
      const bulb = new THREE.Mesh(fairyGeo, fairyMat);
      bulb.position.set(bx, stripY, stripZ);
      bulb.castShadow = false;
      g.add(bulb);
    }
  } else if (cuisineTheme === 'hotpot-large') {
    // Grand Hotpot / AYCE dining hall: twin steaming tabletop hotpots + brass entrance trim + warm glowing sconces!
    for (const tx of [-0.68, 0.72]) {
      const potRim = createInkCylinder(0.22, 0.2, 0.11, 12, '#cfd6db', { castShadow: false, receiveShadow: false });
      potRim.position.set(tx, 0.6, 0.36);
      g.add(potRim);
      const spicyBroth = createInkCylinder(0.18, 0.18, 0.02, 10, '#c4452b', { edges: false, castShadow: false, receiveShadow: false });
      spicyBroth.position.set(tx, 0.655, 0.36);
      g.add(spicyBroth);
      const steam = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 8, 6),
        createToonMaterial('#faf6ee', { transparent: true, opacity: 0.45 })
      );
      steam.position.set(tx, 0.84, 0.36);
      steam.castShadow = false;
      g.add(steam);
    }

    // Twin warm glowing entrance wall sconces on flanking pilasters
    const sconceMat = createToonMaterial('#ffe6a6', {
      emissive: new THREE.Color('#ffbe5c'),
      emissiveIntensity: 0.18,
    });
    warmGlowProps.push({
      mat: sconceMat,
      openHex: 0xffe6a6,
      closedHex: 0xa69c8a,
      baseEmissive: 0.16,
      nightEmissive: 1.2,
    });
    for (const sx of [-1, 1]) {
      const sconceX = sx * (W / 2 - pilasterW / 2);
      const sconce = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.3, 0.1), sconceMat);
      sconce.position.set(sconceX, 1.32, D / 2 + 0.06);
      sconce.castShadow = false;
      addInkEdges(sconce, 25, INK_LINE_MAT);
      g.add(sconce);

      // Refined flanking entrance planter
      const planter = createInkBox(0.38, 0.34, 0.34, '#4d4642', { castShadow: false, receiveShadow: false });
      planter.position.set(sx * (W / 2 - 0.34), 0.17, D / 2 + 0.36);
      g.add(planter);
      const bush = createInkSphere(0.22, 8, 6, '#5c8f4b', { silhouette: true, silhouetteScale: 1.1, castShadow: false });
      bush.position.set(sx * (W / 2 - 0.34), 0.42, D / 2 + 0.36);
      g.add(bush);
    }
  } else if (cuisineTheme === 'taipei-classic') {
    // Clean, authentic Taipei neighborhood eatery: simple stainless front prep counter behind glass (NO exotic clutter!)
    const prepW = Math.min(1.1, openingW * 0.46);
    const prepCounter = createInkBox(prepW, 0.68, 0.44, '#cfd4d8', { castShadow: false, receiveShadow: false });
    prepCounter.position.set(-openingW / 2 + prepW / 2 + 0.12, 0.42, D / 2 - 0.42);
    g.add(prepCounter);
  }

  // === 8. SIDEWALK POTTED PLANT & SELECTION PLINTH ===
  const plant = createPottedPlant(seed);
  plant.position.set(-W / 2 + 0.24, 0, D / 2 + 0.28);
  g.add(plant);

  // Subtle selection highlight rim around shop footprint (shown when selected)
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

  // Tag all child meshes for clean click raycasting
  g.traverse((obj) => {
    if (obj.isMesh && !obj.userData._isInkEdge) {
      obj.userData.kind = 'store';
      obj.userData.storeId = g.userData.storeId;
      obj.userData.store = store;
    }
  });

  // Dynamic visual state updater (called when clock/open status/selection changes)
  function setState({ isOpen = true, nightFactor = 0, selected = false } = {}) {
    const nf = Math.max(0, Math.min(1, Number.isFinite(nightFactor) ? nightFactor : 0));

    // Interior warm lighting glow
    const warmGlow = isOpen ? 0.04 + nf * 0.78 : 0.0;
    floorMat.emissiveIntensity = warmGlow * 0.72;
    interiorWallMat.emissiveIntensity = warmGlow * 0.56;
    glassMat.emissiveIntensity = isOpen ? 0.08 + nf * 0.85 : 0.0;
    glassMat.opacity = isOpen ? (nf > 0.4 ? 0.58 : 0.42) : 0.25;

    // Signboard subtle evening backlight
    signMat.emissiveIntensity = isOpen ? 0.05 + nf * 0.62 : 0.0;
    signMat.color.setHex(isOpen ? 0xffffff : 0xc6c1b7);

    // Pendant lamps
    for (const lm of lampBulbMats) {
      lm.color.setHex(isOpen ? (nf > 0.2 ? 0xffe8a3 : 0xfaf0d2) : 0x77736c);
    }

    // Cuisine-themed lanterns / backlit mini-signboard / fairy bulbs
    for (const wp of warmGlowProps) {
      wp.mat.emissiveIntensity = isOpen ? wp.baseEmissive + nf * wp.nightEmissive : 0.0;
      wp.mat.color.setHex(isOpen ? wp.openHex : wp.closedHex);
    }
    for (const fm of fairyBulbMats) {
      fm.color.setHex(isOpen ? (nf > 0.2 ? 0xffe494 : 0xfff3cf) : 0x6e6a63);
    }

    // Rolling security shutter
    shutterGroup.visible = !isOpen;
    shutterGroup.scale.y = isOpen ? 0.06 : 1.0;

    // Selection highlight
    selectMat.opacity = selected ? 0.88 : 0;
  }

  // Anchor point for SVG leader line (top-center of cutaway room, cleanly visible!)
  const anchorLocal = new THREE.Vector3(0, H + 0.12, -0.35);

  return {
    group: g,
    width: W,
    depth: D,
    anchorLocal,
    setState,
  };
}
