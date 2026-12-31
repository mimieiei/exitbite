import * as THREE from 'three';
import {
  INK_LINE_MAT,
  SOFT_INK_LINE_MAT,
  createToonMaterial,
  createInkBox,
  createInkCylinder,
  addInkEdges,
} from '../../core/toon.js?v=2026.12.31-1';
import { createStreetTree, createRoyalPalm, createYouBikeRack, createBench } from '../parts.js?v=2026.12.31-1';
import { tagLandmarkMeshes, createSignPlaque, createPlanterBox } from './shared.js?v=2026.12.31-1';

/**
 * Campus Landmark: 國立臺灣師範大學 (NTNU) — Historic Red-Brick Arched Campus Gate & Heritage Hall!
 */
export function buildNtnuCampus(zone) {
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

  const walk = createInkBox(2.6, 0.07, 2.9, '#d5c9b4', { castShadow: false });
  walk.position.set(0, 0.15, -2.45);
  g.add(walk);

  // Historic red-brick administration facade (strictly z >= -4.68!)
  const hallW = 8.4;
  const hallH = 3.1;
  const hallD = 1.32;
  const hallZ = -3.82;

  const mainHall = createInkBox(hallW, hallH, hallD, BRICK_RED);
  mainHall.position.set(0, 0.14 + hallH / 2, hallZ);
  g.add(mainHall);

  const hallPlinth = createInkBox(hallW + 0.16, 0.42, hallD + 0.14, STONE_CREAM);
  hallPlinth.position.set(0, 0.35, hallZ);
  g.add(hallPlinth);

  const beltCourse = createInkBox(hallW + 0.18, 0.18, hallD + 0.16, STONE_CREAM);
  beltCourse.position.set(0, 0.14 + hallH * 0.54, hallZ);
  g.add(beltCourse);

  const cornice = createInkBox(hallW + 0.24, 0.22, hallD + 0.22, STONE_CREAM);
  cornice.position.set(0, 0.14 + hallH, hallZ);
  g.add(cornice);

  const portico = createInkBox(3.1, hallH + 0.55, 0.62, BRICK_RED);
  portico.position.set(0, 0.14 + (hallH + 0.55) / 2, hallZ + hallD / 2 + 0.22);
  g.add(portico);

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

  const gateZ = -1.75;
  for (const gx of [-1.7, 1.7]) {
    const pier = createInkBox(0.68, 2.25, 0.68, BRICK_RED);
    pier.position.set(gx, 0.14 + 1.12, gateZ);
    g.add(pier);

    const cap = createInkBox(0.84, 0.22, 0.84, STONE_CREAM);
    cap.position.set(gx, 0.14 + 2.34, gateZ);
    g.add(cap);

    const gMat = new THREE.MeshBasicMaterial({ color: 0xfff3d1 });
    globeMats.push(gMat);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), gMat);
    globe.position.set(gx, 0.14 + 2.62, gateZ);
    g.add(globe);
  }

  for (const side of [-1, 1]) {
    const lowWall = createInkBox(3.4, 0.72, 0.34, BRICK_RED);
    lowWall.position.set(side * 3.72, 0.14 + 0.36, gateZ);
    g.add(lowWall);

    const wallCap = createInkBox(3.48, 0.1, 0.42, STONE_CREAM);
    wallCap.position.set(side * 3.72, 0.14 + 0.77, gateZ);
    g.add(wallCap);

    const topRail = createInkBox(3.32, 0.06, 0.06, '#2b3036');
    topRail.position.set(side * 3.72, 0.14 + 1.38, gateZ);
    g.add(topRail);

    for (let f = -1.35; f <= 1.35; f += 0.45) {
      const bar = createInkBox(0.05, 0.6, 0.05, '#2b3036', { edges: false });
      bar.position.set(side * 3.72 + f, 0.14 + 1.08, gateZ);
      g.add(bar);
    }
  }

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
  const { mesh: plaque, signMat } = createSignPlaque({
    width: ntnuSignW,
    height: ntnuSignH,
    depth: 0.14,
    frameColor: '#faf5e8',
    emissiveColor: '#ffefc7',
    emissiveIntensity: 0.08,
    gradientMap: winMat.gradientMap,
    textureOptions: {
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
    },
  });
  signMats.push(signMat);
  plaque.position.set(3.7, 0.96, gateZ + 0.24);
  g.add(plaque);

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
 * Campus Landmark: 國立臺灣大學 (NTU) — Iconic 1931 Main Gate Archway,
 * Miniature Royal Palm Boulevard (椰林大道), and Fu Bell Pavilion (傅鐘)!
 */
