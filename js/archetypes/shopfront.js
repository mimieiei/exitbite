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
} from '../core/toon.js?v=2026.12.15-1';
import { createPottedPlant, hashString } from './parts.js?v=2026.12.15-1';

const WALL_PALETTE = ['#f4efe2', '#efe7d6', '#f6efe4', '#ebe2d0', '#f1e6d5'];

/**
 * Classify a store into one of 5 storefront cuisine themes (+ neutral fallback)
 * from store.cuisine, store.category, store.name, and store.tags.
 */
function detectCuisineTheme(store) {
  if (!store) return 'neutral';
  const text = [
    store.name || '',
    store.cuisine || '',
    store.category || '',
    ...(Array.isArray(store.tags) ? store.tags : []),
  ].join(' ');

  if (/港式|燒臘|冰室|茶餐廳|菠蘿包|煲仔飯|燒鵝|叉燒|鴨莊/.test(text)) {
    return 'hk';
  }
  if (/韓式|韓國|韓天閣|韓庭州|金家飯捲|飯館兒|豆腐鍋|石鍋拌飯|部隊鍋|銅盤烤肉|韓式炸雞/.test(text)) {
    return 'korean';
  }
  if (/拉麵|日式|居酒屋|豬排|丼飯|牛丼|壽司|烏龍麵|定食|和食|涮涮鍋|和牛|すき家|昭和|天婦羅|串燒|湯咖哩|黑咖哩|日式咖哩/.test(text)) {
    return 'japanese';
  }
  if (/義式|義大利麵|義麵|披薩|牛排|餐酒館|漢堡|早午餐|歐陸|法式|美式|印度|泰式|泰國|越式|越南|南洋|墨式|墨西哥|中東|阿拉伯|咖啡|Cafe|Bistro|Burger|Bar|Burrito/i.test(text)) {
    return 'western';
  }
  if (/麵飯|牛肉麵|魯肉飯|滷肉飯|水餃|煎餃|餃子|客家|江浙|熱炒|鵝肉|羊肉|小籠|湯包|麵店|乾麵|麵線|麵疙瘩|刀削麵|刀切麵|豆漿|燒餅|鍋貼|麻辣|酸菜白肉|火鍋|滷味|割包|魚丸|排骨|雞腿|雞湯|中式|台式|台菜|酒家菜|北方|福州|炒飯|抄手|拌麵|肉圓|米粉湯|黑白切|蚵仔煎|古早味/.test(text)) {
    return 'chinese';
  }
  return 'neutral';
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
  const widthScale = Number.isFinite(rawScale) ? Math.max(0.88, Math.min(1.25, rawScale)) : 1.0;

  const W = Number((3.45 * widthScale).toFixed(3));
  const D = 3.3; // Depth: back at -D/2 (-1.65), front at +D/2 (+1.65)
  const H = 2.28; // Cutaway wall height
  const wallT = 0.16;

  const archetype = store?.archetype || 'shopfront';
  const cuisineTheme = detectCuisineTheme(store);
  const roofStyle = store?.roofStyle || 'cutaway';
  const wallColor = WALL_PALETTE[seed % WALL_PALETTE.length];
  const awningHex = store?.awningColor || store?.accentColor || '#c99330';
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

  // Front fascia dark trim bar (matching dark trim bar above signboard in reference screenshot)
  const fasciaBar = createInkBox(W + 0.12, 0.14, 0.26, '#3b3c3f');
  fasciaBar.position.set(0, H + 0.06, D / 2 - 0.04);
  g.add(fasciaBar);

  // Optional partial roof accent if gable style (leaves cutaway interior 80% open!)
  if (roofStyle === 'gable') {
    const gableRidge = createInkBox(W + 0.14, 0.12, 0.56, accentHex);
    gableRidge.position.set(0, H + 0.18, D / 2 - 0.26);
    gableRidge.rotation.x = 0.26;
    g.add(gableRidge);
  }

  // === 3. SIGNBOARD (High-DPI 1:1 aspect Traditional Chinese CanvasTexture) ===
  const signW = Math.max(1.8, W - 0.36);
  const signH = 0.46;
  const signBg = archetype === 'bistro' ? '#2c2f36' : '#faf6ec';
  const signFg = archetype === 'bistro' ? '#f7f1e3' : '#1a1a1a';
  const signTexH = 160;
  const signTexW = Math.round(signTexH * (signW / signH));

  const signTex = createSignTexture({
    text: signLabel,
    bgColor: signBg,
    textColor: signFg,
    borderColor: '#1a1a1a',
    accentColor: archetype === 'cafe' ? accentHex : '',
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
  signBoard.position.set(0, H - 0.32, D / 2 + 0.06);
  addInkEdges(signBoard, 22, INK_LINE_MAT);
  g.add(signBoard);

  // === 4. SLOPED AWNING WITH FABRIC RIB LINES ===
  const awningW = W - 0.12;
  const awningD = 0.92;
  const awningGroup = new THREE.Group();
  awningGroup.position.set(0, H - 0.62, D / 2 + 0.42);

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

  // HK theme: classic alternating cream striped awning accent
  if (cuisineTheme === 'hk') {
    const stripeW = awningW / 7;
    for (let s = 1; s < 7; s += 2) {
      const stripe = createInkBox(stripeW * 0.92, 0.025, awningD - 0.06, '#f6efe0', {
        edges: false,
        castShadow: false,
        receiveShadow: false,
      });
      stripe.position.set(-awningW / 2 + (s + 0.5) * stripeW, 0.055, 0);
      stripe.rotation.x = 0.34;
      awningGroup.add(stripe);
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

    if (cuisineTheme === 'chinese') {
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
  const pendantPositions = [-W * 0.22, W * 0.18];
  for (const px of pendantPositions) {
    const shade = createInkCylinder(0.05, 0.14, 0.12, 8, '#3b3c3f');
    shade.position.set(px, 1.88, -0.35);
    g.add(shade);

    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe49e });
    lampBulbMats.push(bulbMat);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), bulbMat);
    bulb.position.set(px, 1.8, -0.35);
    g.add(bulb);
  }

  // === 7. CUISINE-THEMED STOREFRONT ACCENTS (Compact, editorial, castShadow = false) ===
  const warmGlowProps = [];
  const fairyBulbMats = [];

  if (cuisineTheme === 'chinese') {
    // 1) Pair of warm vermilion hanging lanterns under awning corners
    const lanternGeo = new THREE.SphereGeometry(0.125, 10, 8);
    const lanternMat = createToonMaterial('#c94432', {
      emissive: new THREE.Color('#ff7a3d'),
      emissiveIntensity: 0.14,
    });
    warmGlowProps.push({
      mat: lanternMat,
      openHex: 0xc94432,
      closedHex: 0x87584f,
      baseEmissive: 0.12,
      nightEmissive: 1.05,
    });
    const capGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.04, 8);
    const capMat = createToonMaterial('#2b2926');

    for (const sx of [-1, 1]) {
      const lx = sx * (W / 2 - 0.34);
      const ly = H - 0.94;
      const lz = D / 2 + 0.56;

      const body = new THREE.Mesh(lanternGeo, lanternMat);
      body.scale.set(0.9, 1.18, 0.9);
      body.position.set(lx, ly, lz);
      body.castShadow = false;
      addInkEdges(body, 38, INK_LINE_MAT);
      g.add(body);

      const topCap = new THREE.Mesh(capGeo, capMat);
      topCap.position.set(lx, ly + 0.15, lz);
      topCap.castShadow = false;
      g.add(topCap);

      const botCap = new THREE.Mesh(capGeo, capMat);
      botCap.position.set(lx, ly - 0.15, lz);
      botCap.castShadow = false;
      g.add(botCap);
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
  } else if (cuisineTheme === 'korean') {
    // 1) Overhead hanging silver BBQ exhaust hood/duct over round stainless table + silver stools
    const bbqX = 0.28;
    const bbqZ = 0.24;
    const ductPipe = createInkCylinder(0.065, 0.065, 0.92, 8, '#c5ccd1', { castShadow: false, receiveShadow: false });
    ductPipe.position.set(bbqX, 1.72, bbqZ);
    g.add(ductPipe);
    const ductHood = createInkCylinder(0.075, 0.2, 0.24, 10, '#aeb6bc', { castShadow: false, receiveShadow: false });
    ductHood.position.set(bbqX, 1.18, bbqZ);
    g.add(ductHood);
    const bbqTable = createInkCylinder(0.36, 0.36, 0.05, 12, '#cfd6db', { castShadow: false, receiveShadow: false });
    bbqTable.position.set(bbqX, 0.56, bbqZ);
    g.add(bbqTable);
    const bbqGrill = createInkCylinder(0.16, 0.16, 0.03, 10, '#2c2f33', { edges: false, castShadow: false, receiveShadow: false });
    bbqGrill.position.set(bbqX, 0.59, bbqZ);
    g.add(bbqGrill);
    for (const [sx, sz] of [[-0.44, 0], [0.44, 0]]) {
      const kStool = createInkCylinder(0.11, 0.12, 0.34, 8, '#b8c0c7', { castShadow: false, receiveShadow: false });
      kStool.position.set(bbqX + sx, 0.28, bbqZ + sz);
      g.add(kStool);
    }

    // 2) Korean burgundy / deep navy fascia accent + red-blue signet plaque on left pilaster
    const kFasciaColor = seed % 2 === 0 ? '#8e333a' : '#2d425c';
    const kFascia = createInkBox(W + 0.04, 0.12, 0.08, kFasciaColor, { castShadow: false, receiveShadow: false });
    kFascia.position.set(0, H - 0.08, D / 2 + 0.04);
    g.add(kFascia);

    const plaqueX = -W / 2 + 0.15;
    const plaqueY = 1.18;
    const plaqueZ = D / 2 + 0.03;
    const redHalf = createInkBox(0.18, 0.11, 0.04, '#b53838', { edges: false, castShadow: false, receiveShadow: false });
    redHalf.position.set(plaqueX, plaqueY + 0.055, plaqueZ);
    g.add(redHalf);
    const blueHalf = createInkBox(0.18, 0.11, 0.04, '#2e5a88', { edges: false, castShadow: false, receiveShadow: false });
    blueHalf.position.set(plaqueX, plaqueY - 0.055, plaqueZ);
    g.add(blueHalf);

    // 3) Sidewalk A-frame stand
    const standX = W / 2 - 0.36;
    const standZ = D / 2 + 0.44;
    const standF = createInkBox(0.32, 0.48, 0.04, '#2d425c', { castShadow: false, receiveShadow: false });
    standF.position.set(standX, 0.24, standZ + 0.06);
    standF.rotation.x = -0.18;
    g.add(standF);
    const standB = createInkBox(0.32, 0.48, 0.04, '#8e333a', { castShadow: false, receiveShadow: false });
    standB.position.set(standX, 0.24, standZ - 0.06);
    standB.rotation.x = 0.18;
    g.add(standB);
  } else if (cuisineTheme === 'hk') {
    // 1) Projecting perpendicular double-sided HK signboard jutting out from right pilaster
    const hkSignX = W / 2 + 0.26;
    const hkSignY = H - 0.52;
    const hkSignZ = D / 2 + 0.28;
    const hkBorderHex = seed % 2 === 0 ? '#246b57' : '#a63632';

    for (const by of [hkSignY + 0.26, hkSignY - 0.26]) {
      const bracket = createInkBox(0.28, 0.04, 0.04, '#2f3237', {
        edges: false,
        castShadow: false,
        receiveShadow: false,
      });
      bracket.position.set(W / 2 + 0.12, by, hkSignZ);
      g.add(bracket);
    }

    const hkFrame = createInkBox(0.12, 0.82, 0.48, hkBorderHex, {
      castShadow: false,
      receiveShadow: false,
    });
    hkFrame.position.set(hkSignX, hkSignY, hkSignZ);
    g.add(hkFrame);

    const hkFaceMat = createToonMaterial('#f7efe0', {
      emissive: new THREE.Color('#ffdfa0'),
      emissiveIntensity: 0.1,
    });
    warmGlowProps.push({
      mat: hkFaceMat,
      openHex: 0xf7efe0,
      closedHex: 0xb5afa3,
      baseEmissive: 0.1,
      nightEmissive: 0.95,
    });
    const hkFace = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.66, 0.34), hkFaceMat);
    hkFace.position.set(hkSignX, hkSignY, hkSignZ);
    hkFace.castShadow = false;
    addInkEdges(hkFace, 25, INK_LINE_MAT);
    g.add(hkFace);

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
  } else if (cuisineTheme === 'japanese') {
    // 1) Dark slate machiya mini tiled eaves along front header
    const eave = createInkBox(W + 0.1, 0.1, 0.44, '#3b424a', { castShadow: false, receiveShadow: false });
    eave.position.set(0, H - 0.02, D / 2 + 0.16);
    eave.rotation.x = 0.24;
    g.add(eave);

    // 2) Warm cedar timber-lattice doorframe
    const doorX = openingW / 2 - 0.44;
    const norenY = openingH - 0.12;
    const norenZ = D / 2 + 0.05;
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

    // 3) Split 3-panel doorway noren curtain (deep indigo or dark crimson)
    const norenColor = seed % 2 === 0 ? '#2e4663' : '#8f342b';
    const rod = createInkCylinder(0.018, 0.018, 0.88, 6, '#9c7a4c', {
      edges: false,
      castShadow: false,
      receiveShadow: false,
    });
    rod.rotation.z = Math.PI / 2;
    rod.position.set(doorX, norenY + 0.16, norenZ);
    g.add(rod);

    for (let p = -1; p <= 1; p++) {
      const panel = createInkBox(0.22, 0.32, 0.026, norenColor, {
        castShadow: false,
        receiveShadow: false,
      });
      panel.position.set(doorX + p * 0.25, norenY, norenZ);
      g.add(panel);

      const mon = createInkBox(0.08, 0.06, 0.032, '#f5eedc', {
        edges: false,
        castShadow: false,
        receiveShadow: false,
      });
      mon.position.set(doorX + p * 0.25, norenY + 0.01, norenZ);
      g.add(mon);
    }

    // 4) Warm red-white chōchin paper lantern beside entrance
    const chochinX = doorX - 0.52;
    const chochinY = H - 0.96;
    const chochinZ = D / 2 + 0.34;

    const chochinMat = createToonMaterial('#f6ebd4', {
      emissive: new THREE.Color('#ffbe66'),
      emissiveIntensity: 0.16,
    });
    warmGlowProps.push({
      mat: chochinMat,
      openHex: 0xf6ebd4,
      closedHex: 0xb3aa9b,
      baseEmissive: 0.14,
      nightEmissive: 1.15,
    });
    const chochinBody = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), chochinMat);
    chochinBody.scale.set(0.86, 1.42, 0.86);
    chochinBody.position.set(chochinX, chochinY, chochinZ);
    chochinBody.castShadow = false;
    addInkEdges(chochinBody, 38, INK_LINE_MAT);
    g.add(chochinBody);

    const band = createInkCylinder(0.098, 0.098, 0.06, 10, '#c44132', {
      edges: false,
      castShadow: false,
      receiveShadow: false,
    });
    band.position.set(chochinX, chochinY, chochinZ);
    g.add(band);

    for (const cy of [chochinY + 0.165, chochinY - 0.165]) {
      const cap = createInkCylinder(0.05, 0.05, 0.035, 8, '#2b2926', {
        edges: false,
        castShadow: false,
        receiveShadow: false,
      });
      cap.position.set(chochinX, cy, chochinZ);
      g.add(cap);
    }
  } else if (cuisineTheme === 'western') {
    // 0) Striped bistro awning overlay (muted red/cream or sage/cream stripes)
    const stripeColor = seed % 2 === 0 ? '#b84b3e' : '#5f8266';
    const stripeCount = 5;
    const stripeStep = awningW / (stripeCount * 2);
    for (let s = 0; s < stripeCount; s++) {
      const sx = -awningW / 2 + (s * 2 + 0.5) * stripeStep;
      const stripe = createInkBox(stripeStep * 0.92, 0.025, 0.86, s % 2 === 0 ? '#f5eedc' : stripeColor, {
        edges: false,
        castShadow: false,
        receiveShadow: false,
      });
      stripe.position.set(sx, H - 0.72, D / 2 + 0.42);
      stripe.rotation.x = 0.28;
      g.add(stripe);
    }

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
