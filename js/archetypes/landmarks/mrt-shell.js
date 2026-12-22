import * as THREE from 'three';
import {
  INK_LINE_MAT,
  SOFT_INK_LINE_MAT,
  createToonMaterial,
  createInkBox,
  createInkSphere,
  addInkEdges,
} from '../../core/toon.js?v=2026.12.22-1';
import { createStreetTree, createYouBikeRack } from '../parts.js?v=2026.12.22-1';
import { MRT_GREEN, tagLandmarkMeshes, createSignPlaque } from './shared.js?v=2026.12.22-1';

/**
 * Shared Taipei MRT elevated station architectural shell.
 * Station-specific architectural touches are injected cleanly via `variantSpec`
 * so adding new stations (G15–G19, Red/Blue/Orange lines) requires zero edits here.
 */
export function buildMrtStation(zone, variantSpec = {}) {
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
  const hallH = variantSpec.hallHeight ?? 1.9;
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

  // Variant-specific architectural plaza / concourse / interchange decorations
  const ctx = {
    g,
    zone,
    W,
    hallH,
    hallD,
    hallZ,
    pierXs,
    lineColor,
    winMat,
    winMats,
    signMats,
    lampMats,
    lanternMats,
  };
  if (typeof variantSpec.decoratePlaza === 'function') {
    variantSpec.decoratePlaza(ctx);
  }

  // Iconic cantilevered corrugated station roof (cream decking + crisp parallel rib lines!)
  const roofW = W + 1.1;
  const roofD = 5.4;
  const roofY = 2.93 + hallH + 0.34;

  const roofGroup = new THREE.Group();
  roofGroup.position.set(0, roofY, -4.65);

  if (variantSpec.pitchedRoof) {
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

    if (typeof variantSpec.decorateRoof === 'function') {
      variantSpec.decorateRoof({ ...ctx, roofGroup, roofW, roofD });
    }
  }
  g.add(roofGroup);

  // Open-air rear platform canopy columns resting on the rear viaduct parapet (z = -7.35, clear of westbound train z ∈ [-7.0, -6.0])
  const rearColZ = -7.35;
  const rearColBot = 3.2;
  const rearColTop = variantSpec.pitchedRoof ? 5.18 : 5.28;
  const rearColH = rearColTop - rearColBot;
  for (const cx of [-4.4, 0, 4.4]) {
    const col = createInkBox(0.18, rearColH, 0.18, '#d4ccc0');
    col.position.set(cx, rearColBot + rearColH / 2, rearColZ);
    g.add(col);
  }
  const rearEaveBeam = createInkBox(W - 0.9, 0.16, 0.18, '#e6dfd1');
  rearEaveBeam.position.set(0, rearColTop - 0.06, rearColZ);
  g.add(rearEaveBeam);

  // High-DPI 1:1 aspect Station Signboard on front concourse facade
  const stationCode = zone.code || 'G08';
  const mrtSignW = 3.85;
  const mrtSignH = 1.05;
  const mrtTexH = 192;
  const { mesh: stationSign, signMat } = createSignPlaque({
    width: mrtSignW,
    height: mrtSignH,
    depth: 0.12,
    frameColor: '#fbf8f1',
    emissiveColor: '#fff1cc',
    emissiveIntensity: 0.08,
    gradientMap: winMat.gradientMap,
    edgeThreshold: 20,
    textureOptions: {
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
    },
  });
  signMats.push(signMat);
  stationSign.position.set(2.2, 3.82, -2.76);
  g.add(stationSign);

  // Grounded covered escalator / stair access bridge descending cleanly from concourse deck (z=-2.40) to plaza (y=0.14)
  const stairZ = -1.9;
  const stairXBot = -4.64;
  const stairYBot = 0.36;
  const stairXTop = -1.9;
  const stairYTop = 2.68;
  const stairDx = stairXTop - stairXBot;
  const stairDy = stairYTop - stairYBot;
  const stairLen = Math.hypot(stairDx, stairDy);
  const stairAngle = Math.atan2(stairDy, stairDx);

  const bottomLanding = createInkBox(0.76, 0.24, 1.08, '#d9d2c4');
  bottomLanding.position.set(stairXBot - 0.32, 0.26, stairZ);
  g.add(bottomLanding);

  const upperLanding = createInkBox(1.14, 0.42, 1.04, '#ede6d8');
  upperLanding.position.set(stairXTop + 0.51, 2.72, -1.88);
  g.add(upperLanding);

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
  const bikes = createYouBikeRack(6);
  const bikesX = variantSpec.youbikeX ?? (variantSpec.rightCenterpiece ? 0.35 : 0.85);
  bikes.position.set(bikesX, 0.14, -1.18);
  g.add(bikes);

  // Flanking plaza tree or low landscaped left planter (when right plaza hosts a centerpiece)
  const useLeftPlanter = Boolean(variantSpec.leftPlanter || variantSpec.rightCenterpiece);
  if (useLeftPlanter) {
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
    const tree = createStreetTree(variantSpec.treeVariant ?? 0);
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