export function buildNtuCampus(zone) {
  const g = new THREE.Group();
  const W = 12.2;
  const winMats = [];
  const signMats = [];
  const lampMats = [];

  const OCHRE_BRICK = '#c89f6d';
  const OCHRE_DARK = '#b08655';
  const STONE_LIGHT = '#efe7d6';
  const NTU_BLUE = '#2b5b84';

  const plaza = createInkBox(W + 0.4, 0.14, 4.0, '#e7dfd0', { castShadow: false });
  plaza.position.set(0, 0.07, -2.65);
  g.add(plaza);

  const leftLawn = createInkBox(3.7, 0.06, 2.4, '#7ea65d', { edges: false, castShadow: false });
  leftLawn.position.set(-4.1, 0.15, -3.25);
  g.add(leftLawn);

  const rightLawn = createInkBox(3.7, 0.06, 2.4, '#7ea65d', { edges: false, castShadow: false });
  rightLawn.position.set(4.1, 0.15, -3.25);
  g.add(rightLawn);

  const boulevard = createInkBox(3.9, 0.08, 3.6, '#c7a48a', { castShadow: false });
  boulevard.position.set(0, 0.15, -2.75);
  g.add(boulevard);

  const gateZ = -1.75;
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

    const gPlinth = createInkBox(1.96, 0.36, 1.9, STONE_LIGHT);
    gPlinth.position.set(gx, 0.32, gateZ);
    g.add(gPlinth);

    const gCornice = createInkBox(2.04, 0.22, 1.98, STONE_LIGHT);
    gCornice.position.set(gx, 0.14 + 2.58, gateZ);
    g.add(gCornice);

    const gParapet = createInkBox(1.62, 0.28, 1.56, OCHRE_DARK);
    gParapet.position.set(gx, 0.14 + 2.82, gateZ);
    g.add(gParapet);

    const gw = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.85, 0.12), winMat);
    gw.position.set(gx, 1.48, gateZ + 0.9);
    addInkEdges(gw, 25, INK_LINE_MAT);
    g.add(gw);

    const sideArchLintel = createInkBox(1.05, 0.65, 0.72, OCHRE_BRICK);
    sideArchLintel.position.set(side * 1.82, 0.14 + 1.95, gateZ);
    g.add(sideArchLintel);

    const sideArchTrim = createInkBox(1.12, 0.16, 0.8, STONE_LIGHT);
    sideArchTrim.position.set(side * 1.82, 0.14 + 2.34, gateZ);
    g.add(sideArchTrim);
  }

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

  const archHeader = createInkBox(2.96, 0.82, 0.92, OCHRE_BRICK);
  archHeader.position.set(0, 0.14 + 2.65, gateZ);
  g.add(archHeader);

  const archCrown = createInkBox(3.16, 0.22, 1.08, STONE_LIGHT);
  archCrown.position.set(0, 0.14 + 3.16, gateZ);
  g.add(archCrown);

  const archSoffit = createInkBox(1.62, 0.16, 0.94, STONE_LIGHT);
  archSoffit.position.set(0, 0.14 + 2.26, gateZ);
  g.add(archSoffit);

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
  const { mesh: gatePlaque, signMat } = createSignPlaque({
    width: ntuSignW,
    height: ntuSignH,
    depth: 0.12,
    frameColor: '#fbf7ed',
    emissiveColor: '#fff0c4',
    emissiveIntensity: 0.08,
    gradientMap: winMat.gradientMap,
    textureOptions: {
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
    },
  });
  signMats.push(signMat);
  gatePlaque.position.set(0, 0.14 + 2.68, gateZ + 0.5);
  g.add(gatePlaque);

  for (const lx of [-3.15, 3.15]) {
    const lm = new THREE.MeshBasicMaterial({ color: 0xfff2cc });
    lampMats.push(lm);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), lm);
    globe.position.set(lx, 0.14 + 3.14, gateZ + 0.55);
    g.add(globe);
  }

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

  // Iconic Fu Bell Pavilion (傅鐘)
  const fuGroup = new THREE.Group();
  fuGroup.scale.setScalar(0.76);
  fuGroup.position.set(4.35, 0.14, -3.55);

  const fuStep1 = createInkCylinder(1.25, 1.35, 0.16, 12, '#dfd7c5');
  fuStep1.position.y = 0.08;
  fuGroup.add(fuStep1);

  const fuStep2 = createInkCylinder(0.95, 1.02, 0.16, 12, '#ede6d6');
  fuStep2.position.y = 0.24;
  fuGroup.add(fuStep2);

  for (const fx of [-0.66, 0.66]) {
    const col = createInkBox(0.18, 2.05, 0.26, '#e8e2d4');
    col.position.set(fx, 0.32 + 1.02, 0);
    fuGroup.add(col);
  }

  const canopyCenter = createInkBox(1.9, 0.14, 0.82, '#efe9db');
  canopyCenter.position.set(0, 2.42, 0);
  fuGroup.add(canopyCenter);

  for (const side of [-1, 1]) {
    const wing = createInkBox(0.66, 0.12, 0.8, '#efe9db');
    wing.position.set(side * 1.18, 2.52, 0);
    wing.rotation.z = side * 0.28;
    fuGroup.add(wing);
  }

  const bellCrown = createInkCylinder(0.06, 0.08, 0.32, 8, '#4a4337');
  bellCrown.position.y = 2.2;
  fuGroup.add(bellCrown);

  const bellBody = createInkCylinder(0.22, 0.38, 0.62, 14, '#7d6b48');
  bellBody.position.y = 1.76;
  fuGroup.add(bellBody);

  const bellRim = createInkCylinder(0.39, 0.42, 0.1, 14, '#6b5a3c');
  bellRim.position.y = 1.44;
  fuGroup.add(bellRim);

  const fuLightMat = new THREE.MeshBasicMaterial({ color: 0xf7eed8 });
  lampMats.push(fuLightMat);
  const fuBulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), fuLightMat);
  fuBulb.position.set(0, 2.3, 0);
  fuGroup.add(fuBulb);

  g.add(fuGroup);

  const leftTree1 = createStreetTree(2);
  leftTree1.scale.setScalar(0.72);
  leftTree1.position.set(-4.85, 0.14, -2.55);
  g.add(leftTree1);

  const leftTree2 = createStreetTree(0);
  leftTree2.scale.setScalar(0.72);
  leftTree2.position.set(-3.15, 0.14, -3.95);
  g.add(leftTree2);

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
export function buildNtustCampus(zone) {
  const g = new THREE.Group();
  const W = 11.4;
  const winMats = [];
  const signMats = [];
  const lampMats = [];

  const STEEL_BLUE = zone?.lineColor || '#1c4e80';
  const AMBER_GOLD = '#e8a825';
  const CONCRETE = '#eceae4';
  const CONCRETE_DARK = '#d4d1c9';

  const plaza = createInkBox(W + 0.4, 0.14, 4.0, '#e5e4e0', { castShadow: false });
  plaza.position.set(0, 0.07, -2.65);
  g.add(plaza);

  const walk = createInkBox(3.4, 0.06, 3.2, '#d6d8db', { castShadow: false });
  walk.position.set(0, 0.15, -2.6);
  g.add(walk);

  const winMat = createToonMaterial('#5c7894', {
    emissive: new THREE.Color('#ffd98c'),
    emissiveIntensity: 0.06,
  });
  winMats.push(winMat);

  const bldgZ = -3.85;
  const towerH = 4.4;
  const tower = createInkBox(4.8, towerH, 1.5, CONCRETE);
  tower.position.set(-1.6, 0.14 + towerH / 2, bldgZ);
  g.add(tower);

  const wingH = 3.2;
  const wing = createInkBox(3.8, wingH, 1.35, CONCRETE_DARK);
  wing.position.set(2.5, 0.14 + wingH / 2, bldgZ);
  g.add(wing);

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

  const crest = createInkCylinder(0.28, 0.28, 0.1, 12, AMBER_GOLD, { castShadow: false });
  crest.rotation.x = Math.PI / 2;
  crest.position.set(-2.15, 0.14 + 2.85, gateZ + 0.44);
  g.add(crest);

  const sW = 3.1;
  const sH = 0.72;
  const { mesh: plaque, signMat } = createSignPlaque({
    width: sW,
    height: sH,
    depth: 0.12,
    frameColor: '#faf8f2',
    emissiveColor: '#fff0c4',
    emissiveIntensity: 0.08,
    gradientMap: winMat.gradientMap,
    textureOptions: {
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
    },
  });
  signMats.push(signMat);
  plaque.position.set(0.25, 0.14 + 2.85, gateZ + 0.46);
  g.add(plaque);

  for (const [tx, tz, v] of [[-4.4, -2.55, 0], [4.65, -2.55, 2]]) {
    const t = createStreetTree(v);
    t.scale.setScalar(0.82);
    t.position.set(tx, 0.14, tz);
    g.add(t);
  }
  const bench = createBench();
  bench.position.set(3.85, 0.14, -1.25);
  bench.rotation.y = Math.PI;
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
 */
export function buildShuCampus(zone) {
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

  const plaza = createInkBox(W + 0.2, 0.14, 4.0, '#e6dfd1', { castShadow: false });
  plaza.position.set(0, 0.07, -2.65);
  g.add(plaza);

  const walk = createInkBox(2.9, 0.06, 2.5, '#c7a48a', { castShadow: false });
  walk.position.set(0, 0.15, -2.1);
  g.add(walk);

  const gateZ = -3.45;
  const portalW = 5.4;
  const portalH = 2.55;
  const portalD = 1.44;

  for (const side of [-1, 1]) {
    const pier = createInkBox(1.42, portalH, portalD, STONE_WHITE);
    pier.position.set(side * 1.99, 0.14 + portalH / 2, gateZ);
    g.add(pier);

    const plinth = createInkBox(1.52, 0.26, portalD + 0.1, STONE_COPING, { castShadow: false });
    plinth.position.set(side * 1.99, 0.14 + 0.13, gateZ);
    g.add(plinth);
  }

  const header = createInkBox(portalW, 0.86, portalD + 0.04, STONE_WHITE);
  header.position.set(0, 0.14 + portalH - 0.43, gateZ);
  g.add(header);

  const coping1 = createInkBox(portalW + 0.18, 0.12, portalD + 0.2, STONE_COPING, { castShadow: false });
  coping1.position.set(0, 0.14 + portalH + 0.06, gateZ);
  g.add(coping1);
  const coping2 = createInkBox(portalW + 0.28, 0.08, portalD + 0.3, '#cfc6b5', { castShadow: false });
  coping2.position.set(0, 0.14 + portalH + 0.16, gateZ);
  g.add(coping2);

  const archRimGeo = new THREE.CylinderGeometry(1.32, 1.32, 0.2, 16, 1, false, 0, Math.PI);
  archRimGeo.rotateZ(Math.PI / 2);
  archRimGeo.rotateY(Math.PI / 2);
  const archRim = new THREE.Mesh(archRimGeo, createToonMaterial(STONE_COPING));
  archRim.position.set(0, 0.14 + 1.25, gateZ + portalD / 2 - 0.04);
  archRim.scale.set(1.0, 0.9, 1.0);
  addInkEdges(archRim, 28, INK_LINE_MAT);
  g.add(archRim);

  const vaultGeo = new THREE.CylinderGeometry(1.18, 1.18, portalD - 0.16, 16, 1, false, 0, Math.PI);
  vaultGeo.rotateZ(Math.PI / 2);
  vaultGeo.rotateY(Math.PI / 2);
  const vaultMat = createToonMaterial('#23262b');
  const vault = new THREE.Mesh(vaultGeo, vaultMat);
  vault.position.set(0, 0.14 + 0.02, gateZ - 0.06);
  vault.scale.set(1.0, 1.62, 1.0);
  g.add(vault);

  const tunnelBack = createInkBox(2.45, 2.0, 0.14, '#1b1d21', { edges: false, castShadow: false });
  tunnelBack.position.set(0, 0.14 + 1.0, gateZ - portalD / 2 + 0.08);
  g.add(tunnelBack);

  for (const tz of [gateZ + 0.34, gateZ - 0.12]) {
    const tMat = new THREE.MeshBasicMaterial({ color: 0xf7e6b5 });
    tunnelLightMats.push(tMat);
    const tBulb = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.06, 0.16), tMat);
    tBulb.position.set(0, 0.14 + 1.72, tz);
    g.add(tBulb);
  }

  const sW = 3.85;
  const sH = 0.62;
  const { mesh: plaque, signMat } = createSignPlaque({
    width: sW,
    height: sH,
    depth: 0.1,
    frameColor: SHU_RED,
    emissiveColor: '#ffd88a',
    emissiveIntensity: 0.1,
    textureOptions: {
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
    },
  });
  signMats.push(signMat);
  plaque.position.set(0, 0.14 + portalH - 0.42, gateZ + portalD / 2 + 0.06);
  g.add(plaque);

  for (const lx of [-1.62, 1.62]) {
    const lm = new THREE.MeshBasicMaterial({ color: 0xfff1cc });
    lampMats.push(lm);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), lm);
    globe.position.set(lx, 0.14 + 1.88, gateZ + portalD / 2 + 0.08);
    g.add(globe);
  }

  const rearRetain = createInkBox(5.5, 1.15, 0.36, RETAIN_WALL, { castShadow: false });
  rearRetain.position.set(0, 0.14 + 0.575, -4.38);
  g.add(rearRetain);
  const rearTurf = createInkBox(5.6, 0.22, 0.42, '#5e914c', { castShadow: false });
  rearTurf.position.set(0, 0.14 + 1.24, -4.38);
  g.add(rearTurf);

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
 * Campus Landmark: 國立臺北大學 臺北校區 (NTPU Taipei Campus) —
 * Dignified red-brick & stone archway gate, deep-blue academic signboard, courtyard planters,
 * evening lamp posts, YouBike rack, and street-facing plaza bench!
 */
