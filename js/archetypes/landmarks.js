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
  createSignTexture,
} from '../core/toon.js?v=2026.12.21-5';
import { createStreetTree, createRoyalPalm, createYouBikeRack, createBench } from './parts.js?v=2026.12.21-5';

const MRT_GREEN = '#008659';
const MRT_ORANGE = '#f0a61a';
const MRT_RED = '#e3002c';
const MRT_YELLOW = '#f5b800';
const LIBERTY_BLUE = '#1e4e8c';
const LIBERTY_BLUE_LIGHT = '#2761ad';
const MARBLE_WHITE = '#f6f3eb';

/**
 * Helper to tag all non-edge meshes in a landmark with zone metadata for click raycasting.
 */
function tagLandmarkMeshes(group, zone) {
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
 * Create a Phase 1 Taipei MRT Green Line elevated station modeled closely on
 * nh-food.goquite.online's architectural MRT station (西湖站), adapted with
 * Taipei MRT Green Line (#008659) identity and distinct architectural touches per station.
 */
function buildMrtStation(zone, variant) {
  const g = new THREE.Group();
  const W = 10.6;
  const lineColor = zone?.lineColor || zone?.accentColor || MRT_GREEN;
  const winMats = [];
  const signMats = [];
  const lampMats = [];
  const lanternMats = [];

  // Station plaza concrete deck pad (front edge strictly at z = -0.66, clear of back sidewalk pedestrians at z = -0.52 / -0.18!)
  const plaza = createInkBox(W + 0.4, 0.14, 6.64, '#e7dfd0', { castShadow: false });
  plaza.position.set(0, 0.07, -3.98);
  g.add(plaza);

  // Support piers holding elevated concourse & viaduct
  const pierXs = [-3.9, -1.2, 1.5, 4.1];
  for (const px of pierXs) {
    for (const pz of [-5.8, -3.4]) {
      const pier = createInkBox(0.54, 2.55, 0.54, '#cdc5b6');
      pier.position.set(px, 1.32, pz);
      g.add(pier);
    }
  }

  // Concourse deck platform (elevated at y = 2.6; kept strictly in front of MRT viaduct girder at z = -4.925)
  const deck = createInkBox(W - 0.4, 0.42, 2.52, '#ede6d8');
  deck.position.set(0, 2.72, -3.66);
  g.add(deck);

  // Subtle turquoise-tinted underside soffit accent strip matching reference screenshot
  const soffit = createInkBox(W - 0.6, 0.16, 2.35, '#c3d3cf', { edges: false });
  soffit.position.set(0, 2.45, -3.725);
  g.add(soffit);

  // Main upper station hall volume (z ∈ [-4.90, -2.85], leaving the dual-track viaduct z ∈ [-7.475, -4.925] completely open!)
  const hallH = variant === 'gongguan' ? 2.1 : 1.9;
  const hallD = 2.05;
  const hallZ = -3.875;
  const hall = createInkBox(W - 0.9, hallH, hallD, '#f4efe3');
  hall.position.set(0, 2.93 + hallH / 2, hallZ);
  g.add(hall);

  // Glazed concourse windows (glow warmly at night!)
  const winMat = createToonMaterial('#6c7f8c', {
    emissive: new THREE.Color('#ffda8f'),
    emissiveIntensity: 0.05,
  });
  winMats.push(winMat);

  const winCount = 5;
  for (let i = 0; i < winCount; i++) {
    const wx = -3.4 + i * 1.15;
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.92, 0.12), winMat);
    win.position.set(wx, 3.92, -2.84);
    addInkEdges(win, 25, INK_LINE_MAT);
    g.add(win);
  }

  // Side concourse window (centered on front concourse wall, clear of MRT viaduct & trains)
  const sideWin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.92, 1.25), winMat);
  sideWin.position.set((W - 0.9) / 2 + 0.01, 3.92, hallZ);
  addInkEdges(sideWin, 25, INK_LINE_MAT);
  g.add(sideWin);

  // Taipei MRT line-colored signature horizontal fascia band wrapping the concourse hall!
  const greenBand = createInkBox(W - 0.8, 0.24, hallD + 0.1, lineColor, { edges: true, threshold: 30 });
  greenBand.position.set(0, 2.93 + hallH - 0.26, hallZ);
  g.add(greenBand);

  // Distinct station architectural flavor!
  if (variant === 'cksm') {
    // 中正紀念堂站 (G10 / R08 Interchange): Red Line thin accent stripe + white marble columns + Nanmen Market signpost!
    const redBand = createInkBox(W - 0.8, 0.1, hallD + 0.12, MRT_RED, { edges: false });
    redBand.position.set(0, 2.93 + hallH - 0.44, hallZ);
    g.add(redBand);

    // White marble-toned classical column wraps & capitals on front support piers
    for (const px of pierXs) {
      const colShaft = createInkBox(0.62, 2.38, 0.62, MARBLE_WHITE);
      colShaft.position.set(px, 1.32, -3.4);
      g.add(colShaft);

      const colBase = createInkBox(0.76, 0.24, 0.76, '#eae5d8');
      colBase.position.set(px, 0.26, -3.4);
      g.add(colBase);

      const colCap = createInkBox(0.76, 0.2, 0.76, '#eae5d8');
      colCap.position.set(px, 2.42, -3.4);
      g.add(colCap);
    }

    // Nanmen Market (南門市場) editorial directional signpost on front-right plaza
    const nmSignW = 1.95;
    const nmSignH = 0.68;
    const nmTexH = 160;
    const nmTex = createSignTexture({
      text: '南門市場',
      subtext: 'NANMEN MARKET · 2號出口',
      badgeText: '市場',
      badgeBg: '#b83b2a',
      badgeColor: '#ffffff',
      bgColor: '#fbf7ee',
      textColor: '#1a1a1a',
      borderColor: '#1a1a1a',
      accentColor: '#b83b2a',
      width: Math.round(nmTexH * (nmSignW / nmSignH)),
      height: nmTexH,
      align: 'left',
    });
    const nmSignMat = new THREE.MeshToonMaterial({
      color: 0xffffff,
      map: nmTex || null,
      gradientMap: winMat.gradientMap,
      emissive: new THREE.Color('#ffefc7'),
      emissiveMap: nmTex || null,
      emissiveIntensity: 0.08,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    signMats.push(nmSignMat);

    const nmPost = createInkCylinder(0.055, 0.065, 1.78, 8, '#363d42');
    nmPost.position.set(3.25, 1.03, -1.68);
    g.add(nmPost);

    const nmBase = createInkCylinder(0.18, 0.22, 0.12, 8, MARBLE_WHITE);
    nmBase.position.set(3.25, 0.2, -1.68);
    g.add(nmBase);

    const nmFrameMat = createToonMaterial('#fbf7ee');
    const nmBoard = new THREE.Mesh(
      new THREE.BoxGeometry(nmSignW, nmSignH, 0.1),
      [nmFrameMat, nmFrameMat, nmFrameMat, nmFrameMat, nmSignMat, nmFrameMat]
    );
    nmBoard.position.set(3.25, 1.82, -1.68);
    addInkEdges(nmBoard, 20, INK_LINE_MAT);
    g.add(nmBoard);
  } else if (variant === 'guting') {
    // 古亭站 (G09 / O05 Interchange): secondary Orange Line thin accent stripe!
    const orangeBand = createInkBox(W - 0.8, 0.1, hallD + 0.12, MRT_ORANGE, { edges: false });
    orangeBand.position.set(0, 2.93 + hallH - 0.44, hallZ);
    g.add(orangeBand);
  } else if (variant === 'taipower') {
    // 台電大樓站 (G08): modernist warm terracotta brick accent plinths!
    for (const px of [-3.9, 4.1]) {
      const brickWrap = createInkBox(0.68, 1.1, 0.68, '#b96548');
      brickWrap.position.set(px, 0.62, -3.4);
      g.add(brickWrap);
    }
  } else if (variant === 'gongguan') {
    // 公館站 (G07): welcoming vaulted green entrance arch trim on plaza level!
    const archBar = createInkBox(3.4, 0.22, 0.32, lineColor);
    archBar.position.set(0.6, 2.28, -2.55);
    g.add(archBar);
    for (const ax of [-1.0, 2.2]) {
      const col = createInkBox(0.24, 2.25, 0.26, '#e7dfd0');
      col.position.set(ax, 1.15, -2.55);
      g.add(col);
    }
  } else if (variant === 'wanlong') {
    // 萬隆站 (G06): lush Wenshan neighborhood greenery planters & warm timber soffit accents!
    const addPlanterBox = (px, py, pz, pw, pd, foliageSeed) => {
      const box = createInkBox(pw, 0.44, pd, '#d8cab4');
      box.position.set(px, py + 0.22, pz);
      g.add(box);

      const rim = createInkBox(pw + 0.08, 0.08, pd + 0.08, '#ebe2d1');
      rim.position.set(px, py + 0.45, pz);
      g.add(rim);

      const soil = createInkBox(pw - 0.12, 0.06, pd - 0.12, '#695340', { edges: false });
      soil.position.set(px, py + 0.47, pz);
      g.add(soil);

      const greens = ['#5a8f46', '#72a858', '#4a7a3b'];
      const puffCount = Math.max(2, Math.round(pw * 2.1));
      for (let k = 0; k < puffCount; k++) {
        const t = puffCount === 1 ? 0 : k / (puffCount - 1) - 0.5;
        const r = 0.24 + ((k + foliageSeed) % 3) * 0.045;
        const puff = createInkSphere(r, 10, 8, greens[(k + foliageSeed) % greens.length]);
        puff.scale.set(1.1, 0.85, 1.0);
        puff.position.set(
          px + t * (pw - 0.42),
          py + 0.62 + ((k + foliageSeed) % 2) * 0.08,
          pz + (((k + foliageSeed) % 2) * 0.08 - 0.04)
        );
        g.add(puff);
      }
    };

    // Front plaza neighborhood planters (left & right of YouBike rack, strictly inside plaza z <= -0.66 and clear of stairZ)
    addPlanterBox(-3.65, 0.14, -1.02, 1.85, 0.62, 0);
    addPlanterBox(3.15, 0.14, -1.16, 1.65, 0.72, 2);

    // Concourse balcony greenery troughs overlooking Roosevelt Rd Sec. 5 (clear of upper stair landing)
    addPlanterBox(0.55, 2.93, -2.62, 2.05, 0.4, 1);

    // Secondary Wenshan hillside tree on right-side plaza
    const sideTree = createStreetTree(1);
    sideTree.position.set(4.68, 0.14, -2.55);
    g.add(sideTree);
  } else if (variant === 'jingmei') {
    // 景美站 (G05): miniature Jingmei Night Market illuminated red-gold archway & warm lanterns!
    const archGroup = new THREE.Group();
    archGroup.position.set(3.75, 0.14, -1.32);

    const ARCH_RED = '#c2362a';
    const ARCH_DARK_RED = '#9e261d';
    const ARCH_GOLD = '#eab949';
    const ARCH_STONE = '#e8dfd0';

    // Twin traditional vermilion archway columns with stone plinths & gold collars
    for (const side of [-1, 1]) {
      const colX = side * 1.02;
      const plinth = createInkBox(0.38, 0.3, 0.38, ARCH_STONE);
      plinth.position.set(colX, 0.15, 0);
      archGroup.add(plinth);

      const col = createInkCylinder(0.11, 0.125, 2.22, 10, ARCH_RED);
      col.position.set(colX, 1.4, 0);
      archGroup.add(col);

      const collar = createInkCylinder(0.145, 0.145, 0.12, 10, ARCH_GOLD);
      collar.position.set(colX, 2.38, 0);
      archGroup.add(collar);
    }

    // Ornate double-tier red-gold lintel & upturned eave roof
    const lowerBeam = createInkBox(2.42, 0.22, 0.34, ARCH_RED);
    lowerBeam.position.set(0, 2.48, 0);
    archGroup.add(lowerBeam);

    const goldTrim = createInkBox(2.56, 0.08, 0.4, ARCH_GOLD);
    goldTrim.position.set(0, 2.63, 0);
    archGroup.add(goldTrim);

    const upperRoof = createInkBox(2.86, 0.18, 0.62, ARCH_DARK_RED);
    upperRoof.position.set(0, 3.22, 0);
    archGroup.add(upperRoof);

    const roofRidge = createInkBox(2.96, 0.1, 0.2, ARCH_GOLD);
    roofRidge.position.set(0, 3.35, 0);
    archGroup.add(roofRidge);

    for (const side of [-1, 1]) {
      const eaveTip = createInkBox(0.36, 0.1, 0.56, ARCH_GOLD);
      eaveTip.position.set(side * 1.52, 3.28, 0);
      eaveTip.rotation.z = side * 0.28;
      archGroup.add(eaveTip);
    }

    // Illuminated high-DPI "景美夜市" archway signboard
    const jmSignW = 2.08;
    const jmSignH = 0.56;
    const jmTexH = 160;
    const jmTex = createSignTexture({
      text: '景美夜市',
      subtext: 'JINGMEI NIGHT MARKET',
      badgeText: '夜市',
      badgeBg: '#eab949',
      badgeColor: '#5c1510',
      bgColor: '#b52a20',
      textColor: '#fff6dc',
      borderColor: '#eab949',
      accentColor: '#eab949',
      width: Math.round(jmTexH * (jmSignW / jmSignH)),
      height: jmTexH,
      align: 'left',
    });
    const jmSignMat = new THREE.MeshToonMaterial({
      color: 0xffffff,
      map: jmTex || null,
      gradientMap: winMat.gradientMap,
      emissive: new THREE.Color('#ffcf75'),
      emissiveMap: jmTex || null,
      emissiveIntensity: 0.12,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    signMats.push(jmSignMat);

    const jmFrameMat = createToonMaterial(ARCH_DARK_RED);
    const jmSign = new THREE.Mesh(
      new THREE.BoxGeometry(jmSignW, jmSignH, 0.16),
      [jmFrameMat, jmFrameMat, jmFrameMat, jmFrameMat, jmSignMat, jmFrameMat]
    );
    jmSign.position.set(0, 2.89, 0.04);
    addInkEdges(jmSign, 20, INK_LINE_MAT);
    archGroup.add(jmSign);

    // Warm hanging red-gold lanterns glowing vividly at night!
    const lanternMat = createToonMaterial('#e64532', {
      emissive: new THREE.Color('#ff9d3b'),
      emissiveIntensity: 0.16,
    });
    lanternMats.push(lanternMat);

    for (const lx of [-0.74, -0.25, 0.25, 0.74]) {
      const cord = createInkBox(0.03, 0.2, 0.03, '#2b2420', { edges: false });
      cord.position.set(lx, 2.3, 0.08);
      archGroup.add(cord);

      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.145, 10, 8), lanternMat);
      orb.scale.set(0.95, 1.22, 0.95);
      orb.position.set(lx, 2.08, 0.08);
      addInkEdges(orb, 35, SOFT_INK_LINE_MAT);
      archGroup.add(orb);

      const capTop = createInkCylinder(0.06, 0.08, 0.05, 8, ARCH_GOLD);
      capTop.position.set(lx, 2.24, 0.08);
      archGroup.add(capTop);

      const capBot = createInkCylinder(0.07, 0.05, 0.05, 8, ARCH_GOLD);
      capBot.position.set(lx, 1.92, 0.08);
      archGroup.add(capBot);
    }

    g.add(archGroup);
  } else if (variant === 'dapinglin') {
    // 大坪林站 (G04 / Y07 Interchange): Green Line × Circular Yellow Line dual fascia + Y07 badge + warm timber entrance!
    const yellowBand = createInkBox(W - 0.8, 0.14, hallD + 0.14, MRT_YELLOW, { edges: false });
    yellowBand.position.set(0, 2.93 + hallH - 0.46, hallZ);
    g.add(yellowBand);

    // Dual-line transfer badge plaque (G04 | Y07 環狀線轉乘) on left front concourse
    const ySignW = 2.15;
    const ySignH = 0.62;
    const yTex = createSignTexture({
      text: '環狀線轉乘',
      subtext: 'G04 × Y07 TRANSFER',
      badgeText: 'Y07',
      badgeBg: MRT_YELLOW,
      badgeColor: '#1a1a1a',
      bgColor: '#fbf8f0',
      textColor: '#1a1a1a',
      borderColor: '#1a1a1a',
      accentColor: MRT_YELLOW,
      width: Math.round(160 * (ySignW / ySignH)),
      height: 160,
      align: 'left',
    });
    const ySignMat = new THREE.MeshToonMaterial({
      color: 0xffffff,
      map: yTex || null,
      gradientMap: winMat.gradientMap,
      emissive: new THREE.Color('#fff0c0'),
      emissiveMap: yTex || null,
      emissiveIntensity: 0.08,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    signMats.push(ySignMat);
    const yFrameMat = createToonMaterial('#fbf8f0');
    const yBadge = new THREE.Mesh(
      new THREE.BoxGeometry(ySignW, ySignH, 0.1),
      [yFrameMat, yFrameMat, yFrameMat, yFrameMat, ySignMat, yFrameMat]
    );
    yBadge.position.set(-1.35, 3.82, -2.76);
    addInkEdges(yBadge, 20, INK_LINE_MAT);
    g.add(yBadge);

    // Modern Xindian glass-and-warm-timber transfer concourse entrance + yellow highlight column on right plaza
    const timberBeam = createInkBox(2.35, 0.2, 0.34, '#b5834e');
    timberBeam.position.set(3.25, 2.24, -2.55);
    g.add(timberBeam);
    const yellowCol = createInkBox(0.28, 2.18, 0.3, MRT_YELLOW);
    yellowCol.position.set(2.18, 1.15, -2.55);
    g.add(yellowCol);
    const timberCol = createInkBox(0.26, 2.18, 0.28, '#b5834e');
    timberCol.position.set(4.32, 1.15, -2.55);
    g.add(timberCol);
  } else if (variant === 'qizhang') {
    // 七張站 (G03): modern Yulon/urban-living cedar wood-slat entrance frame & lush neighborhood planter!
    const cedarBeam = createInkBox(2.45, 0.22, 0.36, '#b88450');
    cedarBeam.position.set(3.25, 2.26, -2.55);
    g.add(cedarBeam);
    const steelTrim = createInkBox(2.5, 0.06, 0.38, '#343a40', { edges: false });
    steelTrim.position.set(3.25, 2.12, -2.55);
    g.add(steelTrim);
    for (const sx of [2.15, 2.38, 4.12, 4.35]) {
      const slat = createInkBox(0.09, 2.12, 0.18, '#c4925e');
      slat.position.set(sx, 1.14, -2.55);
      g.add(slat);
    }

    // Warm limestone + cedar front-left plaza planter (strictly inside plaza z <= -0.66 and clear of stairZ)
    const qBox = createInkBox(1.85, 0.42, 0.6, '#ded3c0');
    qBox.position.set(-3.65, 0.35, -1.02);
    g.add(qBox);
    const qTrim = createInkBox(1.91, 0.08, 0.66, '#b88450');
    qTrim.position.set(-3.65, 0.57, -1.02);
    g.add(qTrim);
    const qGreens = ['#5b8f48', '#72a659', '#4c7c3d'];
    for (let k = 0; k < 3; k++) {
      const puff = createInkSphere(0.24 + (k % 2) * 0.04, 10, 8, qGreens[k]);
      puff.scale.set(1.12, 0.86, 1.0);
      puff.position.set(-4.22 + k * 0.57, 0.76 + (k % 2) * 0.06, -1.02);
      g.add(puff);
    }
  } else if (variant === 'xindian-office') {
    // 新店區公所站 (G02): civic terracotta/stone pier plinths, fascia trim, community bulletin board & planter!
    const civicTrim = createInkBox(W - 0.8, 0.1, hallD + 0.12, '#c27154', { edges: false });
    civicTrim.position.set(0, 2.93 + hallH - 0.44, hallZ);
    g.add(civicTrim);

    for (const px of [-3.9, 1.5, 4.1]) {
      const plinth = createInkBox(0.68, 0.96, 0.68, '#b86448');
      plinth.position.set(px, 0.62, -3.4);
      g.add(plinth);
      const stoneCap = createInkBox(0.74, 0.12, 0.74, '#e3dbcc');
      stoneCap.position.set(px, 1.14, -3.4);
      g.add(stoneCap);
    }

    // Tidy community civic bulletin board on front-right plaza (z = -1.48, clear of YouBike & tree)
    const bbX = 3.15;
    const bbZ = -1.48;
    for (const dx of [-0.52, 0.52]) {
      const post = createInkCylinder(0.038, 0.042, 1.56, 8, '#3f3b38');
      post.position.set(bbX + dx, 0.92, bbZ);
      g.add(post);
    }
    const bbFrame = createInkBox(1.32, 0.94, 0.11, '#3f3b38');
    bbFrame.position.set(bbX, 1.38, bbZ);
    g.add(bbFrame);
    const bbHeader = createInkBox(1.24, 0.16, 0.13, '#b86448', { edges: false });
    bbHeader.position.set(bbX, 1.74, bbZ);
    g.add(bbHeader);
    const bbCork = createInkBox(1.2, 0.66, 0.12, '#9c7a56', { edges: false });
    bbCork.position.set(bbX, 1.3, bbZ);
    g.add(bbCork);
    const noteSpecs = [
      [-0.36, 1.36, 0.28, 0.34, '#faf6ec'],
      [0.0, 1.32, 0.32, 0.4, '#f5e2a8'],
      [0.36, 1.38, 0.26, 0.3, '#d9e6df'],
    ];
    for (const [nx, ny, nw, nh, col] of noteSpecs) {
      const note = createInkBox(nw, nh, 0.025, col, { edges: false, castShadow: false });
      note.position.set(bbX + nx, ny, bbZ + 0.068);
      g.add(note);
    }

    // Low civic stone planter on front-left plaza (clear of stairZ & sidewalk)
    const cBox = createInkBox(1.75, 0.4, 0.6, '#dcd4c4');
    cBox.position.set(-3.65, 0.34, -1.02);
    g.add(cBox);
    const cTrim = createInkBox(1.81, 0.07, 0.66, '#b86448');
    cTrim.position.set(-3.65, 0.55, -1.02);
    g.add(cTrim);
    for (let k = 0; k < 3; k++) {
      const shrub = createInkSphere(0.23 + (k === 1 ? 0.05 : 0), 10, 8, k === 1 ? '#649650' : '#538246');
      shrub.scale.set(1.1, 0.85, 1.0);
      shrub.position.set(-4.18 + k * 0.53, 0.74, -1.02);
      g.add(shrub);
    }
  } else if (variant === 'xindian') {
    // 新店站 (G01 · 碧潭): Terminal centerpiece — Bitan Suspension Bridge & Xindian River waterfront + Guangming St lanterns!
    const bitanGroup = new THREE.Group();
    bitanGroup.position.set(3.55, 0.14, -1.62); // x ∈ [2.0, 5.1], z ∈ [-2.40, -0.84] — 100% clear of viaduct & plaza front (-0.66)!

    // Low stylized Xindian River waterfront stone basin + muted teal-blue water strip
    const basinRim = createInkBox(3.04, 0.12, 1.52, '#dcd4c4', { castShadow: false });
    basinRim.position.set(0, 0.06, 0);
    bitanGroup.add(basinRim);

    const riverWater = createInkBox(2.84, 0.07, 1.32, '#4f95a6', { edges: false, castShadow: false });
    riverWater.position.set(0, 0.1, 0);
    bitanGroup.add(riverWater);

    for (const [wx, wz, wl] of [[-0.65, -0.28, 0.78], [0.42, 0.18, 0.92], [-0.2, 0.38, 0.64]]) {
      const ripple = createInkBox(wl, 0.015, 0.045, '#c9e4eb', { edges: false, castShadow: false });
      ripple.position.set(wx, 0.142, wz);
      bitanGroup.add(ripple);
    }

    // Miniature Bitan Suspension Bridge (碧潭吊橋): twin arched towers, suspended timber deck & catenary cables
    const towerXs = [-1.05, 1.05];
    const towerH = 1.48;
    const deckY = 0.58;
    for (const tx of towerXs) {
      for (const tz of [-0.24, 0.24]) {
        const leg = createInkBox(0.13, towerH, 0.13, '#efe8d8');
        leg.position.set(tx, 0.12 + towerH / 2, tz);
        bitanGroup.add(leg);
      }
      const portalBeam = createInkBox(0.14, 0.14, 0.64, '#efe8d8');
      portalBeam.position.set(tx, 0.12 + towerH - 0.14, 0);
      bitanGroup.add(portalBeam);
      const towerCap = createInkBox(0.18, 0.08, 0.7, '#3d7a6e');
      towerCap.position.set(tx, 0.12 + towerH + 0.04, 0);
      bitanGroup.add(towerCap);
    }

    // Suspended pedestrian bridge deck + light side railings
    const bridgeDeck = createInkBox(2.54, 0.08, 0.44, '#c49a6c');
    bridgeDeck.position.set(0, deckY, 0);
    bitanGroup.add(bridgeDeck);
    for (const rz of [-0.2, 0.2]) {
      const rail = createInkBox(2.5, 0.04, 0.035, '#f2ebdc', { edges: false, castShadow: false });
      rail.position.set(0, deckY + 0.18, rz);
      bitanGroup.add(rail);
    }

    // Graceful catenary suspension cables & vertical suspender rods
    const cablePts = [];
    const cableSegs = 12;
    const topY = 0.12 + towerH - 0.04;
    const sagY = deckY + 0.28;
    for (const cz of [-0.22, 0.22]) {
      for (let i = 0; i < cableSegs; i++) {
        const t0 = i / cableSegs;
        const t1 = (i + 1) / cableSegs;
        const u0 = t0 * 2 - 1;
        const u1 = t1 * 2 - 1;
        const x0 = u0 * 1.05;
        const x1 = u1 * 1.05;
        const y0 = sagY + (topY - sagY) * (u0 * u0);
        const y1 = sagY + (topY - sagY) * (u1 * u1);
        cablePts.push(x0, y0, cz, x1, y1, cz);
      }
      // Vertical suspenders
      for (const sx of [-0.72, -0.36, 0, 0.36, 0.72]) {
        const u = sx / 1.05;
        const cy = sagY + (topY - sagY) * (u * u);
        cablePts.push(sx, deckY + 0.04, cz, sx, cy, cz);
      }
    }
    const cableGeo = new THREE.BufferGeometry();
    cableGeo.setAttribute('position', new THREE.Float32BufferAttribute(cablePts, 3));
    const cables = new THREE.LineSegments(cableGeo, INK_LINE_MAT);
    cables.raycast = () => {};
    bitanGroup.add(cables);

    // Compact "碧潭 BITAN" editorial waterfront plaque on front rim (z = +0.72 -> world z = -0.90)
    const btSignW = 1.04;
    const btSignH = 0.34;
    const btTex = createSignTexture({
      text: '碧潭風景區',
      subtext: 'BITAN WATERFRONT',
      badgeText: '碧潭',
      badgeBg: '#2e6f7d',
      badgeColor: '#ffffff',
      bgColor: '#fbf7ee',
      textColor: '#1a1a1a',
      borderColor: '#1a1a1a',
      accentColor: '#2e6f7d',
      width: Math.round(128 * (btSignW / btSignH)),
      height: 128,
      align: 'left',
    });
    const btSignMat = new THREE.MeshToonMaterial({
      color: 0xffffff,
      map: btTex || null,
      gradientMap: winMat.gradientMap,
      emissive: new THREE.Color('#fff0c8'),
      emissiveMap: btTex || null,
      emissiveIntensity: 0.08,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    signMats.push(btSignMat);
    const btFrameMat = createToonMaterial('#fbf7ee');
    const btPlaque = new THREE.Mesh(
      new THREE.BoxGeometry(btSignW, btSignH, 0.07),
      [btFrameMat, btFrameMat, btFrameMat, btFrameMat, btSignMat, btFrameMat]
    );
    btPlaque.position.set(0, 0.3, 0.72);
    btPlaque.castShadow = false;
    addInkEdges(btPlaque, 22, INK_LINE_MAT);
    bitanGroup.add(btPlaque);

    g.add(bitanGroup);

    // Warm Guangming St (光明街) hanging lanterns under front-right concourse soffit (glow warmly at night!)
    const gmLanternMat = createToonMaterial('#df5536', {
      emissive: new THREE.Color('#ffaa44'),
      emissiveIntensity: 0.16,
    });
    lanternMats.push(gmLanternMat);
    const gmRail = createInkBox(1.8, 0.05, 0.05, '#3b332d', { edges: false, castShadow: false });
    gmRail.position.set(3.55, 2.46, -2.56);
    g.add(gmRail);
    for (const lx of [2.95, 3.55, 4.15]) {
      const cord = createInkBox(0.025, 0.16, 0.025, '#2b2420', { edges: false, castShadow: false });
      cord.position.set(lx, 2.38, -2.56);
      g.add(cord);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 8), gmLanternMat);
      orb.scale.set(0.95, 1.2, 0.95);
      orb.position.set(lx, 2.18, -2.56);
      orb.castShadow = false;
      addInkEdges(orb, 35, SOFT_INK_LINE_MAT);
      g.add(orb);
      const cap = createInkCylinder(0.055, 0.065, 0.04, 8, '#eab949', { castShadow: false });
      cap.position.set(lx, 2.32, -2.56);
      g.add(cap);
    }
  } else if (variant === 'zhongshan') {
    // 中山站 (G14 / R11 Interchange): Red Line thin accent stripe + Linear Park (心中山線形公園) sculptural wood pergola & boutique glass!
    const redBand = createInkBox(W - 0.8, 0.1, hallD + 0.12, MRT_RED, { edges: false });
    redBand.position.set(0, 2.93 + hallH - 0.44, hallZ);
    g.add(redBand);

    const pergGroup = new THREE.Group();
    pergGroup.position.set(3.55, 0.14, -1.66); // x ∈ [2.20, 4.90], z ∈ [-2.38, -0.82] — 100% clear of viaduct & plaza front (-0.66)

    // 4 sculptural steel-and-cedar pergola portal ribs
    for (const rx of [-1.15, -0.38, 0.38, 1.15]) {
      for (const rz of [-0.56, 0.48]) {
        const post = createInkBox(0.085, 2.02, 0.085, '#363a40');
        post.position.set(rx, 1.01, rz);
        pergGroup.add(post);
      }
      const archBeam = createInkBox(0.11, 0.14, 1.24, '#b88450');
      archBeam.position.set(rx, 2.06, -0.04);
      archBeam.rotation.x = 0.08;
      pergGroup.add(archBeam);
    }
    // Longitudinal warm-cedar louver slats across pergola roof
    for (const lz of [-0.46, -0.18, 0.1, 0.38]) {
      const slat = createInkBox(2.58, 0.065, 0.08, '#c99863', { castShadow: false });
      slat.position.set(0, 2.15 + (-lz * 0.07), lz);
      pergGroup.add(slat);
    }
    // Sleek boutique glass showcase panel along pergola rear
    const glassFrame = createInkBox(2.24, 1.48, 0.08, '#2f343a', { castShadow: false });
    glassFrame.position.set(0, 0.84, -0.58);
    pergGroup.add(glassFrame);
    const glassPane = createInkBox(2.08, 1.32, 0.095, '#d5e6eb', {
      edges: false,
      castShadow: false,
      matOpts: { transparent: true, opacity: 0.48 },
    });
    glassPane.position.set(0, 0.84, -0.58);
    pergGroup.add(glassPane);
    const glowBarMat = new THREE.MeshBasicMaterial({ color: 0xf7eed6 });
    lampMats.push(glowBarMat);
    const glowBar = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.055, 0.1), glowBarMat);
    glowBar.position.set(0, 1.48, -0.56);
    pergGroup.add(glowBar);

    // Lush Linear Park front planter box tucked cleanly along pergola front edge (z = +0.58 -> world -1.08, maxZ -0.86)
    const lpBox = createInkBox(2.16, 0.36, 0.44, '#e2dcd0');
    lpBox.position.set(0, 0.18, 0.58);
    pergGroup.add(lpBox);
    const lpTrim = createInkBox(2.22, 0.065, 0.48, '#b88450');
    lpTrim.position.set(0, 0.37, 0.58);
    pergGroup.add(lpTrim);
    const lpGreens = ['#588c48', '#72a659', '#4a7a3b', '#669b52'];
    for (let k = 0; k < 4; k++) {
      const puff = createInkSphere(0.19 + (k % 2) * 0.035, 10, 8, lpGreens[k]);
      puff.scale.set(1.12, 0.84, 0.96);
      puff.position.set(-0.78 + k * 0.52, 0.52 + (k % 2) * 0.05, 0.58);
      pergGroup.add(puff);
    }
    g.add(pergGroup);
  } else if (variant === 'beimen') {
    // 北門站 (G13): Heritage Taipei North Gate (承恩門) miniature red-brick arched fortress + hip tile roof + warm lanterns!
    const gateGroup = new THREE.Group();
    gateGroup.position.set(3.55, 0.14, -1.62); // x ∈ [2.21, 4.89], z ∈ [-2.43, -0.81] — 100% clear of viaduct & plaza front (-0.66)

    // Dressed stone fortress base
    const stoneBase = createInkBox(2.46, 0.9, 1.38, '#c9c0b0');
    stoneBase.position.set(0, 0.45, 0);
    gateGroup.add(stoneBase);

    // Recessed dark arched gateway portal on front (+Z) face
    const archVoid = createInkBox(0.66, 0.54, 0.12, '#332c28', { castShadow: false });
    archVoid.position.set(0, 0.27, 0.66);
    gateGroup.add(archVoid);
    const archTopGeo = new THREE.CylinderGeometry(0.33, 0.33, 0.12, 12, 1, false, 0, Math.PI);
    archTopGeo.rotateZ(Math.PI / 2);
    archTopGeo.rotateY(Math.PI / 2);
    const archTop = new THREE.Mesh(archTopGeo, createToonMaterial('#332c28'));
    archTop.position.set(0, 0.54, 0.66);
    archTop.castShadow = false;
    gateGroup.add(archTop);

    // Carved stone header plaque "承恩門" above the arch
    const bmTex = createSignTexture({
      text: '承恩門',
      bgColor: '#efe7d8',
      textColor: '#2a221d',
      borderColor: '#5c4c3e',
      width: 224,
      height: 88,
    });
    const bmSignMat = new THREE.MeshToonMaterial({
      color: 0xffffff,
      map: bmTex || null,
      gradientMap: winMat.gradientMap,
      emissive: new THREE.Color('#ffefc7'),
      emissiveMap: bmTex || null,
      emissiveIntensity: 0.08,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    signMats.push(bmSignMat);
    const bmFrameMat = createToonMaterial('#efe7d8');
    const bmPlaque = new THREE.Mesh(
      new THREE.BoxGeometry(0.64, 0.24, 0.06),
      [bmFrameMat, bmFrameMat, bmFrameMat, bmFrameMat, bmSignMat, bmFrameMat]
    );
    bmPlaque.position.set(0, 0.82, 0.71);
    bmPlaque.castShadow = false;
    addInkEdges(bmPlaque, 22, INK_LINE_MAT);
    gateGroup.add(bmPlaque);

    // Heritage red-brick upper watchtower fortress + defensive embrasure windows
    const brickFort = createInkBox(2.24, 0.84, 1.2, '#a84434');
    brickFort.position.set(0, 1.32, 0);
    gateGroup.add(brickFort);
    const cornice = createInkBox(2.38, 0.1, 1.32, '#e8dfd0');
    cornice.position.set(0, 0.93, 0);
    gateGroup.add(cornice);
    for (const wx of [-0.66, 0, 0.66]) {
      const wTrim = createInkBox(0.3, 0.36, 0.06, '#efe7d8', { castShadow: false });
      wTrim.position.set(wx, 1.34, 0.61);
      gateGroup.add(wTrim);
      const wDark = createInkBox(0.2, 0.26, 0.08, '#2e2825', { edges: false, castShadow: false });
      wDark.position.set(wx, 1.34, 0.62);
      gateGroup.add(wDark);
    }

    // Traditional dark-gray hip tile roof (廡殿頂)
    const roofEave = createInkBox(2.64, 0.16, 1.56, '#3d434a');
    roofEave.position.set(0, 1.82, 0);
    gateGroup.add(roofEave);
    const roofMid = createInkBox(2.14, 0.26, 1.12, '#474e56');
    roofMid.position.set(0, 2.02, 0);
    gateGroup.add(roofMid);
    const roofTop = createInkBox(1.44, 0.22, 0.6, '#3d434a');
    roofTop.position.set(0, 2.24, 0);
    gateGroup.add(roofTop);
    const ridge = createInkBox(1.56, 0.1, 0.16, '#e6dfd0');
    ridge.position.set(0, 2.38, 0);
    gateGroup.add(ridge);

    // Twin warm heritage lanterns flanking the arched portal
    const bmLanternMat = createToonMaterial('#e04b34', {
      emissive: new THREE.Color('#ffaa44'),
      emissiveIntensity: 0.16,
    });
    lanternMats.push(bmLanternMat);
    for (const lx of [-0.56, 0.56]) {
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), bmLanternMat);
      orb.scale.set(0.95, 1.2, 0.95);
      orb.position.set(lx, 0.72, 0.74);
      orb.castShadow = false;
      addInkEdges(orb, 35, SOFT_INK_LINE_MAT);
      gateGroup.add(orb);
    }
    g.add(gateGroup);
  } else if (variant === 'ximen') {
    // 西門站 (G12 / BL11 Interchange): Blue Line thin accent stripe + iconic Red House (西門紅樓) + 6-color rainbow plaza tile!
    const blueBand = createInkBox(W - 0.8, 0.1, hallD + 0.12, '#0070bd', { edges: false });
    blueBand.position.set(0, 2.93 + hallH - 0.44, hallZ);
    g.add(blueBand);

    const rhGroup = new THREE.Group();
    rhGroup.position.set(3.55, 0.14, -1.86); // x ∈ [2.35, 4.75], z ∈ [-3.06, -0.78] — strictly clear of viaduct & plaza front (-0.66)

    // Octagonal red-brick drum + cream heritage cornice bands
    const octDrum = createInkCylinder(0.92, 0.96, 1.52, 8, '#a63d2f');
    octDrum.position.set(0, 0.76, -0.06);
    rhGroup.add(octDrum);
    for (const cy of [0.74, 1.52]) {
      const band = createInkCylinder(0.99, 0.99, 0.09, 8, '#efe7d8');
      band.position.set(0, cy, -0.06);
      rhGroup.add(band);
    }

    // Front classical portico + triangular pediment (山牆) + arched doorway
    const portico = createInkBox(1.12, 1.46, 0.44, '#a63d2f');
    portico.position.set(0, 0.73, 0.56);
    rhGroup.add(portico);
    const doorVoid = createInkBox(0.42, 0.64, 0.08, '#332824', { castShadow: false });
    doorVoid.position.set(0, 0.32, 0.76);
    rhGroup.add(doorVoid);
    // Stepped cream triangular pediment above portico
    const ped1 = createInkBox(1.24, 0.12, 0.5, '#f2ead9');
    ped1.position.set(0, 1.52, 0.56);
    rhGroup.add(ped1);
    const ped2 = createInkBox(0.86, 0.14, 0.44, '#f2ead9');
    ped2.position.set(0, 1.65, 0.56);
    rhGroup.add(ped2);
    const ped3 = createInkBox(0.44, 0.14, 0.38, '#f2ead9');
    ped3.position.set(0, 1.79, 0.56);
    rhGroup.add(ped3);

    // Warm glowing Red House entrance marquee light bar
    const marqueeMat = createToonMaterial('#ffe299', {
      emissive: new THREE.Color('#ffbe55'),
      emissiveIntensity: 0.22,
    });
    lanternMats.push(marqueeMat);
    const marquee = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.15, 0.1), marqueeMat);
    marquee.position.set(0, 0.86, 0.78);
    marquee.castShadow = false;
    addInkEdges(marquee, 25, INK_LINE_MAT);
    rhGroup.add(marquee);

    // Octagonal hipped slate roof + finial
    const octRoof = createInkCylinder(0.14, 1.14, 0.6, 8, '#4a4f56');
    octRoof.position.set(0, 1.86, -0.06);
    rhGroup.add(octRoof);
    const cupola = createInkCylinder(0.16, 0.18, 0.16, 8, '#efe7d8');
    cupola.position.set(0, 2.22, -0.06);
    rhGroup.add(cupola);

    g.add(rhGroup);

    // Subtle 6-color Rainbow Plaza Tile Accent (彩虹地景) flush on plaza in front of Red House (z ∈ [-0.96, -0.72])
    const rainbowCols = ['#c9524a', '#d9873e', '#dfc04d', '#58965d', '#497ea8', '#7c5e94'];
    const stripW = 0.4;
    for (let r = 0; r < rainbowCols.length; r++) {
      const tile = createInkBox(stripW, 0.016, 0.24, rainbowCols[r], {
        edges: false,
        castShadow: false,
        receiveShadow: true,
      });
      tile.position.set(2.55 + r * stripW, 0.148, -0.84);
      g.add(tile);
    }
  } else if (variant === 'xiaonanmen') {
    // 小南門站 (G11): Refined civic sandstone columns + Taipei Botanical Garden (台北植物園) lotus-planter greenery motif!
    for (const px of pierXs) {
      const colShaft = createInkBox(0.64, 2.34, 0.64, '#dfd2bc');
      colShaft.position.set(px, 1.32, -3.4);
      g.add(colShaft);
      const colBase = createInkBox(0.76, 0.24, 0.76, '#d2c3aa');
      colBase.position.set(px, 0.26, -3.4);
      g.add(colBase);
      const colCap = createInkBox(0.76, 0.2, 0.76, '#e8decb');
      colCap.position.set(px, 2.42, -3.4);
      g.add(colCap);
    }

    // Taipei Botanical Garden octagonal sandstone lotus pond planter on right-front plaza (z ∈ [-2.34, -0.78])
    const lotusGroup = new THREE.Group();
    lotusGroup.position.set(3.05, 0.14, -1.56);
    const basin = createInkCylinder(0.76, 0.8, 0.32, 8, '#dfd2bc', { castShadow: false });
    basin.position.set(0, 0.16, 0);
    lotusGroup.add(basin);
    const pond = createInkCylinder(0.66, 0.66, 0.05, 8, '#548c7e', { edges: false, castShadow: false });
    pond.position.set(0, 0.31, 0);
    lotusGroup.add(pond);
    const padSpecs = [
      [-0.28, -0.18, 0.19, '#5c944c'],
      [0.24, -0.22, 0.18, '#6fa85b'],
      [0.02, 0.04, 0.21, '#538a46'],
      [-0.24, 0.26, 0.17, '#6fa85b'],
      [0.3, 0.22, 0.18, '#5c944c'],
    ];
    for (const [px, pz, pr, col] of padSpecs) {
      const pad = createInkCylinder(pr, pr, 0.025, 10, col, { edges: false, castShadow: false });
      pad.position.set(px, 0.35, pz);
      lotusGroup.add(pad);
    }
    for (const [fx, fz] of [[-0.26, -0.16], [0.06, 0.04], [0.28, 0.2]]) {
      const flower = createInkSphere(0.085, 8, 6, '#e696a4', { silhouette: true, silhouetteScale: 1.12, castShadow: false });
      flower.position.set(fx, 0.43, fz);
      lotusGroup.add(flower);
    }
    g.add(lotusGroup);

    // Front-left botanical greenery planter (clear of stairZ & sidewalk)
    const xBox = createInkBox(1.8, 0.4, 0.6, '#dfd2bc');
    xBox.position.set(-3.65, 0.34, -1.02);
    g.add(xBox);
    for (let k = 0; k < 3; k++) {
      const puff = createInkSphere(0.24 + (k === 1 ? 0.04 : 0), 10, 8, k === 1 ? '#6aa056' : '#4f8242');
      puff.scale.set(1.12, 0.86, 1.0);
      puff.position.set(-4.2 + k * 0.55, 0.74, -1.02);
      g.add(puff);
    }
  }

  // Iconic cantilevered corrugated station roof (cream decking + crisp parallel rib lines!)
  const roofW = W + 1.1;
  const roofD = 5.4;
  const roofY = 2.93 + hallH + 0.34;

  const roofGroup = new THREE.Group();
  roofGroup.position.set(0, roofY, -4.65);

  if (variant === 'gongguan') {
    // Slightly pitched double-slope civic canopy
    const leftSlope = createInkBox(roofW, 0.18, roofD * 0.54, '#f3ecdc');
    leftSlope.position.set(0, 0.12, -roofD * 0.24);
    leftSlope.rotation.x = -0.14;
    roofGroup.add(leftSlope);

    const rightSlope = createInkBox(roofW, 0.18, roofD * 0.54, '#f3ecdc');
    rightSlope.position.set(0, 0.12, roofD * 0.24);
    rightSlope.rotation.x = 0.14;
    roofGroup.add(rightSlope);

    const ridgeCap = createInkBox(roofW + 0.08, 0.14, 0.28, lineColor);
    ridgeCap.position.set(0, 0.34, 0);
    roofGroup.add(ridgeCap);
  } else {
    // Signature gently sloped monolithic cantilevered roof matching reference 西湖站!
    const mainRoof = createInkBox(roofW, 0.22, roofD, '#f2ebdc');
    mainRoof.rotation.x = 0.09;
    roofGroup.add(mainRoof);

    // Parallel roof panel rib lines (iconic architectural drawing detail!)
    const ribVerts = [];
    const ribStep = 0.72;
    for (let rx = -roofW / 2 + ribStep; rx < roofW / 2 - 0.1; rx += ribStep) {
      ribVerts.push(rx, 0.125, -roofD / 2 + 0.08, rx, 0.125, roofD / 2 - 0.08);
    }
    const ribGeo = new THREE.BufferGeometry();
    ribGeo.setAttribute('position', new THREE.Float32BufferAttribute(ribVerts, 3));
    const ribs = new THREE.LineSegments(ribGeo, SOFT_INK_LINE_MAT);
    ribs.rotation.x = 0.09;
    ribs.raycast = () => {};
    roofGroup.add(ribs);

    if (variant === 'cksm') {
      // Liberty Square iconic blue-tile octagonal eave roof crown & white marble drum!
      const eaveTrim = createInkBox(roofW + 0.1, 0.12, roofD + 0.1, LIBERTY_BLUE);
      eaveTrim.rotation.x = 0.09;
      eaveTrim.position.set(0, -0.06, 0);
      roofGroup.add(eaveTrim);

      const octDrum = createInkCylinder(1.52, 1.62, 0.44, 8, MARBLE_WHITE);
      octDrum.position.set(-0.2, 0.34, -0.1);
      roofGroup.add(octDrum);

      const lowerEave = createInkCylinder(1.2, 2.12, 0.42, 8, LIBERTY_BLUE);
      lowerEave.position.set(-0.2, 0.74, -0.1);
      roofGroup.add(lowerEave);

      const upperDrum = createInkCylinder(0.98, 1.04, 0.24, 8, MARBLE_WHITE);
      upperDrum.position.set(-0.2, 1.04, -0.1);
      roofGroup.add(upperDrum);

      const upperEave = createInkCylinder(0.14, 1.44, 0.56, 8, LIBERTY_BLUE_LIGHT);
      upperEave.position.set(-0.2, 1.42, -0.1);
      roofGroup.add(upperEave);

      const finial = createInkSphere(0.13, 10, 8, '#e2b84a');
      finial.position.set(-0.2, 1.76, -0.1);
      roofGroup.add(finial);
    } else if (variant === 'taipower') {
      // Stepped skylight clerestory monitor on Taipower Bldg station roof
      const skylight = createInkBox(roofW * 0.52, 0.38, 1.5, '#eae2d0');
      skylight.position.set(0, 0.28, -0.2);
      roofGroup.add(skylight);
    } else if (variant === 'qizhang') {
      // Modern cedar-accented urban clerestory monitor
      const qMonitor = createInkBox(roofW * 0.46, 0.26, 1.0, '#b88450');
      qMonitor.position.set(0, 0.24, -0.15);
      roofGroup.add(qMonitor);
    } else if (variant === 'xindian') {
      // Dignified Green Line terminal station roof crest (G01)
      const termCrest = createInkBox(roofW * 0.44, 0.28, 0.86, lineColor);
      termCrest.position.set(0, 0.25, -0.1);
      roofGroup.add(termCrest);
      const termCap = createInkBox(roofW * 0.48, 0.09, 0.96, '#f4efe3');
      termCap.position.set(0, 0.42, -0.1);
      roofGroup.add(termCap);
    }
  }
  g.add(roofGroup);

  // Open-air rear platform canopy columns resting on the rear viaduct parapet (z = -7.35, clear of westbound train z ∈ [-7.0, -6.0])
  const rearColZ = -7.35;
  const rearColBot = 3.2;
  const rearColTop = variant === 'gongguan' ? 5.18 : 5.28;
  const rearColH = rearColTop - rearColBot;
  for (const cx of [-4.4, 0, 4.4]) {
    const col = createInkBox(0.18, rearColH, 0.18, '#d4ccc0');
    col.position.set(cx, rearColBot + rearColH / 2, rearColZ);
    g.add(col);
  }
  const rearEaveBeam = createInkBox(W - 0.9, 0.16, 0.18, '#e6dfd1');
  rearEaveBeam.position.set(0, rearColTop - 0.06, rearColZ);
  g.add(rearEaveBeam);

  // High-DPI 1:1 aspect Station Signboard on front concourse facade (matches [捷運 西湖站] in reference!)
  const stationCode = zone.code || 'G08';
  const mrtSignW = 3.85;
  const mrtSignH = 1.05;
  const mrtTexH = 192;
  const signTex = createSignTexture({
    text: zone.name || '捷運站',
    subtext: `${(zone.shortEnName || zone.enName || 'MRT STATION').toUpperCase()} · ${stationCode}`,
    badgeText: '捷運',
    badgeBg: lineColor,
    badgeColor: '#ffffff',
    bgColor: '#fbf8f1',
    textColor: '#1a1a1a',
    borderColor: '#1a1a1a',
    accentColor: lineColor,
    width: Math.round(mrtTexH * (mrtSignW / mrtSignH)),
    height: mrtTexH,
    align: 'left',
  });
  const signMat = new THREE.MeshToonMaterial({
    color: 0xffffff,
    map: signTex || null,
    gradientMap: winMat.gradientMap,
    emissive: new THREE.Color('#fff1cc'),
    emissiveMap: signTex || null,
    emissiveIntensity: 0.08,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  signMats.push(signMat);

  const stationFrameMat = createToonMaterial('#fbf8f1');
  const stationSign = new THREE.Mesh(
    new THREE.BoxGeometry(mrtSignW, mrtSignH, 0.12),
    [stationFrameMat, stationFrameMat, stationFrameMat, stationFrameMat, signMat, stationFrameMat]
  );
  stationSign.position.set(2.2, 3.82, -2.76);
  addInkEdges(stationSign, 20, INK_LINE_MAT);
  g.add(stationSign);

  // Grounded covered escalator / stair access bridge descending cleanly from concourse deck (z=-2.40) to plaza (y=0.14)
  // Kept strictly in front of deck (z >= -2.38) and hall (z = -2.85) with level upper landing & canopy hood (zero diagonal clipping!)
  const stairZ = -1.9;
  const stairXBot = -4.64;
  const stairYBot = 0.36;
  const stairXTop = -1.9;
  const stairYTop = 2.68;
  const stairDx = stairXTop - stairXBot;
  const stairDy = stairYTop - stairYBot;
  const stairLen = Math.hypot(stairDx, stairDy);
  const stairAngle = Math.atan2(stairDy, stairDx);

  // Concrete bottom entry landing pad resting firmly on plaza (y=0.14..0.38)
  const bottomLanding = createInkBox(0.76, 0.24, 1.08, '#d9d2c4');
  bottomLanding.position.set(stairXBot - 0.32, 0.26, stairZ);
  g.add(bottomLanding);

  // Flush level upper landing deck butt-jointed cleanly to elevated concourse deck front edge (z = -2.40)
  const upperLanding = createInkBox(1.14, 0.42, 1.04, '#ede6d8');
  upperLanding.position.set(stairXTop + 0.51, 2.72, -1.88);
  g.add(upperLanding);

  // Upper landing front & side safety glass/steel parapet rail + slim steel canopy posts + level hood
  const upperRailF = createInkBox(1.1, 0.42, 0.08, '#a9b5ba');
  upperRailF.position.set(stairXTop + 0.51, 3.14, -1.4);
  g.add(upperRailF);
  const upperRailR = createInkBox(0.08, 0.42, 0.96, '#a9b5ba');
  upperRailR.position.set(stairXTop + 1.04, 3.14, -1.88);
  g.add(upperRailR);

  for (const ux of [stairXTop + 0.02, stairXTop + 1.02]) {
    for (const uz of [-2.36, -1.4]) {
      const uPost = createInkBox(0.065, 0.82, 0.065, '#3b4248');
      uPost.position.set(ux, 3.34, uz);
      g.add(uPost);
    }
  }
  const upperCanopy = createInkBox(1.18, 0.09, 1.12, '#5a6e6a');
  upperCanopy.position.set(stairXTop + 0.52, 3.76, -1.88);
  g.add(upperCanopy);

  // Mid-span structural concrete support column grounded on plaza, tucked strictly beneath sloped stairBody
  const midStairPier = createInkBox(0.36, 1.24, 0.72, '#cdc5b6');
  midStairPier.position.set(-3.26, 0.76, stairZ);
  g.add(midStairPier);

  const stairGroup = new THREE.Group();
  stairGroup.position.set((stairXBot + stairXTop) / 2, (stairYBot + stairYTop) / 2, stairZ);
  stairGroup.rotation.z = stairAngle;

  const stairBody = createInkBox(stairLen, 0.28, 0.96, '#d9d2c4');
  stairGroup.add(stairBody);

  const stairRailF = createInkBox(stairLen - 0.1, 0.38, 0.08, '#a9b5ba');
  stairRailF.position.set(0, 0.31, 0.44);
  stairGroup.add(stairRailF);

  const stairRailB = createInkBox(stairLen - 0.1, 0.38, 0.08, '#a9b5ba');
  stairRailB.position.set(0, 0.31, -0.44);
  stairGroup.add(stairRailB);

  // Slim structural steel canopy posts connecting both rails cleanly up into sloped stairCanopy
  const postXs = [-stairLen * 0.42, -stairLen * 0.14, stairLen * 0.14, stairLen * 0.38];
  for (const px of postXs) {
    for (const pz of [-0.44, 0.44]) {
      const post = createInkBox(0.06, 0.64, 0.06, '#3b4248');
      post.position.set(px, 0.68, pz);
      stairGroup.add(post);
    }
  }

  const stairCanopy = createInkBox(stairLen - 0.24, 0.08, 1.08, '#5a6e6a');
  stairCanopy.position.set(-0.08, 1.0, 0);
  stairGroup.add(stairCanopy);
  g.add(stairGroup);

  // Ground-level station ticket/exit booth glass glow under concourse
  const boothWin = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.15, 0.95), winMat);
  boothWin.position.set(2.4, 0.68, -4.6);
  addInkEdges(boothWin, 22, INK_LINE_MAT);
  g.add(boothWin);

  // Plaza glowing light strips under concourse ceiling for atmospheric night glow
  for (const lx of [-2.4, 0.4, 3.0]) {
    const lm = new THREE.MeshBasicMaterial({ color: 0xf7f0db });
    lampMats.push(lm);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.06, 0.18), lm);
    bulb.position.set(lx, 2.36, -3.5);
    g.add(bulb);
  }

  // Iconic Taipei YouBike 2.0 rack neatly parked on the station front plaza (clear of sidewalk pedestrians!)
  const rightCenterpiece =
    variant === 'xindian' || variant === 'zhongshan' || variant === 'beimen' || variant === 'ximen';
  const bikes = createYouBikeRack(6);
  bikes.position.set(rightCenterpiece ? 0.35 : variant === 'jingmei' ? 0.55 : 0.85, 0.14, -1.18);
  g.add(bikes);

  // Flanking plaza tree (on right-plaza stations, use a low landscaped planter on the left so tall crowns never clip the staircase!)
  const treeOnLeft = variant === 'jingmei' || rightCenterpiece;
  if (treeOnLeft) {
    const lBox = createInkBox(1.55, 0.38, 0.56, '#dfd6c5');
    lBox.position.set(-2.55, 0.33, -1.0);
    g.add(lBox);
    const lRim = createInkBox(1.63, 0.07, 0.64, '#ebe2d1');
    lRim.position.set(-2.55, 0.53, -1.0);
    g.add(lRim);
    const lGreens = ['#5a8f46', '#72a858', '#4a7a3b'];
    for (let k = 0; k < 3; k++) {
      const puff = createInkSphere(0.22 + (k === 1 ? 0.04 : 0), 10, 8, lGreens[k]);
      puff.scale.set(1.1, 0.85, 1.0);
      puff.position.set(-3.02 + k * 0.47, 0.72 + (k % 2) * 0.05, -1.0);
      g.add(puff);
    }
  } else {
    const tree = createStreetTree(
      variant === 'guting' || variant === 'wanlong' || variant === 'xindian' || variant === 'zhongshan' ? 2 : 0
    );
    tree.position.set(4.55, 0.14, -1.3);
    g.add(tree);
  }

  tagLandmarkMeshes(g, zone);

  function setNight(factor) {
    const f = Math.max(0, Math.min(1, Number.isFinite(factor) ? factor : 0));
    for (const m of winMats) {
      m.emissiveIntensity = 0.05 + f * 0.88;
      m.color.setHex(f > 0.45 ? 0xf0d69c : 0x6c7f8c);
    }
    for (const m of signMats) {
      m.emissiveIntensity = 0.08 + f * 0.72;
    }
    for (const m of lampMats) {
      m.color.setHex(f > 0.25 ? 0xffe49c : 0xf5efe0);
    }
    for (const m of lanternMats) {
      m.emissiveIntensity = 0.16 + f * 1.15;
      m.color.setHex(f > 0.3 ? 0xff7b42 : 0xe64532);
    }
  }

  function setYouBikeCount(available) {
    bikes.userData?.setBikeCount?.(available);
  }

  return {
    group: g,
    width: W,
    anchorLocal: new THREE.Vector3(-0.6, 4.15, -3.1),
    setNight,
    setYouBikeCount,
  };
}

