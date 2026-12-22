import * as THREE from 'three';
import {
  INK_LINE_MAT,
  SOFT_INK_LINE_MAT,
  createToonMaterial,
  createInkBox,
  createInkCylinder,
  createInkSphere,
  addInkEdges,
} from '../../core/toon.js?v=2026.12.22-1';
import { createStreetTree } from '../parts.js?v=2026.12.22-1';
import {
  MRT_ORANGE,
  MRT_RED,
  MRT_YELLOW,
  LIBERTY_BLUE,
  LIBERTY_BLUE_LIGHT,
  MARBLE_WHITE,
  createSignPlaque,
  createPlanterBox,
} from './shared.js?v=2026.12.22-1';

/**
 * Green Line South MRT station architectural variants (G10 中正紀念堂 — G01 新店).
 */
export const SOUTH_MRT_VARIANTS = {
  cksm: {
    decoratePlaza({ g, W, hallH, hallD, hallZ, pierXs, winMat, signMats }) {
      const redBand = createInkBox(W - 0.8, 0.1, hallD + 0.12, MRT_RED, { edges: false });
      redBand.position.set(0, 2.93 + hallH - 0.44, hallZ);
      g.add(redBand);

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

      const nmSignW = 1.95;
      const nmSignH = 0.68;
      const nmTexH = 160;
      const { mesh: nmBoard, signMat: nmSignMat } = createSignPlaque({
        width: nmSignW,
        height: nmSignH,
        depth: 0.1,
        frameColor: '#fbf7ee',
        emissiveColor: '#ffefc7',
        emissiveIntensity: 0.08,
        gradientMap: winMat.gradientMap,
        textureOptions: {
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
        },
      });
      signMats.push(nmSignMat);

      const nmPost = createInkCylinder(0.055, 0.065, 1.78, 8, '#363d42');
      nmPost.position.set(3.25, 1.03, -1.68);
      g.add(nmPost);

      const nmBase = createInkCylinder(0.18, 0.22, 0.12, 8, MARBLE_WHITE);
      nmBase.position.set(3.25, 0.2, -1.68);
      g.add(nmBase);

      nmBoard.position.set(3.25, 1.82, -1.68);
      g.add(nmBoard);
    },
    decorateRoof({ roofGroup, roofW, roofD }) {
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
    },
  },

  guting: {
    treeVariant: 2,
    decoratePlaza({ g, W, hallH, hallD, hallZ }) {
      const orangeBand = createInkBox(W - 0.8, 0.1, hallD + 0.12, MRT_ORANGE, { edges: false });
      orangeBand.position.set(0, 2.93 + hallH - 0.44, hallZ);
      g.add(orangeBand);
    },
  },

  taipower: {
    decoratePlaza({ g }) {
      for (const px of [-3.9, 4.1]) {
        const brickWrap = createInkBox(0.68, 1.1, 0.68, '#b96548');
        brickWrap.position.set(px, 0.62, -3.4);
        g.add(brickWrap);
      }
    },
    decorateRoof({ roofGroup, roofW }) {
      const skylight = createInkBox(roofW * 0.52, 0.38, 1.5, '#eae2d0');
      skylight.position.set(0, 0.28, -0.2);
      roofGroup.add(skylight);
    },
  },

  gongguan: {
    hallHeight: 2.1,
    pitchedRoof: true,
    decoratePlaza({ g, lineColor }) {
      const archBar = createInkBox(3.4, 0.22, 0.32, lineColor);
      archBar.position.set(0.6, 2.28, -2.55);
      g.add(archBar);
      for (const ax of [-1.0, 2.2]) {
        const col = createInkBox(0.24, 2.25, 0.26, '#e7dfd0');
        col.position.set(ax, 1.15, -2.55);
        g.add(col);
      }
    },
  },

  wanlong: {
    treeVariant: 2,
    decoratePlaza({ g }) {
      createPlanterBox(g, { x: -3.65, y: 0.14, z: -1.02, width: 1.85, depth: 0.62, withSoil: true, foliageSeed: 0 });
      createPlanterBox(g, { x: 3.15, y: 0.14, z: -1.16, width: 1.65, depth: 0.72, withSoil: true, foliageSeed: 2 });
      createPlanterBox(g, { x: 0.55, y: 2.93, z: -2.62, width: 2.05, depth: 0.4, withSoil: true, foliageSeed: 1 });

      const sideTree = createStreetTree(1);
      sideTree.position.set(4.68, 0.14, -2.55);
      g.add(sideTree);
    },
  },

  jingmei: {
    youbikeX: 0.55,
    leftPlanter: true,
    decoratePlaza({ g, winMat, signMats, lanternMats }) {
      const archGroup = new THREE.Group();
      archGroup.position.set(3.75, 0.14, -1.32);

      const ARCH_RED = '#c2362a';
      const ARCH_DARK_RED = '#9e261d';
      const ARCH_GOLD = '#eab949';
      const ARCH_STONE = '#e8dfd0';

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

      const jmSignW = 2.08;
      const jmSignH = 0.56;
      const jmTexH = 160;
      const { mesh: jmSign, signMat: jmSignMat } = createSignPlaque({
        width: jmSignW,
        height: jmSignH,
        depth: 0.16,
        frameColor: ARCH_DARK_RED,
        emissiveColor: '#ffcf75',
        emissiveIntensity: 0.12,
        gradientMap: winMat.gradientMap,
        textureOptions: {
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
        },
      });
      signMats.push(jmSignMat);
      jmSign.position.set(0, 2.89, 0.04);
      archGroup.add(jmSign);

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
    },
  },

  dapinglin: {
    decoratePlaza({ g, W, hallH, hallD, hallZ, winMat, signMats }) {
      const yellowBand = createInkBox(W - 0.8, 0.14, hallD + 0.14, MRT_YELLOW, { edges: false });
      yellowBand.position.set(0, 2.93 + hallH - 0.46, hallZ);
      g.add(yellowBand);

      const ySignW = 2.15;
      const ySignH = 0.62;
      const { mesh: yBadge, signMat: ySignMat } = createSignPlaque({
        width: ySignW,
        height: ySignH,
        depth: 0.1,
        frameColor: '#fbf8f0',
        emissiveColor: '#fff0c0',
        emissiveIntensity: 0.08,
        gradientMap: winMat.gradientMap,
        textureOptions: {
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
        },
      });
      signMats.push(ySignMat);
      yBadge.position.set(-1.35, 3.82, -2.76);
      g.add(yBadge);

      const timberBeam = createInkBox(2.35, 0.2, 0.34, '#b5834e');
      timberBeam.position.set(3.25, 2.24, -2.55);
      g.add(timberBeam);
      const yellowCol = createInkBox(0.28, 2.18, 0.3, MRT_YELLOW);
      yellowCol.position.set(2.18, 1.15, -2.55);
      g.add(yellowCol);
      const timberCol = createInkBox(0.26, 2.18, 0.28, '#b5834e');
      timberCol.position.set(4.32, 1.15, -2.55);
      g.add(timberCol);
    },
  },

  qizhang: {
    decoratePlaza({ g }) {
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
    },
    decorateRoof({ roofGroup, roofW }) {
      const qMonitor = createInkBox(roofW * 0.46, 0.26, 1.0, '#b88450');
      qMonitor.position.set(0, 0.24, -0.15);
      roofGroup.add(qMonitor);
    },
  },

  'xindian-office': {
    decoratePlaza({ g, W, hallH, hallD, hallZ }) {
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
    },
  },

  xindian: {
    rightCenterpiece: true,
    decoratePlaza({ g, winMat, signMats, lanternMats }) {
      const bitanGroup = new THREE.Group();
      bitanGroup.position.set(3.55, 0.14, -1.62);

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

      const bridgeDeck = createInkBox(2.54, 0.08, 0.44, '#c49a6c');
      bridgeDeck.position.set(0, deckY, 0);
      bitanGroup.add(bridgeDeck);
      for (const rz of [-0.2, 0.2]) {
        const rail = createInkBox(2.5, 0.04, 0.035, '#f2ebdc', { edges: false, castShadow: false });
        rail.position.set(0, deckY + 0.18, rz);
        bitanGroup.add(rail);
      }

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

      const btSignW = 1.04;
      const btSignH = 0.34;
      const { mesh: btPlaque, signMat: btSignMat } = createSignPlaque({
        width: btSignW,
        height: btSignH,
        depth: 0.07,
        frameColor: '#fbf7ee',
        emissiveColor: '#fff0c8',
        emissiveIntensity: 0.08,
        gradientMap: winMat.gradientMap,
        edgeThreshold: 22,
        castShadow: false,
        textureOptions: {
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
        },
      });
      signMats.push(btSignMat);
      btPlaque.position.set(0, 0.3, 0.72);
      bitanGroup.add(btPlaque);

      g.add(bitanGroup);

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
    },
    decorateRoof({ roofGroup, roofW, lineColor }) {
      const termCrest = createInkBox(roofW * 0.44, 0.28, 0.86, lineColor);
      termCrest.position.set(0, 0.25, -0.1);
      roofGroup.add(termCrest);
      const termCap = createInkBox(roofW * 0.48, 0.09, 0.96, '#f4efe3');
      termCap.position.set(0, 0.42, -0.1);
      roofGroup.add(termCap);
    },
  },
};