export function buildNtpuCampus(zone) {
  const g = new THREE.Group();
  const W = 11.4;
  const winMats = [];
  const signMats = [];
  const globeMats = [];

  const BRICK_RED = '#a64438';
  const STONE_CREAM = '#eee6d4';
  const NTPU_BLUE = '#1d4e89';
  const TRIM_GOLD = '#d9b566';

  // Courtyard stone terrace (z ∈ [-4.64, -0.66] — strictly clear of viaduct parapet -4.925 & back-sidewalk peds!)
  const terrace = createInkBox(W + 0.4, 0.14, 3.98, '#e5ddcc', { castShadow: false });
  terrace.position.set(0, 0.07, -2.65);
  g.add(terrace);

  for (const lx of [-3.65, 3.65]) {
    const lawn = createInkBox(3.3, 0.06, 2.2, '#7fa65e', { edges: false, castShadow: false });
    lawn.position.set(lx, 0.15, -2.85);
    g.add(lawn);
  }

  const walk = createInkBox(2.8, 0.07, 3.1, '#c99c80', { castShadow: false });
  walk.position.set(0, 0.15, -2.35);
  g.add(walk);

  // Compact red-brick & cream-stone academic hall backdrop (z ∈ [-4.47, -3.23] — well clear of viaduct!)
  const hallW = 7.6;
  const hallH = 2.85;
  const hallD = 1.24;
  const hallZ = -3.85;

  const hallBody = createInkBox(hallW, hallH, hallD, STONE_CREAM);
  hallBody.position.set(0, 0.14 + hallH / 2, hallZ);
  g.add(hallBody);

  const hallBase = createInkBox(hallW + 0.16, 0.56, hallD + 0.12, BRICK_RED);
  hallBase.position.set(0, 0.42, hallZ);
  g.add(hallBase);

  const hallCornice = createInkBox(hallW + 0.24, 0.2, hallD + 0.2, BRICK_RED);
  hallCornice.position.set(0, 0.14 + hallH, hallZ);
  g.add(hallCornice);

  const hallRoofCap = createInkBox(hallW * 0.52, 0.34, hallD * 0.72, NTPU_BLUE);
  hallRoofCap.position.set(0, 0.14 + hallH + 0.24, hallZ);
  g.add(hallRoofCap);

  const winMat = createToonMaterial('#53697c', {
    emissive: new THREE.Color('#ffd88a'),
    emissiveIntensity: 0.06,
  });
  winMats.push(winMat);
  for (const wx of [-2.85, -1.75, -0.65, 0.65, 1.75, 2.85]) {
    for (const wy of [1.22, 2.26]) {
      const pane = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.62, 0.12), winMat);
      pane.position.set(wx, wy, hallZ + hallD / 2 + 0.02);
      addInkEdges(pane, 25, SOFT_INK_LINE_MAT);
      g.add(pane);
    }
  }

  // Dignified red-brick & stone archway gate (gateZ = -2.02)
  const gateZ = -2.02;
  const pierSpecs = [
    [-2.55, 0.52, 2.25],
    [-1.28, 0.62, 2.68],
    [1.28, 0.62, 2.68],
    [2.55, 0.52, 2.25],
  ];
  for (const [px, pw, ph] of pierSpecs) {
    const shaft = createInkBox(pw, ph, 0.56, BRICK_RED);
    shaft.position.set(px, 0.14 + ph / 2, gateZ);
    g.add(shaft);
    const base = createInkBox(pw + 0.14, 0.34, 0.68, STONE_CREAM);
    base.position.set(px, 0.31, gateZ);
    g.add(base);
    const cap = createInkBox(pw + 0.16, 0.18, 0.7, STONE_CREAM);
    cap.position.set(px, 0.14 + ph + 0.08, gateZ);
    g.add(cap);
  }

  // Main arched stone lintel + flanking portal beams
  const mainLintel = createInkBox(3.46, 0.44, 0.66, STONE_CREAM);
  mainLintel.position.set(0, 0.14 + 2.74, gateZ);
  g.add(mainLintel);
  const mainCap = createInkBox(3.68, 0.16, 0.76, BRICK_RED);
  mainCap.position.set(0, 0.14 + 3.04, gateZ);
  g.add(mainCap);
  for (const sx of [-1.92, 1.92]) {
    const sideLintel = createInkBox(0.92, 0.24, 0.52, STONE_CREAM);
    sideLintel.position.set(sx, 0.14 + 2.2, gateZ);
    g.add(sideLintel);
  }

  // Deep-blue academic signboard ("國立臺北大學 · 臺北校區")
  const signW = 3.24;
  const signH = 0.68;
  const { mesh: signBoard, signMat } = createSignPlaque({
    width: signW,
    height: signH,
    depth: 0.1,
    frameColor: NTPU_BLUE,
    emissiveColor: '#e8f1ff',
    emissiveIntensity: 0.1,
    gradientMap: winMat.gradientMap,
    edgeThreshold: 20,
    textureOptions: {
      text: '國立臺北大學・臺北校區',
      subtext: 'NATIONAL TAIPEI UNIVERSITY · TAIPEI CAMPUS',
      badgeText: '北大',
      badgeBg: TRIM_GOLD,
      badgeColor: '#1a2c47',
      bgColor: NTPU_BLUE,
      textColor: '#faf6ec',
      borderColor: TRIM_GOLD,
      accentColor: TRIM_GOLD,
      width: Math.round(160 * (signW / signH)),
      height: 160,
      align: 'left',
    },
  });
  signMats.push(signMat);
  signBoard.position.set(0, 0.14 + 2.76, gateZ + 0.36);
  g.add(signBoard);

  // Evening campus lamp posts flanking the main archway
  const globeMat = new THREE.MeshBasicMaterial({ color: 0xf7eed6 });
  globeMats.push(globeMat);
  for (const lx of [-1.28, 1.28]) {
    const lampStem = createInkCylinder(0.04, 0.055, 0.42, 8, '#343a40', { castShadow: false });
    lampStem.position.set(lx, 0.14 + 3.02, gateZ);
    g.add(lampStem);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), globeMat);
    globe.position.set(lx, 0.14 + 3.28, gateZ);
    g.add(globe);
  }

  // Landscaped courtyard planters & trees
  for (const [px, seed] of [[-4.15, 0], [4.15, 2]]) {
    createPlanterBox(g, {
      x: px,
      y: 0.14,
      z: -1.16,
      width: 1.72,
      height: 0.38,
      depth: 0.56,
      boxColor: STONE_CREAM,
      rimColor: BRICK_RED,
      rimHeight: 0.07,
      puffCount: 4,
      foliageSeed: seed,
    });
  }
  for (const [tx, tz, v] of [[-4.45, -2.65, 0], [4.45, -2.65, 2]]) {
    const t = createStreetTree(v);
    t.scale.setScalar(0.76);
    t.position.set(tx, 0.14, tz);
    g.add(t);
  }

  // Plaza bench facing the street (+Z -> rotation.y = Math.PI!)
  const bench = createBench();
  bench.position.set(2.35, 0.14, -1.16);
  bench.rotation.y = Math.PI;
  g.add(bench);

  // 5-slot YouBike rack neatly parked on front-left plaza
  const bikes = createYouBikeRack(5);
  bikes.position.set(-2.35, 0.14, -1.18);
  g.add(bikes);

  tagLandmarkMeshes(g, zone);

  return {
    group: g,
    width: W,
    anchorLocal: new THREE.Vector3(0, 3.65, gateZ),
    setNight(factor) {
      const f = Math.max(0, Math.min(1, Number.isFinite(factor) ? factor : 0));
      for (const m of winMats) {
        m.emissiveIntensity = 0.06 + f * 0.85;
        m.color.setHex(f > 0.4 ? 0xf2d99b : 0x53697c);
      }
      for (const m of signMats) {
        m.emissiveIntensity = 0.1 + f * 0.75;
      }
      for (const m of globeMats) {
        m.color.setHex(f > 0.2 ? 0xffe494 : 0xf7eed6);
      }
    },
    setYouBikeCount(available) {
      bikes.userData?.setBikeCount?.(available);
    },
  };
}

/**
 * Campus Landmark: 東吳大學 城中校區 (Soochow University Downtown Campus) —
 * Signature crimson & black-gold gate piers, deep-crimson academic signboard, compact law/business hall,
 * courtyard planters, evening lamp posts, 5-slot YouBike rack, and street-facing plaza bench!
 */
