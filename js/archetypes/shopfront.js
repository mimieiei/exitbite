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
  BRAND_CONFIGS,
  createBrandEmblemTexture,
  createTaegeukTexture,
} from '../core/toon.js?v=2026.12.30-1';
import { createPottedPlant, hashString } from './parts.js?v=2026.12.30-1';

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
  'thai-seasia',
  'italian-trattoria',
  'steakhouse',
  'taiwan-noodle',
]);

/**
 * Resolve a store into one of 12 authentic Taipei storefront styles:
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
  if (/泰式|泰國|泰街頭|泰船屋|越式|越南|河粉|馬來西亞|大馬|池先生|星馬|南洋|印度/.test(text)) {
    return 'thai-seasia';
  }
  if (/義式|義大利麵|義麵|披薩|燉飯|PASTA|PIZZA|Trattoria/i.test(text)) {
    return 'italian-trattoria';
  }
  if (/牛排|排餐|Steak|STEAK/i.test(text)) {
    return 'steakhouse';
  }
  if (/牛肉麵|切仔麵|陽春麵|乾麵|涼麵|意麵|擔仔麵|麵店|麵館|麵攤|米粉湯/.test(text)) {
    return 'taiwan-noodle';
  }
  if (/中東|阿拉伯|墨式|墨西哥/.test(text)) {
    return 'exotic-casual';
  }
  if (/餐酒館|漢堡|早午餐|歐陸|法式|美式|咖啡|Cafe|Bistro|Burger|Bar/i.test(text)) {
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
  const H =
    style === 'hotpot-large'
      ? 2.68
      : style === 'korean-bbq'
        ? 2.42
        : 2.28; // Varied multi-height skyline across flagship halls & classic shops
  const wallT = 0.16;

  const archetype = store?.archetype || 'shopfront';
  const cuisineTheme = style;
  const brandKey = typeof store?.brandKey === 'string' && BRAND_CONFIGS[store.brandKey] ? store.brandKey : null;
  const brandCfg = brandKey ? BRAND_CONFIGS[brandKey] : null;
  const isMcDonalds = brandKey === 'mcdonalds';
  const roofStyle = store?.roofStyle || 'cutaway';
  const wallColor =
    store?.wallTone ||
    (style === 'steakhouse'
      ? '#4a3528'
      : style === 'italian-trattoria'
        ? (seed % 2 === 0 ? '#e5c896' : '#c87c5a')
        : style === 'thai-seasia'
          ? '#efe4d0'
          : style === 'taiwan-noodle'
            ? '#f2eadc'
            : style === 'exotic-casual'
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
    (brandCfg
      ? brandCfg.bg
      : style === 'hk-roast'
        ? '#b83b32'
        : style === 'thai-seasia'
          ? (seed % 2 === 0 ? '#2d736e' : '#c96f55')
          : style === 'italian-trattoria'
            ? '#4b7a54'
            : style === 'steakhouse'
              ? '#2d3036'
              : style === 'taiwan-noodle'
                ? '#b84234'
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

  // Front roofline / fascia & SKYLINE-BREAKING UPPER MASSING tailored to all 6 silhouette variations!
  const warmGlowProps = [];
  const fairyBulbMats = [];

  if (cuisineTheme === 'chinese-banquet' || cuisineTheme === 'hk-roast') {
    // 1) Partial 2nd-Story Back Mezzanine + Taipei Iron Window Grille (老宅二樓＋鐵窗花, rear 45% raised to H = 3.35!)
    const h2 = 1.07;
    const d2 = 1.48;
    const z2 = -D / 2 + d2 / 2;
    const upper2F = createInkBox(W, h2, d2, wallColor);
    upper2F.position.set(0, H + h2 / 2, z2);
    g.add(upper2F);

    const roof2FColor = cuisineTheme === 'hk-roast' ? '#384742' : '#5c2d24';
    const roof2F = createInkBox(W + 0.2, 0.14, d2 + 0.24, roof2FColor);
    roof2F.position.set(0, H + h2 + 0.08, z2 + 0.04);
    roof2F.rotation.x = 0.16;
    g.add(roof2F);

    // 2F warm glowing window + classic Taipei iron grille (鐵窗花) + recessed balcony rail
    const win2Mat = createToonMaterial('#5c6f7e', {
      emissive: new THREE.Color('#ffd88a'),
      emissiveIntensity: 0.06,
    });
    warmGlowProps.push({
      mat: win2Mat,
      openHex: 0xf0d69c,
      closedHex: 0x5c6f7e,
      baseEmissive: 0.06,
      nightEmissive: 0.85,
    });
    const win2W = Math.min(1.55, W * 0.48);
    const win2 = new THREE.Mesh(new THREE.BoxGeometry(win2W, 0.54, 0.06), win2Mat);
    win2.position.set(-0.15, H + 0.56, z2 + d2 / 2 + 0.02);
    win2.castShadow = false;
    addInkEdges(win2, 25, INK_LINE_MAT);
    g.add(win2);

    const grilleColor = cuisineTheme === 'hk-roast' ? '#5ea88d' : '#2d3238';
    for (let gi = -2; gi <= 2; gi++) {
      const vBar = createInkBox(0.028, 0.54, 0.04, grilleColor, { edges: false, castShadow: false });
      vBar.position.set(-0.15 + gi * (win2W * 0.22), H + 0.56, z2 + d2 / 2 + 0.055);
      g.add(vBar);
    }
    for (const gy of [-0.14, 0.14]) {
      const hBar = createInkBox(win2W, 0.028, 0.04, grilleColor, { edges: false, castShadow: false });
      hBar.position.set(-0.15, H + 0.56 + gy, z2 + d2 / 2 + 0.055);
      g.add(hBar);
    }
    const balcRail = createInkBox(W - 0.16, 0.06, 0.06, '#3b3c3f', { castShadow: false });
    balcRail.position.set(0, H + 0.28, z2 + d2 / 2 + 0.14);
    g.add(balcRail);

    if (cuisineTheme === 'chinese-banquet') {
      // Upgraded double-tier upturned vermilion & gold palace eaves
      const redwoodCornice = createInkBox(W + 0.16, 0.16, 0.36, '#8f2820');
      redwoodCornice.position.set(0, H + 0.1, D / 2 - 0.02);
      redwoodCornice.rotation.x = 0.22;
      g.add(redwoodCornice);
      const upperEave = createInkBox(W * 0.86, 0.11, 0.28, '#6e231c', { castShadow: false });
      upperEave.position.set(0, H + 0.26, D / 2 - 0.06);
      upperEave.rotation.x = 0.18;
      g.add(upperEave);
      const goldRidge = createInkBox(W * 0.88, 0.055, 0.08, '#d9a944', { edges: false, castShadow: false });
      goldRidge.position.set(0, H + 0.33, D / 2 - 0.08);
      g.add(goldRidge);
      for (const sx of [-1, 1]) {
        const tip = createInkBox(0.2, 0.075, 0.34, '#d9a944', { castShadow: false });
        tip.position.set(sx * (W / 2 - 0.02), H + 0.15, D / 2 - 0.02);
        tip.rotation.z = sx * 0.3;
        g.add(tip);
      }
    } else {
      const hkFascia = createInkBox(W + 0.12, 0.14, 0.26, '#1f6e50');
      hkFascia.position.set(0, H + 0.06, D / 2 - 0.04);
      g.add(hkFascia);
    }
  } else if (cuisineTheme === 'jp-machiya') {
    // 2) Half-Gable Pitched Machiya Roof (切妻半斜木造屋頂, rear 42% peaking at y = 3.05, front-right 65% open cutaway!)
    const ridgeY = H + 0.72;
    const rearSlope = createInkBox(W + 0.22, 0.14, 1.56, '#3b4046');
    rearSlope.position.set(0, H + 0.42, -D / 2 + 0.72);
    rearSlope.rotation.x = 0.34;
    g.add(rearSlope);

    const ridgeBeam = createInkBox(W + 0.26, 0.14, 0.22, '#2b2f34');
    ridgeBeam.position.set(0, ridgeY, -D / 2 + 0.12);
    g.add(ridgeBeam);

    // Warm cedar gable bargeboards along left & right eaves
    for (const sx of [-1, 1]) {
      const barge = createInkBox(0.1, 0.18, 1.56, '#8c5e35', { castShadow: false });
      barge.position.set(sx * (W / 2 + 0.08), H + 0.42, -D / 2 + 0.72);
      barge.rotation.x = 0.34;
      g.add(barge);
    }

    const jpFascia = createInkBox(W + 0.12, 0.14, 0.26, '#3b3c3f');
    jpFascia.position.set(0, H + 0.06, D / 2 - 0.04);
    g.add(jpFascia);
  } else if (cuisineTheme === 'korean-bbq') {
    // 6B) Hanok dark blue-gray curved hip-roof eaves + shiny silver BBQ exhaust stack rising above roofline!
    const hanokRoof = createInkBox(W + 0.08, 0.16, 0.48, '#3c4756');
    hanokRoof.position.set(0, H + 0.12, D / 2 + 0.04);
    hanokRoof.rotation.x = 0.25;
    g.add(hanokRoof);
    for (const sx of [-1, 1]) {
      const tip = createInkBox(0.24, 0.1, 0.46, '#3c4756', { castShadow: false });
      tip.position.set(sx * (W / 2 - 0.02), H + 0.17, D / 2 + 0.04);
      tip.rotation.z = sx * 0.28;
      g.add(tip);
    }
    // Silver rooftop BBQ exhaust chimney stack + horizontal collector duct rising visibly above roofline
    const stackPipe = createInkCylinder(0.14, 0.16, 0.76, 10, '#cfd6db', { castShadow: false });
    stackPipe.position.set(-W * 0.26, H + 0.38, -D / 2 + 0.36);
    g.add(stackPipe);
    const stackCap = createInkCylinder(0.24, 0.14, 0.14, 10, '#aeb6bc', { castShadow: false });
    stackCap.position.set(-W * 0.26, H + 0.8, -D / 2 + 0.36);
    g.add(stackCap);
    const horizDuct = createInkBox(W * 0.42, 0.14, 0.18, '#c5cdd4', { castShadow: false });
    horizDuct.position.set(-W * 0.06, H + 0.16, -D / 2 + 0.36);
    g.add(horizDuct);
  } else if (cuisineTheme === 'thai-seasia') {
    // Compact gold-trimmed Thai gable roof pediment above warm teak fascia
    const teakFascia = createInkBox(W + 0.12, 0.14, 0.26, '#7a5338');
    teakFascia.position.set(0, H + 0.06, D / 2 - 0.04);
    g.add(teakFascia);
    const pedBase = createInkBox(1.48, 0.12, 0.22, '#7a5338', { castShadow: false });
    pedBase.position.set(0, H + 0.18, D / 2 - 0.04);
    g.add(pedBase);
    const pedMid = createInkBox(1.02, 0.14, 0.2, '#2d736e', { castShadow: false });
    pedMid.position.set(0, H + 0.3, D / 2 - 0.04);
    g.add(pedMid);
    const pedTop = createInkBox(0.52, 0.13, 0.18, '#cfa038', { castShadow: false });
    pedTop.position.set(0, H + 0.43, D / 2 - 0.04);
    g.add(pedTop);
    const chofa = createInkCylinder(0.03, 0.07, 0.18, 6, '#cfa038', { castShadow: false });
    chofa.position.set(0, H + 0.56, D / 2 - 0.04);
    g.add(chofa);
  } else if (cuisineTheme === 'italian-trattoria') {
    // Raised stucco parapet (Option A: hosts signboard cleanly above striped awning) + slim desaturated Italian tricolor trim!
    const parapetColor = seed % 2 === 0 ? '#e5c896' : '#c87c5a';
    const parapet = createInkBox(W + 0.12, 0.58, 0.24, parapetColor);
    parapet.position.set(0, H + 0.29, D / 2 - 0.04);
    g.add(parapet);
    const triW = (W + 0.12) / 3;
    const triCols = ['#4b7a54', '#f4efe2', '#b84a3c'];
    for (let t = 0; t < 3; t++) {
      const strip = createInkBox(triW, 0.085, 0.27, triCols[t], { edges: false, castShadow: false });
      strip.position.set(-(W + 0.12) / 2 + (t + 0.5) * triW, H + 0.61, D / 2 - 0.04);
      g.add(strip);
    }
  } else if (cuisineTheme === 'steakhouse') {
    // Matte-black iron + deep burgundy & antique brass industrial-vintage signboard cornice
    const ironCrown = createInkBox(W + 0.16, 0.22, 0.3, '#2d3036');
    ironCrown.position.set(0, H + 0.11, D / 2 - 0.02);
    g.add(ironCrown);
    const burgBand = createInkBox(W * 0.92, 0.08, 0.32, '#6b2329', { edges: false, castShadow: false });
    burgBand.position.set(0, H + 0.12, D / 2 - 0.02);
    g.add(burgBand);
    const brassCap = createInkBox(W + 0.2, 0.06, 0.34, '#c49a45', { edges: false, castShadow: false });
    brassCap.position.set(0, H + 0.24, D / 2 - 0.02);
    g.add(brassCap);
  } else if (cuisineTheme === 'bistro-cafe') {
    // 3) Stepped European Curved Parapet Gable (raised fascia hosts signboard cleanly above curved awning)
    const parapet = createInkBox(W + 0.12, 0.58, 0.24, '#e7e2d5');
    parapet.position.set(0, H + 0.29, D / 2 - 0.04);
    g.add(parapet);
    const archGeo = new THREE.CylinderGeometry(0.62, 0.62, 0.22, 12, 1, false, 0, Math.PI);
    archGeo.rotateZ(Math.PI / 2);
    archGeo.rotateY(Math.PI / 2);
    const archCrest = new THREE.Mesh(archGeo, createToonMaterial('#e7e2d5'));
    archCrest.position.set(0, H + 0.56, D / 2 - 0.04);
    archCrest.scale.set(1.15, 0.68, 1.0);
    archCrest.castShadow = false;
    addInkEdges(archCrest, 28, INK_LINE_MAT);
    g.add(archCrest);
    for (const sx of [-1, 1]) {
      const finial = createInkSphere(0.085, 8, 6, '#cfc8b8', { silhouette: true, silhouetteScale: 1.12, castShadow: false });
      finial.position.set(sx * (W / 2 - 0.04), H + 0.66, D / 2 - 0.04);
      g.add(finial);
    }
  } else if (cuisineTheme === 'hotpot-large') {
    // 6A) Double-Height Glass Atrium + Stepped Setback Illuminated Light-Box Crown (y = 3.12)!
    const grandCornice = createInkBox(W + 0.18, 0.2, 0.34, '#3a2e2a');
    grandCornice.position.set(0, H + 0.1, D / 2 - 0.02);
    g.add(grandCornice);
    const crownBox = createInkBox(W * 0.78, 0.34, 0.44, '#3a2e2a');
    crownBox.position.set(0, H + 0.34, D / 2 - 0.16);
    g.add(crownBox);
    const crownGlowMat = createToonMaterial('#f5d896', {
      emissive: new THREE.Color('#ffbe5c'),
      emissiveIntensity: 0.18,
    });
    warmGlowProps.push({
      mat: crownGlowMat,
      openHex: 0xf5d896,
      closedHex: 0x8a7e68,
      baseEmissive: 0.16,
      nightEmissive: 1.1,
    });
    const crownLight = new THREE.Mesh(new THREE.BoxGeometry(W * 0.72, 0.12, 0.46), crownGlowMat);
    crownLight.position.set(0, H + 0.34, D / 2 - 0.16);
    crownLight.castShadow = false;
    g.add(crownLight);
  } else {
    const fasciaColor = cuisineTheme === 'exotic-casual' ? '#8c5d38' : '#3b3c3f';
    const fasciaBar = createInkBox(W + 0.12, 0.14, 0.26, fasciaColor);
    fasciaBar.position.set(0, H + 0.06, D / 2 - 0.04);
    g.add(fasciaBar);
  }

  // Optional partial roof accent if gable style (leaves cutaway interior 80% open!)
  if (
    roofStyle === 'gable' &&
    cuisineTheme !== 'korean-bbq' &&
    cuisineTheme !== 'chinese-banquet' &&
    cuisineTheme !== 'hotpot-large' &&
    cuisineTheme !== 'thai-seasia' &&
    cuisineTheme !== 'italian-trattoria' &&
    cuisineTheme !== 'steakhouse'
  ) {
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
    signBg = '#f7f4ec';
    signFg = '#1d1b18';
    signBorder = '#1d1b18';
    signAccent = '#b8322a';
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
  } else if (cuisineTheme === 'thai-seasia') {
    signBg = '#2d736e';
    signFg = '#faf2d8';
    signBorder = '#cfa038';
    signAccent = '#cfa038';
  } else if (cuisineTheme === 'italian-trattoria') {
    signBg = '#faf4e6';
    signFg = '#3b2b22';
    signBorder = '#4b7a54';
    signAccent = '#b84a3c';
  } else if (cuisineTheme === 'steakhouse') {
    signBg = '#26282d';
    signFg = '#e8cb7e';
    signBorder = '#c49a45';
    signAccent = '#6b2329';
  } else if (cuisineTheme === 'taiwan-noodle') {
    signBg = '#b8382c';
    signFg = '#ffe68c';
    signBorder = '#1d1b18';
    signAccent = '#e8b838';
  }
  if (store?.signBg) signBg = store.signBg;
  if (store?.signText) signFg = store.signText;
  const signTexH = 160;
  const signTexW = Math.round(signTexH * (signW / signH));

  const signSubtext =
    cuisineTheme === 'korean-bbq'
      ? '한식 · BBQ'
      : cuisineTheme === 'steakhouse'
        ? 'STEAKHOUSE'
        : '';

  const signTex = createSignTexture({
    text: signLabel,
    subtext: signSubtext,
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
  const usesRaisedParapet = cuisineTheme === 'bistro-cafe' || cuisineTheme === 'italian-trattoria';
  const signY = usesRaisedParapet
    ? H + 0.29
    : H - (cuisineTheme === 'hotpot-large' ? 0.36 : 0.32);
  const signZ = usesRaisedParapet ? D / 2 + 0.11 : D / 2 + 0.06;
  signBoard.position.set(0, signY, signZ);
  addInkEdges(signBoard, 22, INK_LINE_MAT);
  g.add(signBoard);

  // Subtle Taegeuk red/blue twin stripe framing bottom of Korean restaurant signboards
  if (cuisineTheme === 'korean-bbq') {
    const stripeY = signBoard.position.y - signH / 2 - 0.03;
    const stripeZ = D / 2 + 0.08;
    const redHalf = createInkBox(signW / 2, 0.055, 0.06, '#b8322a', { edges: false, castShadow: false });
    redHalf.position.set(-signW / 4, stripeY, stripeZ);
    g.add(redHalf);
    const blueHalf = createInkBox(signW / 2, 0.055, 0.06, '#234d8c', { edges: false, castShadow: false });
    blueHalf.position.set(signW / 4, stripeY, stripeZ);
    g.add(blueHalf);
  }

  // === 4. STYLE-SPECIFIC CANOPY / EAVE / CURVED AWNING / TIMBER PERGOLA / QILOU RAIN LIP ===
  const awningW = W - 0.12;
  const awningD = 0.88;
  const awningGroup = new THREE.Group();
  awningGroup.position.set(0, H - (cuisineTheme === 'hotpot-large' ? 0.76 : 0.62), D / 2 + 0.4);

  if (cuisineTheme === 'jp-machiya') {
    // Deep charcoal pitched Japanese tiled machiya eave (no fabric awning)
    const tileEave = createInkBox(awningW + 0.16, 0.12, awningD + 0.06, '#3b4046');
    tileEave.rotation.x = 0.3;
    awningGroup.add(tileEave);

    const tileLip = createInkBox(awningW + 0.18, 0.08, 0.08, '#2b2f34', { castShadow: false });
    tileLip.position.set(0, -0.17, (awningD + 0.06) / 2 - 0.04);
    awningGroup.add(tileLip);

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
  } else if (cuisineTheme === 'bistro-cafe' || cuisineTheme === 'italian-trattoria') {
    // Quarter-round curved striped European café / trattoria awning tucked cleanly below parapet signboard!
    awningGroup.position.set(0, H - 0.68, D / 2);
    const arcR = 0.64;
    const stripeTotal = 7;
    const segW = awningW / stripeTotal;
    const arcGeo = new THREE.CylinderGeometry(arcR, arcR, segW * 0.99, 8, 1, false, 0, Math.PI * 0.5);
    arcGeo.rotateZ(Math.PI / 2);
    for (let s = 0; s < stripeTotal; s++) {
      const segColor = s % 2 === 0 ? awningHex : '#f4efe2';
      const seg = new THREE.Mesh(arcGeo, createToonMaterial(segColor, { side: THREE.DoubleSide }));
      seg.position.set(-awningW / 2 + (s + 0.5) * segW, -0.18, 0);
      seg.castShadow = false;
      addInkEdges(seg, 35, SOFT_INK_LINE_MAT);
      awningGroup.add(seg);
    }
  } else if (cuisineTheme === 'thai-seasia') {
    // Warm teak timber-slat overhang with subtle peacock-teal valance
    awningGroup.position.set(0, H - 0.64, D / 2 + 0.36);
    const pergD = 0.72;
    const teakSlab = createInkBox(awningW + 0.08, 0.09, pergD, '#7a5338', { castShadow: false });
    teakSlab.rotation.x = 0.24;
    awningGroup.add(teakSlab);
    const tealValance = createInkBox(awningW + 0.06, 0.12, 0.05, awningHex, { castShadow: false });
    tealValance.position.set(0, -0.14, pergD / 2 - 0.03);
    awningGroup.add(tealValance);
    const goldEdge = createInkBox(awningW + 0.06, 0.03, 0.06, '#cfa038', { edges: false, castShadow: false });
    goldEdge.position.set(0, -0.2, pergD / 2 - 0.02);
    awningGroup.add(goldEdge);
  } else if (cuisineTheme === 'steakhouse') {
    // Sleek matte-black iron flat cantilevered canopy with antique-brass edge trim
    awningGroup.position.set(0, H - 0.62, D / 2 + 0.3);
    const canD = 0.6;
    const ironCanopy = createInkBox(awningW + 0.08, 0.13, canD, '#2d3036', { castShadow: false });
    awningGroup.add(ironCanopy);
    const brassFront = createInkBox(awningW + 0.08, 0.038, 0.04, '#c49a45', { edges: false, castShadow: false });
    brassFront.position.set(0, -0.02, canD / 2 + 0.01);
    awningGroup.add(brassFront);
  } else if (cuisineTheme === 'exotic-casual') {
    // Slatted natural-timber pergola overhang (5-6 slim beams + translucent rain sheet, projects to z = -0.44!)
    awningGroup.position.set(0, H - 0.64, D / 2 + 0.38);
    const pergD = 0.76;
    for (const sx of [-1, 1]) {
      const beam = createInkBox(0.08, 0.1, pergD, '#6e4729', { castShadow: false });
      beam.position.set(sx * (awningW / 2 - 0.06), 0, 0);
      awningGroup.add(beam);
    }
    const frontRail = createInkBox(awningW, 0.09, 0.08, '#6e4729', { castShadow: false });
    frontRail.position.set(0, 0, pergD / 2 - 0.04);
    awningGroup.add(frontRail);
    const slatCount = 6;
    for (let k = 0; k < slatCount; k++) {
      const sx = -(awningW - 0.36) / 2 + (k / (slatCount - 1)) * (awningW - 0.36);
      const slat = createInkBox(0.07, 0.055, pergD - 0.04, '#b88652', { castShadow: false });
      slat.position.set(sx, 0.06, 0);
      awningGroup.add(slat);
    }
    const glassTop = createInkBox(awningW - 0.1, 0.02, pergD - 0.08, '#e8efe8', {
      edges: false,
      castShadow: false,
      matOpts: { transparent: true, opacity: 0.28 },
    });
    glassTop.position.set(0, 0.095, 0);
    awningGroup.add(glassTop);
  } else if (isMcDonalds) {
    // Sleek flat dark-charcoal cantilevered fascia canopy with warm cedar wood-slat accent strip
    awningGroup.position.set(0, H - 0.62, D / 2 + 0.3);
    const canD = 0.62;
    const canopy = createInkBox(awningW + 0.08, 0.14, canD, '#2b2e33', { castShadow: false });
    awningGroup.add(canopy);
    const cedarFront = createInkBox(awningW + 0.06, 0.045, 0.035, '#a87143', { edges: false, castShadow: false });
    cedarFront.position.set(0, -0.02, canD / 2 + 0.01);
    awningGroup.add(cedarFront);
    const cedarSoffit = createInkBox(awningW - 0.04, 0.02, canD - 0.08, '#9c663b', { edges: false, castShadow: false });
    cedarSoffit.position.set(0, -0.075, -0.02);
    awningGroup.add(cedarSoffit);
  } else if (cuisineTheme === 'taipei-classic' || cuisineTheme === 'taiwan-noodle') {
    // Classic Taipei corrugated metal rain lip (鐵皮雨遮) over recessed qilou porch!
    awningGroup.position.set(0, H - 0.64, D / 2 + 0.28);
    const lipD = 0.58;
    const rainLip = createInkBox(awningW + 0.04, 0.07, lipD, awningHex, { castShadow: false });
    rainLip.rotation.x = 0.22;
    awningGroup.add(rainLip);

    // Subtle corrugated sheet lines
    const corrVerts = [];
    const corrCount = Math.max(6, Math.round(awningW / 0.35));
    for (let i = 1; i < corrCount; i++) {
      const rx = -awningW / 2 + (i / corrCount) * awningW;
      corrVerts.push(rx, 0.045, -lipD / 2 + 0.02, rx, 0.045, lipD / 2 - 0.02);
    }
    const corrGeo = new THREE.BufferGeometry();
    corrGeo.setAttribute('position', new THREE.Float32BufferAttribute(corrVerts, 3));
    const corrLines = new THREE.LineSegments(corrGeo, SOFT_INK_LINE_MAT);
    corrLines.rotation.x = 0.22;
    corrLines.raycast = () => {};
    awningGroup.add(corrLines);
  } else {
    const awningSlab = createInkBox(awningW, 0.1, awningD, awningHex);
    awningSlab.rotation.x = 0.34;
    awningGroup.add(awningSlab);

    // Front valance flap
    const valance = createInkBox(awningW, 0.14, 0.05, awningHex);
    valance.position.set(0, -0.22, awningD / 2 - 0.04);
    awningGroup.add(valance);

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

    // Classic red-white stripes for hk-roast or KFC, plus subtle brand accent stripe on branded awnings
    if (cuisineTheme === 'hk-roast' || brandKey === 'kfc') {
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
    } else if (brandCfg) {
      const valAccent = createInkBox(awningW, 0.045, 0.06, brandCfg.fg, {
        edges: false,
        castShadow: false,
        receiveShadow: false,
      });
      valAccent.position.set(0, -0.28, awningD / 2 - 0.035);
      awningGroup.add(valAccent);
    }
  }
  g.add(awningGroup);

  // === 5. STOREFRONT GLASS + DOORWAY + ROLLING SHUTTER (with Taipei Qilou recess for taipei-classic!) ===
  const openingW = W - pilasterW * 2 - 0.06;
  const openingH = pilasterH - 0.08;
  const frontRecess =
    (cuisineTheme === 'taipei-classic' || cuisineTheme === 'taiwan-noodle') && !isMcDonalds ? 0.46 : 0;
  const glassPlaneZ = D / 2 - wallT / 2 - frontRecess;

  const glassMat = new THREE.MeshToonMaterial({
    color: 0xd9e8ee,
    gradientMap: floorMat.gradientMap,
    transparent: true,
    opacity: 0.42,
    emissive: new THREE.Color('#ffd891'),
    emissiveIntensity: 0.08,
  });
  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(openingW, openingH, 0.05), glassMat);
  frontGlass.position.set(0, openingH / 2 + 0.06, glassPlaneZ);
  addInkEdges(frontGlass, 25, INK_LINE_MAT);
  g.add(frontGlass);

  // Taipei Qilou arcade soffit & recessed side cheek walls for taipei-classic
  if (frontRecess > 0) {
    const qilouSoffit = createInkBox(openingW + 0.12, 0.08, frontRecess + 0.12, '#dfd7c6', { castShadow: false });
    qilouSoffit.position.set(0, openingH + 0.08, D / 2 - frontRecess / 2 - 0.04);
    g.add(qilouSoffit);
  }

  // Mullioned double-height glass frame for hotpot-large
  if (cuisineTheme === 'hotpot-large') {
    const mullionColor = '#3a2e2a';
    for (const mx of [-openingW * 0.25, 0, openingW * 0.25]) {
      const vMul = createInkBox(0.045, openingH, 0.07, mullionColor, { edges: false, castShadow: false });
      vMul.position.set(mx, openingH / 2 + 0.06, glassPlaneZ);
      g.add(vMul);
    }
    const hMul = createInkBox(openingW, 0.045, 0.07, mullionColor, { edges: false, castShadow: false });
    hMul.position.set(0, openingH * 0.62, glassPlaneZ);
    g.add(hMul);
  }

  // Arched transom accent for bistro-cafe
  if (cuisineTheme === 'bistro-cafe') {
    const transGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.07, 10, 1, false, 0, Math.PI);
    transGeo.rotateZ(Math.PI / 2);
    transGeo.rotateY(Math.PI / 2);
    const transom = new THREE.Mesh(transGeo, createToonMaterial('#5a5046'));
    transom.position.set(openingW / 2 - 0.44, openingH - 0.26, glassPlaneZ + 0.03);
    transom.scale.set(1.0, 0.65, 1.0);
    transom.castShadow = false;
    g.add(transom);
  }

  // Doorway frame on right side of front facade
  const doorFrame = createInkBox(0.76, openingH - 0.04, 0.09, '#7a583b');
  doorFrame.position.set(openingW / 2 - 0.44, openingH / 2 + 0.04, glassPlaneZ + 0.02);
  g.add(doorFrame);

  const doorGlass = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, openingH - 0.34, 0.11),
    glassMat
  );
  doorGlass.position.set(openingW / 2 - 0.44, openingH / 2 + 0.12, glassPlaneZ + 0.02);
  g.add(doorGlass);

  // Corrugated security shutter (lowers cleanly when store is CLOSED!)
  const shutterGroup = new THREE.Group();
  shutterGroup.position.set(0, openingH + 0.04, glassPlaneZ + 0.06);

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

    // 1B) Deeper vermilion lacquered pilaster columns with gold base/cap collars
    for (const sx of [-1, 1]) {
      const lacCol = createInkBox(pilasterW + 0.05, pilasterH, wallT + 0.06, '#9e2b22', {
        castShadow: false,
        receiveShadow: false,
      });
      lacCol.position.set(sx * (W / 2 - pilasterW / 2), pilasterH / 2, D / 2 - wallT / 2);
      g.add(lacCol);
      for (const gy of [0.18, pilasterH - 0.08]) {
        const collar = createInkBox(pilasterW + 0.09, 0.07, wallT + 0.09, '#d9a944', {
          edges: false,
          castShadow: false,
          receiveShadow: false,
        });
        collar.position.set(sx * (W / 2 - pilasterW / 2), gy, D / 2 - wallT / 2);
        g.add(collar);
      }
      // Twin ceramic blue-white / jade entrance planters
      const potX = sx * (W / 2 - 0.34);
      const potZ = D / 2 + 0.34;
      const ceramicPot = createInkCylinder(0.18, 0.14, 0.3, 10, '#dfece8', { castShadow: false, receiveShadow: false });
      ceramicPot.position.set(potX, 0.15, potZ);
      g.add(ceramicPot);
      const blueBand = createInkCylinder(0.185, 0.185, 0.055, 10, '#3d6b8c', { edges: false, castShadow: false });
      blueBand.position.set(potX, 0.21, potZ);
      g.add(blueBand);
      const jadeShrub = createInkSphere(0.19, 8, 6, '#4f8256', { silhouette: true, silhouetteScale: 1.1, castShadow: false });
      jadeShrub.position.set(potX, 0.38, potZ);
      g.add(jadeShrub);
    }

    // 2) Dark redwood doorframe trim (#6b3228) & gold-trimmed Chinese lattice window grilles (窗花)
    const winW = Math.max(0.85, openingW - 0.95);
    const winCenterX = -openingW / 2 + winW / 2 + 0.06;
    const winZ = D / 2 - wallT / 2 + 0.036;
    const redwood = '#6b3228';
    for (const fy of [0.48, 0.92, 1.32]) {
      const hBar = createInkBox(winW, 0.04, 0.03, fy === 0.92 ? '#d9a944' : redwood, {
        edges: false,
        castShadow: false,
        receiveShadow: false,
      });
      hBar.position.set(winCenterX, fy, winZ);
      g.add(hBar);
    }
    for (const fx of [-winW * 0.3, 0, winW * 0.3]) {
      const vBar = createInkBox(0.04, openingH - 0.14, 0.03, fx === 0 ? '#d9a944' : redwood, {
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

    // 3) Dark timber Korean lattice doorway + crisp 한식·BBQ secondary accent plaque + sidewalk A-frame stand
    const kDoorX = openingW / 2 - 0.44;
    const kWinZ = D / 2 - wallT / 2 + 0.04;
    const darkTimber = '#3b2a20';
    for (const dx of [-0.4, 0.4]) {
      const jamb = createInkBox(0.065, openingH, 0.06, darkTimber, { castShadow: false, receiveShadow: false });
      jamb.position.set(kDoorX + dx, openingH / 2, kWinZ);
      g.add(jamb);
    }
    const kLintel = createInkBox(0.88, 0.075, 0.06, darkTimber, { castShadow: false, receiveShadow: false });
    kLintel.position.set(kDoorX, openingH + 0.01, kWinZ);
    g.add(kLintel);
    for (const ly of [0.58, 0.96, 1.32]) {
      const bar = createInkBox(0.74, 0.03, 0.04, darkTimber, { edges: false, castShadow: false });
      bar.position.set(kDoorX, ly, kWinZ + 0.01);
      g.add(bar);
    }
    const kMidBar = createInkBox(0.03, openingH - 0.2, 0.04, darkTimber, { edges: false, castShadow: false });
    kMidBar.position.set(kDoorX, openingH / 2 + 0.04, kWinZ + 0.01);
    g.add(kMidBar);

    const kBadgeTex = createSignTexture({
      text: '한식 BBQ',
      bgColor: '#233a5c',
      textColor: '#faf4e6',
      borderColor: '#b8322a',
      accentColor: '#b8322a',
      width: 192,
      height: 80,
    });
    const kBadgeMat = new THREE.MeshToonMaterial({
      color: 0xffffff,
      map: kBadgeTex || null,
      gradientMap: floorMat.gradientMap,
      emissive: new THREE.Color('#ffebc4'),
      emissiveMap: kBadgeTex || null,
      emissiveIntensity: 0.1,
    });
    warmGlowProps.push({ mat: kBadgeMat, openHex: 0xffffff, closedHex: 0x9e998e, baseEmissive: 0.1, nightEmissive: 0.72 });
    const kSideMat = createToonMaterial('#233a5c');
    const kPlaque = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.2, 0.05),
      [kSideMat, kSideMat, kSideMat, kSideMat, kBadgeMat, kSideMat]
    );
    kPlaque.position.set(W / 2 - 0.18, 1.18, D / 2 + 0.05);
    kPlaque.castShadow = false;
    addInkEdges(kPlaque, 25, INK_LINE_MAT);
    g.add(kPlaque);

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
  } else if (cuisineTheme === 'thai-seasia') {
    // Warm teak doorframe + twin warm woven rattan pendant lanterns + broad-leaf tropical palm/banana planters!
    const winZ = D / 2 - wallT / 2 + 0.036;
    const teak = '#7a5338';
    const thDoorX = openingW / 2 - 0.44;
    const thLintel = createInkBox(0.86, 0.075, 0.06, teak, { castShadow: false, receiveShadow: false });
    thLintel.position.set(thDoorX, openingH + 0.01, winZ);
    g.add(thLintel);
    for (const dx of [-0.4, 0.4]) {
      const jamb = createInkBox(0.065, openingH, 0.06, teak, { castShadow: false, receiveShadow: false });
      jamb.position.set(thDoorX + dx, openingH / 2, winZ);
      g.add(jamb);
    }

    const rattanMat = createToonMaterial('#e0ae63', {
      emissive: new THREE.Color('#ffbe5c'),
      emissiveIntensity: 0.16,
    });
    warmGlowProps.push({
      mat: rattanMat,
      openHex: 0xe0ae63,
      closedHex: 0x9c825a,
      baseEmissive: 0.16,
      nightEmissive: 1.1,
    });
    for (const sx of [-1, 1]) {
      const rLantern = new THREE.Mesh(new THREE.SphereGeometry(0.155, 10, 8), rattanMat);
      rLantern.scale.set(0.95, 1.25, 0.95);
      rLantern.position.set(sx * (W / 2 - 0.36), H - 1.0, D / 2 + 0.52);
      rLantern.castShadow = false;
      addInkEdges(rLantern, 35, INK_LINE_MAT);
      g.add(rLantern);
    }

    // Flanking broad-leaf tropical palm / banana planters
    for (const sx of [-1, 1]) {
      const px = sx * (W / 2 - 0.34);
      const pz = D / 2 + 0.28;
      const pot = createInkCylinder(0.19, 0.14, 0.32, 8, '#c26946', { castShadow: false, receiveShadow: false });
      pot.position.set(px, 0.16, pz);
      g.add(pot);
      for (let lf = 0; lf < 5; lf++) {
        const ang = (lf / 5) * Math.PI * 2 + (sx > 0 ? 0.3 : 0.9);
        const leaf = createInkBox(0.2, 0.035, 0.44, lf % 2 === 0 ? '#3f854b' : '#58a05c', {
          castShadow: false,
          receiveShadow: false,
        });
        leaf.position.set(px + Math.cos(ang) * 0.14, 0.46 + (lf % 2) * 0.08, pz + Math.sin(ang) * 0.14);
        leaf.rotation.y = -ang;
        leaf.rotation.x = 0.42;
        g.add(leaf);
      }
    }
  } else if (cuisineTheme === 'italian-trattoria') {
    // Arched limestone window frames + wrought-iron bistro table with wine bottle & herb pot!
    const winW = Math.max(0.85, openingW - 0.95);
    const winCenterX = -openingW / 2 + winW / 2 + 0.06;
    const archGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.07, 10, 1, false, 0, Math.PI);
    archGeo.rotateZ(Math.PI / 2);
    archGeo.rotateY(Math.PI / 2);
    const archMat = createToonMaterial('#f4efe2');
    for (const ax of [winCenterX, openingW / 2 - 0.44]) {
      const archTrim = new THREE.Mesh(archGeo, archMat);
      archTrim.position.set(ax, openingH - 0.24, glassPlaneZ + 0.035);
      archTrim.scale.set(1.05, 0.65, 1.0);
      archTrim.castShadow = false;
      addInkEdges(archTrim, 30, SOFT_INK_LINE_MAT);
      g.add(archTrim);
    }

    // Wrought-iron café bistro table on front-left sidewalk with tiny wine bottle + herb pot
    const bistroX = -W / 2 + 0.94;
    const bistroZ = D / 2 + 0.34;
    const tableTop = createInkCylinder(0.22, 0.22, 0.04, 10, '#f4efe2', { castShadow: false, receiveShadow: false });
    tableTop.position.set(bistroX, 0.5, bistroZ);
    g.add(tableTop);
    const tableStem = createInkCylinder(0.03, 0.035, 0.48, 6, '#2d3036', { edges: false, castShadow: false });
    tableStem.position.set(bistroX, 0.25, bistroZ);
    g.add(tableStem);
    const wineBottle = createInkCylinder(0.025, 0.038, 0.18, 8, '#3f6e49', { edges: false, castShadow: false });
    wineBottle.position.set(bistroX - 0.07, 0.61, bistroZ);
    g.add(wineBottle);
    const herbPot = createInkCylinder(0.055, 0.045, 0.08, 8, '#c26946', { edges: false, castShadow: false });
    herbPot.position.set(bistroX + 0.08, 0.56, bistroZ);
    g.add(herbPot);
    const herbTop = createInkSphere(0.06, 6, 5, '#4b7a54', { silhouette: false, castShadow: false });
    herbTop.position.set(bistroX + 0.08, 0.63, bistroZ);
    g.add(herbTop);

    for (const cx of [-0.34, 0.34]) {
      const seat = createInkCylinder(0.11, 0.11, 0.035, 8, '#2d3036', { castShadow: false, receiveShadow: false });
      seat.position.set(bistroX + cx, 0.3, bistroZ);
      g.add(seat);
      const post = createInkCylinder(0.024, 0.028, 0.28, 6, '#2d3036', { edges: false, castShadow: false });
      post.position.set(bistroX + cx, 0.15, bistroZ);
      g.add(post);
      const back = createInkBox(0.035, 0.22, 0.18, '#2d3036', { edges: false, castShadow: false });
      back.position.set(bistroX + cx + Math.sign(cx) * 0.1, 0.42, bistroZ);
      g.add(back);
    }

    // Terracotta herb planter on right sidewalk
    const rx = W / 2 - 0.34;
    const rz = D / 2 + 0.3;
    const rPot = createInkBox(0.36, 0.28, 0.32, '#c87c5a', { castShadow: false, receiveShadow: false });
    rPot.position.set(rx, 0.14, rz);
    g.add(rPot);
    const rBush = createInkSphere(0.2, 8, 6, '#4b7a54', { silhouette: true, silhouetteScale: 1.1, castShadow: false });
    rBush.position.set(rx, 0.38, rz);
    g.add(rBush);
  } else if (cuisineTheme === 'steakhouse') {
    // Industrial-vintage matte-black iron window mullions + wide framed walnut door + warm brass sconces + menu easel!
    const iron = '#2d3036';
    for (const mx of [-openingW * 0.28, 0]) {
      const vMul = createInkBox(0.045, openingH, 0.06, iron, { edges: false, castShadow: false });
      vMul.position.set(mx, openingH / 2 + 0.06, glassPlaneZ + 0.01);
      g.add(vMul);
    }
    const hMul = createInkBox(openingW, 0.045, 0.06, iron, { edges: false, castShadow: false });
    hMul.position.set(0, openingH * 0.52, glassPlaneZ + 0.01);
    g.add(hMul);

    // Wide framed dark-walnut entrance door with brass handle
    const stDoorX = openingW / 2 - 0.44;
    const walnutDoor = createInkBox(0.78, openingH - 0.06, 0.09, '#5a3d2b', { castShadow: false });
    walnutDoor.position.set(stDoorX, openingH / 2 + 0.03, glassPlaneZ + 0.03);
    g.add(walnutDoor);
    const brassHandle = createInkBox(0.035, 0.24, 0.05, '#c49a45', { edges: false, castShadow: false });
    brassHandle.position.set(stDoorX - 0.24, 0.78, glassPlaneZ + 0.09);
    g.add(brassHandle);

    // Twin antique-brass wall sconces with warm golden night glow
    const brassGlassMat = createToonMaterial('#ffe29c', {
      emissive: new THREE.Color('#ffbe52'),
      emissiveIntensity: 0.2,
    });
    warmGlowProps.push({
      mat: brassGlassMat,
      openHex: 0xffe29c,
      closedHex: 0x8f8266,
      baseEmissive: 0.18,
      nightEmissive: 1.25,
    });
    for (const sx of [-1, 1]) {
      const sconceX = sx * (W / 2 - pilasterW / 2);
      const backplate = createInkBox(0.14, 0.34, 0.05, '#c49a45', { castShadow: false });
      backplate.position.set(sconceX, 1.28, D / 2 + 0.03);
      g.add(backplate);
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.22, 10), brassGlassMat);
      lamp.position.set(sconceX, 1.28, D / 2 + 0.09);
      lamp.castShadow = false;
      addInkEdges(lamp, 30, INK_LINE_MAT);
      g.add(lamp);
    }

    // Standing walnut-and-brass menu easel on right sidewalk
    const easelX = W / 2 - 0.38;
    const easelZ = D / 2 + 0.44;
    const easelFrame = createInkBox(0.36, 0.56, 0.05, '#4a3528', { castShadow: false, receiveShadow: false });
    easelFrame.position.set(easelX, 0.46, easelZ);
    easelFrame.rotation.x = -0.18;
    g.add(easelFrame);
    const easelCard = createInkBox(0.28, 0.42, 0.06, '#faf2dc', { edges: false, castShadow: false });
    easelCard.position.set(easelX, 0.47, easelZ + 0.006);
    easelCard.rotation.x = -0.18;
    g.add(easelCard);
    for (const lx of [-0.14, 0.14]) {
      const leg = createInkBox(0.035, 0.36, 0.035, '#2d3036', { edges: false, castShadow: false });
      leg.position.set(easelX + lx, 0.16, easelZ - 0.03);
      g.add(leg);
    }
  } else if (cuisineTheme === 'taiwan-noodle') {
    // Authentic Taipei arcade noodle shop: stainless noodle-boiling cart (白鐵煮麵台) + glass side-dish cabinet (小菜櫃) + folding table & red plastic round stools!
    const cartX = -openingW / 2 + 0.56;
    const cartZ = D / 2 - 0.16;
    const noodleCart = createInkBox(0.96, 0.74, 0.46, '#cfd6db', { castShadow: false, receiveShadow: false });
    noodleCart.position.set(cartX, 0.37, cartZ);
    g.add(noodleCart);
    const cartPot = createInkCylinder(0.16, 0.15, 0.16, 10, '#aeb6bc', { castShadow: false });
    cartPot.position.set(cartX - 0.2, 0.8, cartZ);
    g.add(cartPot);
    const strainer = createInkCylinder(0.055, 0.04, 0.18, 8, '#d4b072', { edges: false, castShadow: false });
    strainer.position.set(cartX - 0.12, 0.94, cartZ);
    strainer.rotation.z = -0.35;
    g.add(strainer);
    const steamPuff = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 6),
      createToonMaterial('#faf6ee', { transparent: true, opacity: 0.45 })
    );
    steamPuff.position.set(cartX - 0.2, 1.02, cartZ);
    steamPuff.castShadow = false;
    g.add(steamPuff);

    // Glass side-dish cabinet (小菜櫃) on cart right side with colorful dish trays
    const cabX = cartX + 0.22;
    const glassCab = createInkBox(0.42, 0.36, 0.34, '#e3f0f5', {
      castShadow: false,
      matOpts: { transparent: true, opacity: 0.55 },
    });
    glassCab.position.set(cabX, 0.92, cartZ);
    g.add(glassCab);
    for (const [dx, col] of [[-0.1, '#d99c52'], [0.02, '#6b9c5a'], [0.12, '#c96b4b']]) {
      const tray = createInkBox(0.1, 0.04, 0.16, col, { edges: false, castShadow: false });
      tray.position.set(cabX + dx, 0.82, cartZ);
      g.add(tray);
    }

    // Compact folding table + 2 classic Taiwanese red plastic round stools (圓凳) under the eaves (z = D/2 + 0.36)
    const ftX = W / 2 - 0.92;
    const ftZ = D / 2 + 0.36;
    const fTop = createInkBox(0.56, 0.04, 0.42, '#cfd6db', { castShadow: false, receiveShadow: false });
    fTop.position.set(ftX, 0.5, ftZ);
    g.add(fTop);
    for (const lx of [-0.22, 0.22]) {
      const fLeg = createInkBox(0.03, 0.48, 0.03, '#7c8288', { edges: false, castShadow: false });
      fLeg.position.set(ftX + lx, 0.24, ftZ);
      g.add(fLeg);
    }
    for (const [sx, col] of [[-0.42, '#c43b30'], [0.42, '#2d629c']]) {
      const stoolTop = createInkCylinder(0.12, 0.12, 0.04, 10, col, { castShadow: false, receiveShadow: false });
      stoolTop.position.set(ftX + sx, 0.32, ftZ);
      g.add(stoolTop);
      const stoolLeg = createInkCylinder(0.09, 0.11, 0.3, 8, col, { edges: false, castShadow: false });
      stoolLeg.position.set(ftX + sx, 0.15, ftZ);
      g.add(stoolLeg);
    }
  } else if (cuisineTheme === 'exotic-casual') {
    // Tasteful, varied international casual restaurant — NO cookie-cutter triangle flags!
    // 1) Warm timber doorframe trim + bold geometric signboard cornice trim
    const winZ = D / 2 - wallT / 2 + 0.036;
    const timber = '#8c5d38';
    const geoCols = ['#cfa038', '#c96f55', '#2d736e'];
    for (let gi = 0; gi < 6; gi++) {
      const gx = -(W - 0.5) / 2 + (gi + 0.5) * ((W - 0.5) / 6);
      const tile = createInkBox(0.28, 0.075, 0.09, geoCols[gi % geoCols.length], {
        edges: false,
        castShadow: false,
      });
      tile.position.set(gx, H + 0.14, D / 2 - 0.02);
      g.add(tile);
    }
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
    // 1) Towering 2F corner-mounted glowing HK neon signboard (unmistakable silhouette!)
    const neonY = H + 0.88;
    const neonZ = D / 2 - 0.18;
    for (const sx of [-0.72, 0.72]) {
      const stanchion = createInkBox(0.06, 0.78, 0.06, '#2b2f34', { castShadow: false, receiveShadow: false });
      stanchion.position.set(sx, H + 0.42, neonZ);
      g.add(stanchion);
    }
    const neonOuter = createInkBox(1.88, 0.68, 0.14, '#1f6e50', { castShadow: false, receiveShadow: false });
    neonOuter.position.set(0, neonY, neonZ);
    g.add(neonOuter);
    const neonGoldTrim = createInkBox(1.74, 0.54, 0.16, '#e8be5a', { edges: false, castShadow: false, receiveShadow: false });
    neonGoldTrim.position.set(0, neonY, neonZ);
    g.add(neonGoldTrim);

    const hkHay = `${store?.name || ''} ${store?.cuisine || ''}`;
    const isTeaHouse = /茶餐廳|飲茶|冰室|點心|港點|茶樓|酒樓/.test(hkHay);
    const hkNeonTex = createSignTexture({
      text: isTeaHouse ? '港式茶餐廳' : '正宗港式燒臘',
      subtext: isTeaHouse ? 'HK CAFE · DIM SUM' : 'ROAST · CANTONESE',
      bgColor: '#fbf3e0',
      textColor: '#b82e24',
      borderColor: '#1f6e50',
      accentColor: '#d99b38',
      width: 384,
      height: 112,
    });
    const hkFaceMat = new THREE.MeshToonMaterial({
      color: 0xffffff,
      map: hkNeonTex || null,
      gradientMap: floorMat.gradientMap,
      emissive: new THREE.Color('#ffdfa0'),
      emissiveMap: hkNeonTex || null,
      emissiveIntensity: 0.14,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    warmGlowProps.push({
      mat: hkFaceMat,
      openHex: 0xffffff,
      closedHex: 0xa8a296,
      baseEmissive: 0.12,
      nightEmissive: 0.95,
    });
    const hkSideMat = createToonMaterial('#1f6e50');
    const neonFace = new THREE.Mesh(
      new THREE.BoxGeometry(1.62, 0.44, 0.18),
      [hkSideMat, hkSideMat, hkSideMat, hkSideMat, hkFaceMat, hkSideMat]
    );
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
    // Traditional wooden vertical-slat transom (格子欄間) above front glass
    const ranmaBar = createInkBox(openingW - 0.04, 0.035, 0.04, '#5a3d28', { edges: false, castShadow: false });
    ranmaBar.position.set(0, openingH - 0.12, D / 2 - wallT / 2 + 0.036);
    g.add(ranmaBar);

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
    const bistroZ = D / 2 + 0.38;

    const tableTop = createInkCylinder(0.24, 0.24, 0.04, 10, '#b88655', {
      castShadow: false,
      receiveShadow: false,
    });
    tableTop.position.set(bistroX, 0.5, bistroZ);
    g.add(tableTop);

    // Compact café sun-umbrella cue tucked cleanly over the bistro table (strictly behind z = -0.52 pedestrians!)
    const umbPole = createInkCylinder(0.018, 0.02, 0.62, 6, '#35383d', { edges: false, castShadow: false });
    umbPole.position.set(bistroX, 0.82, bistroZ);
    g.add(umbPole);
    const umbCanopy = createInkCylinder(0.04, 0.24, 0.12, 8, awningHex, { castShadow: false, receiveShadow: false });
    umbCanopy.position.set(bistroX, 1.13, bistroZ);
    g.add(umbCanopy);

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
    const stripY = H - 0.87;
    const stripZ = D / 2 + 0.67;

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
  } else if (cuisineTheme === 'taipei-classic' && !isMcDonalds) {
    // Clean, authentic Taipei neighborhood eatery: recessed stainless front prep counter + hanging acrylic mini-sign under qilou!
    const prepW = Math.min(1.1, openingW * 0.46);
    const prepCounter = createInkBox(prepW, 0.68, 0.44, '#cfd4d8', { castShadow: false, receiveShadow: false });
    prepCounter.position.set(-openingW / 2 + prepW / 2 + 0.12, 0.42, glassPlaneZ - 0.34);
    g.add(prepCounter);

    // Compact hanging Taipei qilou acrylic mini-sign tucked under the arcade soffit
    const miniSignMat = createToonMaterial('#fbf7eb', {
      emissive: new THREE.Color('#ffebb8'),
      emissiveIntensity: 0.08,
    });
    warmGlowProps.push({
      mat: miniSignMat,
      openHex: 0xfbf7eb,
      closedHex: 0xb5afa3,
      baseEmissive: 0.08,
      nightEmissive: 0.82,
    });
    const miniSign = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.28), miniSignMat);
    miniSign.position.set(-W / 2 + 0.28, openingH - 0.24, D / 2 - 0.22);
    miniSign.castShadow = false;
    addInkEdges(miniSign, 25, INK_LINE_MAT);
    g.add(miniSign);
  }

  // === 8. SIDEWALK POTTED PLANT, CHAIN BRAND LOGO MOUNTS & SELECTION PLINTH ===
  if (!brandCfg?.totem) {
    const plant = createPottedPlant(seed);
    plant.position.set(-W / 2 + 0.24, 0, D / 2 + 0.28);
    g.add(plant);
  }

  const brandGlowMats = [];
  if (cuisineTheme === 'korean-bbq' && !brandCfg) {
    // Crisp rooftop Korean Taegeuk (太極) circular crest medallion above Hanok eaves
    const tgTex = createTaegeukTexture();
    const tgIronMat = createToonMaterial('#25272b');
    const tgFaceMat = new THREE.MeshToonMaterial({
      color: 0xffffff,
      map: tgTex || null,
      gradientMap: floorMat.gradientMap,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tgTex || null,
      emissiveIntensity: 0.14,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    brandGlowMats.push(tgFaceMat);

    const tgBaseY = H + 0.18;
    const tgZ = D / 2 - 0.04;
    const tgMedY = tgBaseY + 0.38;
    for (const sx of [-0.12, 0.12]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.2, 0.045), tgIronMat);
      strut.position.set(sx, tgBaseY + 0.1, tgZ);
      strut.castShadow = false;
      addInkEdges(strut, 25, INK_LINE_MAT);
      g.add(strut);
    }
    const tgRim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 20), tgIronMat);
    tgRim.rotation.x = Math.PI / 2;
    tgRim.position.set(0, tgMedY, tgZ);
    tgRim.castShadow = false;
    addInkEdges(tgRim, 28, INK_LINE_MAT);
    g.add(tgRim);
    const tgDiscGeo = new THREE.CircleGeometry(0.24, 20);
    const tgFront = new THREE.Mesh(tgDiscGeo, tgFaceMat);
    tgFront.position.set(0, tgMedY, tgZ + 0.042);
    tgFront.castShadow = false;
    g.add(tgFront);
    const tgBack = new THREE.Mesh(tgDiscGeo, tgFaceMat);
    tgBack.rotation.y = Math.PI;
    tgBack.position.set(0, tgMedY, tgZ - 0.042);
    tgBack.castShadow = false;
    g.add(tgBack);

    // Traditional Korean 청사초롱 (Cheongsachorong — red-top & blue-bottom) twin lanterns under awning eaves
    for (const sx of [-1, 1]) {
      const lx = sx * (W / 2 - 0.34);
      const lz = D / 2 + 0.44;
      const ly = 1.5;
      const cord = createInkBox(0.025, 0.16, 0.025, '#25272b', { edges: false, castShadow: false });
      cord.position.set(lx, ly + 0.19, lz);
      g.add(cord);

      const topCap = createInkCylinder(0.095, 0.11, 0.035, 10, '#25272b', { castShadow: false });
      topCap.position.set(lx, ly + 0.11, lz);
      g.add(topCap);

      const redMat = createToonMaterial('#c23b32', { emissive: new THREE.Color('#ff7a66'), emissiveIntensity: 0.12 });
      const redBody = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.1, 10), redMat);
      redBody.position.set(lx, ly + 0.05, lz);
      redBody.castShadow = false;
      addInkEdges(redBody, 35, SOFT_INK_LINE_MAT);
      g.add(redBody);
      warmGlowProps.push({ mat: redMat, baseEmissive: 0.12, nightEmissive: 0.9, openHex: 0xc23b32, closedHex: 0x6e3b38 });

      const blueMat = createToonMaterial('#28579e', { emissive: new THREE.Color('#6ea4f5'), emissiveIntensity: 0.12 });
      const blueBody = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.1, 10), blueMat);
      blueBody.position.set(lx, ly - 0.05, lz);
      blueBody.castShadow = false;
      addInkEdges(blueBody, 35, SOFT_INK_LINE_MAT);
      g.add(blueBody);
      warmGlowProps.push({ mat: blueMat, baseEmissive: 0.12, nightEmissive: 0.9, openHex: 0x28579e, closedHex: 0x364761 });

      const botCap = createInkCylinder(0.11, 0.09, 0.035, 10, '#25272b', { castShadow: false });
      botCap.position.set(lx, ly - 0.11, lz);
      g.add(botCap);
    }
  }
  if (brandCfg) {
    // Signature brand color accent strip across front header so chains pop immediately at street level
    const brandBand = createInkBox(W - 0.12, 0.075, 0.06, brandCfg.bg, { edges: false, castShadow: false });
    brandBand.position.set(0, H - headerH + 0.04, D / 2 + 0.01);
    g.add(brandBand);
    const brandHighlight = createInkBox(W * 0.44, 0.032, 0.07, brandCfg.fg, { edges: false, castShadow: false });
    brandHighlight.position.set(0, H - headerH + 0.04, D / 2 + 0.015);
    g.add(brandHighlight);

    const emblemTex = createBrandEmblemTexture(brandKey);
    const ironMat = createToonMaterial('#25272b');
    const emblemFaceMat = new THREE.MeshToonMaterial({
      color: 0xffffff,
      map: emblemTex || null,
      gradientMap: floorMat.gradientMap,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: emblemTex || null,
      emissiveIntensity: 0.18,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    brandGlowMats.push(emblemFaceMat);

    // Mount A: Rooftop Crest Medallion (height & Z tailored to each style's coping/arch/crown)
    const isCircle = brandCfg.shape === 'circle';
    let mountBaseY = H + 0.12;
    let mountZ = D / 2 - 0.09; // +1.56 (world -1.29)
    if (cuisineTheme === 'chinese-banquet') {
      mountBaseY = H + 0.34;
    } else if (cuisineTheme === 'bistro-cafe') {
      mountBaseY = H + 0.92; // clears raised parapet archCrest peak (H + 0.98)
      mountZ = D / 2 - 0.04; // +1.61 (aligned with archCrest)
    } else if (cuisineTheme === 'italian-trattoria') {
      mountBaseY = H + 0.66; // clears raised parapet + tricolor crown (H + 0.65)
      mountZ = D / 2 - 0.04;
    } else if (cuisineTheme === 'thai-seasia') {
      mountBaseY = H + 0.56; // clears compact Thai gable pediment
      mountZ = D / 2 - 0.04;
    } else if (cuisineTheme === 'steakhouse') {
      mountBaseY = H + 0.28; // sits cleanly on matte-black iron & brass cornice
      mountZ = D / 2 - 0.02;
    } else if (cuisineTheme === 'hotpot-large') {
      mountBaseY = H + 0.5; // sits on top of crownBox (H + 0.51)
      mountZ = D / 2 - 0.16; // +1.49 (centered on crownBox)
    }

    const halfH = isCircle ? 0.36 : 0.34;
    const strutH = 0.22;
    for (const sx of [-0.18, 0.18]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.05, strutH, 0.05), ironMat);
      strut.position.set(sx, mountBaseY + strutH / 2 - 0.02, mountZ);
      strut.castShadow = false;
      addInkEdges(strut, 25, INK_LINE_MAT);
      g.add(strut);
    }

    const medY = mountBaseY + 0.14 + halfH;
    if (isCircle) {
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.1, 20), ironMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(0, medY, mountZ);
      rim.castShadow = false;
      addInkEdges(rim, 28, INK_LINE_MAT);
      g.add(rim);

      const discGeo = new THREE.CircleGeometry(0.31, 20);
      const frontDisc = new THREE.Mesh(discGeo, emblemFaceMat);
      frontDisc.position.set(0, medY, mountZ + 0.053);
      frontDisc.castShadow = false;
      g.add(frontDisc);

      const backDisc = new THREE.Mesh(discGeo, emblemFaceMat);
      backDisc.rotation.y = Math.PI;
      backDisc.position.set(0, medY, mountZ - 0.053);
      backDisc.castShadow = false;
      g.add(backDisc);
    } else {
      const sqMed = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.68, 0.1),
        [ironMat, ironMat, ironMat, ironMat, emblemFaceMat, emblemFaceMat]
      );
      sqMed.position.set(0, medY, mountZ);
      sqMed.castShadow = false;
      addInkEdges(sqMed, 22, INK_LINE_MAT);
      g.add(sqMed);
    }

    // Mount B: Front-Left Standing Mini Totem Pylon (fast-service chains only, strictly behind world z = -0.75)
    if (brandCfg.totem) {
      const tx = -W / 2 + 0.3;
      const tz = 1.96; // world z = -2.85 + 1.96 = -0.89 (plinth maxZ = -0.80 < -0.75)
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.08, 0.18), ironMat);
      plinth.position.set(tx, 0.04, tz);
      plinth.castShadow = false;
      addInkEdges(plinth, 22, INK_LINE_MAT);
      g.add(plinth);

      // Height 1.40 above 0.08 plinth = 1.48 total (clears jp-machiya tilted eave & mcdonalds flat canopy)
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.4, 0.12), ironMat);
      pylon.position.set(tx, 0.78, tz);
      pylon.castShadow = false;
      addInkEdges(pylon, 22, INK_LINE_MAT);
      g.add(pylon);

      const faceGeo = new THREE.PlaneGeometry(0.34, 0.34);
      const tFront = new THREE.Mesh(faceGeo, emblemFaceMat);
      tFront.position.set(tx, 1.24, tz + 0.063);
      tFront.castShadow = false;
      g.add(tFront);

      const tBack = new THREE.Mesh(faceGeo, emblemFaceMat);
      tBack.rotation.y = Math.PI;
      tBack.position.set(tx, 1.24, tz - 0.063);
      tBack.castShadow = false;
      g.add(tBack);

      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.3, 0.06, 0.13),
        createToonMaterial(brandCfg.fg)
      );
      stripe.position.set(tx, 0.96, tz);
      stripe.castShadow = false;
      g.add(stripe);

      const lowerPanel = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.66, 0.13),
        createToonMaterial(brandCfg.bg)
      );
      lowerPanel.position.set(tx, 0.5, tz);
      lowerPanel.castShadow = false;
      g.add(lowerPanel);
    }
  }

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

    // Chain brand emblem lightboxes (rooftop medallion + standing totem)
    for (const bm of brandGlowMats) {
      bm.emissiveIntensity = isOpen ? 0.18 + nf * 0.65 : 0.02;
      bm.color.setHex(isOpen ? 0xffffff : 0xc6c1b7);
    }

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
