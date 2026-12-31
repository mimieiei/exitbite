import * as THREE from 'three';
import {
  INK_LINE_MAT,
  SOFT_INK_LINE_MAT,
  createToonMaterial,
  createInkBox,
  createInkCylinder,
  createInkSphere,
  addInkEdges,
} from '../../core/toon.js?v=2026.12.31-1';
import { createStreetTree } from '../parts.js?v=2026.12.31-1';
import {
  MRT_RED,
  MRT_BLUE,
  createSignPlaque,
  createPlanterBox,
} from './shared.js?v=2026.12.31-1';

const MRT_BROWN = '#c48c31';
const SOGO_GREEN = '#2f7a57';

/**
 * Wenhu Line (BR, #c48c31) complete 24-station MRT architectural variants (BR01–BR24):
 * South: BR10 忠孝復興, BR09 大安, BR08 科技大樓, BR07 六張犁, BR06 麟光, BR05 辛亥,
 *        BR04 萬芳醫院, BR03 萬芳社區, BR02 木柵, BR01 動物園.
 * North: BR12 中山國中, BR13 松山機場, BR14 大直, BR15 劍南路, BR16 西湖, BR17 港墘,
 *        BR18 文德, BR19 內湖, BR20 大湖公園, BR21 葫洲, BR22 東湖, BR23 南港軟體園區, BR24 南港展覽館.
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

  'zhongshan-junior-high': {
    rightCenterpiece: true,
    decoratePlaza({ g, winMat, signMats, lanternMats }) {
      const zjGroup = new THREE.Group();
      zjGroup.position.set(3.55, 0.14, -1.62); // x ∈ [2.20, 4.90], z ∈ [-2.28, -0.82]

      // Warm 錦州街 culinary street timber pergola canopy with hanging glowing lanterns
      for (const px of [-0.98, 0.98]) {
        for (const pz of [-0.48, 0.36]) {
          const col = createInkBox(0.095, 1.94, 0.095, '#42352c');
          col.position.set(px, 0.97, pz);
          zjGroup.add(col);
        }
      }
      const mainCanopy = createInkBox(2.36, 0.11, 1.06, '#b57e4a');
      mainCanopy.position.set(0, 1.98, -0.06);
      zjGroup.add(mainCanopy);
      const brownFascia = createInkBox(2.4, 0.065, 1.1, MRT_BROWN, { edges: false });
      brownFascia.position.set(0, 1.9, -0.06);
      zjGroup.add(brownFascia);

      // Slatted timber eaves detail
      for (let i = -3; i <= 3; i++) {
        const rib = createInkBox(0.06, 0.05, 1.12, '#8c5c34', { edges: false, castShadow: false });
        rib.position.set(i * 0.32, 2.05, -0.06);
        zjGroup.add(rib);
      }

      // 4 warm glowing culinary street paper lanterns suspended along front timber beam
      const lanternMat = createToonMaterial('#e8603a', {
        emissive: new THREE.Color('#ff8844'),
        emissiveIntensity: 0.2,
      });
      lanternMats.push(lanternMat);
      for (const lx of [-0.72, -0.24, 0.24, 0.72]) {
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), lanternMat);
        orb.scale.set(0.88, 1.24, 0.88);
        orb.position.set(lx, 1.66, 0.36);
        orb.castShadow = false;
        addInkEdges(orb, 35, SOFT_INK_LINE_MAT);
        zjGroup.add(orb);
        const cap = createInkCylinder(0.05, 0.05, 0.03, 8, '#2c2724', { edges: false, castShadow: false });
        cap.position.set(lx, 1.81, 0.36);
        zjGroup.add(cap);
      }

      // 錦州街美食 wayfinding plaque
      const { mesh: sign, signMat } = createSignPlaque({
        width: 1.56,
        height: 0.44,
        depth: 0.08,
        frameColor: '#fbf8f0',
        emissiveColor: '#ffecc2',
        emissiveIntensity: 0.09,
        gradientMap: winMat.gradientMap,
        edgeThreshold: 22,
        castShadow: false,
        textureOptions: {
          text: '錦州街美食',
          subtext: 'JINZHOU ST · 中山國中',
          badgeText: 'BR12',
          badgeBg: MRT_BROWN,
          badgeColor: '#ffffff',
          bgColor: '#fbf8f0',
          textColor: '#1a1a1a',
          borderColor: '#1a1a1a',
          accentColor: MRT_BROWN,
          width: Math.round(144 * (1.56 / 0.44)),
          height: 144,
          align: 'left',
        },
      });
      signMats.push(signMat);
      sign.position.set(0, 2.24, 0.38);
      zjGroup.add(sign);

      // Warm terracotta-rimmed greenery planter along front base
      createPlanterBox(zjGroup, {
        x: 0,
        y: 0,
        z: 0.56,
        width: 1.84,
        height: 0.34,
        depth: 0.4,
        boxColor: '#e6ded0',
        rimColor: '#c26542',
        rimHeight: 0.06,
        rimOverhang: 0.06,
        puffCount: 4,
        foliageSeed: 1,
      });

      g.add(zjGroup);
    },
    decorateRoof({ roofGroup, roofW }) {
      const clerestory = createInkBox(roofW * 0.42, 0.24, 0.9, '#f3ecdd');
      clerestory.position.set(0, 0.24, -0.14);
      roofGroup.add(clerestory);
      const trim = createInkBox(roofW * 0.43, 0.06, 0.94, MRT_BROWN, { edges: false });
      trim.position.set(0, 0.36, -0.14);
      roofGroup.add(trim);
    },
  },

  dazhi: {
    rightCenterpiece: true,
    decoratePlaza({ g, winMat, signMats }) {
      const dzGroup = new THREE.Group();
      dzGroup.position.set(3.55, 0.14, -1.62); // x ∈ [2.20, 4.90], z ∈ [-2.28, -0.82]

      const BRIDGE_RED = '#c23b2b';

      // Crisp white-and-crimson riverside plaza frame echoing 大直橋 steel geometry
      for (const px of [-0.94, 0.94]) {
        for (const pz of [-0.46, 0.34]) {
          const col = createInkBox(0.09, 1.86, 0.09, '#f3f1ec');
          col.position.set(px, 0.93, pz);
          dzGroup.add(col);
        }
      }
      const canopy = createInkBox(2.28, 0.11, 1.02, '#f5f2eb');
      canopy.position.set(0, 1.9, -0.06);
      dzGroup.add(canopy);
      const redEdge = createInkBox(2.32, 0.07, 1.06, BRIDGE_RED, { edges: false });
      redEdge.position.set(0, 1.82, -0.06);
      dzGroup.add(redEdge);

      // Diagonal crimson steel tie-back struts evoking cable-stayed bridge tension
      for (const dir of [-1, 1]) {
        const strut = createInkCylinder(0.032, 0.032, 1.15, 8, BRIDGE_RED, { castShadow: false });
        strut.position.set(dir * 0.62, 1.48, -0.44);
        strut.rotation.z = dir * 0.62;
        dzGroup.add(strut);
      }

      const { mesh: sign, signMat } = createSignPlaque({
        width: 1.56,
        height: 0.44,
        depth: 0.08,
        frameColor: '#fbf8f0',
        emissiveColor: '#fff0cc',
        emissiveIntensity: 0.08,
        gradientMap: winMat.gradientMap,
        edgeThreshold: 22,
        castShadow: false,
        textureOptions: {
          text: '大直橋・北安路',
          subtext: 'DAZHI BRIDGE · BR14',
          badgeText: 'BR14',
          badgeBg: BRIDGE_RED,
          badgeColor: '#ffffff',
          bgColor: '#fbf8f0',
          textColor: '#1a1a1a',
          borderColor: '#1a1a1a',
          accentColor: BRIDGE_RED,
          width: Math.round(144 * (1.56 / 0.44)),
          height: 144,
          align: 'left',
        },
      });
      signMats.push(signMat);
      sign.position.set(0, 2.18, 0.36);
      dzGroup.add(sign);

      createPlanterBox(dzGroup, {
        x: 0,
        y: 0,
        z: 0.56,
        width: 1.88,
        height: 0.34,
        depth: 0.4,
        boxColor: '#ebe7de',
        rimColor: BRIDGE_RED,
        rimHeight: 0.06,
        rimOverhang: 0.06,
        greens: ['#4b8244', '#639b56', '#7ab066'],
        puffCount: 4,
        foliageSeed: 2,
      });

      g.add(dzGroup);
    },
    decorateRoof({ roofGroup, roofW }) {
      // Iconic 大直橋 (Dazhi Bridge) red steel cable-stayed arch + taut white stay cables on roof!
      const BRIDGE_RED = '#c23b2b';
      const archSpan = roofW * 0.74;
      const halfSpan = archSpan * 0.5;
      const archH = 1.92;
      const archZ = -0.15;

      // Sweeping segmented red steel tubular parabolic arch (clean editorial silhouette)
      const segs = 12;
      const archPts = [];
      for (let i = 0; i <= segs; i++) {
        const t = i / segs; // 0..1
        const u = t * 2 - 1; // -1..1
        const ax = u * halfSpan;
        const ay = 0.22 + archH * (1 - u * u);
        archPts.push(new THREE.Vector3(ax, ay, archZ));
      }
      for (let i = 0; i < segs; i++) {
        const p0 = archPts[i];
        const p1 = archPts[i + 1];
        const mid = p0.clone().add(p1).multiplyScalar(0.5);
        const len = p0.distanceTo(p1);
        const seg = createInkBox(len + 0.05, 0.18, 0.2, BRIDGE_RED, { castShadow: false });
        seg.position.copy(mid);
        seg.rotation.z = Math.atan2(p1.y - p0.y, p1.x - p0.x);
        roofGroup.add(seg);
      }

      // Twin crisp white central anchor mast fins at arch crown
      const crownPin = createInkBox(0.24, 0.28, 0.3, '#f5f2eb', { castShadow: false });
      crownPin.position.set(0, 0.22 + archH, archZ);
      roofGroup.add(crownPin);

      // Taut white stay-cable harp radiating from arch curve down to roof deck
      const cableMat = new THREE.LineBasicMaterial({ color: 0xf7f4ec });
      const cableVerts = [];
      for (let i = 2; i <= segs - 2; i++) {
        const p = archPts[i];
        cableVerts.push(p.x, p.y - 0.06, archZ, p.x * 0.84, 0.16, archZ + 0.58);
        cableVerts.push(p.x, p.y - 0.06, archZ, p.x * 0.84, 0.16, archZ - 0.58);
      }
      const cableGeo = new THREE.BufferGeometry();
      cableGeo.setAttribute('position', new THREE.Float32BufferAttribute(cableVerts, 3));
      const cables = new THREE.LineSegments(cableGeo, cableMat);
      cables.raycast = () => {};
      roofGroup.add(cables);
    },
  },

  'jiannan-rd': {
    rightCenterpiece: true,
    decoratePlaza({ g, winMat, signMats, lampMats, lanternMats }) {
      // Iconic 美麗華百樂園 (Miramar) Ferris Wheel on right plaza (clear of stationSign y >= 3.30 & sidewalk!)
      const miramarGroup = new THREE.Group();
      miramarGroup.position.set(3.84, 0.14, -1.66); // x ∈ [2.46, 5.14], z ∈ [-2.26, -0.82], topY <= 2.98

      const wheelR = 1.08;
      const hubY = 1.72;
      const wheelZ = -0.14;

      // Crisp white-steel A-frame support towers (front & back pairs)
      for (const sz of [-0.26, 0.26]) {
        for (const dir of [-1, 1]) {
          const leg = createInkBox(0.085, 1.88, 0.085, '#eff2f5', { castShadow: false });
          leg.position.set(dir * 0.38, 0.9, wheelZ + sz);
          leg.rotation.z = dir * 0.34;
          miramarGroup.add(leg);
        }
      }
      // Base pedestal plinth under A-frame
      const plinth = createInkBox(1.74, 0.22, 0.82, '#e6e2d8', { castShadow: false });
      plinth.position.set(0, 0.11, wheelZ);
      miramarGroup.add(plinth);

      // Circular Ferris wheel outer & inner steel rims
      const rimMat = createToonMaterial('#f4f6f8');
      const outerRim = new THREE.Mesh(new THREE.TorusGeometry(wheelR, 0.042, 8, 24), rimMat);
      outerRim.position.set(0, hubY, wheelZ);
      outerRim.castShadow = false;
      addInkEdges(outerRim, 32, INK_LINE_MAT);
      miramarGroup.add(outerRim);

      const innerRim = new THREE.Mesh(new THREE.TorusGeometry(wheelR * 0.68, 0.024, 6, 20), rimMat);
      innerRim.position.set(0, hubY, wheelZ);
      innerRim.castShadow = false;
      miramarGroup.add(innerRim);

      // Glowing central Miramar hub axle
      const hubMat = new THREE.MeshBasicMaterial({ color: 0xf7eed8 });
      lampMats.push(hubMat);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.62, 12), hubMat);
      hub.rotation.x = Math.PI / 2;
      hub.position.set(0, hubY, wheelZ);
      miramarGroup.add(hub);

      // 12 radial spokes + 12 colorful pastel/glowing gondolas
      const spokeVerts = [];
      const gondolaCount = 12;
      const gondolaColors = ['#f2d16b', '#7cc2cf', '#e88b78', '#89c496', '#f2e8d2', '#a99ed6'];
      const gondolaGlowMat = createToonMaterial('#f5c96e', {
        emissive: new THREE.Color('#ffbe55'),
        emissiveIntensity: 0.22,
      });
      lanternMats.push(gondolaGlowMat);

      for (let i = 0; i < gondolaCount; i++) {
        const ang = (i / gondolaCount) * Math.PI * 2;
        const gx = Math.cos(ang) * wheelR;
        const gy = hubY + Math.sin(ang) * wheelR;
        spokeVerts.push(0, hubY, wheelZ, gx, gy, wheelZ);

        // Gondola cabin hanging vertically from rim pin
        const cabinCol = gondolaColors[i % gondolaColors.length];
        const cabin = createInkBox(0.17, 0.18, 0.18, cabinCol, {
          castShadow: false,
          threshold: 25,
        });
        cabin.position.set(gx, gy - 0.1, wheelZ);
        miramarGroup.add(cabin);

        // Glowing miniature window band on front of each gondola
        const gWin = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.065, 0.19), gondolaGlowMat);
        gWin.position.set(gx, gy - 0.08, wheelZ);
        gWin.castShadow = false;
        miramarGroup.add(gWin);
      }
      const spokeGeo = new THREE.BufferGeometry();
      spokeGeo.setAttribute('position', new THREE.Float32BufferAttribute(spokeVerts, 3));
      const spokes = new THREE.LineSegments(spokeGeo, SOFT_INK_LINE_MAT);
      spokes.raycast = () => {};
      miramarGroup.add(spokes);

      // Miramar wayfinding plaque & compact front planter (maxZ = -1.66 + 0.62 + 0.20 = -0.84)
      const { mesh: sign, signMat } = createSignPlaque({
        width: 1.46,
        height: 0.4,
        depth: 0.07,
        frameColor: '#fbf8f0',
        emissiveColor: '#fff0c8',
        emissiveIntensity: 0.08,
        gradientMap: winMat.gradientMap,
        edgeThreshold: 22,
        castShadow: false,
        textureOptions: {
          text: '美麗華・摩天輪',
          subtext: 'MIRAMAR · BR15',
          badgeText: 'BR15',
          badgeBg: MRT_BROWN,
          badgeColor: '#ffffff',
          bgColor: '#fbf8f0',
          textColor: '#1a1a1a',
          borderColor: '#1a1a1a',
          accentColor: MRT_BROWN,
          width: Math.round(140 * (1.46 / 0.4)),
          height: 140,
          align: 'left',
        },
      });
      signMats.push(signMat);
      sign.position.set(-0.18, 0.72, 0.56);
      miramarGroup.add(sign);

      createPlanterBox(miramarGroup, {
        x: 0.04,
        y: 0,
        z: 0.62,
        width: 1.56,
        height: 0.3,
        depth: 0.36,
        boxColor: '#ebe7de',
        rimColor: '#4c7e96',
        rimHeight: 0.055,
        rimOverhang: 0.05,
        puffCount: 3,
        foliageSeed: 0,
      });

      g.add(miramarGroup);
    },
    decorateRoof({ roofGroup, roofW }) {
      const mallSkylight = createInkBox(roofW * 0.44, 0.24, 1.02, '#dce5ec');
      mallSkylight.position.set(0, 0.24, -0.14);
      roofGroup.add(mallSkylight);
    },
  },

  xihu: {
    rightCenterpiece: true,
    decoratePlaza({ g, winMat, signMats, lampMats }) {
      const xhGroup = new THREE.Group();
      xhGroup.position.set(3.55, 0.14, -1.62); // x ∈ [2.18, 4.92], z ∈ [-2.28, -0.82]

      // 西湖市場 2F 美食廣場 warm clerestory glass-and-concrete pavilion
      for (const px of [-0.98, 0.98]) {
        for (const pz of [-0.5, 0.3]) {
          const col = createInkBox(0.11, 1.84, 0.11, '#c9c6be');
          col.position.set(px, 0.92, pz);
          xhGroup.add(col);
        }
      }
      // Sleek architectural concrete slab roof + elevated warm clerestory monitor
      const mainSlab = createInkBox(2.36, 0.12, 1.06, '#d6d3cb');
      mainSlab.position.set(0, 1.88, -0.1);
      xhGroup.add(mainSlab);

      const clerestoryGlass = createInkBox(1.56, 0.32, 0.62, '#cfe4ec', {
        castShadow: false,
        matOpts: { transparent: true, opacity: 0.56 },
      });
      clerestoryGlass.position.set(0, 2.08, -0.12);
      xhGroup.add(clerestoryGlass);
      const clerestoryCap = createInkBox(1.74, 0.08, 0.74, '#474c52');
      clerestoryCap.position.set(0, 2.26, -0.12);
      xhGroup.add(clerestoryCap);

      // Rear glazed food-hall wall & warm interior dining light strips
      const backGlass = createInkBox(1.86, 1.54, 0.07, '#cfe4ec', {
        edges: false,
        castShadow: false,
        matOpts: { transparent: true, opacity: 0.48 },
      });
      backGlass.position.set(0, 0.88, -0.5);
      xhGroup.add(backGlass);

      const warmStripMat = new THREE.MeshBasicMaterial({ color: 0xf7ecd2 });
      lampMats.push(warmStripMat);
      for (const ly of [1.78, 2.06]) {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.05, 0.12), warmStripMat);
        strip.position.set(0, ly, -0.12);
        xhGroup.add(strip);
      }

      // Warm timber dining counter accent inside pavilion
      const counter = createInkBox(1.54, 0.54, 0.36, '#c48f58', { castShadow: false });
      counter.position.set(0, 0.27, -0.2);
      xhGroup.add(counter);

      const { mesh: sign, signMat } = createSignPlaque({
        width: 1.62,
        height: 0.44,
        depth: 0.08,
        frameColor: '#fbf8f0',
        emissiveColor: '#ffeec6',
        emissiveIntensity: 0.09,
        gradientMap: winMat.gradientMap,
        edgeThreshold: 22,
        castShadow: false,
        textureOptions: {
          text: '西湖市場美食',
          subtext: 'XIHU MARKET 2F · BR16',
          badgeText: '2F',
          badgeBg: MRT_BROWN,
          badgeColor: '#ffffff',
          bgColor: '#fbf8f0',
          textColor: '#1a1a1a',
          borderColor: '#1a1a1a',
          accentColor: MRT_BROWN,
          width: Math.round(144 * (1.62 / 0.44)),
          height: 144,
          align: 'left',
        },
      });
      signMats.push(signMat);
      sign.position.set(0, 1.72, 0.4);
      xhGroup.add(sign);

      createPlanterBox(xhGroup, {
        x: 0,
        y: 0,
        z: 0.56,
        width: 1.88,
        height: 0.34,
        depth: 0.4,
        boxColor: '#d4d0c7',
        rimColor: '#56646e',
        rimHeight: 0.06,
        rimOverhang: 0.06,
        puffCount: 4,
        foliageSeed: 3,
      });

      g.add(xhGroup);
    },
    decorateRoof({ roofGroup, roofW }) {
      // Sleek elevated glass-and-concrete clerestory skylight spine
      const glassMonitor = createInkBox(roofW * 0.56, 0.28, 0.92, '#cde2ea', {
        castShadow: false,
        matOpts: { transparent: true, opacity: 0.62 },
      });
      glassMonitor.position.set(0, 0.26, -0.14);
      roofGroup.add(glassMonitor);
      const metalCap = createInkBox(roofW * 0.58, 0.07, 1.0, '#4a5057');
      metalCap.position.set(0, 0.42, -0.14);
      roofGroup.add(metalCap);
    },
  },

  gangqian: {
    rightCenterpiece: true,
    decoratePlaza({ g, winMat, signMats, lanternMats }) {
      const gqGroup = new THREE.Group();
      gqGroup.position.set(3.55, 0.14, -1.62); // x ∈ [2.20, 4.90], z ∈ [-2.22, -0.82]

      const VERMILION = '#b8362a';
      const GOLD = '#d9a944';
      const SLATE = '#343940';

      // Classic 內科 737 巷美食街 vermilion-and-gold entrance archway (牌樓)
      for (const px of [-0.94, 0.94]) {
        const plinth = createInkBox(0.32, 0.36, 0.32, '#e2dacb', { castShadow: false });
        plinth.position.set(px, 0.18, 0.06);
        gqGroup.add(plinth);

        const col = createInkCylinder(0.095, 0.105, 1.92, 10, VERMILION);
        col.position.set(px, 1.3, 0.06);
        gqGroup.add(col);

        // Gold collar rings at base & capital
        for (const ry of [0.42, 2.12]) {
          const ring = createInkCylinder(0.115, 0.115, 0.06, 10, GOLD, { edges: false, castShadow: false });
          ring.position.set(px, ry, 0.06);
          gqGroup.add(ring);
        }
      }

      // Main vermilion arch crossbeam + gold-trimmed double-tier upturned slate eaves
      const lintel = createInkBox(2.26, 0.22, 0.28, VERMILION);
      lintel.position.set(0, 2.18, 0.06);
      gqGroup.add(lintel);

      const lowerEave = createInkBox(2.54, 0.12, 0.62, SLATE);
      lowerEave.position.set(0, 2.38, 0.06);
      gqGroup.add(lowerEave);

      const upperEave = createInkBox(1.86, 0.12, 0.48, SLATE);
      upperEave.position.set(0, 2.58, 0.06);
      gqGroup.add(upperEave);

      const goldRidge = createInkBox(1.94, 0.07, 0.16, GOLD, { edges: false, castShadow: false });
      goldRidge.position.set(0, 2.67, 0.06);
      gqGroup.add(goldRidge);

      // Iconic glowing "737巷" archway signboard
      const { mesh: sign, signMat } = createSignPlaque({
        width: 1.56,
        height: 0.48,
        depth: 0.09,
        frameColor: GOLD,
        emissiveColor: '#ffe8a8',
        emissiveIntensity: 0.12,
        gradientMap: winMat.gradientMap,
        edgeThreshold: 22,
        castShadow: false,
        textureOptions: {
          text: '737巷美食街',
          subtext: 'NEIHU LANE 737 · BR17',
          badgeText: '737',
          badgeBg: GOLD,
          badgeColor: '#2a1610',
          bgColor: VERMILION,
          textColor: '#fff7e4',
          borderColor: GOLD,
          accentColor: GOLD,
          width: Math.round(144 * (1.56 / 0.48)),
          height: 144,
          align: 'left',
        },
      });
      signMats.push(signMat);
      sign.position.set(0, 2.16, 0.24);
      gqGroup.add(sign);

      // 4 warm glowing red-gold night-market lanterns beneath the archway
      const lanternMat = createToonMaterial('#eb4c34', {
        emissive: new THREE.Color('#ff6e38'),
        emissiveIntensity: 0.24,
      });
      lanternMats.push(lanternMat);
      for (const lx of [-0.66, -0.26, 0.26, 0.66]) {
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), lanternMat);
        orb.scale.set(0.86, 1.24, 0.86);
        orb.position.set(lx, 1.82, 0.12);
        orb.castShadow = false;
        addInkEdges(orb, 35, SOFT_INK_LINE_MAT);
        gqGroup.add(orb);
        const tassel = createInkCylinder(0.014, 0.02, 0.09, 6, GOLD, { edges: false, castShadow: false });
        tassel.position.set(lx, 1.64, 0.12);
        gqGroup.add(tassel);
      }

      // Flanking terracotta planters (keep central archway walk open!)
      for (const [px, seed] of [[-0.94, 0], [0.94, 2]]) {
        createPlanterBox(gqGroup, {
          x: px,
          y: 0,
          z: 0.56,
          width: 0.66,
          height: 0.34,
          depth: 0.38,
          boxColor: '#c96b4b',
          rimColor: '#efe7d6',
          rimHeight: 0.06,
          rimOverhang: 0.05,
          puffCount: 2,
          foliageSeed: seed,
        });
      }

      g.add(gqGroup);
    },
  },

  neihu: {
    rightCenterpiece: true,
    decoratePlaza({ g, winMat, signMats, lampMats }) {
      const nhGroup = new THREE.Group();
      nhGroup.position.set(3.55, 0.14, -1.62); // x ∈ [2.18, 4.92], z ∈ [-2.28, -0.82]

      // Left side: sleek glass CITYLINK facade tower cue
      const clX = -0.78;
      const clZ = -0.18;
      const clFrame = createInkBox(0.92, 2.26, 0.78, '#edf0f2');
      clFrame.position.set(clX, 1.13, clZ);
      nhGroup.add(clFrame);

      const clGlass = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.92, 0.82), winMat);
      clGlass.position.set(clX, 1.14, clZ);
      clGlass.castShadow = false;
      addInkEdges(clGlass, 24, SOFT_INK_LINE_MAT);
      nhGroup.add(clGlass);

      // Crisp aluminum mullions across CITYLINK curtain wall
      for (const my of [0.76, 1.24, 1.72]) {
        const mullion = createInkBox(0.84, 0.045, 0.84, '#d9dfe4', { edges: false, castShadow: false });
        mullion.position.set(clX, my, clZ);
        nhGroup.add(mullion);
      }
      const clCrown = createInkBox(0.98, 0.1, 0.86, MRT_BROWN);
      clCrown.position.set(clX, 2.3, clZ);
      nhGroup.add(clCrown);

      // Right side: 碧湖公園 (Bihu Park) warm lakeside cedar pergola & reflecting pond
      const pgX = 0.58;
      for (const px of [pgX - 0.62, pgX + 0.62]) {
        for (const pz of [-0.48, 0.34]) {
          const post = createInkBox(0.085, 1.84, 0.085, '#6e4d32');
          post.position.set(px, 0.92, pz);
          nhGroup.add(post);
        }
      }
      const pgRoof = createInkBox(1.52, 0.1, 1.04, '#b8824c');
      pgRoof.position.set(pgX, 1.88, -0.07);
      nhGroup.add(pgRoof);
      for (let s = -2; s <= 2; s++) {
        const slat = createInkBox(0.06, 0.05, 1.08, '#996839', { edges: false, castShadow: false });
        slat.position.set(pgX + s * 0.28, 1.95, -0.07);
        nhGroup.add(slat);
      }

      // Warm soffit glow under lakeside pergola
      const pgGlowMat = new THREE.MeshBasicMaterial({ color: 0xf7eed6 });
      lampMats.push(pgGlowMat);
      const pgLight = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.045, 0.1), pgGlowMat);
      pgLight.position.set(pgX, 1.8, -0.07);
      nhGroup.add(pgLight);

      // Shimmering Bihu lakeside reflecting pond basin
      const pondRim = createInkBox(1.36, 0.16, 0.68, '#dfd7c8', { castShadow: false });
      pondRim.position.set(pgX, 0.08, -0.02);
      nhGroup.add(pondRim);
      const pondWater = createInkBox(1.2, 0.05, 0.52, '#5f9ea8', { edges: false, castShadow: false });
      pondWater.position.set(pgX, 0.15, -0.02);
      nhGroup.add(pondWater);

      const { mesh: sign, signMat } = createSignPlaque({
        width: 1.56,
        height: 0.42,
        depth: 0.08,
        frameColor: '#fbf8f0',
        emissiveColor: '#fff0c8',
        emissiveIntensity: 0.08,
        gradientMap: winMat.gradientMap,
        edgeThreshold: 22,
        castShadow: false,
        textureOptions: {
          text: '碧湖・CITYLINK',
          subtext: 'BIHU PARK · NEIHU BR19',
          badgeText: 'BR19',
          badgeBg: MRT_BROWN,
          badgeColor: '#ffffff',
          bgColor: '#fbf8f0',
          textColor: '#1a1a1a',
          borderColor: '#1a1a1a',
          accentColor: '#3f7e8a',
          width: Math.round(140 * (1.56 / 0.42)),
          height: 140,
          align: 'left',
        },
      });
      signMats.push(signMat);
      sign.position.set(0.18, 2.2, 0.36);
      nhGroup.add(sign);

      // Lush lakeside willow-green planter along front edge
      createPlanterBox(nhGroup, {
        x: 0.08,
        y: 0,
        z: 0.58,
        width: 1.92,
        height: 0.32,
        depth: 0.38,
        boxColor: '#e5dfd3',
        rimColor: '#4c8577',
        rimHeight: 0.06,
        rimOverhang: 0.05,
        greens: ['#4d8546', '#67a15a', '#7db56b'],
        puffCount: 4,
        foliageSeed: 2,
      });

      g.add(nhGroup);
    },
  },

  'nangang-exhibition': {
    rightCenterpiece: true,
    decoratePlaza({ g, W, hallH, hallD, hallZ, winMat, signMats, lampMats }) {
      // Bannan Blue (#0070bd) dual-line interchange fascia stripe beneath Wenhu Brown band
      const blueBand = createInkBox(W - 0.8, 0.12, hallD + 0.13, MRT_BLUE, { edges: false });
      blueBand.position.set(0, 2.93 + hallH - 0.45, hallZ);
      g.add(blueBand);

      const ngGroup = new THREE.Group();
      ngGroup.position.set(3.55, 0.14, -1.62); // x ∈ [2.14, 4.96], z ∈ [-2.28, -0.82]

      // Grand silver-steel & glass exhibition transfer pavilion
      for (const px of [-0.88, 0.94]) {
        for (const pz of [-0.5, 0.28]) {
          const col = createInkBox(0.095, 1.9, 0.095, '#8c96a0');
          col.position.set(px, 0.95, pz);
          ngGroup.add(col);
        }
      }
      const silverRoof = createInkBox(2.28, 0.12, 1.08, '#cfd6dc');
      silverRoof.position.set(0.03, 1.94, -0.11);
      ngGroup.add(silverRoof);

      // Dual-line Blue (#0070bd) + Gold-Brown (#c48c31) fascia accent bars
      const blueTrim = createInkBox(2.24, 0.05, 1.04, MRT_BLUE, { edges: false });
      blueTrim.position.set(0.03, 1.85, -0.11);
      ngGroup.add(blueTrim);
      const goldTrim = createInkBox(2.24, 0.05, 1.04, MRT_BROWN, { edges: false });
      goldTrim.position.set(0.03, 1.8, -0.11);
      ngGroup.add(goldTrim);

      const glassWall = createInkBox(1.74, 1.56, 0.07, '#cfe4ec', {
        edges: false,
        castShadow: false,
        matOpts: { transparent: true, opacity: 0.5 },
      });
      glassWall.position.set(0.03, 0.88, -0.5);
      ngGroup.add(glassWall);

      const expoGlowMat = new THREE.MeshBasicMaterial({ color: 0xf5f1de });
      lampMats.push(expoGlowMat);
      const expoStrip = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.05, 0.12), expoGlowMat);
      expoStrip.position.set(0.03, 1.74, -0.11);
      ngGroup.add(expoStrip);

      // Twin Wenhu Gold-Brown (#c48c31) + Bannan Blue (#0070bd) terminal transfer totem (BR24 × BL23)
      const tx = -1.2;
      const tz = 0.44;
      const totem = createInkBox(0.38, 1.72, 0.14, '#2b323a');
      totem.position.set(tx, 0.86, tz);
      ngGroup.add(totem);
      const brBar = createInkBox(0.13, 1.3, 0.16, MRT_BROWN, { edges: false, castShadow: false });
      brBar.position.set(tx - 0.085, 0.74, tz);
      ngGroup.add(brBar);
      const blBar = createInkBox(0.13, 1.3, 0.16, MRT_BLUE, { edges: false, castShadow: false });
      blBar.position.set(tx + 0.085, 0.74, tz);
      ngGroup.add(blBar);

      const { mesh: sign, signMat } = createSignPlaque({
        width: 1.64,
        height: 0.46,
        depth: 0.08,
        frameColor: '#fbf8f0',
        emissiveColor: '#eef4ff',
        emissiveIntensity: 0.09,
        gradientMap: winMat.gradientMap,
        edgeThreshold: 22,
        castShadow: false,
        textureOptions: {
          text: '南港展覽館轉乘',
          subtext: 'BR24 × BL23 · EXPO HALL',
          badgeText: 'BL23',
          badgeBg: MRT_BLUE,
          badgeColor: '#ffffff',
          bgColor: '#fbf8f0',
          textColor: '#1a1a1a',
          borderColor: '#1a1a1a',
          accentColor: MRT_BLUE,
          width: Math.round(144 * (1.64 / 0.46)),
          height: 144,
          align: 'left',
        },
      });
      signMats.push(signMat);
      sign.position.set(0.08, 2.22, 0.36);
      ngGroup.add(sign);

      createPlanterBox(ngGroup, {
        x: 0.24,
        y: 0,
        z: 0.56,
        width: 1.66,
        height: 0.34,
        depth: 0.38,
        boxColor: '#dce1e6',
        rimColor: MRT_BLUE,
        rimHeight: 0.06,
        rimOverhang: 0.05,
        puffCount: 4,
        foliageSeed: 1,
      });

      g.add(ngGroup);
    },
    decorateRoof({ roofGroup, roofW }) {
      // Iconic 南港展覽館 sweeping curved silver-grey wave roof with blue-gold dual-line accent!
      const waveSpan = roofW * 0.84;
      const segs = 10;
      const segW = waveSpan / segs;

      for (let i = 0; i < segs; i++) {
        const t0 = i / segs;
        const t1 = (i + 1) / segs;
        const tm = (t0 + t1) * 0.5;
        const x0 = (t0 - 0.5) * waveSpan;
        const x1 = (t1 - 0.5) * waveSpan;
        const xm = (tm - 0.5) * waveSpan;

        // Graceful double-crest exhibition wave profile
        const y0 = 0.46 + 0.34 * Math.sin(t0 * Math.PI * 2 - Math.PI * 0.5) + 0.14 * Math.sin(t0 * Math.PI);
        const y1 = 0.46 + 0.34 * Math.sin(t1 * Math.PI * 2 - Math.PI * 0.5) + 0.14 * Math.sin(t1 * Math.PI);
        const ym = (y0 + y1) * 0.5;
        const slope = Math.atan2(y1 - y0, x1 - x0);
        const len = Math.hypot(x1 - x0, y1 - y0);

        const wavePanel = createInkBox(len + 0.04, 0.12, 2.25, '#d1d8df', {
          castShadow: false,
          threshold: 28,
        });
        wavePanel.position.set(xm, ym, -0.12);
        wavePanel.rotation.z = slope;
        roofGroup.add(wavePanel);

        // Dual-line blue & gold front edge accent following the wave
        const edgeCol = i % 2 === 0 ? MRT_BLUE : MRT_BROWN;
        const edgeStrip = createInkBox(len + 0.03, 0.055, 0.08, edgeCol, {
          edges: false,
          castShadow: false,
        });
        edgeStrip.position.set(xm, ym - 0.04, 1.02);
        edgeStrip.rotation.z = slope;
        roofGroup.add(edgeStrip);
      }

      // Slim steel support struts anchoring wave canopy to roof deck
      for (const sx of [-waveSpan * 0.36, 0, waveSpan * 0.36]) {
        const strut = createInkBox(0.12, 0.56, 0.12, '#69737d', { castShadow: false });
        strut.position.set(sx, 0.32, -0.12);
        roofGroup.add(strut);
      }
    },
  },

  'taipei-zoo': {
    rightCenterpiece: true,
    decoratePlaza({ g, winMat, signMats }) {
      const zooGroup = new THREE.Group();
      zooGroup.position.set(3.55, 0.14, -1.62); // x ∈ [2.20, 4.94], z ∈ [-2.28, -0.82]

      const WOOD_WARM = '#b57e46';
      const ZOO_GREEN = '#3f6e49';

      // --- Warm wooden Taipei Zoo entrance arch (foreground) ---
      for (const px of [-0.88, 0.88]) {
        const post = createInkCylinder(0.1, 0.11, 1.82, 8, WOOD_WARM);
        post.position.set(px, 0.91, 0.24);
        zooGroup.add(post);
      }
      const crossBeam = createInkBox(2.12, 0.16, 0.24, WOOD_WARM);
      crossBeam.position.set(0, 1.82, 0.24);
      zooGroup.add(crossBeam);

      // Pitched forest-green gable roof over wooden Zoo arch
      for (const dir of [-1, 1]) {
        const slope = createInkBox(1.24, 0.1, 0.58, ZOO_GREEN);
        slope.position.set(dir * 0.54, 2.04, 0.24);
        slope.rotation.z = -dir * 0.24;
        zooGroup.add(slope);
      }

      const { mesh: sign, signMat } = createSignPlaque({
        width: 1.54,
        height: 0.44,
        depth: 0.08,
        frameColor: '#fbf8f0',
        emissiveColor: '#fff2cc',
        emissiveIntensity: 0.09,
        gradientMap: winMat.gradientMap,
        edgeThreshold: 22,
        castShadow: false,
        textureOptions: {
          text: '動物園・貓空纜車',
          subtext: 'TAIPEI ZOO · MAOKONG BR01',
          badgeText: 'BR01',
          badgeBg: ZOO_GREEN,
          badgeColor: '#ffffff',
          bgColor: '#fbf8f0',
          textColor: '#1a1a1a',
          borderColor: '#1a1a1a',
          accentColor: ZOO_GREEN,
          width: Math.round(144 * (1.54 / 0.44)),
          height: 144,
          align: 'left',
        },
      });
      signMats.push(signMat);
      sign.position.set(0, 1.84, 0.38);
      zooGroup.add(sign);

      // --- Playful 貓空纜車 (Maokong Gondola) angled cable & 2 colorful floating cabins ---
      const cableZ = -0.34;
      const pLeft = new THREE.Vector3(-1.12, 2.16, cableZ);
      const pRight = new THREE.Vector3(1.26, 2.86, cableZ); // topY = 3.00 < stationSign 3.30

      // Compact steel gondola pylons at both ends
      const leftPylon = createInkBox(0.12, pLeft.y, 0.12, '#626b73', { castShadow: false });
      leftPylon.position.set(pLeft.x, pLeft.y / 2, cableZ);
      zooGroup.add(leftPylon);
      const leftCross = createInkBox(0.36, 0.07, 0.22, '#626b73', { castShadow: false });
      leftCross.position.set(pLeft.x, pLeft.y, cableZ);
      zooGroup.add(leftCross);

      const rightPylon = createInkBox(0.13, pRight.y, 0.13, '#626b73', { castShadow: false });
      rightPylon.position.set(pRight.x, pRight.y / 2, cableZ);
      zooGroup.add(rightPylon);
      const rightCross = createInkBox(0.38, 0.07, 0.24, '#626b73', { castShadow: false });
      rightCross.position.set(pRight.x, pRight.y, cableZ);
      zooGroup.add(rightCross);

      // Twin angled haul cables connecting left & right pylons
      const cableGeo = new THREE.BufferGeometry();
      cableGeo.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(
          [
            pLeft.x, pLeft.y + 0.04, cableZ - 0.05, pRight.x, pRight.y + 0.04, cableZ - 0.05,
            pLeft.x, pLeft.y + 0.04, cableZ + 0.05, pRight.x, pRight.y + 0.04, cableZ + 0.05,
          ],
          3
        )
      );
      const cableLines = new THREE.LineSegments(cableGeo, INK_LINE_MAT);
      cableLines.raycast = () => {};
      zooGroup.add(cableLines);

      // 2 colorful floating Maokong Gondola cabins suspended along the angled cable
      const cabinSpecs = [
        { t: 0.3, color: '#e6b23a' }, // sunny yellow cabin
        { t: 0.72, color: '#3b9687' }, // cheerful Maokong teal-green cabin
      ];
      for (const spec of cabinSpecs) {
        const cx = THREE.MathUtils.lerp(pLeft.x, pRight.x, spec.t);
        const cy = THREE.MathUtils.lerp(pLeft.y, pRight.y, spec.t);

        // Hanger arm from cable down to cabin roof
        const hanger = createInkCylinder(0.016, 0.016, 0.28, 6, '#393e44', {
          edges: false,
          castShadow: false,
        });
        hanger.position.set(cx, cy - 0.12, cableZ);
        zooGroup.add(hanger);

        // Rounded-silhouette gondola cabin body
        const cabinBody = createInkBox(0.36, 0.36, 0.32, spec.color, { castShadow: false });
        cabinBody.position.set(cx, cy - 0.42, cableZ);
        zooGroup.add(cabinBody);

        // Glowing panoramic gondola window band (lights up warmly at night!)
        const cabinWin = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.15, 0.24), winMat);
        cabinWin.position.set(cx, cy - 0.37, cableZ);
        cabinWin.castShadow = false;
        addInkEdges(cabinWin, 25, SOFT_INK_LINE_MAT);
        zooGroup.add(cabinWin);
      }

      // Flanking lush Zoo forest planters
      for (const [px, seed] of [[-0.86, 1], [0.86, 3]]) {
        createPlanterBox(zooGroup, {
          x: px,
          y: 0,
          z: 0.56,
          width: 0.74,
          height: 0.34,
          depth: 0.38,
          boxColor: '#c9a67d',
          rimColor: ZOO_GREEN,
          rimHeight: 0.06,
          rimOverhang: 0.05,
          greens: ['#3f783c', '#58944c', '#72ad5e'],
          puffCount: 3,
          foliageSeed: seed,
        });
      }

      g.add(zooGroup);
    },
  },

  linguang: {
    rightCenterpiece: true,
    decoratePlaza({ g, winMat, signMats, lanternMats }) {
      const lgGroup = new THREE.Group();
      lgGroup.position.set(3.55, 0.14, -1.62); // x ∈ [2.20, 4.90], z ∈ [-2.28, -0.82]

      const CEDAR = '#9e6e42';
      const FERN_DARK = '#3f6e3a';
      const FERN_MID = '#588c48';
      const FERN_LIGHT = '#75a85c';

      // Ecological timber-and-fern greenway pergola (富陽生態公園 cue)
      for (const px of [-0.94, 0.94]) {
        for (const pz of [-0.46, 0.32]) {
          const post = createInkCylinder(0.065, 0.075, 1.9, 8, CEDAR);
          post.position.set(px, 0.95, pz);
          lgGroup.add(post);
        }
      }
      for (const pz of [-0.46, 0.32]) {
        const beam = createInkBox(2.24, 0.1, 0.1, '#855832');
        beam.position.set(0, 1.94, pz);
        lgGroup.add(beam);
      }
      for (let i = -3; i <= 3; i++) {
        const rafter = createInkBox(0.07, 0.06, 1.06, CEDAR, { castShadow: false });
        rafter.position.set(i * 0.3, 2.02, -0.07);
        lgGroup.add(rafter);
      }

      // Lush canopy fern/vine puffs perched along pergola roof
      const vineGreens = [FERN_DARK, FERN_MID, FERN_LIGHT];
      for (let v = 0; v < 5; v++) {
        const vx = -0.84 + v * 0.42;
        const puff = createInkSphere(0.18 + (v % 2) * 0.04, 8, 6, vineGreens[v % 3], {
          castShadow: false,
        });
        puff.scale.set(1.25, 0.65, 1.0);
        puff.position.set(vx, 2.12, -0.14 + (v % 2) * 0.18);
        lgGroup.add(puff);
      }

      // Two-tier lush hillside fern planters
      createPlanterBox(lgGroup, {
        x: 0.06,
        y: 0,
        z: -0.24,
        width: 1.72,
        height: 0.5,
        depth: 0.48,
        boxColor: '#c9bfa9',
        rimColor: CEDAR,
        rimHeight: 0.06,
        rimOverhang: 0.06,
        greens: [FERN_DARK, FERN_MID, FERN_LIGHT],
        puffCount: 5,
        foliageSeed: 1,
      });
      createPlanterBox(lgGroup, {
        x: 0.16,
        y: 0,
        z: 0.56,
        width: 1.66,
        height: 0.32,
        depth: 0.38,
        boxColor: '#d9d0be',
        rimColor: FERN_DARK,
        rimHeight: 0.06,
        rimOverhang: 0.05,
        greens: [FERN_MID, FERN_LIGHT, FERN_DARK],
        puffCount: 4,
        foliageSeed: 2,
      });

      // Warm trailhead wooden lantern post on front-left corner
      const trailPost = createInkBox(0.12, 1.32, 0.12, '#6b492c', { castShadow: false });
      trailPost.position.set(-1.12, 0.66, 0.46);
      lgGroup.add(trailPost);
      const trailLanternMat = createToonMaterial('#f2b254', {
        emissive: new THREE.Color('#ffaa3d'),
        emissiveIntensity: 0.22,
      });
      lanternMats.push(trailLanternMat);
      const trailOrb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.18), trailLanternMat);
      trailOrb.position.set(-1.12, 1.44, 0.46);
      trailOrb.castShadow = false;
      addInkEdges(trailOrb, 24, SOFT_INK_LINE_MAT);
      lgGroup.add(trailOrb);

      const { mesh: sign, signMat } = createSignPlaque({
        width: 1.54,
        height: 0.42,
        depth: 0.08,
        frameColor: '#fbf8f0',
        emissiveColor: '#fff0c8',
        emissiveIntensity: 0.08,
        gradientMap: winMat.gradientMap,
        edgeThreshold: 22,
        castShadow: false,
        textureOptions: {
          text: '富陽生態公園',
          subtext: 'FUYANG ECO PARK · BR06',
          badgeText: 'BR06',
          badgeBg: FERN_DARK,
          badgeColor: '#ffffff',
          bgColor: '#fbf8f0',
          textColor: '#1a1a1a',
          borderColor: '#1a1a1a',
          accentColor: FERN_DARK,
          width: Math.round(140 * (1.54 / 0.42)),
          height: 140,
          align: 'left',
        },
      });
      signMats.push(signMat);
      sign.position.set(0.08, 2.34, 0.34);
      lgGroup.add(sign);

      g.add(lgGroup);
    },
  },

  xinhai: {
    rightCenterpiece: true,
    decoratePlaza({ g, winMat, signMats, lampMats }) {
      const xhGroup = new THREE.Group();
      xhGroup.position.set(3.55, 0.14, -1.62); // x ∈ [2.20, 4.90], z ∈ [-2.28, -0.82]

      // Sculpted mossy green Wenshan hillside mound behind the tunnel portal
      const moundSpecs = [
        [0, 1.15, -0.28, 0.96, 1.25, 0.72, '#4c7c3e'],
        [-0.74, 0.88, -0.24, 0.72, 1.05, 0.68, '#5f914c'],
        [0.74, 0.92, -0.24, 0.74, 1.08, 0.68, '#3f6c35'],
        [0.14, 1.68, -0.32, 0.64, 0.78, 0.62, '#6ba055'],
      ];
      for (const [mx, my, mz, r, sx, sz, col] of moundSpecs) {
        const mound = createInkSphere(r, 10, 8, col, { castShadow: false });
        mound.scale.set(sx, 0.82, sz);
        mound.position.set(mx, my, mz);
        xhGroup.add(mound);
      }

      // Stylized concrete tunnel portal arch wall (辛亥隧道 cue)
      const portalWall = createInkBox(2.22, 1.68, 0.34, '#d6d1c7');
      portalWall.position.set(0, 0.84, 0.12);
      xhGroup.add(portalWall);
      const portalCoping = createInkBox(2.34, 0.12, 0.42, '#c5bfb4');
      portalCoping.position.set(0, 1.72, 0.12);
      xhGroup.add(portalCoping);

      // Recessed dark semicircular tunnel opening
      const archGeo = new THREE.CylinderGeometry(0.68, 0.68, 0.38, 14, 1, false, 0, Math.PI);
      archGeo.rotateZ(Math.PI / 2);
      archGeo.rotateY(Math.PI / 2);
      const tunnelVoid = new THREE.Mesh(archGeo, createToonMaterial('#2a2d33'));
      tunnelVoid.position.set(0, 0.54, 0.13);
      tunnelVoid.castShadow = false;
      addInkEdges(tunnelVoid, 28, INK_LINE_MAT);
      xhGroup.add(tunnelVoid);

      const tunnelBase = createInkBox(1.36, 0.54, 0.38, '#2a2d33', { edges: false, castShadow: false });
      tunnelBase.position.set(0, 0.27, 0.13);
      xhGroup.add(tunnelBase);

      // Glowing amber tunnel portal clearance lights
      const tunnelLampMat = new THREE.MeshBasicMaterial({ color: 0xf7e4a8 });
      lampMats.push(tunnelLampMat);
      for (const lx of [-0.74, 0, 0.74]) {
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.08), tunnelLampMat);
        lamp.position.set(lx, 1.48, 0.3);
        xhGroup.add(lamp);
      }

      const { mesh: sign, signMat } = createSignPlaque({
        width: 1.54,
        height: 0.42,
        depth: 0.08,
        frameColor: '#fbf8f0',
        emissiveColor: '#fff0c8',
        emissiveIntensity: 0.08,
        gradientMap: winMat.gradientMap,
        edgeThreshold: 22,
        castShadow: false,
        textureOptions: {
          text: '辛亥隧道・文山',
          subtext: 'XINHAI TUNNEL · BR05',
          badgeText: 'BR05',
          badgeBg: MRT_BROWN,
          badgeColor: '#ffffff',
          bgColor: '#fbf8f0',
          textColor: '#1a1a1a',
          borderColor: '#1a1a1a',
          accentColor: MRT_BROWN,
          width: Math.round(140 * (1.54 / 0.42)),
          height: 140,
          align: 'left',
        },
      });
      signMats.push(signMat);
      sign.position.set(0, 2.02, 0.24);
      xhGroup.add(sign);

      // Flanking low hillside moss planters along front edge
      for (const [px, seed] of [[-0.86, 0], [0.86, 2]]) {
        createPlanterBox(xhGroup, {
          x: px,
          y: 0,
          z: 0.56,
          width: 0.72,
          height: 0.3,
          depth: 0.36,
          boxColor: '#d4cec2',
          rimColor: '#4c7c3e',
          rimHeight: 0.055,
          rimOverhang: 0.05,
          puffCount: 2,
          foliageSeed: seed,
        });
      }

      g.add(xhGroup);
    },
  },

  'wanfang-community': {
    rightCenterpiece: true,
    decoratePlaza({ g, winMat, signMats, lampMats }) {
      const wcGroup = new THREE.Group();
      wcGroup.position.set(3.55, 0.14, -1.62); // x ∈ [2.20, 4.90], z ∈ [-2.28, -0.82]

      const BRICK = '#b5563f';
      const STONE = '#ede5d4';
      const CEDAR = '#b8824c';

      // Terraced red-brick hillside community plaza steps (3 stepped tiers)
      for (let s = 0; s < 3; s++) {
        const stepH = 0.18 + s * 0.18;
        const stepZ = 0.48 - s * 0.34;
        const brickStep = createInkBox(2.32, stepH, 0.36, BRICK, { castShadow: false });
        brickStep.position.set(0, stepH / 2, stepZ);
        wcGroup.add(brickStep);
        const tread = createInkBox(2.36, 0.05, 0.38, STONE, { edges: false, castShadow: false });
        tread.position.set(0, stepH + 0.02, stepZ);
        wcGroup.add(tread);
      }

      // Cozy cedar neighborhood pavilion perched on the upper terrace
      const baseY = 0.54;
      for (const px of [-0.88, 0.88]) {
        for (const pz of [-0.46, 0.08]) {
          const post = createInkBox(0.09, 1.44, 0.09, '#7a5233');
          post.position.set(px, baseY + 0.72, pz);
          wcGroup.add(post);
        }
      }
      // Gently pitched cozy cedar gable roof
      for (const dir of [-1, 1]) {
        const slope = createInkBox(1.24, 0.09, 0.86, CEDAR);
        slope.position.set(dir * 0.54, baseY + 1.56, -0.19);
        slope.rotation.z = -dir * 0.18;
        wcGroup.add(slope);
      }
      const ridge = createInkBox(0.16, 0.1, 0.9, BRICK, { edges: false, castShadow: false });
      ridge.position.set(0, baseY + 1.68, -0.19);
      wcGroup.add(ridge);

      const soffitMat = new THREE.MeshBasicMaterial({ color: 0xf7ecd4 });
      lampMats.push(soffitMat);
      const soffitLamp = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.05, 0.12), soffitMat);
      soffitLamp.position.set(0, baseY + 1.44, -0.19);
      wcGroup.add(soffitLamp);

      const { mesh: sign, signMat } = createSignPlaque({
        width: 1.54,
        height: 0.42,
        depth: 0.08,
        frameColor: '#fbf8f0',
        emissiveColor: '#fff0c8',
        emissiveIntensity: 0.08,
        gradientMap: winMat.gradientMap,
        edgeThreshold: 22,
        castShadow: false,
        textureOptions: {
          text: '萬芳社區・山城',
          subtext: 'WANFANG HILLSIDE · BR03',
          badgeText: 'BR03',
          badgeBg: BRICK,
          badgeColor: '#ffffff',
          bgColor: '#fbf8f0',
          textColor: '#1a1a1a',
          borderColor: '#1a1a1a',
          accentColor: BRICK,
          width: Math.round(140 * (1.54 / 0.42)),
          height: 140,
          align: 'left',
        },
      });
      signMats.push(signMat);
      sign.position.set(0, baseY + 1.88, 0.18);
      wcGroup.add(sign);

      // Flanking hillside shrub planters on lower terrace corners
      for (const [px, seed] of [[-0.92, 1], [0.92, 3]]) {
        createPlanterBox(wcGroup, {
          x: px,
          y: 0.18,
          z: 0.52,
          width: 0.56,
          height: 0.28,
          depth: 0.32,
          boxColor: STONE,
          rimColor: BRICK,
          rimHeight: 0.05,
          rimOverhang: 0.04,
          puffCount: 2,
          foliageSeed: seed,
        });
      }

      g.add(wcGroup);
    },
  },

  muzha: {
    rightCenterpiece: true,
    decoratePlaza({ g, winMat, signMats, lanternMats }) {
      const mzGroup = new THREE.Group();
      mzGroup.position.set(3.55, 0.14, -1.62); // x ∈ [2.20, 4.90], z ∈ [-2.28, -0.82]

      const TIMBER = '#7c5334';
      const TEA_GREEN = '#466e50';

      // Calm Jingmei Riverside teal water strip along foreground
      const riverCurb = createInkBox(2.34, 0.16, 0.64, '#dfd7c8', { castShadow: false });
      riverCurb.position.set(0, 0.08, 0.42);
      mzGroup.add(riverCurb);
      const riverWater = createInkBox(2.16, 0.05, 0.46, '#5c9aa6', { edges: false, castShadow: false });
      riverWater.position.set(0, 0.15, 0.42);
      mzGroup.add(riverWater);

      // Timber tea-scented old-street pavilion (木柵老街) behind riverside strip
      for (const px of [-0.92, 0.92]) {
        for (const pz of [-0.52, 0.02]) {
          const post = createInkBox(0.095, 1.88, 0.095, TIMBER);
          post.position.set(px, 0.94, pz);
          mzGroup.add(post);
        }
      }
      // Traditional tea-house wooden rail & counter bench
      const teaBench = createInkBox(1.66, 0.42, 0.34, '#b88450', { castShadow: false });
      teaBench.position.set(0, 0.21, -0.26);
      mzGroup.add(teaBench);

      // Two-tier tea-green eaves roof
      const lowerEave = createInkBox(2.32, 0.11, 0.86, TEA_GREEN);
      lowerEave.position.set(0, 1.94, -0.25);
      mzGroup.add(lowerEave);
      const upperEave = createInkBox(1.74, 0.12, 0.58, '#385c42');
      upperEave.position.set(0, 2.12, -0.25);
      mzGroup.add(upperEave);

      // Warm hanging tea-house paper lanterns under front eave
      const teaLanternMat = createToonMaterial('#e89a42', {
        emissive: new THREE.Color('#ffaa44'),
        emissiveIntensity: 0.22,
      });
      lanternMats.push(teaLanternMat);
      for (const lx of [-0.58, 0.58]) {
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), teaLanternMat);
        orb.scale.set(0.88, 1.22, 0.88);
        orb.position.set(lx, 1.66, 0.04);
        orb.castShadow = false;
        addInkEdges(orb, 35, SOFT_INK_LINE_MAT);
        mzGroup.add(orb);
      }

      const { mesh: sign, signMat } = createSignPlaque({
        width: 1.56,
        height: 0.42,
        depth: 0.08,
        frameColor: '#fbf8f0',
        emissiveColor: '#fff0c8',
        emissiveIntensity: 0.08,
        gradientMap: winMat.gradientMap,
        edgeThreshold: 22,
        castShadow: false,
        textureOptions: {
          text: '木柵老街・景美溪',
          subtext: 'MUZHA OLD ST · BR02',
          badgeText: 'BR02',
          badgeBg: TEA_GREEN,
          badgeColor: '#ffffff',
          bgColor: '#fbf8f0',
          textColor: '#1a1a1a',
          borderColor: '#1a1a1a',
          accentColor: TEA_GREEN,
          width: Math.round(140 * (1.56 / 0.42)),
          height: 140,
          align: 'left',
        },
      });
      signMats.push(signMat);
      sign.position.set(0, 2.34, 0.06);
      mzGroup.add(sign);

      // Riverside tea-green shrub planters flanking the water strip
      for (const [px, seed] of [[-1.02, 0], [1.02, 2]]) {
        createPlanterBox(mzGroup, {
          x: px,
          y: 0,
          z: 0.56,
          width: 0.52,
          height: 0.32,
          depth: 0.34,
          boxColor: '#e6dfd2',
          rimColor: TEA_GREEN,
          rimHeight: 0.055,
          rimOverhang: 0.04,
          puffCount: 2,
          foliageSeed: seed,
        });
      }

      g.add(mzGroup);
    },
  },

  'songshan-airport': {
    rightCenterpiece: true,
    decoratePlaza({ g, winMat, signMats, lampMats }) {
      const tsaGroup = new THREE.Group();
      tsaGroup.position.set(3.55, 0.14, -1.62); // x ∈ [2.18, 4.92], z ∈ [-2.28, -0.82], topY <= 2.94

      const AERO_SILVER = '#e8edf2';
      const AERO_BLUE = '#3574a8';

      // Wide cantilevered silver-white Songshan Airport observation deck canopy
      for (const px of [-0.94, 0.94]) {
        const col = createInkBox(0.11, 1.72, 0.11, '#8c97a3');
        col.position.set(px, 0.86, -0.34);
        tsaGroup.add(col);
      }
      // Cantilevered wing-like silver terminal canopy
      const canopy = createInkBox(2.42, 0.12, 1.12, AERO_SILVER);
      canopy.position.set(0, 1.76, -0.08);
      canopy.rotation.x = -0.08;
      tsaGroup.add(canopy);
      const blueTrim = createInkBox(2.46, 0.055, 0.1, AERO_BLUE, { edges: false, castShadow: false });
      blueTrim.position.set(0, 1.77, 0.48);
      tsaGroup.add(blueTrim);

      // Observation deck glass railing & runway edge lights
      const deckBase = createInkBox(2.26, 0.24, 0.92, '#cfd6dc', { castShadow: false });
      deckBase.position.set(0, 0.12, -0.02);
      tsaGroup.add(deckBase);
      const glassRail = createInkBox(2.14, 0.36, 0.05, '#cfe4ec', {
        castShadow: false,
        matOpts: { transparent: true, opacity: 0.55 },
      });
      glassRail.position.set(0, 0.42, 0.42);
      tsaGroup.add(glassRail);

      const runwayMat = new THREE.MeshBasicMaterial({ color: 0xf7f0d2 });
      lampMats.push(runwayMat);
      for (const lx of [-0.88, -0.3, 0.3, 0.88]) {
        const rLight = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.06), runwayMat);
        rLight.position.set(lx, 0.26, 0.46);
        tsaGroup.add(rLight);
      }

      // Stylized miniature white-and-blue airplane poised at a gentle climb over the observation deck!
      const planeGroup = new THREE.Group();
      planeGroup.position.set(0.12, 2.38, -0.08);
      planeGroup.rotation.set(0.06, -0.28, 0.16);

      // Slim steel display pylon anchoring plane cleanly to canopy roof
      const pylon = createInkCylinder(0.025, 0.032, 0.58, 8, '#6a7480', { castShadow: false });
      pylon.position.set(0.12, 2.08, -0.08);
      tsaGroup.add(pylon);

      // White cylindrical fuselage + tapered nose cone
      const fuselage = createInkCylinder(0.11, 0.11, 1.18, 10, '#f7f9fb', { castShadow: false });
      fuselage.rotation.z = Math.PI / 2;
      planeGroup.add(fuselage);

      const nose = createInkCylinder(0.02, 0.11, 0.24, 10, '#f7f9fb', { castShadow: false });
      nose.rotation.z = -Math.PI / 2;
      nose.position.set(0.7, 0, 0);
      planeGroup.add(nose);

      // Aviation-blue livery cheatline & cockpit visor
      const livery = createInkBox(0.92, 0.04, 0.23, AERO_BLUE, { edges: false, castShadow: false });
      livery.position.set(0.04, -0.01, 0);
      planeGroup.add(livery);
      const cockpit = createInkBox(0.14, 0.06, 0.16, '#2d3742', { edges: false, castShadow: false });
      cockpit.position.set(0.54, 0.05, 0);
      planeGroup.add(cockpit);

      // Swept main wings with blue wingtips
      for (const dir of [-1, 1]) {
        const wing = createInkBox(0.32, 0.035, 0.72, '#f2f5f8', { castShadow: false });
        wing.position.set(0.02, -0.02, dir * 0.42);
        wing.rotation.y = dir * 0.26;
        planeGroup.add(wing);

        const tip = createInkBox(0.14, 0.09, 0.04, AERO_BLUE, { edges: false, castShadow: false });
        tip.position.set(-0.08, 0.02, dir * 0.78);
        planeGroup.add(tip);
      }

      // Blue vertical tailfin & horizontal stabilizers
      const tailFin = createInkBox(0.24, 0.3, 0.04, AERO_BLUE, { castShadow: false });
      tailFin.position.set(-0.48, 0.18, 0);
      tailFin.rotation.z = 0.22;
      planeGroup.add(tailFin);

      const hStab = createInkBox(0.16, 0.03, 0.48, '#e8edf2', { castShadow: false });
      hStab.position.set(-0.5, 0.04, 0);
      planeGroup.add(hStab);

      tsaGroup.add(planeGroup);

      const { mesh: sign, signMat } = createSignPlaque({
        width: 1.56,
        height: 0.42,
        depth: 0.08,
        frameColor: '#fbf8f0',
        emissiveColor: '#eef5ff',
        emissiveIntensity: 0.09,
        gradientMap: winMat.gradientMap,
        edgeThreshold: 22,
        castShadow: false,
        textureOptions: {
          text: '松山機場・觀景台',
          subtext: 'SONGSHAN AIRPORT TSA · BR13',
          badgeText: 'TSA',
          badgeBg: AERO_BLUE,
          badgeColor: '#ffffff',
          bgColor: '#fbf8f0',
          textColor: '#1a1a1a',
          borderColor: '#1a1a1a',
          accentColor: AERO_BLUE,
          width: Math.round(140 * (1.56 / 0.42)),
          height: 140,
          align: 'left',
        },
      });
      signMats.push(signMat);
      sign.position.set(0, 1.32, 0.44);
      tsaGroup.add(sign);

      createPlanterBox(tsaGroup, {
        x: 0,
        y: 0,
        z: 0.62,
        width: 1.84,
        height: 0.28,
        depth: 0.34,
        boxColor: '#dce2e8',
        rimColor: AERO_BLUE,
        rimHeight: 0.05,
        rimOverhang: 0.05,
        puffCount: 4,
        foliageSeed: 0,
      });

      g.add(tsaGroup);
    },
    decorateRoof({ roofGroup, roofW, winMat }) {
      // Iconic Songshan Airport Air Traffic Control Tower silhouette rising above roof deck!
      const towerX = -roofW * 0.24;
      const towerZ = -0.18;

      // Tapered cream-white control tower shaft
      const shaft = createInkCylinder(0.32, 0.44, 1.36, 8, '#f0ece2', { castShadow: false });
      shaft.position.set(towerX, 0.8, towerZ);
      roofGroup.add(shaft);

      // Flared octagonal glazed ATC cab (glows warmly at night via winMat!)
      const cab = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.44, 0.46, 8), winMat);
      cab.position.set(towerX, 1.7, towerZ);
      cab.castShadow = false;
      addInkEdges(cab, 24, INK_LINE_MAT);
      roofGroup.add(cab);

      const cabRoof = createInkCylinder(0.7, 0.64, 0.14, 8, '#e8edf2', { castShadow: false });
      cabRoof.position.set(towerX, 2.0, towerZ);
      roofGroup.add(cabRoof);

      // Aviation radar dome & spire
      const dome = createInkSphere(0.18, 8, 6, '#f7f9fb', { castShadow: false });
      dome.position.set(towerX + 0.16, 2.18, towerZ);
      roofGroup.add(dome);

      const spire = createInkCylinder(0.02, 0.035, 0.56, 6, '#c23b2b', { castShadow: false });
      spire.position.set(towerX - 0.18, 2.34, towerZ);
      roofGroup.add(spire);

      // Wide silver-white terminal roof clerestory wing on right side of roof
      const wingRoof = createInkBox(roofW * 0.46, 0.22, 1.18, '#e8edf2', { castShadow: false });
      wingRoof.position.set(roofW * 0.14, 0.24, -0.14);
      roofGroup.add(wingRoof);
      const wingStripe = createInkBox(roofW * 0.47, 0.06, 1.22, '#3574a8', { edges: false, castShadow: false });
      wingStripe.position.set(roofW * 0.14, 0.36, -0.14);
      roofGroup.add(wingStripe);
    },
  },

  wende: {
    rightCenterpiece: true,
    decoratePlaza({ g, winMat, signMats }) {
      const wdGroup = new THREE.Group();
      wdGroup.position.set(3.55, 0.14, -1.62); // x ∈ [2.20, 4.90], z ∈ [-2.28, -0.82]

      const WOOD = '#b57e46';
      const RAIL = '#7a5230';

      // Shimmering 碧湖公園 teal lake basin
      const basinCurb = createInkBox(2.38, 0.18, 1.18, '#e0d9ca', { castShadow: false });
      basinCurb.position.set(0, 0.09, -0.02);
      wdGroup.add(basinCurb);
      const water = createInkBox(2.2, 0.05, 1.0, '#5a9aa6', { edges: false, castShadow: false });
      water.position.set(0, 0.16, -0.02);
      wdGroup.add(water);

      // Tranquil 3-segment zigzag wooden lakeside boardwalk (九曲橋)
      const segSpecs = [
        [-0.72, 0.26, 0.24, 0.78, 0.36],
        [0.0, 0.26, -0.04, 0.86, -0.44],
        [0.72, 0.26, 0.22, 0.78, 0.38],
      ];
      for (const [sx, sy, sz, len, rotY] of segSpecs) {
        const deck = createInkBox(len, 0.07, 0.32, WOOD, { castShadow: false });
        deck.position.set(sx, sy, sz);
        deck.rotation.y = rotY;
        wdGroup.add(deck);

        // Low lakeside wooden posts at each bend
        for (const side of [-0.14, 0.14]) {
          const post = createInkBox(0.045, 0.32, 0.045, RAIL, { castShadow: false });
          post.position.set(sx, sy + 0.14, sz + side);
          wdGroup.add(post);
        }
      }

      // Minimalist sculpted white egret (白鷺鷥) perched gracefully by the water's edge
      const ex = -0.78;
      const ez = -0.34;
      const egretLeg = createInkCylinder(0.012, 0.012, 0.28, 6, '#3b3a36', { edges: false, castShadow: false });
      egretLeg.position.set(ex, 0.28, ez);
      wdGroup.add(egretLeg);
      const egretBody = createInkSphere(0.11, 8, 6, '#faf8f2', { castShadow: false });
      egretBody.scale.set(1.35, 0.82, 0.85);
      egretBody.position.set(ex, 0.44, ez);
      wdGroup.add(egretBody);
      const egretNeck = createInkCylinder(0.024, 0.032, 0.2, 6, '#faf8f2', { edges: false, castShadow: false });
      egretNeck.position.set(ex + 0.09, 0.56, ez);
      egretNeck.rotation.z = -0.25;
      wdGroup.add(egretNeck);
      const egretHead = createInkSphere(0.048, 7, 6, '#faf8f2', { castShadow: false });
      egretHead.position.set(ex + 0.12, 0.67, ez);
      wdGroup.add(egretHead);
      const egretBeak = createInkCylinder(0.004, 0.018, 0.11, 6, '#d99e36', { edges: false, castShadow: false });
      egretBeak.rotation.z = -Math.PI / 2;
      egretBeak.position.set(ex + 0.19, 0.66, ez);
      wdGroup.add(egretBeak);

      // Lakeside wooden frame sign post at rear-right
      for (const px of [-0.66, 0.66]) {
        const sPost = createInkBox(0.08, 1.56, 0.08, RAIL, { castShadow: false });
        sPost.position.set(px + 0.18, 0.78, -0.52);
        wdGroup.add(sPost);
      }

      const { mesh: sign, signMat } = createSignPlaque({
        width: 1.58,
        height: 0.42,
        depth: 0.08,
        frameColor: '#fbf8f0',
        emissiveColor: '#fff0c8',
        emissiveIntensity: 0.08,
        gradientMap: winMat.gradientMap,
        edgeThreshold: 22,
        castShadow: false,
        textureOptions: {
          text: '文德・碧湖九曲橋',
          subtext: 'WENDE · BIHU BOARDWALK BR18',
          badgeText: 'BR18',
          badgeBg: '#3f7e8a',
          badgeColor: '#ffffff',
          bgColor: '#fbf8f0',
          textColor: '#1a1a1a',
          borderColor: '#1a1a1a',
          accentColor: '#3f7e8a',
          width: Math.round(140 * (1.58 / 0.42)),
          height: 140,
          align: 'left',
        },
      });
      signMats.push(signMat);
      sign.position.set(0.18, 1.62, -0.46);
      wdGroup.add(sign);

      // Lush willow-green lakeside planters along front edge
      createPlanterBox(wdGroup, {
        x: 0,
        y: 0,
        z: 0.62,
        width: 1.88,
        height: 0.3,
        depth: 0.34,
        boxColor: '#e4ddd0',
        rimColor: '#4c8577',
        rimHeight: 0.055,
        rimOverhang: 0.05,
        greens: ['#4d8546', '#67a15a', '#7db56b'],
        puffCount: 4,
        foliageSeed: 1,
      });

      g.add(wdGroup);
    },
  },

  'dahu-park': {
    rightCenterpiece: true,
    decoratePlaza({ g, winMat, signMats, lampMats }) {
      const dhGroup = new THREE.Group();
      dhGroup.position.set(3.55, 0.14, -1.62); // x ∈ [2.20, 4.90], z ∈ [-2.28, -0.82]

      const WHITE_STONE = '#f4f1ea';
      const RAIL_RED = '#c24436';

      // Shimmering Dahu Park teal lake basin
      const lakeCurb = createInkBox(2.44, 0.18, 1.24, '#e2dbd0', { castShadow: false });
      lakeCurb.position.set(0, 0.09, -0.02);
      dhGroup.add(lakeCurb);
      const lakeWater = createInkBox(2.26, 0.05, 1.06, '#5294a3', { edges: false, castShadow: false });
      lakeWater.position.set(0, 0.16, -0.02);
      dhGroup.add(lakeWater);

      // Iconic 大湖公園錦帶橋 (Jindai Arch Bridge): graceful white-stone arched moon bridge!
      const span = 2.08;
      const halfSpan = span * 0.5;
      const archRise = 0.88;
      const segs = 10;
      const pts = [];
      for (let i = 0; i <= segs; i++) {
        const u = (i / segs) * 2 - 1; // -1..1
        const bx = u * halfSpan;
        const by = 0.24 + archRise * (1 - u * u);
        pts.push(new THREE.Vector3(bx, by, 0));
      }
      for (let i = 0; i < segs; i++) {
        const p0 = pts[i];
        const p1 = pts[i + 1];
        const mid = p0.clone().add(p1).multiplyScalar(0.5);
        const len = p0.distanceTo(p1);
        const ang = Math.atan2(p1.y - p0.y, p1.x - p0.x);

        // White stone arched bridge deck
        const deck = createInkBox(len + 0.04, 0.16, 0.54, WHITE_STONE, { castShadow: false });
        deck.position.set(mid.x, mid.y, 0);
        deck.rotation.z = ang;
        dhGroup.add(deck);

        // Graceful white-stone parapets with crimson-red top handrail accents on both sides
        for (const rz of [-0.25, 0.25]) {
          const parapet = createInkBox(len + 0.03, 0.16, 0.05, WHITE_STONE, {
            edges: false,
            castShadow: false,
          });
          parapet.position.set(mid.x, mid.y + 0.14, rz);
          parapet.rotation.z = ang;
          dhGroup.add(parapet);

          const redRail = createInkBox(len + 0.04, 0.045, 0.065, RAIL_RED, {
            edges: false,
            castShadow: false,
          });
          redRail.position.set(mid.x, mid.y + 0.24, rz);
          redRail.rotation.z = ang;
          dhGroup.add(redRail);
        }
      }

      // Twin miniature stone bridge lantern pillars at the abutments
      const bridgeLampMat = new THREE.MeshBasicMaterial({ color: 0xf7ecd2 });
      lampMats.push(bridgeLampMat);
      for (const lx of [-1.04, 1.04]) {
        const pillar = createInkBox(0.16, 0.52, 0.16, WHITE_STONE, { castShadow: false });
        pillar.position.set(lx, 0.36, 0.26);
        dhGroup.add(pillar);
        const globe = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), bridgeLampMat);
        globe.position.set(lx, 0.68, 0.26);
        dhGroup.add(globe);
      }

      const { mesh: sign, signMat } = createSignPlaque({
        width: 1.56,
        height: 0.42,
        depth: 0.08,
        frameColor: '#fbf8f0',
        emissiveColor: '#fff0c8',
        emissiveIntensity: 0.08,
        gradientMap: winMat.gradientMap,
        edgeThreshold: 22,
        castShadow: false,
        textureOptions: {
          text: '大湖公園・錦帶橋',
          subtext: 'DAHU PARK · JINDAI BRIDGE BR20',
          badgeText: 'BR20',
          badgeBg: RAIL_RED,
          badgeColor: '#ffffff',
          bgColor: '#fbf8f0',
          textColor: '#1a1a1a',
          borderColor: '#1a1a1a',
          accentColor: '#3a7f8f',
          width: Math.round(140 * (1.56 / 0.42)),
          height: 140,
          align: 'left',
        },
      });
      signMats.push(signMat);
      sign.position.set(0, 1.88, -0.44);
      dhGroup.add(sign);

      // Flanking lakeside willow planters
      for (const [px, seed] of [[-0.92, 0], [0.92, 2]]) {
        createPlanterBox(dhGroup, {
          x: px,
          y: 0,
          z: 0.62,
          width: 0.62,
          height: 0.28,
          depth: 0.32,
          boxColor: WHITE_STONE,
          rimColor: '#4c8577',
          rimHeight: 0.05,
          rimOverhang: 0.04,
          greens: ['#4b8546', '#67a15a', '#7ab56a'],
          puffCount: 2,
          foliageSeed: seed,
        });
      }

      g.add(dhGroup);
    },
  },

  huzhou: {
    rightCenterpiece: true,
    decoratePlaza({ g, winMat, signMats, lampMats }) {
      const hzGroup = new THREE.Group();
      hzGroup.position.set(3.55, 0.14, -1.62); // x ∈ [2.20, 4.90], z ∈ [-2.28, -0.82]

      const CREAM = '#f4eee1';

      // Sleek curved cream-and-brown station canopy (left-center)
      for (const px of [-0.96, 0.42]) {
        for (const pz of [-0.46, 0.28]) {
          const col = createInkBox(0.085, 1.76, 0.085, '#5a5248');
          col.position.set(px, 0.88, pz);
          hzGroup.add(col);
        }
      }
      // Segmented gently curved canopy roof
      const segs = 5;
      const cSpan = 1.84;
      for (let i = 0; i < segs; i++) {
        const u = ((i + 0.5) / segs) * 2 - 1;
        const cx = -0.27 + u * (cSpan * 0.46);
        const cy = 1.86 + 0.16 * (1 - u * u);
        const slope = -u * 0.22;
        const panel = createInkBox(cSpan / segs + 0.06, 0.09, 0.98, CREAM, { castShadow: false });
        panel.position.set(cx, cy, -0.09);
        panel.rotation.z = slope;
        hzGroup.add(panel);

        const brownLip = createInkBox(cSpan / segs + 0.05, 0.045, 0.06, MRT_BROWN, {
          edges: false,
          castShadow: false,
        });
        brownLip.position.set(cx, cy - 0.04, 0.41);
        brownLip.rotation.z = slope;
        hzGroup.add(brownLip);
      }

      const soffitMat = new THREE.MeshBasicMaterial({ color: 0xf7eed8 });
      lampMats.push(soffitMat);
      const soffitLed = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.045, 0.12), soffitMat);
      soffitLed.position.set(-0.27, 1.84, -0.09);
      hzGroup.add(soffitLed);

      // 康寧大學 campus clock-pillar plaza cue on right side
      const cx = 0.98;
      const cz = -0.08;
      const plinth = createInkBox(0.54, 0.32, 0.54, '#dcd5c6', { castShadow: false });
      plinth.position.set(cx, 0.16, cz);
      hzGroup.add(plinth);
      const shaft = createInkBox(0.38, 1.96, 0.38, '#ebe5d8');
      shaft.position.set(cx, 1.3, cz);
      hzGroup.add(shaft);
      const cap = createInkBox(0.48, 0.12, 0.48, MRT_BROWN);
      cap.position.set(cx, 2.34, cz);
      hzGroup.add(cap);
      const finial = createInkCylinder(0.02, 0.08, 0.24, 8, '#8a6230', { castShadow: false });
      finial.position.set(cx, 2.52, cz);
      hzGroup.add(finial);

      // Glowing circular clockface on front of clock-pillar
      const clockFace = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.04, 14), soffitMat);
      clockFace.rotation.x = Math.PI / 2;
      clockFace.position.set(cx, 1.94, cz + 0.19);
      addInkEdges(clockFace, 30, INK_LINE_MAT);
      hzGroup.add(clockFace);
      const handH = createInkBox(0.022, 0.09, 0.02, '#1f2328', { edges: false, castShadow: false });
      handH.position.set(cx, 1.98, cz + 0.215);
      hzGroup.add(handH);
      const handM = createInkBox(0.08, 0.02, 0.02, '#1f2328', { edges: false, castShadow: false });
      handM.position.set(cx + 0.035, 1.94, cz + 0.215);
      hzGroup.add(handM);

      const { mesh: sign, signMat } = createSignPlaque({
        width: 1.54,
        height: 0.42,
        depth: 0.08,
        frameColor: '#fbf8f0',
        emissiveColor: '#fff0c8',
        emissiveIntensity: 0.08,
        gradientMap: winMat.gradientMap,
        edgeThreshold: 22,
        castShadow: false,
        textureOptions: {
          text: '葫洲・康寧生活圈',
          subtext: 'HUZHOU · KANG NING BR21',
          badgeText: 'BR21',
          badgeBg: MRT_BROWN,
          badgeColor: '#ffffff',
          bgColor: '#fbf8f0',
          textColor: '#1a1a1a',
          borderColor: '#1a1a1a',
          accentColor: MRT_BROWN,
          width: Math.round(140 * (1.54 / 0.42)),
          height: 140,
          align: 'left',
        },
      });
      signMats.push(signMat);
      sign.position.set(-0.27, 2.26, 0.34);
      hzGroup.add(sign);

      createPlanterBox(hzGroup, {
        x: -0.18,
        y: 0,
        z: 0.56,
        width: 1.66,
        height: 0.32,
        depth: 0.38,
        boxColor: '#e6dfd1',
        rimColor: MRT_BROWN,
        rimHeight: 0.06,
        rimOverhang: 0.05,
        puffCount: 4,
        foliageSeed: 2,
      });

      g.add(hzGroup);
    },
  },

  donghu: {
    rightCenterpiece: true,
    decoratePlaza({ g, winMat, signMats, lanternMats }) {
      const dhGroup = new THREE.Group();
      dhGroup.position.set(3.55, 0.14, -1.62); // x ∈ [2.20, 4.90], z ∈ [-2.28, -0.82]

      const FOOD_RED = '#c44838';
      const CREAM = '#f8f1e1';

      // Lively 東湖路美食街 warm red-and-cream striped street-food awning pergola
      for (const px of [-0.98, 0.98]) {
        for (const pz of [-0.46, 0.34]) {
          const post = createInkBox(0.09, 1.92, 0.09, '#3a3532');
          post.position.set(px, 0.96, pz);
          dhGroup.add(post);
        }
      }

      // Striped red-and-cream pitched street-food awning roof
      const stripeCount = 6;
      const awningW = 2.34;
      const stripeW = awningW / stripeCount;
      for (let i = 0; i < stripeCount; i++) {
        const strip = createInkBox(stripeW, 0.09, 1.06, i % 2 === 0 ? FOOD_RED : CREAM, {
          castShadow: false,
          threshold: 25,
        });
        strip.position.set(-awningW / 2 + stripeW / 2 + i * stripeW, 1.96, -0.06);
        strip.rotation.x = 0.14;
        dhGroup.add(strip);
      }

      // Front scalloped valance strip
      const valance = createInkBox(awningW + 0.02, 0.12, 0.06, FOOD_RED, { castShadow: false });
      valance.position.set(0, 1.84, 0.44);
      dhGroup.add(valance);

      // 5 glowing warm red-amber paper lanterns strung beneath front eave
      const lanternMat = createToonMaterial('#eb5436', {
        emissive: new THREE.Color('#ff7a3b'),
        emissiveIntensity: 0.24,
      });
      lanternMats.push(lanternMat);
      for (let i = 0; i < 5; i++) {
        const lx = -0.84 + i * 0.42;
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), lanternMat);
        orb.scale.set(0.88, 1.24, 0.88);
        orb.position.set(lx, 1.6, 0.38);
        orb.castShadow = false;
        addInkEdges(orb, 35, SOFT_INK_LINE_MAT);
        dhGroup.add(orb);
      }

      // Bold illuminated 東湖美食 plaque
      const { mesh: sign, signMat } = createSignPlaque({
        width: 1.56,
        height: 0.46,
        depth: 0.08,
        frameColor: '#fbf8f0',
        emissiveColor: '#ffecc2',
        emissiveIntensity: 0.1,
        gradientMap: winMat.gradientMap,
        edgeThreshold: 22,
        castShadow: false,
        textureOptions: {
          text: '東湖美食街',
          subtext: 'DONGHU FOOD ST · BR22',
          badgeText: '東湖',
          badgeBg: FOOD_RED,
          badgeColor: '#ffffff',
          bgColor: '#fbf8f0',
          textColor: '#1a1a1a',
          borderColor: FOOD_RED,
          accentColor: FOOD_RED,
          width: Math.round(144 * (1.56 / 0.46)),
          height: 144,
          align: 'left',
        },
      });
      signMats.push(signMat);
      sign.position.set(0, 2.24, 0.42);
      dhGroup.add(sign);

      // Cozy terracotta street-side planters
      createPlanterBox(dhGroup, {
        x: 0,
        y: 0,
        z: 0.56,
        width: 1.88,
        height: 0.34,
        depth: 0.38,
        boxColor: '#c96b4b',
        rimColor: CREAM,
        rimHeight: 0.06,
        rimOverhang: 0.05,
        puffCount: 4,
        foliageSeed: 3,
      });

      g.add(dhGroup);
    },
  },

  'nangang-software-park': {
    rightCenterpiece: true,
    decoratePlaza({ g, winMat, signMats, lampMats }) {
      const nspGroup = new THREE.Group();
      nspGroup.position.set(3.55, 0.14, -1.62); // x ∈ [2.18, 4.92], z ∈ [-2.28, -0.82]

      const TECH_SILVER = '#cfd6dc';
      const TECH_DARK = '#343b44';
      const TECH_CYAN = '#38bdf8';

      // Sleek tech-campus silver-glass skybridge canopy
      for (const px of [-0.96, 0.96]) {
        for (const pz of [-0.48, 0.3]) {
          const col = createInkBox(0.095, 1.9, 0.095, TECH_DARK);
          col.position.set(px, 0.95, pz);
          nspGroup.add(col);
        }
      }

      // Cantilevered brushed-silver skybridge roof deck
      const deckRoof = createInkBox(2.38, 0.14, 1.08, TECH_SILVER);
      deckRoof.position.set(0, 1.94, -0.09);
      nspGroup.add(deckRoof);

      // Sleek glass skybridge side balustrade & rear curtain wall
      const backGlass = createInkBox(1.88, 1.56, 0.07, '#cde4ee', {
        edges: false,
        castShadow: false,
        matOpts: { transparent: true, opacity: 0.52 },
      });
      backGlass.position.set(0, 0.88, -0.48);
      nspGroup.add(backGlass);

      const bridgeGlass = createInkBox(2.22, 0.32, 0.06, '#cde4ee', {
        castShadow: false,
        matOpts: { transparent: true, opacity: 0.58 },
      });
      bridgeGlass.position.set(0, 2.16, 0.42);
      nspGroup.add(bridgeGlass);

      // Crisp cyan (#38bdf8) architectural LED accent strip along skybridge fascia
      const cyanLedMat = createToonMaterial(TECH_CYAN, {
        emissive: new THREE.Color(TECH_CYAN),
        emissiveIntensity: 0.55,
      });
      const cyanStrip = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.065, 0.06), cyanLedMat);
      cyanStrip.position.set(0, 1.94, 0.46);
      cyanStrip.castShadow = false;
      nspGroup.add(cyanStrip);

      // Interior warm-white architectural ceiling light bar
      const soffitMat = new THREE.MeshBasicMaterial({ color: 0xf4f8fc });
      lampMats.push(soffitMat);
      const soffitBar = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.045, 0.1), soffitMat);
      soffitBar.position.set(0, 1.84, -0.09);
      nspGroup.add(soffitBar);

      const { mesh: sign, signMat } = createSignPlaque({
        width: 1.58,
        height: 0.44,
        depth: 0.08,
        frameColor: TECH_DARK,
        emissiveColor: '#e0f4ff',
        emissiveIntensity: 0.1,
        gradientMap: winMat.gradientMap,
        edgeThreshold: 22,
        castShadow: false,
        textureOptions: {
          text: '南軟園區',
          subtext: 'NANGANG SOFTWARE PARK · BR23',
          badgeText: 'BR23',
          badgeBg: TECH_CYAN,
          badgeColor: '#0f172a',
          bgColor: '#1e2530',
          textColor: '#f8fafc',
          borderColor: TECH_CYAN,
          accentColor: TECH_CYAN,
          width: Math.round(144 * (1.58 / 0.44)),
          height: 144,
          align: 'left',
        },
      });
      signMats.push(signMat);
      sign.position.set(0, 1.56, 0.42);
      nspGroup.add(sign);

      // Minimalist dark-granite tech plaza planter
      createPlanterBox(nspGroup, {
        x: 0,
        y: 0,
        z: 0.56,
        width: 1.86,
        height: 0.34,
        depth: 0.38,
        boxColor: '#48505a',
        rimColor: TECH_SILVER,
        rimHeight: 0.055,
        rimOverhang: 0.05,
        puffCount: 4,
        foliageSeed: 1,
      });

      g.add(nspGroup);
    },
    decorateRoof({ roofGroup, roofW }) {
      const techMonitor = createInkBox(roofW * 0.48, 0.24, 0.96, '#cfd6dc', { castShadow: false });
      techMonitor.position.set(0, 0.24, -0.14);
      roofGroup.add(techMonitor);
      const cyanAccent = createInkBox(roofW * 0.49, 0.06, 1.0, '#38bdf8', {
        edges: false,
        castShadow: false,
      });
      cyanAccent.position.set(0, 0.36, -0.14);
      roofGroup.add(cyanAccent);
    },
  },
};
