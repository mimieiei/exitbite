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
import { MRT_RED, MRT_BLUE, createSignPlaque } from './shared.js?v=2026.12.22-1';

/**
 * Green Line North/Central MRT station architectural variants (G14 中山 — G11 小南門).
 * Ready for G15–G19 expansion alongside or in a dedicated mrt-east.js module.
 */
export const NORTH_MRT_VARIANTS = {
  zhongshan: {
    rightCenterpiece: true,
    decoratePlaza({ g, W, hallH, hallD, hallZ, lampMats }) {
      const redBand = createInkBox(W - 0.8, 0.1, hallD + 0.12, MRT_RED, { edges: false });
      redBand.position.set(0, 2.93 + hallH - 0.44, hallZ);
      g.add(redBand);

      const pergGroup = new THREE.Group();
      pergGroup.position.set(3.55, 0.14, -1.66);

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
      for (const lz of [-0.46, -0.18, 0.1, 0.38]) {
        const slat = createInkBox(2.58, 0.065, 0.08, '#c99863', { castShadow: false });
        slat.position.set(0, 2.15 + (-lz * 0.07), lz);
        pergGroup.add(slat);
      }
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
    },
  },

  beimen: {
    rightCenterpiece: true,
    decoratePlaza({ g, winMat, signMats, lanternMats }) {
      const gateGroup = new THREE.Group();
      gateGroup.position.set(3.55, 0.14, -1.62);

      const stoneBase = createInkBox(2.46, 0.9, 1.38, '#c9c0b0');
      stoneBase.position.set(0, 0.45, 0);
      gateGroup.add(stoneBase);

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

      const { mesh: bmPlaque, signMat: bmSignMat } = createSignPlaque({
        width: 0.64,
        height: 0.24,
        depth: 0.06,
        frameColor: '#efe7d8',
        emissiveColor: '#ffefc7',
        emissiveIntensity: 0.08,
        gradientMap: winMat.gradientMap,
        edgeThreshold: 22,
        castShadow: false,
        textureOptions: {
          text: '承恩門',
          bgColor: '#efe7d8',
          textColor: '#2a221d',
          borderColor: '#5c4c3e',
          width: 224,
          height: 88,
        },
      });
      signMats.push(bmSignMat);
      bmPlaque.position.set(0, 0.82, 0.71);
      gateGroup.add(bmPlaque);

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
    },
  },

  ximen: {
    rightCenterpiece: true,
    decoratePlaza({ g, W, hallH, hallD, hallZ, lanternMats }) {
      const blueBand = createInkBox(W - 0.8, 0.1, hallD + 0.12, MRT_BLUE, { edges: false });
      blueBand.position.set(0, 2.93 + hallH - 0.44, hallZ);
      g.add(blueBand);

      const rhGroup = new THREE.Group();
      rhGroup.position.set(3.55, 0.14, -1.86);

      const octDrum = createInkCylinder(0.92, 0.96, 1.52, 8, '#a63d2f');
      octDrum.position.set(0, 0.76, -0.06);
      rhGroup.add(octDrum);
      for (const cy of [0.74, 1.52]) {
        const band = createInkCylinder(0.99, 0.99, 0.09, 8, '#efe7d8');
        band.position.set(0, cy, -0.06);
        rhGroup.add(band);
      }

      const portico = createInkBox(1.12, 1.46, 0.44, '#a63d2f');
      portico.position.set(0, 0.73, 0.56);
      rhGroup.add(portico);
      const doorVoid = createInkBox(0.42, 0.64, 0.08, '#332824', { castShadow: false });
      doorVoid.position.set(0, 0.32, 0.76);
      rhGroup.add(doorVoid);

      const ped1 = createInkBox(1.24, 0.12, 0.5, '#f2ead9');
      ped1.position.set(0, 1.52, 0.56);
      rhGroup.add(ped1);
      const ped2 = createInkBox(0.86, 0.14, 0.44, '#f2ead9');
      ped2.position.set(0, 1.65, 0.56);
      rhGroup.add(ped2);
      const ped3 = createInkBox(0.44, 0.14, 0.38, '#f2ead9');
      ped3.position.set(0, 1.79, 0.56);
      rhGroup.add(ped3);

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

      const octRoof = createInkCylinder(0.14, 1.14, 0.6, 8, '#4a4f56');
      octRoof.position.set(0, 1.86, -0.06);
      rhGroup.add(octRoof);
      const cupola = createInkCylinder(0.16, 0.18, 0.16, 8, '#efe7d8');
      cupola.position.set(0, 2.22, -0.06);
      rhGroup.add(cupola);

      g.add(rhGroup);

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
    },
  },

  xiaonanmen: {
    decoratePlaza({ g, pierXs }) {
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

      const xBox = createInkBox(1.8, 0.4, 0.6, '#dfd2bc');
      xBox.position.set(-3.65, 0.34, -1.02);
      g.add(xBox);
      for (let k = 0; k < 3; k++) {
        const puff = createInkSphere(0.24 + (k === 1 ? 0.04 : 0), 10, 8, k === 1 ? '#6aa056' : '#4f8242');
        puff.scale.set(1.12, 0.86, 1.0);
        puff.position.set(-4.2 + k * 0.55, 0.74, -1.02);
        g.add(puff);
      }
    },
  },
};