export function buildScuCampus(zone) {
  const g = new THREE.Group();
  const W = 11.4;
  const winMats = [];
  const signMats = [];
  const globeMats = [];

  const CRIMSON = '#8b1e24';
  const OBSIDIAN = '#232120';
  const GOLD = '#d6a844';
  const STONE = '#eae2d2';

  // Courtyard stone terrace (z ∈ [-4.64, -0.66] — strictly clear of viaduct & back-sidewalk peds!)
  const terrace = createInkBox(W + 0.4, 0.14, 3.98, '#e3dbca', { castShadow: false });
  terrace.position.set(0, 0.07, -2.65);
  g.add(terrace);

  for (const lx of [-3.65, 3.65]) {
    const lawn = createInkBox(3.3, 0.06, 2.2, '#799e5b', { edges: false, castShadow: false });
    lawn.position.set(lx, 0.15, -2.85);
    g.add(lawn);
  }
  const walk = createInkBox(2.8, 0.07, 3.1, '#d1c6b4', { castShadow: false });
  walk.position.set(0, 0.15, -2.35);
  g.add(walk);

  // Compact law/business campus hall backdrop (z ∈ [-4.47, -3.23] — well clear of viaduct!)
  const hallW = 7.6;
  const hallH = 2.9;
  const hallD = 1.24;
  const hallZ = -3.85;

  const hallBody = createInkBox(hallW, hallH, hallD, STONE);
  hallBody.position.set(0, 0.14 + hallH / 2, hallZ);
  g.add(hallBody);
  const hallBase = createInkBox(hallW + 0.16, 0.54, hallD + 0.12, OBSIDIAN);
  hallBase.position.set(0, 0.41, hallZ);
  g.add(hallBase);
  const hallCrown = createInkBox(hallW + 0.24, 0.22, hallD + 0.2, CRIMSON);
  hallCrown.position.set(0, 0.14 + hallH, hallZ);
  g.add(hallCrown);
  const goldTrim = createInkBox(hallW + 0.26, 0.065, hallD + 0.22, GOLD, { edges: false, castShadow: false });
  goldTrim.position.set(0, 0.14 + hallH + 0.13, hallZ);
  g.add(goldTrim);

  const winMat = createToonMaterial('#516270', {
    emissive: new THREE.Color('#ffd88a'),
    emissiveIntensity: 0.06,
  });
  winMats.push(winMat);
  for (const wx of [-2.85, -1.75, -0.65, 0.65, 1.75, 2.85]) {
    for (const wy of [1.2, 2.26]) {
      const pane = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.64, 0.12), winMat);
      pane.position.set(wx, wy, hallZ + hallD / 2 + 0.02);
      addInkEdges(pane, 25, SOFT_INK_LINE_MAT);
      g.add(pane);
    }
  }

  // Signature Soochow crimson & black-gold gate piers (gateZ = -2.02)
  const gateZ = -2.02;
  const pierSpecs = [
    [-2.55, 0.52, 2.25],
    [-1.28, 0.64, 2.72],
    [1.28, 0.64, 2.72],
    [2.55, 0.52, 2.25],
  ];
  for (const [px, pw, ph] of pierSpecs) {
    const shaft = createInkBox(pw, ph, 0.56, CRIMSON);
    shaft.position.set(px, 0.14 + ph / 2, gateZ);
    g.add(shaft);
    const base = createInkBox(pw + 0.14, 0.36, 0.68, OBSIDIAN);
    base.position.set(px, 0.32, gateZ);
    g.add(base);
    const cap = createInkBox(pw + 0.16, 0.18, 0.7, OBSIDIAN);
    cap.position.set(px, 0.14 + ph + 0.08, gateZ);
    g.add(cap);
    const gRing = createInkBox(pw + 0.18, 0.055, 0.72, GOLD, { edges: false, castShadow: false });
    gRing.position.set(px, 0.14 + ph - 0.03, gateZ);
    g.add(gRing);
  }

  const mainLintel = createInkBox(3.48, 0.44, 0.66, OBSIDIAN);
  mainLintel.position.set(0, 0.14 + 2.76, gateZ);
  g.add(mainLintel);
  const lintelGold = createInkBox(3.64, 0.12, 0.74, GOLD);
  lintelGold.position.set(0, 0.14 + 3.04, gateZ);
  g.add(lintelGold);

  // Deep-crimson academic signboard ("東吳大學・城中校區")
  const signW = 3.2;
  const signH = 0.68;
  const { mesh: signBoard, signMat } = createSignPlaque({
    width: signW,
    height: signH,
    depth: 0.1,
    frameColor: CRIMSON,
    emissiveColor: '#ffe9c4',
    emissiveIntensity: 0.1,
    gradientMap: winMat.gradientMap,
    edgeThreshold: 20,
    textureOptions: {
      text: '東吳大學・城中校區',
      subtext: 'SOOCHOW UNIVERSITY · DOWNTOWN',
      badgeText: '東吳',
      badgeBg: GOLD,
      badgeColor: '#1f1e1d',
      bgColor: CRIMSON,
      textColor: '#faf6ec',
      borderColor: GOLD,
      accentColor: GOLD,
      width: Math.round(160 * (signW / signH)),
      height: 160,
      align: 'left',
    },
  });
  signMats.push(signMat);
  signBoard.position.set(0, 0.14 + 2.76, gateZ + 0.36);
  g.add(signBoard);

  // Evening campus lamp posts flanking the main gate
  const globeMat = new THREE.MeshBasicMaterial({ color: 0xf7eed6 });
  globeMats.push(globeMat);
  for (const lx of [-1.28, 1.28]) {
    const stem = createInkCylinder(0.04, 0.055, 0.42, 8, OBSIDIAN, { castShadow: false });
    stem.position.set(lx, 0.14 + 3.04, gateZ);
    g.add(stem);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), globeMat);
    globe.position.set(lx, 0.14 + 3.3, gateZ);
    g.add(globe);
  }

  for (const [px, seed] of [[-4.15, 1], [4.15, 3]]) {
    createPlanterBox(g, {
      x: px,
      y: 0.14,
      z: -1.16,
      width: 1.72,
      height: 0.38,
      depth: 0.56,
      boxColor: STONE,
      rimColor: CRIMSON,
      rimHeight: 0.07,
      puffCount: 4,
      foliageSeed: seed,
    });
  }
  for (const [tx, tz, v] of [[-4.45, -2.65, 1], [4.45, -2.65, 0]]) {
    const t = createStreetTree(v);
    t.scale.setScalar(0.76);
    t.position.set(tx, 0.14, tz);
    g.add(t);
  }

  // Plaza bench facing the street (+Z -> rotation.y = Math.PI!)
  const bench = createBench();
  bench.position.set(2.35, 0.14, -1.16);
  bench.rotation.y = Math.PI;
  g.add(bench);

  const bikes = createYouBikeRack(5);
  bikes.position.set(-2.35, 0.14, -1.18);
  g.add(bikes);

  tagLandmarkMeshes(g, zone);

  return {
    group: g,
    width: W,
    anchorLocal: new THREE.Vector3(0, 3.65, gateZ),
    setNight(factor) {
      const f = Math.max(0, Math.min(1, Number.isFinite(factor) ? factor : 0));
      for (const m of winMats) {
        m.emissiveIntensity = 0.06 + f * 0.85;
        m.color.setHex(f > 0.4 ? 0xf2d99b : 0x516270);
      }
      for (const m of signMats) m.emissiveIntensity = 0.1 + f * 0.75;
      for (const m of globeMats) m.color.setHex(f > 0.2 ? 0xffe494 : 0xf7eed6);
    },
    setYouBikeCount(available) {
      bikes.userData?.setBikeCount?.(available);
    },
  };
}

/**
 * Campus Landmark: 臺北市立大學 博愛校區 (University of Taipei Boai Campus) —
 * Classic red-brick & limestone municipal academy archway gate, deep-blue signboard,
 * green courtyard trees & planters, evening lamp posts, 5-slot YouBike rack, and street-facing plaza bench!
 */
export function buildUtaipeiCampus(zone) {
  const g = new THREE.Group();
  const W = 11.4;
  const winMats = [];
  const signMats = [];
  const globeMats = [];

  const BRICK = '#a64438';
  const LIMESTONE = '#eee6d4';
  const MUNICIPAL_BLUE = '#2c5f8a';
  const TRIM_GOLD = '#d9b566';

  // Courtyard stone terrace (z ∈ [-4.64, -0.66])
  const terrace = createInkBox(W + 0.4, 0.14, 3.98, '#e6ded0', { castShadow: false });
  terrace.position.set(0, 0.07, -2.65);
  g.add(terrace);

  for (const lx of [-3.65, 3.65]) {
    const lawn = createInkBox(3.3, 0.06, 2.2, '#7ea65c', { edges: false, castShadow: false });
    lawn.position.set(lx, 0.15, -2.85);
    g.add(lawn);
  }
  const walk = createInkBox(2.8, 0.07, 3.1, '#d6c8b2', { castShadow: false });
  walk.position.set(0, 0.15, -2.35);
  g.add(walk);

  // Classic municipal red-brick & limestone hall backdrop (z ∈ [-4.47, -3.23])
  const hallW = 7.8;
  const hallH = 2.85;
  const hallD = 1.24;
  const hallZ = -3.85;

  const hallBody = createInkBox(hallW, hallH, hallD, BRICK);
  hallBody.position.set(0, 0.14 + hallH / 2, hallZ);
  g.add(hallBody);
  const hallBase = createInkBox(hallW + 0.16, 0.48, hallD + 0.12, LIMESTONE);
  hallBase.position.set(0, 0.38, hallZ);
  g.add(hallBase);
  const hallBelt = createInkBox(hallW + 0.18, 0.14, hallD + 0.14, LIMESTONE);
  hallBelt.position.set(0, 0.14 + hallH * 0.52, hallZ);
  g.add(hallBelt);
  const hallCornice = createInkBox(hallW + 0.24, 0.22, hallD + 0.2, LIMESTONE);
  hallCornice.position.set(0, 0.14 + hallH, hallZ);
  g.add(hallCornice);
  const roofCrest = createInkBox(hallW * 0.46, 0.32, hallD * 0.72, MUNICIPAL_BLUE);
  roofCrest.position.set(0, 0.14 + hallH + 0.24, hallZ);
  g.add(roofCrest);

  const winMat = createToonMaterial('#53697c', {
    emissive: new THREE.Color('#ffd88a'),
    emissiveIntensity: 0.06,
  });
  winMats.push(winMat);
  for (const wx of [-2.95, -1.8, -0.65, 0.65, 1.8, 2.95]) {
    for (const wy of [1.18, 2.24]) {
      const pane = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.62, 0.12), winMat);
      pane.position.set(wx, wy, hallZ + hallD / 2 + 0.02);
      addInkEdges(pane, 25, SOFT_INK_LINE_MAT);
      g.add(pane);
    }
  }

  // Classic red-brick & limestone municipal academy archway gate (gateZ = -2.02)
  const gateZ = -2.02;
  const pierSpecs = [
    [-2.55, 0.52, 2.25],
    [-1.28, 0.62, 2.68],
    [1.28, 0.62, 2.68],
    [2.55, 0.52, 2.25],
  ];
  for (const [px, pw, ph] of pierSpecs) {
    const shaft = createInkBox(pw, ph, 0.56, LIMESTONE);
    shaft.position.set(px, 0.14 + ph / 2, gateZ);
    g.add(shaft);
    const brickBand = createInkBox(pw + 0.05, ph * 0.45, 0.6, BRICK, { castShadow: false });
    brickBand.position.set(px, 0.14 + ph * 0.38, gateZ);
    g.add(brickBand);
    const cap = createInkBox(pw + 0.16, 0.18, 0.7, LIMESTONE);
    cap.position.set(px, 0.14 + ph + 0.08, gateZ);
    g.add(cap);
  }

  const mainLintel = createInkBox(3.48, 0.44, 0.66, LIMESTONE);
  mainLintel.position.set(0, 0.14 + 2.74, gateZ);
  g.add(mainLintel);
  const archCap = createInkBox(3.68, 0.16, 0.76, MUNICIPAL_BLUE);
  archCap.position.set(0, 0.14 + 3.04, gateZ);
  g.add(archCap);

  // Deep-blue academic signboard ("臺北市立大學・博愛校區")
  const signW = 3.24;
  const signH = 0.68;
  const { mesh: signBoard, signMat } = createSignPlaque({
    width: signW,
    height: signH,
    depth: 0.1,
    frameColor: MUNICIPAL_BLUE,
    emissiveColor: '#e8f1ff',
    emissiveIntensity: 0.1,
    gradientMap: winMat.gradientMap,
    edgeThreshold: 20,
    textureOptions: {
      text: '臺北市立大學・博愛校區',
      subtext: 'UNIVERSITY OF TAIPEI · BOAI CAMPUS',
      badgeText: '北市大',
      badgeBg: TRIM_GOLD,
      badgeColor: '#1a2c47',
      bgColor: MUNICIPAL_BLUE,
      textColor: '#faf6ec',
      borderColor: TRIM_GOLD,
      accentColor: TRIM_GOLD,
      width: Math.round(160 * (signW / signH)),
      height: 160,
      align: 'left',
    },
  });
  signMats.push(signMat);
  signBoard.position.set(0, 0.14 + 2.76, gateZ + 0.36);
  g.add(signBoard);

  // Evening campus lamp posts flanking the main archway
  const globeMat = new THREE.MeshBasicMaterial({ color: 0xf7eed6 });
  globeMats.push(globeMat);
  for (const lx of [-1.28, 1.28]) {
    const stem = createInkCylinder(0.04, 0.055, 0.42, 8, '#343a40', { castShadow: false });
    stem.position.set(lx, 0.14 + 3.02, gateZ);
    g.add(stem);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), globeMat);
    globe.position.set(lx, 0.14 + 3.28, gateZ);
    g.add(globe);
  }

  for (const [px, seed] of [[-4.15, 2], [4.15, 0]]) {
    createPlanterBox(g, {
      x: px,
      y: 0.14,
      z: -1.16,
      width: 1.72,
      height: 0.38,
      depth: 0.56,
      boxColor: LIMESTONE,
      rimColor: MUNICIPAL_BLUE,
      rimHeight: 0.07,
      puffCount: 4,
      foliageSeed: seed,
    });
  }
  for (const [tx, tz, v] of [[-4.45, -2.65, 2], [4.45, -2.65, 1]]) {
    const t = createStreetTree(v);
    t.scale.setScalar(0.76);
    t.position.set(tx, 0.14, tz);
    g.add(t);
  }

  // Plaza bench facing the street (+Z -> rotation.y = Math.PI!)
  const bench = createBench();
  bench.position.set(2.35, 0.14, -1.16);
  bench.rotation.y = Math.PI;
  g.add(bench);

  const bikes = createYouBikeRack(5);
  bikes.position.set(-2.35, 0.14, -1.18);
  g.add(bikes);

  tagLandmarkMeshes(g, zone);

  return {
    group: g,
    width: W,
    anchorLocal: new THREE.Vector3(0, 3.65, gateZ),
    setNight(factor) {
      const f = Math.max(0, Math.min(1, Number.isFinite(factor) ? factor : 0));
      for (const m of winMats) {
        m.emissiveIntensity = 0.06 + f * 0.85;
        m.color.setHex(f > 0.4 ? 0xf2d99b : 0x53697c);
      }
      for (const m of signMats) m.emissiveIntensity = 0.1 + f * 0.75;
      for (const m of globeMats) m.color.setHex(f > 0.2 ? 0xffe494 : 0xf7eed6);
    },
    setYouBikeCount(available) {
      bikes.userData?.setBikeCount?.(available);
    },
  };
}

