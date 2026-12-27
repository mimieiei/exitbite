import * as THREE from 'three';
import {
  INK_LINE_MAT,
  SOFT_INK_LINE_MAT,
  createToonMaterial,
  createInkBox,
  createInkCylinder,
  createInkSphere,
  addInkEdges,
} from '../../core/toon.js?v=2026.12.27-1';
import { createStreetTree } from '../parts.js?v=2026.12.27-1';
import {
  MRT_RED,
  MRT_BLUE,
  createSignPlaque,
  createPlanterBox,
} from './shared.js?v=2026.12.27-1';

const MRT_BROWN = '#c48c31';
const SOGO_GREEN = '#2f7a57';

/**
 * Wenhu Line (BR, #c48c31) South MRT station architectural variants:
 * BR10 忠孝復興, BR09 大安, BR08 科技大樓, BR07 六張犁, BR04 萬芳醫院.
 */
export const WENHU_MRT_VARIANTS = {
  'zhongxiao-fuxing': {
    rightCenterpiece: true,
    decoratePlaza({ g, W, hallH, hallD, hallZ, winMat, signMats, lampMats }) {
      // Bannan Blue (#0070bd) interchange fascia stripe beneath Wenhu Brown main band
      const blueBand = createInkBox(W - 0.8, 0.12, hallD + 0.13, MRT_BLUE, { edges: false });
      blueBand.position.set(0, 2.93 + hallH - 0.45, hallZ);
      g.add(blueBand);

      const zfGroup = new THREE.Group();
      zfGroup.position.set(3.55, 0.14, -1.64); // x ∈ [2.11, 4.95], z ∈ [-2.32, -0.84]

      // Sleek glass-and-steel transfer concourse canopy
      for (const px of [-0.94, 0.44]) {
        for (const pz of [-0.52, 0.24]) {
          const col = createInkBox(0.085, 1.84, 0.085, '#2f353c');
          col.position.set(px, 0.92, pz);
          zfGroup.add(col);
        }
      }
      const canopyRoof = createInkBox(1.86, 0.12, 1.06, '#323840');
      canopyRoof.position.set(-0.25, 1.88, -0.14);
      zfGroup.add(canopyRoof);

      const brTrim = createInkBox(1.82, 0.055, 1.02, MRT_BROWN, { edges: false });
      brTrim.position.set(-0.25, 1.79, -0.14);
      zfGroup.add(brTrim);
      const blTrim = createInkBox(1.82, 0.045, 1.04, MRT_BLUE, { edges: false });
      blTrim.position.set(-0.25, 1.74, -0.14);
      zfGroup.add(blTrim);

      const glassBack = createInkBox(1.32, 1.54, 0.07, '#cde2ea', {
        edges: false,
        castShadow: false,
        matOpts: { transparent: true, opacity: 0.5 },
      });
      glassBack.position.set(-0.25, 0.86, -0.52);
      zfGroup.add(glassBack);

      const stripMat = new THREE.MeshBasicMaterial({ color: 0xf7eed6 });
      lampMats.push(stripMat);
      const ceilingStrip = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.05, 0.12), stripMat);
      ceilingStrip.position.set(-0.25, 1.7, -0.14);
      zfGroup.add(ceilingStrip);

      // Twin Wenhu Brown (#c48c31) + Bannan Blue (#0070bd) transfer totem (BR10 × BL15)
      const tx = -1.24;
      const tz = 0.42;
      const totemBody = createInkBox(0.38, 1.66, 0.14, '#292f36');
      totemBody.position.set(tx, 0.83, tz);
      zfGroup.add(totemBody);
      const brBar = createInkBox(0.13, 1.24, 0.16, MRT_BROWN, { edges: false, castShadow: false });
      brBar.position.set(tx - 0.085, 0.72, tz);
      zfGroup.add(brBar);
      const blBar = createInkBox(0.13, 1.24, 0.16, MRT_BLUE, { edges: false, castShadow: false });
      blBar.position.set(tx + 0.085, 0.72, tz);
      zfGroup.add(blBar);

      const { mesh: zfSign, signMat: zfSignMat } = createSignPlaque({
        width: 1.56,
        height: 0.44,
        depth: 0.08,
        frameColor: '#fbf8f0',
        emissiveColor: '#fff0c8',
        emissiveIntensity: 0.08,
        gradientMap: winMat.gradientMap,
        edgeThreshold: 22,
        castShadow: false,
        textureOptions: {
          text: '板南線轉乘',
          subtext: 'BR10 × BL15',
          badgeText: 'BL15',
          badgeBg: MRT_BLUE,
          badgeColor: '#ffffff',
          bgColor: '#fbf8f0',
          textColor: '#1a1a1a',
          borderColor: '#1a1a1a',
          accentColor: MRT_BLUE,
          width: Math.round(144 * (1.56 / 0.44)),
          height: 144,
          align: 'left',
        },
      });
      signMats.push(zfSignMat);
      zfSign.position.set(-0.22, 2.08, 0.36);
      zfGroup.add(zfSign);

      // Tasteful green-white SOGO-inspired corner boutique facade cue on right side of plaza
      const boutX = 1.02;
      const boutZ = -0.1;
      const boutWall = createInkBox(0.68, 2.18, 0.96, '#f6f4ee');
      boutWall.position.set(boutX, 1.09, boutZ);
      zfGroup.add(boutWall);

      // Signature green-white vertical ribbon accent & crisp cornice cap
      const greenRibbon = createInkBox(0.18, 2.12, 0.99, SOGO_GREEN, { edges: false, castShadow: false });
      greenRibbon.position.set(boutX + 0.14, 1.09, boutZ);
      zfGroup.add(greenRibbon);
      const whiteCap = createInkBox(0.76, 0.1, 1.04, '#ebe7dd');
      whiteCap.position.set(boutX, 2.22, boutZ);
      zfGroup.add(whiteCap);

      // Warm boutique display showcase window on front face
      const vitrine = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.92, 0.08), winMat);
      vitrine.position.set(boutX - 0.06, 0.88, boutZ + 0.47);
      vitrine.castShadow = false;
      addInkEdges(vitrine, 24, SOFT_INK_LINE_MAT);
      zfGroup.add(vitrine);

      // Compact greenery planter tucked along front edge (maxZ = -1.64 + 0.58 + 0.22 = -0.84)
      createPlanterBox(zfGroup, {
        x: -0.1,
        y: 0,
        z: 0.58,
        width: 1.54,
        height: 0.32,
        depth: 0.38,
        boxColor: '#ebe6db',
        rimColor: SOGO_GREEN,
        rimHeight: 0.06,
        rimOverhang: 0.05,
        puffCount: 4,
        foliageSeed: 0,
      });

      g.add(zfGroup);
    },
    decorateRoof({ roofGroup, roofW }) {
      const monitor = createInkBox(roofW * 0.44, 0.24, 0.92, '#f2ede1');
      monitor.position.set(0, 0.24, -0.12);
      roofGroup.add(monitor);
      const blueAccent = createInkBox(roofW * 0.45, 0.07, 0.95, MRT_BLUE, { edges: false });
      blueAccent.position.set(0, 0.36, -0.12);
      roofGroup.add(blueAccent);
    },
  },

  daan: {
    rightCenterpiece: true,
    decoratePlaza({ g, W, hallH, hallD, hallZ, winMat, signMats }) {
      // Tamsui-Xinyi Red (#e3002c) interchange fascia stripe beneath Wenhu Brown main band
      const redBand = createInkBox(W - 0.8, 0.12, hallD + 0.13, MRT_RED, { edges: false });
      redBand.position.set(0, 2.93 + hallH - 0.45, hallZ);
      g.add(redBand);

      const daGroup = new THREE.Group();
      daGroup.position.set(3.55, 0.14, -1.64); // x ∈ [2.15, 4.95], z ∈ [-2.32, -0.82]

      // Refined limestone-and-cedar Daan neighborhood plaza pergola
      for (const rx of [-0.95, 0.05, 1.05]) {
        for (const rz of [-0.52, 0.42]) {
          const plinth = createInkBox(0.2, 0.32, 0.2, '#e2dac9', { castShadow: false });
          plinth.position.set(rx, 0.16, rz);
          daGroup.add(plinth);
          const post = createInkBox(0.085, 1.66, 0.085, '#3b3733');
          post.position.set(rx, 1.15, rz);
          daGroup.add(post);
        }
        const beam = createInkBox(0.11, 0.13, 1.16, '#b88450');
        beam.position.set(rx, 2.02, -0.05);
        daGroup.add(beam);
      }
      for (const lz of [-0.42, -0.16, 0.1, 0.36]) {
        const slat = createInkBox(2.36, 0.06, 0.08, '#c99863', { castShadow: false });
        slat.position.set(0.05, 2.11, lz);
        daGroup.add(slat);
      }

      // BR09 × R05 interchange transfer totem pylon
      const tx = -1.24;
      const tz = 0.42;
      const totemBody = createInkBox(0.38, 1.64, 0.14, '#2d2b29');
      totemBody.position.set(tx, 0.82, tz);
      daGroup.add(totemBody);
      const brBar = createInkBox(0.13, 1.22, 0.16, MRT_BROWN, { edges: false, castShadow: false });
      brBar.position.set(tx - 0.085, 0.71, tz);
      daGroup.add(brBar);
      const rBar = createInkBox(0.13, 1.22, 0.16, MRT_RED, { edges: false, castShadow: false });
      rBar.position.set(tx + 0.085, 0.71, tz);
      daGroup.add(rBar);

      const { mesh: daSign, signMat: daSignMat } = createSignPlaque({
        width: 1.56,
        height: 0.44,
        depth: 0.08,
        frameColor: '#fbf8f0',
        emissiveColor: '#fff0c8',
        emissiveIntensity: 0.08,
        gradientMap: winMat.gradientMap,
        edgeThreshold: 22,
        castShadow: false,
        textureOptions: {
          text: '淡水信義線轉乘',
          subtext: 'BR09 × R05',
          badgeText: 'R05',
          badgeBg: MRT_RED,
          badgeColor: '#ffffff',
          bgColor: '#fbf8f0',
          textColor: '#1a1a1a',
          borderColor: '#1a1a1a',
          accentColor: MRT_RED,
          width: Math.round(144 * (1.56 / 0.44)),
          height: 144,
          align: 'left',
        },
      });
      signMats.push(daSignMat);
      daSign.position.set(0.06, 2.34, 0.34);
      daGroup.add(daSign);

      // Lush limestone Daan street-tree planter
      createPlanterBox(daGroup, {
        x: 0.08,
        y: 0,
        z: 0.56,
        width: 1.88,
        height: 0.36,
        depth: 0.42,
        boxColor: '#e3dbc9',
        rimColor: '#b88450',
        rimHeight: 0.06,
        rimOverhang: 0.06,
        greens: ['#4b7d3c', '#61964c', '#76ab5c'],
        puffCount: 4,
        foliageSeed: 1,
      });

      const daTree = createStreetTree(2);
      daTree.scale.setScalar(0.72);
      daTree.position.set(0.95, 0, -0.24);
      daGroup.add(daTree);

      g.add(daGroup);
    },
  },

  'tech-building': {
    rightCenterpiece: true,
    decoratePlaza({ g, winMat, signMats, lampMats }) {
      const tbGroup = new THREE.Group();
      tbGroup.position.set(3.55, 0.14, -1.62); // x ∈ [2.17, 4.91], z ∈ [-2.30, -0.82]

      // Brushed steel & glass tech pavilion canopy
      for (const px of [-0.88, 0.96]) {
        for (const pz of [-0.5, 0.28]) {
          const col = createInkBox(0.085, 1.84, 0.085, '#8c96a0');
          col.position.set(px, 0.92, pz);
          tbGroup.add(col);
        }
      }
      const steelRoof = createInkBox(2.22, 0.12, 1.08, '#cfd6dd');
      steelRoof.position.set(0.04, 1.88, -0.11);
      tbGroup.add(steelRoof);
      const cedarSoffit = createInkBox(2.08, 0.05, 0.96, '#c4935e', { edges: false, castShadow: false });
      cedarSoffit.position.set(0.04, 1.8, -0.11);
      tbGroup.add(cedarSoffit);

      const glassPanel = createInkBox(1.76, 1.52, 0.07, '#cfe4ec', {
        edges: false,
        castShadow: false,
        matOpts: { transparent: true, opacity: 0.48 },
      });
      glassPanel.position.set(0.04, 0.86, -0.5);
      tbGroup.add(glassPanel);

      const ledMat = new THREE.MeshBasicMaterial({ color: 0xf7f1dc });
      lampMats.push(ledMat);
      const roofLed = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.045, 0.1), ledMat);
      roofLed.position.set(0.04, 1.76, -0.11);
      tbGroup.add(roofLed);

      // Glowing evening wayfinding totem ("118巷美食") on front-left corner
      const tx = -1.2;
      const tz = 0.46;
      const totemPost = createInkBox(0.14, 1.78, 0.14, '#4e5863');
      totemPost.position.set(tx, 0.89, tz);
      tbGroup.add(totemPost);
      const totemCapLight = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.16), ledMat);
      totemCapLight.position.set(tx, 1.82, tz);
      tbGroup.add(totemCapLight);

      const { mesh: laneSign, signMat: laneSignMat } = createSignPlaque({
        width: 1.56,
        height: 0.48,
        depth: 0.08,
        frameColor: '#3a424b',
        emissiveColor: '#ffe9b5',
        emissiveIntensity: 0.1,
        gradientMap: winMat.gradientMap,
        edgeThreshold: 22,
        castShadow: false,
        textureOptions: {
          text: '118巷美食',
          subtext: 'LANE 118 FOOD · 科技大樓',
          badgeText: '118巷',
          badgeBg: MRT_BROWN,
          badgeColor: '#ffffff',
          bgColor: '#fbf8f1',
          textColor: '#1a1a1a',
          borderColor: '#3a424b',
          accentColor: MRT_BROWN,
          width: Math.round(144 * (1.56 / 0.48)),
          height: 144,
          align: 'left',
        },
      });
      signMats.push(laneSignMat);
      laneSign.position.set(-0.48, 1.38, tz + 0.06);
      tbGroup.add(laneSign);

      // Clean cedar-trimmed architectural planters
      createPlanterBox(tbGroup, {
        x: 0.36,
        y: 0,
        z: 0.56,
        width: 1.54,
        height: 0.36,
        depth: 0.4,
        boxColor: '#dfd9cc',
        rimColor: '#b88450',
        rimHeight: 0.065,
        rimOverhang: 0.06,
        puffCount: 4,
        foliageSeed: 2,
      });

      g.add(tbGroup);
    },
    decorateRoof({ roofGroup, roofW }) {
      const skylight = createInkBox(roofW * 0.46, 0.28, 1.1, '#d8dfe6');
      skylight.position.set(0, 0.25, -0.15);
      roofGroup.add(skylight);
    },
  },

  liuzhangli: {
    rightCenterpiece: true,
    decoratePlaza({ g, lampMats, lanternMats }) {
      const lzGroup = new THREE.Group();
      lzGroup.position.set(3.55, 0.14, -1.62); // x ∈ [2.25, 4.85], z ∈ [-2.26, -0.82]

      // Cozy neighborhood rotary plaza: warm bistro string-light pergola corner
      for (const px of [-1.06, 1.06]) {
        for (const pz of [-0.48, 0.42]) {
          const post = createInkBox(0.085, 1.98, 0.085, '#3b3531');
          post.position.set(px, 0.99, pz);
          lzGroup.add(post);
        }
      }
      // Perimeter timber frame beams
      for (const pz of [-0.48, 0.42]) {
        const beamX = createInkBox(2.26, 0.1, 0.1, '#a97344');
        beamX.position.set(0, 2.02, pz);
        lzGroup.add(beamX);
      }
      for (const px of [-1.06, 1.06]) {
        const beamZ = createInkBox(0.1, 0.1, 1.04, '#a97344');
        beamZ.position.set(px, 2.02, -0.03);
        lzGroup.add(beamZ);
      }

      // Warm glowing bistro string lights draped gently across pergola front & center
      const bulbMat = createToonMaterial('#f5b858', {
        emissive: new THREE.Color('#ffaa3b'),
        emissiveIntensity: 0.24,
      });
      lanternMats.push(bulbMat);

      const wirePts = [];
      const bulbXs = [-0.82, -0.41, 0, 0.41, 0.82];
      for (const sz of [-0.14, 0.34]) {
        for (let i = 0; i < bulbXs.length - 1; i++) {
          const x0 = bulbXs[i];
          const x1 = bulbXs[i + 1];
          const y0 = 1.84 + 0.14 * (x0 * x0);
          const y1 = 1.84 + 0.14 * (x1 * x1);
          wirePts.push(x0, y0, sz, x1, y1, sz);
        }
        for (const bx of bulbXs) {
          const by = 1.84 + 0.14 * (bx * bx);
          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), bulbMat);
          bulb.position.set(bx, by - 0.08, sz);
          bulb.castShadow = false;
          lzGroup.add(bulb);
        }
      }
      const wireGeo = new THREE.BufferGeometry();
      wireGeo.setAttribute('position', new THREE.Float32BufferAttribute(wirePts, 3));
      const wires = new THREE.LineSegments(wireGeo, INK_LINE_MAT);
      wires.raycast = () => {};
      lzGroup.add(wires);

      // Classic terracotta brick low-wall planter along rear/center
      createPlanterBox(lzGroup, {
        x: 0,
        y: 0,
        z: -0.22,
        width: 1.92,
        height: 0.44,
        depth: 0.56,
        boxColor: '#b85d44',
        rimColor: '#ebe3d3',
        rimHeight: 0.08,
        rimOverhang: 0.08,
        withSoil: true,
        greens: ['#568a46', '#6da356', '#48783b'],
        puffCount: 5,
        foliageSeed: 1,
      });

      // Twin glowing amber plaza bollard lamps at front corners (z = +0.56 -> world -1.06)
      for (const bx of [-0.88, 0.88]) {
        const post = createInkBox(0.18, 0.52, 0.18, '#3f3935', { castShadow: false });
        post.position.set(bx, 0.26, 0.56);
        lzGroup.add(post);
        const bm = new THREE.MeshBasicMaterial({ color: 0xf9e5b4 });
        lampMats.push(bm);
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 0.2), bm);
        head.position.set(bx, 0.62, 0.56);
        lzGroup.add(head);
        const cap = createInkBox(0.24, 0.05, 0.24, '#3f3935', { castShadow: false });
        cap.position.set(bx, 0.75, 0.56);
        lzGroup.add(cap);
      }

      g.add(lzGroup);
    },
  },

  'wanfang-hospital': {
    rightCenterpiece: true,
    decoratePlaza({ g, lampMats, lanternMats }) {
      const wfGroup = new THREE.Group();
      wfGroup.position.set(3.55, 0.14, -1.62); // x ∈ [2.20, 4.90], z ∈ [-2.30, -0.82]

      // Wenshan hillside green civic plaza: clean white-and-terracotta community canopy
      for (const px of [-0.9, 0.9]) {
        for (const pz of [-0.5, 0.26]) {
          const col = createInkBox(0.11, 1.82, 0.11, '#f2eee4');
          col.position.set(px, 0.91, pz);
          wfGroup.add(col);
        }
      }
      const roof = createInkBox(2.24, 0.14, 1.08, '#f5f1e7');
      roof.position.set(0, 1.88, -0.12);
      wfGroup.add(roof);
      const terraFascia = createInkBox(2.28, 0.08, 1.12, '#c26a4a', { edges: false });
      terraFascia.position.set(0, 1.79, -0.12);
      wfGroup.add(terraFascia);

      const soffitGlowMat = new THREE.MeshBasicMaterial({ color: 0xf7eed8 });
      lampMats.push(soffitGlowMat);
      const glowStrip = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.05, 0.12), soffitGlowMat);
      glowStrip.position.set(0, 1.74, -0.12);
      wfGroup.add(glowStrip);

      // Layered green Wenshan hill-shrub terraced planters (two stepped tiers)
      createPlanterBox(wfGroup, {
        x: 0.14,
        y: 0,
        z: -0.26,
        width: 1.72,
        height: 0.52,
        depth: 0.52,
        boxColor: '#dfd7c7',
        rimColor: '#c26a4a',
        rimHeight: 0.07,
        rimOverhang: 0.06,
        greens: ['#477a3a', '#5d944a', '#72a858'],
        puffCount: 5,
        foliageSeed: 0,
      });
      createPlanterBox(wfGroup, {
        x: 0.26,
        y: 0,
        z: 0.54,
        width: 1.62,
        height: 0.34,
        depth: 0.42,
        boxColor: '#e7dfd0',
        rimColor: '#c26a4a',
        rimHeight: 0.06,
        rimOverhang: 0.06,
        greens: ['#5a8f46', '#72a858', '#4f8242'],
        puffCount: 4,
        foliageSeed: 2,
      });

      // Warm lantern-style civic lamp post on front-left corner of plaza centerpiece
      const lx = -1.16;
      const lz = 0.46;
      const lampBase = createInkCylinder(0.14, 0.18, 0.24, 8, '#dfd7c7', { castShadow: false });
      lampBase.position.set(lx, 0.12, lz);
      wfGroup.add(lampBase);
      const lampPost = createInkCylinder(0.045, 0.055, 1.56, 8, '#3f3b37', { castShadow: false });
      lampPost.position.set(lx, 1.0, lz);
      wfGroup.add(lampPost);

      const civicLanternMat = createToonMaterial('#f2a852', {
        emissive: new THREE.Color('#ffaa44'),
        emissiveIntensity: 0.22,
      });
      lanternMats.push(civicLanternMat);
      const lanternOrb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), civicLanternMat);
      lanternOrb.scale.set(0.95, 1.18, 0.95);
      lanternOrb.position.set(lx, 1.88, lz);
      lanternOrb.castShadow = false;
      addInkEdges(lanternOrb, 35, SOFT_INK_LINE_MAT);
      wfGroup.add(lanternOrb);
      const lanternCap = createInkCylinder(0.05, 0.18, 0.09, 8, '#c26a4a', { castShadow: false });
      lanternCap.position.set(lx, 2.08, lz);
      wfGroup.add(lanternCap);

      g.add(wfGroup);
    },
  },
};