/**
 * Phase 2 Landmark: 國立臺灣師範大學 (NTNU) — Historic Red-Brick Arched Campus Gate & Heritage Hall!
 */
function buildNtnuCampus(zone) {
  const g = new THREE.Group();
  const W = 11.4;
  const winMats = [];
  const signMats = [];
  const globeMats = [];

  const BRICK_RED = '#a8463b';
  const BRICK_DARK = '#8e382f';
  const STONE_CREAM = '#efe7d6';
  const SLATE_ROOF = '#4f5a65';

  // Campus courtyard stone terrace & green lawn pockets (strictly clear of MRT viaduct at z = -4.925!)
  const terrace = createInkBox(W + 0.4, 0.14, 4.0, '#e4dccb', { castShadow: false });
  terrace.position.set(0, 0.07, -2.65);
  g.add(terrace);

  for (const lx of [-3.6, 3.6]) {
    const lawn = createInkBox(3.4, 0.06, 2.2, '#87ab66', { edges: false, castShadow: false });
    lawn.position.set(lx, 0.15, -2.85);
    g.add(lawn);
  }

  // Central stone walkway leading from gate to historic administration building
  const walk = createInkBox(2.6, 0.07, 2.9, '#d5c9b4', { castShadow: false });
  walk.position.set(0, 0.15, -2.45);
  g.add(walk);

  // === HISTORIC RED-BRICK ADMINISTRATION FACADE (NTNU Heritage Building, strictly z >= -4.68!) ===
  const hallW = 8.4;
  const hallH = 3.1;
  const hallD = 1.32;
  const hallZ = -3.82;

  const mainHall = createInkBox(hallW, hallH, hallD, BRICK_RED);
  mainHall.position.set(0, 0.14 + hallH / 2, hallZ);
  g.add(mainHall);

  // Limestone base plinth & cornice belt courses
  const hallPlinth = createInkBox(hallW + 0.16, 0.42, hallD + 0.14, STONE_CREAM);
  hallPlinth.position.set(0, 0.35, hallZ);
  g.add(hallPlinth);

  const beltCourse = createInkBox(hallW + 0.18, 0.18, hallD + 0.16, STONE_CREAM);
  beltCourse.position.set(0, 0.14 + hallH * 0.54, hallZ);
  g.add(beltCourse);

  const cornice = createInkBox(hallW + 0.24, 0.22, hallD + 0.22, STONE_CREAM);
  cornice.position.set(0, 0.14 + hallH, hallZ);
  g.add(cornice);

  // Projecting central gothic-revival entrance portico with triple cream arches!
  const portico = createInkBox(3.1, hallH + 0.55, 0.62, BRICK_RED);
  portico.position.set(0, 0.14 + (hallH + 0.55) / 2, hallZ + hallD / 2 + 0.22);
  g.add(portico);

  // Pitched slate roof on main hall (two clean slopes, back eave strictly >= -4.68!)
  const roofH = 0.85;
  const slopeF = createInkBox(hallW + 0.36, 0.14, 1.02, SLATE_ROOF);
  slopeF.position.set(0, 0.14 + hallH + 0.42, hallZ + 0.38);
  slopeF.rotation.x = 0.52;
  g.add(slopeF);

  const slopeB = createInkBox(hallW + 0.36, 0.14, 1.02, SLATE_ROOF);
  slopeB.position.set(0, 0.14 + hallH + 0.42, hallZ - 0.38);
  slopeB.rotation.x = -0.52;
  g.add(slopeB);

  const ridge = createInkBox(hallW + 0.42, 0.14, 0.2, STONE_CREAM);
  ridge.position.set(0, 0.14 + hallH + roofH - 0.1, hallZ);
  g.add(ridge);

  // Central heritage triangular gable & round clockface!
  const gableTop = createInkBox(2.2, 0.95, 0.85, BRICK_DARK);
  gableTop.position.set(0, 0.14 + hallH + 0.68, hallZ + hallD / 2 + 0.18);
  g.add(gableTop);

  const gableTrim = createInkBox(2.5, 0.16, 0.96, STONE_CREAM);
  gableTrim.position.set(0, 0.14 + hallH + 1.18, hallZ + hallD / 2 + 0.18);
  g.add(gableTrim);

  const clockFace = createInkCylinder(0.32, 0.32, 0.1, 14, '#faf6ec');
  clockFace.rotation.x = Math.PI / 2;
  clockFace.position.set(0, 0.14 + hallH + 0.68, hallZ + hallD / 2 + 0.63);
  g.add(clockFace);

  // Warm illuminated arched/tall windows across 2 stories
  const winMat = createToonMaterial('#556878', {
    emissive: new THREE.Color('#ffd582'),
    emissiveIntensity: 0.06,
  });
  winMats.push(winMat);

  const winXs = [-3.2, -2.15, 2.15, 3.2];
  for (const wx of winXs) {
    for (const wy of [1.15, 2.42]) {
      const frame = createInkBox(0.68, 0.88, 0.12, STONE_CREAM);
      frame.position.set(wx, wy, hallZ + hallD / 2 + 0.02);
      g.add(frame);

      const pane = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.72, 0.15), winMat);
      pane.position.set(wx, wy, hallZ + hallD / 2 + 0.04);
      addInkEdges(pane, 25, SOFT_INK_LINE_MAT);
      g.add(pane);
    }
  }

  // Triple portico entrance arches (center tall + twin side arches)
  for (const ax of [-0.92, 0, 0.92]) {
    const isCenter = ax === 0;
    const archW = isCenter ? 0.84 : 0.56;
    const archH = isCenter ? 1.55 : 1.2;
    const portal = new THREE.Mesh(new THREE.BoxGeometry(archW, archH, 0.16), winMat);
    portal.position.set(ax, 0.14 + archH / 2 + 0.06, hallZ + hallD / 2 + 0.6);
    addInkEdges(portal, 25, INK_LINE_MAT);
    g.add(portal);

    const archKey = createInkBox(archW + 0.16, 0.14, 0.18, STONE_CREAM);
    archKey.position.set(ax, 0.14 + archH + 0.12, hallZ + hallD / 2 + 0.61);
    g.add(archKey);
  }

  // === FRONT CAMPUS GATE & RED-BRICK PERIMETER WALL ===
  const gateZ = -1.75;
  // Twin grand red-brick & stone gate piers
  for (const gx of [-1.7, 1.7]) {
    const pier = createInkBox(0.68, 2.25, 0.68, BRICK_RED);
    pier.position.set(gx, 0.14 + 1.12, gateZ);
    g.add(pier);

    const cap = createInkBox(0.84, 0.22, 0.84, STONE_CREAM);
    cap.position.set(gx, 0.14 + 2.34, gateZ);
    g.add(cap);

    // Glowing heritage campus globe lamp atop each gate pillar!
    const gMat = new THREE.MeshBasicMaterial({ color: 0xfff3d1 });
    globeMats.push(gMat);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), gMat);
    globe.position.set(gx, 0.14 + 2.62, gateZ);
    g.add(globe);
  }

  // Low red-brick flanking campus walls + dark wrought-iron railings
  for (const side of [-1, 1]) {
    const lowWall = createInkBox(3.4, 0.72, 0.34, BRICK_RED);
    lowWall.position.set(side * 3.72, 0.14 + 0.36, gateZ);
    g.add(lowWall);

    const wallCap = createInkBox(3.48, 0.1, 0.42, STONE_CREAM);
    wallCap.position.set(side * 3.72, 0.14 + 0.77, gateZ);
    g.add(wallCap);

    // Top iron rail + vertical fence pickets
    const topRail = createInkBox(3.32, 0.06, 0.06, '#2b3036');
    topRail.position.set(side * 3.72, 0.14 + 1.38, gateZ);
    g.add(topRail);

    for (let f = -1.35; f <= 1.35; f += 0.45) {
      const bar = createInkBox(0.05, 0.6, 0.05, '#2b3036', { edges: false });
      bar.position.set(side * 3.72 + f, 0.14 + 1.08, gateZ);
      g.add(bar);
    }
  }

  // High-DPI 1:1 aspect Campus Plaque on right brick wall / gate!
  const campusAccent = zone?.lineColor || zone?.accentColor || '#a83232';
  const campusTitle = zone?.id === 'ntnu' ? '國立臺灣師範大學' : (zone?.name || '大學校區');
  const campusSub =
    zone?.id === 'ntnu'
      ? 'NTNU · 師大校本部'
      : `${(zone?.shortEnName || zone?.enName || 'CAMPUS').toUpperCase()}`;
  const campusBadge = zone?.code || zone?.badge || '校園';
  const ntnuSignW = 3.2;
  const ntnuSignH = 0.86;
  const ntnuTexH = 192;
  const plaqueTex = createSignTexture({
    text: campusTitle,
    subtext: campusSub,
    badgeText: campusBadge,
    badgeBg: campusAccent,
    badgeColor: '#ffffff',
    bgColor: '#faf5e8',
    textColor: '#1a1a1a',
    borderColor: '#1a1a1a',
    accentColor: campusAccent,
    width: Math.round(ntnuTexH * (ntnuSignW / ntnuSignH)),
    height: ntnuTexH,
    align: 'left',
  });
  const signMat = new THREE.MeshToonMaterial({
    color: 0xffffff,
    map: plaqueTex || null,
    gradientMap: winMat.gradientMap,
    emissive: new THREE.Color('#ffefc7'),
    emissiveMap: plaqueTex || null,
    emissiveIntensity: 0.08,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  signMats.push(signMat);

  const ntnuFrameMat = createToonMaterial('#faf5e8');
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.86, 0.14),
    [ntnuFrameMat, ntnuFrameMat, ntnuFrameMat, ntnuFrameMat, signMat, ntnuFrameMat]
  );
  plaque.position.set(3.7, 0.96, gateZ + 0.24);
  addInkEdges(plaque, 20, INK_LINE_MAT);
  g.add(plaque);

  // Lush leafy campus trees inside the courtyard (strictly clear of viaduct!)
  const treeCoords = [
    [-4.65, -2.55, 2],
    [-2.55, -2.45, 1],
    [2.65, -2.45, 2],
    [4.65, -2.55, 0],
  ];
  for (const [tx, tz, v] of treeCoords) {
    const t = createStreetTree(v);
    t.scale.setScalar(0.78);
    t.position.set(tx, 0.14, tz);
    g.add(t);
  }

  // Campus YouBike 2.0 rack tucked cleanly inside campus plaza (z <= -0.65)
  const bikes = createYouBikeRack(5);
  bikes.position.set(-3.4, 0.14, -1.08);
  g.add(bikes);

  tagLandmarkMeshes(g, zone);

  function setNight(factor) {
    const f = Math.max(0, Math.min(1, Number.isFinite(factor) ? factor : 0));
    for (const m of winMats) {
      m.emissiveIntensity = 0.06 + f * 0.92;
      m.color.setHex(f > 0.45 ? 0xf2d79a : 0x556878);
    }
    for (const m of signMats) {
      m.emissiveIntensity = 0.08 + f * 0.72;
    }
    for (const m of globeMats) {
      m.color.setHex(f > 0.2 ? 0xffe494 : 0xf9f3e2);
    }
  }

  function setYouBikeCount(available) {
    bikes.userData?.setBikeCount?.(available);
  }

  return {
    group: g,
    width: W,
    anchorLocal: new THREE.Vector3(0, 3.85, -3.8),
    setNight,
    setYouBikeCount,
  };
}