/**
 * Campus Landmark: 國立臺北教育大學 (NTUE) —
 * Warm red-brick heritage arcade gate with arched brick portals, deep-forest-green academic signboard,
 * heritage hall backdrop, courtyard trees/planters, evening lamp posts, YouBike rack & street-facing bench!
 */
export function buildNtueCampus(zone) {
  const g = new THREE.Group();
  const W = 11.4;
  const winMats = [];
  const signMats = [];
  const globeMats = [];

  const BRICK_WARM = '#b04e3c';
  const BRICK_DARK = '#8c3b2e';
  const CREAM_STONE = '#efe7d6';
  const FOREST_GREEN = '#2d6a4f';
  const GOLD = '#d9b566';

  // Courtyard stone terrace (z ∈ [-4.64, -0.66])
  const terrace = createInkBox(W + 0.4, 0.14, 3.98, '#e5ddcc', { castShadow: false });
  terrace.position.set(0, 0.07, -2.65);
  g.add(terrace);

  for (const lx of [-3.65, 3.65]) {
    const lawn = createInkBox(3.3, 0.06, 2.2, '#7ba35b', { edges: false, castShadow: false });
    lawn.position.set(lx, 0.15, -2.85);
    g.add(lawn);
  }
  const walk = createInkBox(2.9, 0.07, 3.1, '#c99374', { castShadow: false });
  walk.position.set(0, 0.15, -2.35);
  g.add(walk);

  // Warm red-brick heritage campus hall backdrop (z ∈ [-4.47, -3.23])
  const hallW = 7.8;
  const hallH = 2.85;
  const hallD = 1.24;
  const hallZ = -3.85;

  const hallBody = createInkBox(hallW, hallH, hallD, BRICK_WARM);
  hallBody.position.set(0, 0.14 + hallH / 2, hallZ);
  g.add(hallBody);
  const hallPlinth = createInkBox(hallW + 0.16, 0.44, hallD + 0.12, CREAM_STONE);
  hallPlinth.position.set(0, 0.36, hallZ);
  g.add(hallPlinth);
  const hallCornice = createInkBox(hallW + 0.24, 0.2, hallD + 0.2, CREAM_STONE);
  hallCornice.position.set(0, 0.14 + hallH, hallZ);
  g.add(hallCornice);
  const hallGable = createInkBox(2.4, 0.56, hallD * 0.78, BRICK_DARK);
  hallGable.position.set(0, 0.14 + hallH + 0.36, hallZ);
  g.add(hallGable);

  const winMat = createToonMaterial('#53697c', {
    emissive: new THREE.Color('#ffd88a'),
    emissiveIntensity: 0.06,
  });
  winMats.push(winMat);
  for (const wx of [-2.95, -1.8, -0.65, 0.65, 1.8, 2.95]) {
    for (const wy of [1.18, 2.22]) {
      const pane = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.62, 0.12), winMat);
      pane.position.set(wx, wy, hallZ + hallD / 2 + 0.02);
      addInkEdges(pane, 25, SOFT_INK_LINE_MAT);
      g.add(pane);
    }
  }

  // Warm red-brick heritage arcade gate with arched brick portals (gateZ = -2.02)
  const gateZ = -2.02;
  const pierSpecs = [
    [-2.75, 0.5, 2.28],
    [-1.32, 0.62, 2.7],
    [1.32, 0.62, 2.7],
    [2.75, 0.5, 2.28],
  ];
  for (const [px, pw, ph] of pierSpecs) {
    const shaft = createInkBox(pw, ph, 0.56, BRICK_WARM);
    shaft.position.set(px, 0.14 + ph / 2, gateZ);
    g.add(shaft);
    const base = createInkBox(pw + 0.14, 0.34, 0.68, CREAM_STONE);
    base.position.set(px, 0.31, gateZ);
    g.add(base);
    const cap = createInkBox(pw + 0.16, 0.18, 0.7, CREAM_STONE);
    cap.position.set(px, 0.14 + ph + 0.08, gateZ);
    g.add(cap);
  }

  // Arched brick side portals
  const archGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.48, 12, 1, false, 0, Math.PI);
  archGeo.rotateZ(Math.PI / 2);
  archGeo.rotateY(Math.PI / 2);
  const archMat = createToonMaterial(BRICK_DARK);
  for (const ax of [-2.04, 2.04]) {
    const arch = new THREE.Mesh(archGeo, archMat);
    arch.position.set(ax, 0.14 + 1.98, gateZ);
    arch.scale.set(1.0, 0.75, 1.0);
    arch.castShadow = false;
    addInkEdges(arch, 28, INK_LINE_MAT);
    g.add(arch);
    const sideBeam = createInkBox(1.05, 0.2, 0.54, CREAM_STONE);
    sideBeam.position.set(ax, 0.14 + 2.32, gateZ);
    g.add(sideBeam);
  }

  const mainLintel = createInkBox(3.52, 0.46, 0.66, CREAM_STONE);
  mainLintel.position.set(0, 0.14 + 2.76, gateZ);
  g.add(mainLintel);
  const mainCap = createInkBox(3.72, 0.16, 0.76, FOREST_GREEN);
  mainCap.position.set(0, 0.14 + 3.06, gateZ);
  g.add(mainCap);

  // Deep-forest-green academic signboard ("國立臺北教育大學 · NTUE")
  const signW = 3.24;
  const signH = 0.68;
  const { mesh: signBoard, signMat } = createSignPlaque({
    width: signW,
    height: signH,
    depth: 0.1,
    frameColor: FOREST_GREEN,
    emissiveColor: '#e6faee',
    emissiveIntensity: 0.1,
    gradientMap: winMat.gradientMap,
    edgeThreshold: 20,
    textureOptions: {
      text: '國立臺北教育大學・NTUE',
      subtext: 'NATIONAL TAIPEI UNIV. OF EDUCATION',
      badgeText: '國北',
      badgeBg: GOLD,
      badgeColor: '#1d3b2d',
      bgColor: FOREST_GREEN,
      textColor: '#faf6ec',
      borderColor: GOLD,
      accentColor: GOLD,
      width: Math.round(160 * (signW / signH)),
      height: 160,
      align: 'left',
    },
  });
  signMats.push(signMat);
  signBoard.position.set(0, 0.14 + 2.76, gateZ + 0.36);
  g.add(signBoard);

  // Evening campus lamp posts
  const globeMat = new THREE.MeshBasicMaterial({ color: 0xf7eed6 });
  globeMats.push(globeMat);
  for (const lx of [-1.32, 1.32]) {
    const stem = createInkCylinder(0.04, 0.055, 0.42, 8, '#343a40', { castShadow: false });
    stem.position.set(lx, 0.14 + 3.04, gateZ);
    g.add(stem);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), globeMat);
    globe.position.set(lx, 0.14 + 3.3, gateZ);
    g.add(globe);
  }

  for (const [px, seed] of [[-4.2, 0], [4.2, 2]]) {
    createPlanterBox(g, {
      x: px,
      y: 0.14,
      z: -1.16,
      width: 1.68,
      height: 0.38,
      depth: 0.56,
      boxColor: CREAM_STONE,
      rimColor: BRICK_WARM,
      rimHeight: 0.07,
      puffCount: 4,
      foliageSeed: seed,
    });
  }
  for (const [tx, tz, v] of [[-4.45, -2.65, 2], [4.45, -2.65, 0]]) {
    const t = createStreetTree(v);
    t.scale.setScalar(0.76);
    t.position.set(tx, 0.14, tz);
    g.add(t);
  }

  // Plaza bench facing the street (+Z -> rotation.y = Math.PI!)
  const bench = createBench();
  bench.position.set(2.35, 0.14, -1.16);
  bench.rotation.y = Math.PI;
  g.add(bench);

  const bikes = createYouBikeRack(5);
  bikes.position.set(-2.35, 0.14, -1.18);
  g.add(bikes);

  tagLandmarkMeshes(g, zone);

  return {
    group: g,
    width: W,
    anchorLocal: new THREE.Vector3(0, 3.65, gateZ),
    setNight(factor) {
      const f = Math.max(0, Math.min(1, Number.isFinite(factor) ? factor : 0));
      for (const m of winMats) {
        m.emissiveIntensity = 0.06 + f * 0.85;
        m.color.setHex(f > 0.4 ? 0xf2d99b : 0x53697c);
      }
      for (const m of signMats) m.emissiveIntensity = 0.1 + f * 0.75;
      for (const m of globeMats) m.color.setHex(f > 0.2 ? 0xffe494 : 0xf7eed6);
    },
    setYouBikeCount(available) {
      bikes.userData?.setBikeCount?.(available);
    },
  };
}

/**
 * Campus Landmark: 國立政治大學 (NCCU) —
 * Iconic white-stone modernist archway gate with deep-navy/gold crest accent,
 * lush Wenshan green hillside terraced backdrop, courtyard planters, evening lamp posts,
 * 5-slot YouBike rack, and street-facing plaza bench!
 */
export function buildNccuCampus(zone) {
  const g = new THREE.Group();
  const W = 11.4;
  const signMats = [];
  const globeMats = [];

  const WHITE_STONE = '#f3efe6';
  const STONE_SHADE = '#dfd8ca';
  const NCCU_NAVY = '#1c355e';
  const GOLD = '#d9b566';

  // Courtyard stone terrace (z ∈ [-4.64, -0.66])
  const terrace = createInkBox(W + 0.4, 0.14, 3.98, '#e6dfd1', { castShadow: false });
  terrace.position.set(0, 0.07, -2.65);
  g.add(terrace);

  const walk = createInkBox(3.1, 0.07, 3.1, '#d8d0c0', { castShadow: false });
  walk.position.set(0, 0.15, -2.35);
  g.add(walk);

  // Lush Wenshan green hillside terraced backdrop behind the gate (strictly z ∈ [-4.58, -3.28], clear of viaduct!)
  const hillBase = createInkBox(9.8, 0.72, 1.22, '#6ea158', { castShadow: false });
  hillBase.position.set(0, 0.14 + 0.36, -3.96);
  g.add(hillBase);
  const hillMid = createInkBox(7.8, 0.72, 0.96, '#588a46', { castShadow: false });
  hillMid.position.set(0, 0.14 + 1.02, -4.08);
  g.add(hillMid);
  const hillTop = createInkBox(5.2, 0.62, 0.72, '#4a7a3b', { castShadow: false });
  hillTop.position.set(0, 0.14 + 1.62, -4.18);
  g.add(hillTop);

  // Hillside trees perched cleanly on Wenshan terraces (scale 0.64..0.72, strictly clear of -4.70!)
  const hillTrees = [
    [-3.95, 0.86, -3.86, 0.66, 0],
    [-2.55, 1.5, -4.02, 0.64, 2],
    [0, 2.02, -4.14, 0.62, 1],
    [2.55, 1.5, -4.02, 0.64, 0],
    [3.95, 0.86, -3.86, 0.66, 2],
  ];
  for (const [tx, ty, tz, sc, v] of hillTrees) {
    const t = createStreetTree(v);
    t.scale.setScalar(sc);
    t.position.set(tx, ty, tz);
    g.add(t);
  }

  // Iconic white-stone modernist NCCU archway gate (gateZ = -2.02)
  const gateZ = -2.02;
  const pierXs = [-2.95, -1.42, 1.42, 2.95];
  for (const px of pierXs) {
    const isMain = Math.abs(px) < 2.0;
    const pw = isMain ? 0.56 : 0.44;
    const ph = isMain ? 2.86 : 2.38;
    const shaft = createInkBox(pw, ph, 0.52, WHITE_STONE);
    shaft.position.set(px, 0.14 + ph / 2, gateZ);
    g.add(shaft);
    const plinth = createInkBox(pw + 0.14, 0.34, 0.64, STONE_SHADE);
    plinth.position.set(px, 0.31, gateZ);
    g.add(plinth);
  }

  // Sleek cantilevered modernist white-stone lintel + deep-navy/gold university crest accent
  const mainBeam = createInkBox(6.8, 0.38, 0.72, WHITE_STONE);
  mainBeam.position.set(0, 0.14 + 2.82, gateZ);
  g.add(mainBeam);
  const navyTrim = createInkBox(6.88, 0.1, 0.76, NCCU_NAVY, { edges: false, castShadow: false });
  navyTrim.position.set(0, 0.14 + 3.04, gateZ);
  g.add(navyTrim);
  const goldAccent = createInkBox(3.6, 0.06, 0.78, GOLD, { edges: false, castShadow: false });
  goldAccent.position.set(0, 0.14 + 3.12, gateZ);
  g.add(goldAccent);

  // Backlit deep-navy signboard ("國立政治大學 · NCCU")
  const signW = 3.36;
  const signH = 0.66;
  const { mesh: signBoard, signMat } = createSignPlaque({
    width: signW,
    height: signH,
    depth: 0.1,
    frameColor: NCCU_NAVY,
    emissiveColor: '#e8f0ff',
    emissiveIntensity: 0.1,
    edgeThreshold: 20,
    textureOptions: {
      text: '國立政治大學・NCCU',
      subtext: 'NATIONAL CHENGCHI UNIVERSITY',
      badgeText: '政大',
      badgeBg: GOLD,
      badgeColor: '#1a2740',
      bgColor: NCCU_NAVY,
      textColor: '#faf6ec',
      borderColor: GOLD,
      accentColor: GOLD,
      width: Math.round(160 * (signW / signH)),
      height: 160,
      align: 'left',
    },
  });
  signMats.push(signMat);
  signBoard.position.set(0, 0.14 + 2.82, gateZ + 0.39);
  g.add(signBoard);

  // Evening campus lamp posts flanking the main modernist piers
  const globeMat = new THREE.MeshBasicMaterial({ color: 0xf7eed6 });
  globeMats.push(globeMat);
  for (const lx of [-2.95, 2.95]) {
    const stem = createInkCylinder(0.04, 0.055, 0.42, 8, '#343a40', { castShadow: false });
    stem.position.set(lx, 0.14 + 3.06, gateZ);
    g.add(stem);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), globeMat);
    globe.position.set(lx, 0.14 + 3.32, gateZ);
    g.add(globe);
  }

  for (const [px, seed] of [[-4.2, 1], [4.2, 3]]) {
    createPlanterBox(g, {
      x: px,
      y: 0.14,
      z: -1.16,
      width: 1.68,
      height: 0.38,
      depth: 0.56,
      boxColor: WHITE_STONE,
      rimColor: NCCU_NAVY,
      rimHeight: 0.07,
      puffCount: 4,
      foliageSeed: seed,
    });
  }

  // Plaza bench facing the street (+Z -> rotation.y = Math.PI!)
  const bench = createBench();
  bench.position.set(2.35, 0.14, -1.16);
  bench.rotation.y = Math.PI;
  g.add(bench);

  const bikes = createYouBikeRack(5);
  bikes.position.set(-2.35, 0.14, -1.18);
  g.add(bikes);

  tagLandmarkMeshes(g, zone);

  return {
    group: g,
    width: W,
    anchorLocal: new THREE.Vector3(0, 3.65, gateZ),
    setNight(factor) {
      const f = Math.max(0, Math.min(1, Number.isFinite(factor) ? factor : 0));
      for (const m of signMats) m.emissiveIntensity = 0.1 + f * 0.78;
      for (const m of globeMats) m.color.setHex(f > 0.2 ? 0xffe494 : 0xf7eed6);
    },
    setYouBikeCount(available) {
      bikes.userData?.setBikeCount?.(available);
    },
  };
}

/**
 * Campus Landmark: 實踐大學 臺北校區 (Shih Chien University, Dazhi) —
 * Iconic exposed architectural concrete (清水模) modernist cantilevered gate,
 * subtle form-tie grid dots, asymmetric geometric courtyard, crimson-red (#a6192e)
 * USC architectural accent plaque, minimalist lighting, YouBike rack & street-facing bench!
 */