/**
 * Phase 2 Landmark: 國立臺灣大學 (NTU) — Iconic 1931 Main Gate Archway,
 * Miniature Royal Palm Boulevard (椰林大道), and Fu Bell Pavilion (傅鐘)!
 */
function buildNtuCampus(zone) {
  const g = new THREE.Group();
  const W = 12.2;
  const winMats = [];
  const signMats = [];
  const lampMats = [];

  const OCHRE_BRICK = '#c89f6d';
  const OCHRE_DARK = '#b08655';
  const STONE_LIGHT = '#efe7d6';
  const NTU_BLUE = '#2b5b84';

  // Campus ground plaza & lush grass lawns (strictly clear of MRT viaduct at z = -4.925!)
  const plaza = createInkBox(W + 0.4, 0.14, 4.0, '#e7dfd0', { castShadow: false });
  plaza.position.set(0, 0.07, -2.65);
  g.add(plaza);

  // Green lawns flanking Royal Palm Boulevard
  const leftLawn = createInkBox(3.7, 0.06, 2.4, '#7ea65d', { edges: false, castShadow: false });
  leftLawn.position.set(-4.1, 0.15, -3.25);
  g.add(leftLawn);

  const rightLawn = createInkBox(3.7, 0.06, 2.4, '#7ea65d', { edges: false, castShadow: false });
  rightLawn.position.set(4.1, 0.15, -3.25);
  g.add(rightLawn);

  // Brick Royal Palm Boulevard (椰林大道) stretching from gate into campus
  const boulevard = createInkBox(3.9, 0.08, 3.6, '#c7a48a', { castShadow: false });
  boulevard.position.set(0, 0.15, -2.75);
  g.add(boulevard);

  // === 1. ICONIC 1931 NTU MAIN GATE (臺大校門口) ===
  const gateZ = -1.75;

  // Symmetrical flanking square guardhouse pavilions (left & right)
  const winMat = createToonMaterial('#53687a', {
    emissive: new THREE.Color('#ffda8c'),
    emissiveIntensity: 0.06,
  });
  winMats.push(winMat);

  for (const side of [-1, 1]) {
    const gx = side * 3.15;
    const guard = createInkBox(1.85, 2.55, 1.8, OCHRE_BRICK);
    guard.position.set(gx, 0.14 + 1.275, gateZ);
    g.add(guard);

    // Cream stone base + stepped heritage parapet roof trim
    const gPlinth = createInkBox(1.96, 0.36, 1.9, STONE_LIGHT);
    gPlinth.position.set(gx, 0.32, gateZ);
    g.add(gPlinth);

    const gCornice = createInkBox(2.04, 0.22, 1.98, STONE_LIGHT);
    gCornice.position.set(gx, 0.14 + 2.58, gateZ);
    g.add(gCornice);

    const gParapet = createInkBox(1.62, 0.28, 1.56, OCHRE_DARK);
    gParapet.position.set(gx, 0.14 + 2.82, gateZ);
    g.add(gParapet);

    // Glowing guardhouse arched window
    const gw = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.85, 0.12), winMat);
    gw.position.set(gx, 1.48, gateZ + 0.9);
    addInkEdges(gw, 25, INK_LINE_MAT);
    g.add(gw);

    // Pedestrian side-arch connecting guardhouse to central main piers
    const sideArchLintel = createInkBox(1.05, 0.65, 0.72, OCHRE_BRICK);
    sideArchLintel.position.set(side * 1.82, 0.14 + 1.95, gateZ);
    g.add(sideArchLintel);

    const sideArchTrim = createInkBox(1.12, 0.16, 0.8, STONE_LIGHT);
    sideArchTrim.position.set(side * 1.82, 0.14 + 2.34, gateZ);
    g.add(sideArchTrim);
  }

  // Twin central main archway piers
  for (const side of [-1, 1]) {
    const pier = createInkBox(0.74, 2.75, 0.94, OCHRE_BRICK);
    pier.position.set(side * 1.15, 0.14 + 1.375, gateZ);
    g.add(pier);

    const pierBase = createInkBox(0.86, 0.38, 1.06, STONE_LIGHT);
    pierBase.position.set(side * 1.15, 0.33, gateZ);
    g.add(pierBase);

    const pierCap = createInkBox(0.88, 0.2, 1.08, STONE_LIGHT);
    pierCap.position.set(side * 1.15, 0.14 + 2.82, gateZ);
    g.add(pierCap);
  }

  // Grand central overhead arch header beam connecting central piers
  const archHeader = createInkBox(2.96, 0.82, 0.92, OCHRE_BRICK);
  archHeader.position.set(0, 0.14 + 2.65, gateZ);
  g.add(archHeader);

  const archCrown = createInkBox(3.16, 0.22, 1.08, STONE_LIGHT);
  archCrown.position.set(0, 0.14 + 3.16, gateZ);
  g.add(archCrown);

  // Subtle curved arch accent trim underneath central opening
  const archSoffit = createInkBox(1.62, 0.16, 0.94, STONE_LIGHT);
  archSoffit.position.set(0, 0.14 + 2.26, gateZ);
  g.add(archSoffit);

  // High-DPI 1:1 aspect iconic campus gate plaque!
  const gateAccent = zone?.lineColor || zone?.accentColor || NTU_BLUE;
  const gateTitle = zone?.id === 'ntu' ? '國立臺灣大學' : (zone?.name || '大學校區');
  const gateSub =
    zone?.id === 'ntu'
      ? 'NATIONAL TAIWAN UNIVERSITY'
      : `${(zone?.shortEnName || zone?.enName || 'UNIVERSITY').toUpperCase()}`;
  const gateBadge = zone?.code || zone?.badge || '大學';
  const ntuSignW = 2.75;
  const ntuSignH = 0.72;
  const ntuTexH = 192;
  const gateTex = createSignTexture({
    text: gateTitle,
    subtext: gateSub,
    badgeText: gateBadge,
    badgeBg: gateAccent,
    badgeColor: '#ffffff',
    bgColor: '#fbf7ed',
    textColor: '#1a1a1a',
    borderColor: '#1a1a1a',
    accentColor: gateAccent,
    width: Math.round(ntuTexH * (ntuSignW / ntuSignH)),
    height: ntuTexH,
    align: 'left',
  });
  const signMat = new THREE.MeshToonMaterial({
    color: 0xffffff,
    map: gateTex || null,
    gradientMap: winMat.gradientMap,
    emissive: new THREE.Color('#fff0c4'),
    emissiveMap: gateTex || null,
    emissiveIntensity: 0.08,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  signMats.push(signMat);

  const ntuFrameMat = createToonMaterial('#fbf7ed');
  const gatePlaque = new THREE.Mesh(
    new THREE.BoxGeometry(2.75, 0.72, 0.12),
    [ntuFrameMat, ntuFrameMat, ntuFrameMat, ntuFrameMat, signMat, ntuFrameMat]
  );
  gatePlaque.position.set(0, 0.14 + 2.68, gateZ + 0.5);
  addInkEdges(gatePlaque, 20, INK_LINE_MAT);
  g.add(gatePlaque);

  // Gate heritage pillar lamps
  for (const lx of [-3.15, 3.15]) {
    const lm = new THREE.MeshBasicMaterial({ color: 0xfff2cc });
    lampMats.push(lm);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), lm);
    globe.position.set(lx, 0.14 + 3.14, gateZ + 0.55);
    g.add(globe);
  }

  // === 2. MINIATURE ROYAL PALM BOULEVARD (椰林大道, fronds strictly z >= -4.65!) ===
  const palmCoords = [
    [-2.05, -3.35, 3.45],
    [2.05, -3.35, 3.55],
    [-4.35, -3.25, 3.6],
  ];
  for (const [px, pz, ph] of palmCoords) {
    const palm = createRoyalPalm(ph);
    palm.scale.setScalar(0.76);
    palm.position.set(px, 0.14, pz);
    g.add(palm);
  }

  // === 3. ICONIC FU BELL PAVILION (傅鐘) on right lawn (strictly clear of viaduct!) ===
  const fuGroup = new THREE.Group();
  fuGroup.scale.setScalar(0.76);
  fuGroup.position.set(4.35, 0.14, -3.55);

  // Stepped circular/octagonal terrace base
  const fuStep1 = createInkCylinder(1.25, 1.35, 0.16, 12, '#dfd7c5');
  fuStep1.position.y = 0.08;
  fuGroup.add(fuStep1);

  const fuStep2 = createInkCylinder(0.95, 1.02, 0.16, 12, '#ede6d6');
  fuStep2.position.y = 0.24;
  fuGroup.add(fuStep2);

  // Twin slender modernist tapered concrete columns
  for (const fx of [-0.66, 0.66]) {
    const col = createInkBox(0.18, 2.05, 0.26, '#e8e2d4');
    col.position.set(fx, 0.32 + 1.02, 0);
    fuGroup.add(col);
  }

  // Iconic gently curved modernist cantilevered concrete canopy
  const canopyCenter = createInkBox(1.9, 0.14, 0.82, '#efe9db');
  canopyCenter.position.set(0, 2.42, 0);
  fuGroup.add(canopyCenter);

  for (const side of [-1, 1]) {
    const wing = createInkBox(0.66, 0.12, 0.8, '#efe9db');
    wing.position.set(side * 1.18, 2.52, 0);
    wing.rotation.z = side * 0.28;
    fuGroup.add(wing);
  }

  // Hanging Bronze Fu Bell (傅鐘本體)!
  const bellCrown = createInkCylinder(0.06, 0.08, 0.32, 8, '#4a4337');
  bellCrown.position.y = 2.2;
  fuGroup.add(bellCrown);

  const bellBody = createInkCylinder(0.22, 0.38, 0.62, 14, '#7d6b48');
  bellBody.position.y = 1.76;
  fuGroup.add(bellBody);

  const bellRim = createInkCylinder(0.39, 0.42, 0.1, 14, '#6b5a3c');
  bellRim.position.y = 1.44;
  fuGroup.add(bellRim);

  // Subtle warm uplight under Fu Bell canopy
  const fuLightMat = new THREE.MeshBasicMaterial({ color: 0xf7eed8 });
  lampMats.push(fuLightMat);
  const fuBulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), fuLightMat);
  fuBulb.position.set(0, 2.3, 0);
  fuGroup.add(fuBulb);

  g.add(fuGroup);

  // Cozy leafy trees on left campus lawn balancing Fu Bell (strictly clear of viaduct!)
  const leftTree1 = createStreetTree(2);
  leftTree1.scale.setScalar(0.72);
  leftTree1.position.set(-4.85, 0.14, -2.55);
  g.add(leftTree1);

  const leftTree2 = createStreetTree(0);
  leftTree2.scale.setScalar(0.72);
  leftTree2.position.set(-3.15, 0.14, -3.95);
  g.add(leftTree2);

  // Campus YouBike rack tucked cleanly inside left plaza (z <= -0.65)
  const bikes = createYouBikeRack(5);
  bikes.position.set(-4.6, 0.14, -1.08);
  g.add(bikes);

  tagLandmarkMeshes(g, zone);

  function setNight(factor) {
    const f = Math.max(0, Math.min(1, Number.isFinite(factor) ? factor : 0));
    for (const m of winMats) {
      m.emissiveIntensity = 0.06 + f * 0.92;
      m.color.setHex(f > 0.45 ? 0xf2d79c : 0x53687a);
    }
    for (const m of signMats) {
      m.emissiveIntensity = 0.08 + f * 0.72;
    }
    for (const m of lampMats) {
      m.color.setHex(f > 0.2 ? 0xffe494 : 0xf7eed8);
    }
  }

  function setYouBikeCount(available) {
    bikes.userData?.setBikeCount?.(available);
  }

  return {
    group: g,
    width: W,
    anchorLocal: new THREE.Vector3(0, 3.65, gateZ - 0.1),
    setNight,
    setYouBikeCount,
  };
}