export function buildUscCampus(zone) {
  const g = new THREE.Group();
  const W = 11.4;
  const winMats = [];
  const signMats = [];
  const globeMats = [];

  const CONCRETE_LIGHT = '#d2cfc7';
  const CONCRETE_MID = '#c2bfb6';
  const CONCRETE_DARK = '#a8a59c';
  const TIE_DOT = '#78756e';
  const STEEL_DARK = '#2d3136';
  const USC_CRIMSON = '#a6192e';

  // Modernist architectural concrete terrace (z ∈ [-4.64, -0.66])
  const terrace = createInkBox(W + 0.4, 0.14, 3.98, '#dedbd3', { castShadow: false });
  terrace.position.set(0, 0.07, -2.65);
  g.add(terrace);

  // Asymmetric geometric courtyard pads + tranquil reflecting water strip
  const leftLawn = createInkBox(3.1, 0.06, 2.05, '#6e9654', { edges: false, castShadow: false });
  leftLawn.position.set(-3.75, 0.15, -2.85);
  g.add(leftLawn);

  const rightLawn = createInkBox(2.45, 0.06, 1.55, '#78a05d', { edges: false, castShadow: false });
  rightLawn.position.set(3.95, 0.15, -3.1);
  g.add(rightLawn);

  // Asymmetric concrete promenade slab
  const walk = createInkBox(3.2, 0.07, 3.15, '#cfccc4', { castShadow: false });
  walk.position.set(-0.15, 0.15, -2.35);
  g.add(walk);

  // Minimalist reflecting pool strip on right foreground
  const poolRim = createInkBox(1.85, 0.12, 0.72, CONCRETE_MID, { castShadow: false });
  poolRim.position.set(2.45, 0.2, -2.65);
  g.add(poolRim);
  const poolWater = createInkBox(1.65, 0.05, 0.54, '#6a97a6', { edges: false, castShadow: false });
  poolWater.position.set(2.45, 0.25, -2.65);
  g.add(poolWater);

  // Exposed-concrete (清水模) modernist design-hall backdrop (z ∈ [-4.47, -3.23])
  const hallW = 7.9;
  const hallH = 2.95;
  const hallD = 1.24;
  const hallZ = -3.85;

  const hallBody = createInkBox(hallW, hallH, hallD, CONCRETE_MID);
  hallBody.position.set(0, 0.14 + hallH / 2, hallZ);
  g.add(hallBody);

  // Asymmetric cantilevered upper concrete gallery volume
  const upperBox = createInkBox(4.3, 0.68, hallD + 0.18, CONCRETE_LIGHT);
  upperBox.position.set(1.15, 0.14 + hallH + 0.24, hallZ + 0.06);
  g.add(upperBox);

  // Sleek dark-steel vertical architectural fin + crimson USC accent strip
  const redFin = createInkBox(0.2, hallH + 0.58, 0.26, USC_CRIMSON, { castShadow: false });
  redFin.position.set(-2.65, 0.14 + (hallH + 0.58) / 2, hallZ + hallD / 2 + 0.04);
  g.add(redFin);

  // Horizontal modernist ribbon windows (warm glow at night)
  const winMat = createToonMaterial('#566d7e', {
    emissive: new THREE.Color('#ffd98c'),
    emissiveIntensity: 0.06,
  });
  winMats.push(winMat);
  for (const [wx, wy, ww, wh] of [
    [-1.1, 1.32, 2.2, 0.66],
    [1.85, 1.32, 2.45, 0.66],
    [1.15, 2.38, 3.65, 0.58],
  ]) {
    const pane = new THREE.Mesh(new THREE.BoxGeometry(ww, wh, 0.12), winMat);
    pane.position.set(wx, wy, hallZ + hallD / 2 + 0.02);
    addInkEdges(pane, 25, SOFT_INK_LINE_MAT);
    g.add(pane);
  }

  // Helper: subtle 清水模 form-tie grid dots on exposed concrete planes
  const tieDotGeo = new THREE.BoxGeometry(0.055, 0.055, 0.025);
  const tieDotMat = createToonMaterial(TIE_DOT);
  const addTieGrid = (xs, ys, zPos) => {
    for (const dx of xs) {
      for (const dy of ys) {
        const dot = new THREE.Mesh(tieDotGeo, tieDotMat);
        dot.position.set(dx, dy, zPos);
        dot.castShadow = false;
        g.add(dot);
      }
    }
  };
  addTieGrid([-3.45, -3.1, -2.05, -0.35, 3.35], [0.85, 1.55, 2.25, 2.8], hallZ + hallD / 2 + 0.015);

  // === ICONIC 清水模 MODERNIST CANTILEVERED GATE (gateZ = -2.02) ===
  const gateZ = -2.02;

  // Monolithic left exposed-concrete pier
  const leftMonolith = createInkBox(0.92, 2.86, 0.68, CONCRETE_LIGHT);
  leftMonolith.position.set(-2.12, 0.14 + 1.43, gateZ);
  g.add(leftMonolith);
  addTieGrid([-2.38, -1.86], [0.75, 1.35, 1.95, 2.55], gateZ + 0.35);

  // Crimson-red vertical architectural accent bar inset on left concrete monolith
  const gateRedBar = createInkBox(0.14, 2.48, 0.72, USC_CRIMSON, { edges: false, castShadow: false });
  gateRedBar.position.set(-1.72, 0.14 + 1.34, gateZ);
  g.add(gateRedBar);

  // Slimmer offset right steel-and-concrete support blade
  const rightBlade = createInkBox(0.42, 2.54, 0.58, CONCRETE_DARK);
  rightBlade.position.set(1.75, 0.14 + 1.27, gateZ);
  g.add(rightBlade);
  const rightSteelPost = createInkBox(0.12, 2.58, 0.62, STEEL_DARK, { castShadow: false });
  rightSteelPost.position.set(1.5, 0.14 + 1.29, gateZ);
  g.add(rightSteelPost);

  // Dramatic asymmetric cantilevered 清水模 concrete roof beam extending past the right blade!
  const cantileverBeam = createInkBox(5.45, 0.44, 0.84, CONCRETE_LIGHT);
  cantileverBeam.position.set(0.16, 0.14 + 2.74, gateZ);
  g.add(cantileverBeam);
  addTieGrid([-2.2, -1.35, -0.5, 0.35, 1.2, 2.05, 2.65], [0.14 + 2.74], gateZ + 0.43);

  // Crisp dark-steel shadow reveal band beneath cantilever
  const shadowTrim = createInkBox(5.32, 0.07, 0.72, STEEL_DARK, { edges: false, castShadow: false });
  shadowTrim.position.set(0.16, 0.14 + 2.5, gateZ);
  g.add(shadowTrim);

  // Crimson-red (#a6192e) USC architectural accent signboard mounted cleanly on cantilever face
  const signW = 3.24;
  const signH = 0.68;
  const { mesh: signBoard, signMat } = createSignPlaque({
    width: signW,
    height: signH,
    depth: 0.1,
    frameColor: USC_CRIMSON,
    emissiveColor: '#ffe8ec',
    emissiveIntensity: 0.1,
    gradientMap: winMat.gradientMap,
    edgeThreshold: 20,
    textureOptions: {
      text: '實踐大學・USC',
      subtext: 'SHIH CHIEN UNIVERSITY · DAZHI',
      badgeText: '實',
      badgeBg: '#faf6ec',
      badgeColor: USC_CRIMSON,
      bgColor: USC_CRIMSON,
      textColor: '#faf6ec',
      borderColor: '#faf6ec',
      accentColor: '#faf6ec',
      width: Math.round(160 * (signW / signH)),
      height: 160,
      align: 'left',
    },
  });
  signMats.push(signMat);
  signBoard.position.set(0.32, 0.14 + 2.78, gateZ + 0.46);
  g.add(signBoard);

  // Minimalist modernist architectural lighting (under-cantilever linear LED + square bollards)
  const globeMat = new THREE.MeshBasicMaterial({ color: 0xf7eed6 });
  globeMats.push(globeMat);
  const linearLight = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.05, 0.12), globeMat);
  linearLight.position.set(0.15, 0.14 + 2.47, gateZ);
  g.add(linearLight);

  for (const bx of [-3.3, 3.2]) {
    const bollard = createInkBox(0.18, 0.64, 0.18, STEEL_DARK, { castShadow: false });
    bollard.position.set(bx, 0.14 + 0.32, -1.16);
    g.add(bollard);
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.14, 0.19), globeMat);
    lens.position.set(bx, 0.14 + 0.54, -1.16);
    g.add(lens);
  }

  // Geometric concrete planters with muted greenery
  for (const [px, seed] of [[-4.35, 1], [4.35, 2]]) {
    createPlanterBox(g, {
      x: px,
      y: 0.14,
      z: -1.16,
      width: 1.56,
      height: 0.38,
      depth: 0.54,
      boxColor: CONCRETE_MID,
      rimColor: STEEL_DARK,
      rimHeight: 0.06,
      puffCount: 4,
      foliageSeed: seed,
    });
  }

  for (const [tx, tz, v] of [[-4.55, -2.75, 0], [4.65, -2.8, 2]]) {
    const t = createStreetTree(v);
    t.scale.setScalar(0.76);
    t.position.set(tx, 0.14, tz);
    g.add(t);
  }

  // Plaza bench facing the street (+Z -> rotation.y = Math.PI!)
  const bench = createBench();
  bench.position.set(2.35, 0.14, -1.16);
  bench.rotation.y = Math.PI;
  g.add(bench);

  const bikes = createYouBikeRack(5);
  bikes.position.set(-2.35, 0.14, -1.18);
  g.add(bikes);

  tagLandmarkMeshes(g, zone);

  return {
    group: g,
    width: W,
    anchorLocal: new THREE.Vector3(0, 3.65, gateZ),
    setNight(factor) {
      const f = Math.max(0, Math.min(1, Number.isFinite(factor) ? factor : 0));
      for (const m of winMats) {
        m.emissiveIntensity = 0.06 + f * 0.85;
        m.color.setHex(f > 0.4 ? 0xf2d99b : 0x566d7e);
      }
      for (const m of signMats) m.emissiveIntensity = 0.1 + f * 0.78;
      for (const m of globeMats) m.color.setHex(f > 0.2 ? 0xffe494 : 0xf7eed6);
    },
    setYouBikeCount(available) {
      bikes.userData?.setBikeCount?.(available);
    },
  };
}

/**
 * Campus Landmark: 國立臺北科技大學 (National Taipei University of Technology — NTUT) —
 * Iconic 北科大紅樓 (Red House) historic red-brick arched colonnade gate,
 * navy-blue (#004b87) signboard, historic brick hall backdrop, courtyard planters,
 * evening lamp posts, 5-slot YouBike rack & street-facing plaza bench!
 */
export function buildNtutCampus(zone) {
  const g = new THREE.Group();
  const W = 11.4;
  const winMats = [];
  const signMats = [];
  const globeMats = [];

  const RED_BRICK = '#a63f33';
  const BRICK_DARK = '#853026';
  const CREAM_STONE = '#efe6d4';
  const NTUT_NAVY = '#004b87';
  const GOLD = '#d9b566';

  // Courtyard stone terrace (z ∈ [-4.64, -0.66])
  const terrace = createInkBox(W + 0.4, 0.14, 3.98, '#e6ded0', { castShadow: false });
  terrace.position.set(0, 0.07, -2.65);
  g.add(terrace);

  for (const lx of [-3.65, 3.65]) {
    const lawn = createInkBox(3.3, 0.06, 2.2, '#78a059', { edges: false, castShadow: false });
    lawn.position.set(lx, 0.15, -2.85);
    g.add(lawn);
  }
  const walk = createInkBox(2.9, 0.07, 3.1, '#c99374', { castShadow: false });
  walk.position.set(0, 0.15, -2.35);
  g.add(walk);

  // Historic 北科大紅樓 (Red House) brick backdrop hall (z ∈ [-4.47, -3.23])
  const hallW = 7.9;
  const hallH = 2.88;
  const hallD = 1.24;
  const hallZ = -3.85;

  const hallBody = createInkBox(hallW, hallH, hallD, RED_BRICK);
  hallBody.position.set(0, 0.14 + hallH / 2, hallZ);
  g.add(hallBody);
  const hallPlinth = createInkBox(hallW + 0.16, 0.46, hallD + 0.12, CREAM_STONE);
  hallPlinth.position.set(0, 0.37, hallZ);
  g.add(hallPlinth);
  const hallBelt = createInkBox(hallW + 0.18, 0.14, hallD + 0.14, CREAM_STONE);
  hallBelt.position.set(0, 0.14 + hallH * 0.52, hallZ);
  g.add(hallBelt);
  const hallCornice = createInkBox(hallW + 0.24, 0.2, hallD + 0.2, CREAM_STONE);
  hallCornice.position.set(0, 0.14 + hallH, hallZ);
  g.add(hallCornice);

  // Historic dark-slate hipped roof crown & central Red House gable dormer
  const roofCrown = createInkBox(hallW * 0.88, 0.42, hallD * 0.86, '#393e46');
  roofCrown.position.set(0, 0.14 + hallH + 0.28, hallZ);
  g.add(roofCrown);
  const dormer = createInkBox(2.1, 0.56, hallD * 0.68, BRICK_DARK);
  dormer.position.set(0, 0.14 + hallH + 0.42, hallZ + 0.18);
  g.add(dormer);

  const winMat = createToonMaterial('#516678', {
    emissive: new THREE.Color('#ffd88a'),
    emissiveIntensity: 0.06,
  });
  winMats.push(winMat);
  for (const wx of [-2.95, -1.8, -0.65, 0.65, 1.8, 2.95]) {
    for (const wy of [1.18, 2.22]) {
      const pane = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.62, 0.12), winMat);
      pane.position.set(wx, wy, hallZ + hallD / 2 + 0.02);
      addInkEdges(pane, 25, SOFT_INK_LINE_MAT);
      g.add(pane);
    }
  }

  // === ICONIC 北科大紅樓 HISTORIC RED-BRICK ARCHED COLONNADE GATE (gateZ = -2.02) ===
  const gateZ = -2.02;
  const pierSpecs = [
    [-2.78, 0.52, 2.34],
    [-1.34, 0.62, 2.72],
    [1.34, 0.62, 2.72],
    [2.78, 0.52, 2.34],
  ];
  for (const [px, pw, ph] of pierSpecs) {
    const shaft = createInkBox(pw, ph, 0.58, RED_BRICK);
    shaft.position.set(px, 0.14 + ph / 2, gateZ);
    g.add(shaft);
    const base = createInkBox(pw + 0.14, 0.36, 0.7, CREAM_STONE);
    base.position.set(px, 0.32, gateZ);
    g.add(base);
    // Classic Red House cream limestone horizontal band & capital
    const band = createInkBox(pw + 0.06, 0.12, 0.64, CREAM_STONE, { castShadow: false });
    band.position.set(px, 0.14 + ph * 0.56, gateZ);
    g.add(band);
    const cap = createInkBox(pw + 0.16, 0.18, 0.72, CREAM_STONE);
    cap.position.set(px, 0.14 + ph + 0.08, gateZ);
    g.add(cap);
  }

  // Arched red-brick side colonnade portals with cream limestone keystones
  const archGeo = new THREE.CylinderGeometry(0.44, 0.44, 0.5, 12, 1, false, 0, Math.PI);
  archGeo.rotateZ(Math.PI / 2);
  archGeo.rotateY(Math.PI / 2);
  const archMat = createToonMaterial(BRICK_DARK);
  for (const ax of [-2.06, 2.06]) {
    const arch = new THREE.Mesh(archGeo, archMat);
    arch.position.set(ax, 0.14 + 2.0, gateZ);
    arch.scale.set(1.0, 0.76, 1.0);
    arch.castShadow = false;
    addInkEdges(arch, 28, INK_LINE_MAT);
    g.add(arch);
    const keystone = createInkBox(0.22, 0.24, 0.56, CREAM_STONE, { castShadow: false });
    keystone.position.set(ax, 0.14 + 2.34, gateZ);
    g.add(keystone);
  }

  const mainLintel = createInkBox(3.54, 0.46, 0.66, CREAM_STONE);
  mainLintel.position.set(0, 0.14 + 2.78, gateZ);
  g.add(mainLintel);
  const mainCap = createInkBox(3.74, 0.16, 0.76, NTUT_NAVY);
  mainCap.position.set(0, 0.14 + 3.08, gateZ);
  g.add(mainCap);

  // Bold navy-blue (#004b87) NTUT academic signboard ("臺北科技大學・NTUT")
  const signW = 3.24;
  const signH = 0.68;
  const { mesh: signBoard, signMat } = createSignPlaque({
    width: signW,
    height: signH,
    depth: 0.1,
    frameColor: NTUT_NAVY,
    emissiveColor: '#e4f0ff',
    emissiveIntensity: 0.1,
    gradientMap: winMat.gradientMap,
    edgeThreshold: 20,
    textureOptions: {
      text: '臺北科技大學・NTUT',
      subtext: 'NATIONAL TAIPEI UNIV. OF TECHNOLOGY',
      badgeText: '北科',
      badgeBg: GOLD,
      badgeColor: '#0e2440',
      bgColor: NTUT_NAVY,
      textColor: '#faf6ec',
      borderColor: GOLD,
      accentColor: GOLD,
      width: Math.round(160 * (signW / signH)),
      height: 160,
      align: 'left',
    },
  });
  signMats.push(signMat);
  signBoard.position.set(0, 0.14 + 2.78, gateZ + 0.36);
  g.add(signBoard);

  // Evening campus lamp posts flanking the main colonnade gate
  const globeMat = new THREE.MeshBasicMaterial({ color: 0xf7eed6 });
  globeMats.push(globeMat);
  for (const lx of [-1.34, 1.34]) {
    const stem = createInkCylinder(0.04, 0.055, 0.42, 8, '#343a40', { castShadow: false });
    stem.position.set(lx, 0.14 + 3.06, gateZ);
    g.add(stem);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), globeMat);
    globe.position.set(lx, 0.14 + 3.32, gateZ);
    g.add(globe);
  }

  for (const [px, seed] of [[-4.2, 1], [4.2, 3]]) {
    createPlanterBox(g, {
      x: px,
      y: 0.14,
      z: -1.16,
      width: 1.68,
      height: 0.38,
      depth: 0.56,
      boxColor: CREAM_STONE,
      rimColor: RED_BRICK,
      rimHeight: 0.07,
      puffCount: 4,
      foliageSeed: seed,
    });
  }

  for (const [tx, tz, v] of [[-4.45, -2.65, 2], [4.45, -2.65, 0]]) {
    const t = createStreetTree(v);
    t.scale.setScalar(0.76);
    t.position.set(tx, 0.14, tz);
    g.add(t);
  }

  // Plaza bench facing the street (+Z -> rotation.y = Math.PI!)
  const bench = createBench();
  bench.position.set(2.35, 0.14, -1.16);
  bench.rotation.y = Math.PI;
  g.add(bench);

  const bikes = createYouBikeRack(5);
  bikes.position.set(-2.35, 0.14, -1.18);
  g.add(bikes);

  tagLandmarkMeshes(g, zone);

  return {
    group: g,
    width: W,
    anchorLocal: new THREE.Vector3(0, 3.65, gateZ),
    setNight(factor) {
      const f = Math.max(0, Math.min(1, Number.isFinite(factor) ? factor : 0));
      for (const m of winMats) {
        m.emissiveIntensity = 0.06 + f * 0.85;
        m.color.setHex(f > 0.4 ? 0xf2d99b : 0x516678);
      }
      for (const m of signMats) m.emissiveIntensity = 0.1 + f * 0.78;
      for (const m of globeMats) m.color.setHex(f > 0.2 ? 0xffe494 : 0xf7eed6);
    },
    setYouBikeCount(available) {
      bikes.userData?.setBikeCount?.(available);
    },
  };
}

export const CAMPUS_BUILDERS = {
  'campus-ntnu': buildNtnuCampus,
  'campus-ntu': buildNtuCampus,
  'campus-ntust': buildNtustCampus,
  'campus-shu': buildShuCampus,
  'campus-ntpu': buildNtpuCampus,
  'campus-scu': buildScuCampus,
  'campus-utaipei': buildUtaipeiCampus,
  'campus-ntue': buildNtueCampus,
  'campus-nccu': buildNccuCampus,
  'campus-usc': buildUscCampus,
  'campus-ntut': buildNtutCampus,
};