/**
 * Campus Landmark: 國立臺灣科技大學 (NTUST) — Modern Tech Gate & Stepped International Building (國際大樓)!
 */
function buildNtustCampus(zone) {
  const g = new THREE.Group();
  const W = 11.4;
  const winMats = [];
  const signMats = [];
  const lampMats = [];

  const STEEL_BLUE = zone?.lineColor || '#1c4e80';
  const AMBER_GOLD = '#e8a825';
  const CONCRETE = '#eceae4';
  const CONCRETE_DARK = '#d4d1c9';

  // Clean modern pale-gray architectural concrete plaza (kept strictly in front of MRT viaduct at z = -4.925!)
  const plaza = createInkBox(W + 0.4, 0.14, 4.0, '#e5e4e0', { castShadow: false });
  plaza.position.set(0, 0.07, -2.65);
  g.add(plaza);

  const walk = createInkBox(3.4, 0.06, 3.2, '#d6d8db', { castShadow: false });
  walk.position.set(0, 0.15, -2.6);
  g.add(walk);

  // Shared night-glowing glass curtain-wall material
  const winMat = createToonMaterial('#5c7894', {
    emissive: new THREE.Color('#ffd98c'),
    emissiveIntensity: 0.06,
  });
  winMats.push(winMat);

  // === 1. STEPPED MODERN INTERNATIONAL BUILDING (國際大樓, strictly z >= -4.65!) ===
  const bldgZ = -3.85;
  const towerH = 4.4;
  const tower = createInkBox(4.8, towerH, 1.5, CONCRETE);
  tower.position.set(-1.6, 0.14 + towerH / 2, bldgZ);
  g.add(tower);

  const wingH = 3.2;
  const wing = createInkBox(3.8, wingH, 1.35, CONCRETE_DARK);
  wing.position.set(2.5, 0.14 + wingH / 2, bldgZ);
  g.add(wing);

  // Steel-blue horizontal spandrel bands & glass grid across tower
  for (const sy of [1.25, 2.35, 3.45, 4.35]) {
    const band = createInkBox(4.92, 0.18, 1.58, STEEL_BLUE, { castShadow: false });
    band.position.set(-1.6, sy, bldgZ);
    g.add(band);
  }
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      const pane = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.72, 0.1), winMat);
      pane.position.set(-3.18 + col * 1.05, 1.8 + row * 1.1, bldgZ + 0.76);
      pane.castShadow = false;
      addInkEdges(pane, 25, SOFT_INK_LINE_MAT);
      g.add(pane);
    }
  }
  // Wing steel-blue roof trim & windows
  const wingCap = createInkBox(3.92, 0.18, 1.44, STEEL_BLUE, { castShadow: false });
  wingCap.position.set(2.5, 0.14 + wingH, bldgZ);
  g.add(wingCap);
  for (let col = 0; col < 3; col++) {
    for (let row = 0; row < 2; row++) {
      const pane = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.82, 0.1), winMat);
      pane.position.set(1.45 + col * 1.05, 1.35 + row * 1.15, bldgZ + 0.69);
      pane.castShadow = false;
      addInkEdges(pane, 25, SOFT_INK_LINE_MAT);
      g.add(pane);
    }
  }

  // === 2. SLEEK MODERN GEOMETRIC MAIN GATE ARCHWAY ===
  const gateZ = -2.05;
  for (const side of [-1, 1]) {
    const pylon = createInkBox(0.72, 2.75, 0.72, CONCRETE);
    pylon.position.set(side * 2.15, 0.14 + 1.375, gateZ);
    g.add(pylon);
    const steelFin = createInkBox(0.18, 2.85, 0.86, '#36414d', { castShadow: false });
    steelFin.position.set(side * 1.82, 0.14 + 1.42, gateZ);
    g.add(steelFin);
  }
  const beam = createInkBox(5.6, 0.56, 0.82, CONCRETE);
  beam.position.set(0, 0.14 + 2.85, gateZ);
  g.add(beam);
  const blueTrim = createInkBox(5.72, 0.18, 0.88, STEEL_BLUE, { castShadow: false });
  blueTrim.position.set(0, 0.14 + 3.18, gateZ);
  g.add(blueTrim);

  // Warm amber-gold sculptural crest accent on top-right of gate beam
  const crest = createInkCylinder(0.28, 0.28, 0.1, 12, AMBER_GOLD, { castShadow: false });
  crest.rotation.x = Math.PI / 2;
  crest.position.set(-2.15, 0.14 + 2.85, gateZ + 0.44);
  g.add(crest);

  // High-DPI NTUST plaque
  const sW = 3.1;
  const sH = 0.72;
  const plaqueTex = createSignTexture({
    text: zone?.name || '台灣科技大學',
    subtext: 'NTUST · 國際大樓',
    badgeText: zone?.badge || '科',
    badgeBg: STEEL_BLUE,
    badgeColor: '#ffffff',
    bgColor: '#faf8f2',
    textColor: '#1a1a1a',
    borderColor: '#1a1a1a',
    accentColor: AMBER_GOLD,
    width: Math.round(192 * (sW / sH)),
    height: 192,
    align: 'left',
  });
  const signMat = new THREE.MeshToonMaterial({
    color: 0xffffff,
    map: plaqueTex || null,
    gradientMap: winMat.gradientMap,
    emissive: new THREE.Color('#fff0c4'),
    emissiveMap: plaqueTex || null,
    emissiveIntensity: 0.08,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  signMats.push(signMat);
  const fMat = createToonMaterial('#faf8f2');
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(sW, sH, 0.12),
    [fMat, fMat, fMat, fMat, signMat, fMat]
  );
  plaque.position.set(0.25, 0.14 + 2.85, gateZ + 0.46);
  addInkEdges(plaque, 20, INK_LINE_MAT);
  g.add(plaque);

  // Modern plaza trees, bench & glowing bollard lamps (strictly in front of viaduct!)
  for (const [tx, tz, v] of [[-4.4, -2.55, 0], [4.65, -2.55, 2]]) {
    const t = createStreetTree(v);
    t.scale.setScalar(0.82);
    t.position.set(tx, 0.14, tz);
    g.add(t);
  }
  const bench = createBench();
  bench.position.set(3.85, 0.14, -1.25);
  bench.rotation.y = Math.PI; // face the street (+Z) instead of the campus wall
  g.add(bench);

  for (const lx of [-2.8, 2.8]) {
    const lm = new THREE.MeshBasicMaterial({ color: 0xf9f2dc });
    lampMats.push(lm);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.22), lm);
    bulb.position.set(lx, 0.14 + 0.56, -1.35);
    g.add(bulb);
    const post = createInkBox(0.2, 0.45, 0.2, '#3a424a', { castShadow: false });
    post.position.set(lx, 0.14 + 0.22, -1.35);
    g.add(post);
  }

  const bikes = createYouBikeRack(5);
  bikes.position.set(-3.65, 0.14, -0.95);
  g.add(bikes);

  tagLandmarkMeshes(g, zone);

  return {
    group: g,
    width: W,
    anchorLocal: new THREE.Vector3(0, 3.9, gateZ - 0.1),
    setNight(factor) {
      const f = Math.max(0, Math.min(1, Number.isFinite(factor) ? factor : 0));
      for (const m of winMats) {
        m.emissiveIntensity = 0.06 + f * 0.9;
        m.color.setHex(f > 0.45 ? 0xf2d79c : 0x5c7894);
      }
      for (const m of signMats) m.emissiveIntensity = 0.08 + f * 0.72;
      for (const m of lampMats) m.color.setHex(f > 0.2 ? 0xffe494 : 0xf9f2dc);
    },
    setYouBikeCount(available) {
      bikes.userData?.setBikeCount?.(available);
    },
  };
}

/**
 * Campus Landmark: 世新大學 (SHU) — Faithful iconic「山洞口」Tunnel Gate & sculpted terraced embankment!
 * Strictly bounded within z ∈ [-4.65, -0.65] (NEVER clips elevated MRT viaduct at z = -4.925!).
 */
function buildShuCampus(zone) {
  const g = new THREE.Group();
  const W = 10.6;
  const signMats = [];
  const lampMats = [];
  const tunnelLightMats = [];

  const SHU_RED = zone?.lineColor || '#c43b31';
  const SHU_GOLD = '#e8b84b';
  const STONE_WHITE = '#f2eee5';
  const STONE_COPING = '#dfd8ca';
  const RETAIN_WALL = '#d1c8b6';

  // Clean plaza pad & approach walkway (z = -4.65..-0.65, strictly clear of MRT viaduct!)
  const plaza = createInkBox(W + 0.2, 0.14, 4.0, '#e6dfd1', { castShadow: false });
  plaza.position.set(0, 0.07, -2.65);
  g.add(plaza);

  const walk = createInkBox(2.9, 0.06, 2.5, '#c7a48a', { castShadow: false });
  walk.position.set(0, 0.15, -2.1);
  g.add(walk);

  // === 1. GRACEFUL WIDE WARM-WHITE CONCRETE「山洞口」TUNNEL GATE PORTAL ===
  // W = 5.4, H = 2.55, D = 1.44 -> z = -4.17..-2.73
  const gateZ = -3.45;
  const portalW = 5.4;
  const portalH = 2.55;
  const portalD = 1.44;

  // Flanking concrete portal piers with stepped stone plinths
  for (const side of [-1, 1]) {
    const pier = createInkBox(1.42, portalH, portalD, STONE_WHITE);
    pier.position.set(side * 1.99, 0.14 + portalH / 2, gateZ);
    g.add(pier);

    const plinth = createInkBox(1.52, 0.26, portalD + 0.1, STONE_COPING, { castShadow: false });
    plinth.position.set(side * 1.99, 0.14 + 0.13, gateZ);
    g.add(plinth);
  }

  // Upper arch spandrel header
  const header = createInkBox(portalW, 0.86, portalD + 0.04, STONE_WHITE);
  header.position.set(0, 0.14 + portalH - 0.43, gateZ);
  g.add(header);

  // Refined stepped architectural stone coping (no clunky thick bright-red box lid!)
  const coping1 = createInkBox(portalW + 0.18, 0.12, portalD + 0.2, STONE_COPING, { castShadow: false });
  coping1.position.set(0, 0.14 + portalH + 0.06, gateZ);
  g.add(coping1);
  const coping2 = createInkBox(portalW + 0.28, 0.08, portalD + 0.3, '#cfc6b5', { castShadow: false });
  coping2.position.set(0, 0.14 + portalH + 0.16, gateZ);
  g.add(coping2);

  // True semicircular recessed arch frame + deep dark tunnel vault
  const archRimGeo = new THREE.CylinderGeometry(1.32, 1.32, 0.2, 16, 1, false, 0, Math.PI);
  archRimGeo.rotateZ(Math.PI / 2);
  archRimGeo.rotateY(Math.PI / 2);
  const archRim = new THREE.Mesh(archRimGeo, createToonMaterial(STONE_COPING));
  archRim.position.set(0, 0.14 + 1.25, gateZ + portalD / 2 - 0.04);
  archRim.scale.set(1.0, 0.9, 1.0);
  addInkEdges(archRim, 28, INK_LINE_MAT);
  g.add(archRim);

  // Recessed dark tunnel interior (true 3D depth with subtle warm ceiling lights!)
  const vaultGeo = new THREE.CylinderGeometry(1.18, 1.18, portalD - 0.16, 16, 1, false, 0, Math.PI);
  vaultGeo.rotateZ(Math.PI / 2);
  vaultGeo.rotateY(Math.PI / 2);
  const vaultMat = createToonMaterial('#23262b');
  const vault = new THREE.Mesh(vaultGeo, vaultMat);
  vault.position.set(0, 0.14 + 0.02, gateZ - 0.06);
  vault.scale.set(1.0, 1.62, 1.0);
  g.add(vault);

  // Inner tunnel rear shadow wall
  const tunnelBack = createInkBox(2.45, 2.0, 0.14, '#1b1d21', { edges: false, castShadow: false });
  tunnelBack.position.set(0, 0.14 + 1.0, gateZ - portalD / 2 + 0.08);
  g.add(tunnelBack);

  // 2 subtle warm glowing tunnel ceiling strip lights inside the arch!
  for (const tz of [gateZ + 0.34, gateZ - 0.12]) {
    const tMat = new THREE.MeshBasicMaterial({ color: 0xf7e6b5 });
    tunnelLightMats.push(tMat);
    const tBulb = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.06, 0.16), tMat);
    tBulb.position.set(0, 0.14 + 1.72, tz);
    g.add(tBulb);
  }

  // Classic crimson-and-gold "世新大學 SHIH HSIN UNIVERSITY（山洞口）" horizontal plaque above arch
  const sW = 3.85;
  const sH = 0.62;
  const plaqueTex = createSignTexture({
    text: '世新大學',
    subtext: 'SHIH HSIN UNIVERSITY · 山洞口',
    badgeText: zone?.badge || '世',
    badgeBg: SHU_GOLD,
    badgeColor: '#3d1512',
    bgColor: SHU_RED,
    textColor: '#fff6e0',
    borderColor: SHU_GOLD,
    accentColor: SHU_GOLD,
    width: Math.round(192 * (sW / sH)),
    height: 192,
    align: 'left',
  });
  const signMat = new THREE.MeshToonMaterial({
    color: 0xffffff,
    map: plaqueTex || null,
    emissive: new THREE.Color('#ffd88a'),
    emissiveMap: plaqueTex || null,
    emissiveIntensity: 0.1,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  signMats.push(signMat);
  const fMat = createToonMaterial(SHU_RED);
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(sW, sH, 0.1),
    [fMat, fMat, fMat, fMat, signMat, fMat]
  );
  plaque.position.set(0, 0.14 + portalH - 0.42, gateZ + portalD / 2 + 0.06);
  addInkEdges(plaque, 20, INK_LINE_MAT);
  g.add(plaque);

  // Twin warm glowing archway lamps flanking tunnel mouth
  for (const lx of [-1.62, 1.62]) {
    const lm = new THREE.MeshBasicMaterial({ color: 0xfff1cc });
    lampMats.push(lm);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), lm);
    globe.position.set(lx, 0.14 + 1.88, gateZ + portalD / 2 + 0.08);
    g.add(globe);
  }

  // === 2. SCULPTED LOW GREEN TERRACED EMBANKMENT (strictly z >= -4.60, y <= 2.35 — ZERO viaduct clipping!) ===
  // Low rear retaining ridge tucked cleanly behind the portal
  const rearRetain = createInkBox(5.5, 1.15, 0.36, RETAIN_WALL, { castShadow: false });
  rearRetain.position.set(0, 0.14 + 0.575, -4.38);
  g.add(rearRetain);
  const rearTurf = createInkBox(5.6, 0.22, 0.42, '#5e914c', { castShadow: false });
  rearTurf.position.set(0, 0.14 + 1.24, -4.38);
  g.add(rearTurf);

  // Symmetrical flanking terraced planter hills (x = ±3.45, z = -3.95, width 1.65, depth 1.2)
  for (const side of [-1, 1]) {
    const baseWall = createInkBox(1.65, 0.68, 1.2, RETAIN_WALL, { castShadow: false });
    baseWall.position.set(side * 3.48, 0.14 + 0.34, -3.92);
    g.add(baseWall);

    const lowerTurf = createInkBox(1.74, 0.18, 1.28, '#6ea158', { castShadow: false });
    lowerTurf.position.set(side * 3.48, 0.14 + 0.74, -3.92);
    g.add(lowerTurf);

    const upperTurf = createInkBox(1.18, 0.28, 0.88, '#588a46', { castShadow: false });
    upperTurf.position.set(side * 3.25, 0.14 + 0.96, -4.02);
    g.add(upperTurf);
  }

  // 4 charming small rounded editorial trees atop the terraced embankment (strictly x ∈ [-4.3, +4.3], z >= -4.55!)
  const treeCoords = [
    [-3.75, 0.92, -3.72, 0.62, 0],
    [-3.05, 1.2, -4.02, 0.66, 2],
    [3.05, 1.2, -4.02, 0.66, 1],
    [3.75, 0.92, -3.72, 0.62, 0],
  ];
  for (const [tx, ty, tz, sc, v] of treeCoords) {
    const t = createStreetTree(v);
    t.scale.setScalar(sc);
    t.position.set(tx, ty, tz);
    g.add(t);
  }

  // === 3. SLIM BROADCAST ANTENNA SPIRE (front-right corner, z = -2.95, x = +3.95 — 100% clear of viaduct & neighbors!) ===
  const mast = createInkCylinder(0.024, 0.09, 2.4, 6, '#cfd6db', { castShadow: false });
  mast.position.set(3.95, 0.14 + 1.2, -2.95);
  g.add(mast);
  for (const dy of [1.45, 1.98]) {
    const dish = createInkCylinder(0.18, 0.06, 0.1, 8, '#e6e2d8', { castShadow: false });
    dish.position.set(3.95, 0.14 + dy, -2.95);
    g.add(dish);
  }
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xc94238 });
  lampMats.push(beaconMat);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), beaconMat);
  beacon.position.set(3.95, 0.14 + 2.46, -2.95);
  g.add(beacon);

  // 5-slot YouBike rack neatly parked on front-left plaza
  const bikes = createYouBikeRack(5);
  bikes.position.set(-3.15, 0.14, -1.78);
  g.add(bikes);

  tagLandmarkMeshes(g, zone);

  return {
    group: g,
    width: W,
    anchorLocal: new THREE.Vector3(0, 3.6, gateZ),
    setNight(factor) {
      const f = Math.max(0, Math.min(1, Number.isFinite(factor) ? factor : 0));
      for (const m of signMats) m.emissiveIntensity = 0.1 + f * 0.78;
      for (const m of tunnelLightMats) m.color.setHex(f > 0.2 ? 0xffe494 : 0xf5e8c2);
      for (let i = 0; i < lampMats.length; i++) {
        if (lampMats[i] === beaconMat) {
          beaconMat.color.setHex(f > 0.2 ? 0xff4738 : 0xb84a42);
        } else {
          lampMats[i].color.setHex(f > 0.2 ? 0xffe494 : 0xfff1cc);
        }
      }
    },
    setYouBikeCount(available) {
      bikes.userData?.setBikeCount?.(available);
    },
  };
}

/**
 * Landmark factory for all 14 Taipei/New Taipei zones (Phase 1 MRT 10 stations G10–G01 + Phase 2 4 Campuses).
 */
export function createLandmark(zone) {
  const type = zone?.landmarkType || zone?.landmark || '';
  switch (type) {
    case 'mrt-cksm':
      return buildMrtStation(zone, 'cksm');
    case 'mrt-guting':
      return buildMrtStation(zone, 'guting');
    case 'mrt-taipower':
      return buildMrtStation(zone, 'taipower');
    case 'mrt-gongguan':
      return buildMrtStation(zone, 'gongguan');
    case 'mrt-wanlong':
      return buildMrtStation(zone, 'wanlong');
    case 'mrt-jingmei':
      return buildMrtStation(zone, 'jingmei');
    case 'mrt-dapinglin':
      return buildMrtStation(zone, 'dapinglin');
    case 'mrt-qizhang':
    case 'qizhang':
      return buildMrtStation(zone, 'qizhang');
    case 'mrt-xindian-office':
    case 'xindian-office':
      return buildMrtStation(zone, 'xindian-office');
    case 'mrt-xindian':
    case 'xindian':
      return buildMrtStation(zone, 'xindian');
    case 'mrt-zhongshan':
    case 'zhongshan':
      return buildMrtStation(zone, 'zhongshan');
    case 'mrt-beimen':
    case 'beimen':
      return buildMrtStation(zone, 'beimen');
    case 'mrt-ximen':
    case 'ximen':
      return buildMrtStation(zone, 'ximen');
    case 'mrt-xiaonanmen':
    case 'xiaonanmen':
      return buildMrtStation(zone, 'xiaonanmen');
    case 'campus-ntnu':
      return buildNtnuCampus(zone);
    case 'campus-ntu':
      return buildNtuCampus(zone);
    case 'campus-ntust':
      return buildNtustCampus(zone);
    case 'campus-shu':
      return buildShuCampus(zone);
    default:
      if (zone?.id === 'qizhang') return buildMrtStation(zone, 'qizhang');
      if (zone?.id === 'xindian-office') return buildMrtStation(zone, 'xindian-office');
      if (zone?.id === 'xindian') return buildMrtStation(zone, 'xindian');
      if (zone?.id === 'zhongshan') return buildMrtStation(zone, 'zhongshan');
      if (zone?.id === 'beimen') return buildMrtStation(zone, 'beimen');
      if (zone?.id === 'ximen') return buildMrtStation(zone, 'ximen');
      if (zone?.id === 'xiaonanmen') return buildMrtStation(zone, 'xiaonanmen');
      if (zone?.kind === 'campus') return buildNtnuCampus(zone);
      return buildMrtStation(zone, 'taipower');
  }
}
