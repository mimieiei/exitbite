import * as THREE from 'three';
import {
  INK_LINE_MAT,
  SOFT_INK_LINE_MAT,
  createToonMaterial,
  createInkBox,
  createInkCylinder,
  createInkSphere,
  addInkEdges,
} from '../../core/toon.js?v=2026.12.30-1';
import { createStreetTree } from '../parts.js?v=2026.12.30-1';
import {
  MRT_BLUE,
  MRT_RED,
  MRT_ORANGE,
  createSignPlaque,
  createPlanterBox,
} from './shared.js?v=2026.12.30-1';

/**
 * Bannan Line (BL, #0070bd) East & Central MRT station architectural variants:
 * BL12 台北車站, BL13 善導寺, BL14 忠孝新生, BL16 忠孝敦化, BL17 國父紀念館,
 * BL18 市政府, BL19 永春, BL20 後山埤, BL21 昆陽, BL22 南港.
 */
export const BANNAN_MRT_VARIANTS = {
  'taipei-main': {
    rightCenterpiece: true,
    decoratePlaza({ g, W, hallH, hallD, hallZ, winMat, signMats, lampMats }) {
      // Tamsui-Xinyi Red (#e3002c) interchange fascia stripe beneath Bannan Blue main band
      const redBand = createInkBox(W - 0.8, 0.12, hallD + 0.13, MRT_RED, { edges: false });
      redBand.position.set(0, 2.93 + hallH - 0.45, hallZ);
      g.add(redBand);

      const tmGroup = new THREE.Group();
      tmGroup.position.set(3.55, 0.14, -1.62); // x ∈ [2.16, 4.94], z ∈ [-2.28, -0.82]

      const CREAM = '#f4efe2';
      const ROOF_RED = '#b84a39';

      // Grand cream-stone Taipei Main Station arched arcade facade
      const arcadeBody = createInkBox(2.36, 1.92, 0.86, CREAM);
      arcadeBody.position.set(0, 0.96, -0.14);
      tmGroup.add(arcadeBody);

      // 3 recessed arched station entrance portals along front face
      for (const ax of [-0.72, 0, 0.72]) {
        const portal = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.18, 0.08), winMat);
        portal.position.set(ax, 0.68, 0.28);
        portal.castShadow = false;
        addInkEdges(portal, 24, SOFT_INK_LINE_MAT);
        tmGroup.add(portal);
      }

      // Miniature red-tile hipped cornice cap echoing the iconic main roof
      const eave = createInkBox(2.54, 0.14, 1.04, ROOF_RED);
      eave.position.set(0, 1.98, -0.14);
      tmGroup.add(eave);

      // Twin Bannan Blue + Tamsui Red interchange totem on front-left corner
      const tx = -1.24;
      const tz = 0.42;
      const totem = createInkBox(0.36, 1.62, 0.14, '#292f36');
      totem.position.set(tx, 0.81, tz);
      tmGroup.add(totem);
      const blBar = createInkBox(0.12, 1.2, 0.16, MRT_BLUE, { edges: false, castShadow: false });
      blBar.position.set(tx - 0.08, 0.7, tz);
      tmGroup.add(blBar);
      const rdBar = createInkBox(0.12, 1.2, 0.16, MRT_RED, { edges: false, castShadow: false });
      rdBar.position.set(tx + 0.08, 0.7, tz);
      tmGroup.add(rdBar);

      const stripMat = new THREE.MeshBasicMaterial({ color: 0xf7eed6 });
      lampMats.push(stripMat);
      const corniceLamp = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.045, 0.08), stripMat);
      corniceLamp.position.set(0, 1.84, 0.3);
      tmGroup.add(corniceLamp);

      const { mesh: sign, signMat } = createSignPlaque({
        width: 1.62,
        height: 0.46,
        depth: 0.08,
        frameColor: '#fbf8f0',
        emissiveColor: '#fff0c8',
        emissiveIntensity: 0.09,
        gradientMap: winMat.gradientMap,
        edgeThreshold: 22,
        castShadow: false,
        textureOptions: {
          text: '臺北車站',
          subtext: 'TAIPEI MAIN · BL12 × R10',
          badgeText: 'BL12',
          badgeBg: MRT_BLUE,
          badgeColor: '#ffffff',
          bgColor: '#fbf8f0',
          textColor: '#1a1a1a',
          borderColor: '#1a1a1a',
          accentColor: ROOF_RED,
          width: Math.round(144 * (1.62 / 0.46)),
          height: 144,
          align: 'left',
        },
      });
      signMats.push(signMat);
      sign.position.set(0.08, 2.3, 0.32);
      tmGroup.add(sign);

      createPlanterBox(tmGroup, {
        x: 0.16,
        y: 0,
        z: 0.56,
        width: 1.72,
        height: 0.34,
        depth: 0.38,
        boxColor: '#e6dfd0',
        rimColor: ROOF_RED,
        rimHeight: 0.06,
        rimOverhang: 0.05,
        puffCount: 4,
        foliageSeed: 0,
      });

      g.add(tmGroup);
    },
    decorateRoof({ roofGroup, roofW }) {
      // Iconic 台北車站紅瓦雙坡大屋頂 (terracotta-red double-slope hipped roof crown!)
      const ROOF_RED = '#b84a39';
      const ROOF_DARK = '#993a2b';
      const crownW = roofW * 0.72;

      // Cream clerestory drum beneath the grand red hipped roof
      const drum = createInkBox(crownW * 0.9, 0.38, 1.92, '#f4efe2', { castShadow: false });
      drum.position.set(0, 0.3, -0.14);
      roofGroup.add(drum);

      // Lower broad terracotta hipped skirt
      const lowerSkirt = createInkBox(crownW, 0.24, 2.48, ROOF_RED, { castShadow: false });
      lowerSkirt.position.set(0, 0.58, -0.14);
      roofGroup.add(lowerSkirt);

      // Double-slope pitched red-tile upper roof
      for (const dir of [-1, 1]) {
        const slope = createInkBox(crownW * 0.88, 0.14, 1.24, ROOF_RED, { castShadow: false });
        slope.position.set(0, 0.96, -0.14 + dir * 0.54);
        slope.rotation.x = dir * 0.34;
        roofGroup.add(slope);
      }

      // Traditional heavy ridge beam with warm gold end finials
      const ridge = createInkBox(crownW * 0.78, 0.18, 0.26, ROOF_DARK, { castShadow: false });
      ridge.position.set(0, 1.24, -0.14);
      roofGroup.add(ridge);
      for (const dir of [-1, 1]) {
        const finial = createInkBox(0.24, 0.28, 0.28, '#d9b566', { castShadow: false });
        finial.position.set(dir * (crownW * 0.4), 1.32, -0.14);
        roofGroup.add(finial);
      }
    },
  },

  'shandao-temple': {
    rightCenterpiece: true,
    decoratePlaza({ g, winMat, signMats, lampMats }) {
      const sdGroup = new THREE.Group();
      sdGroup.position.set(3.55, 0.14, -1.62); // x ∈ [2.20, 4.90], z ∈ [-2.28, -0.82]

      const CREAM_BRICK = '#e8dec9';
      const TERRA = '#c46c49';

      // Warm cream-brick 華山市場 morning-market arcade canopy
      for (const px of [-0.98, 0, 0.98]) {
        for (const pz of [-0.46, 0.32]) {
          const pier = createInkBox(0.14, 1.88, 0.14, CREAM_BRICK);
          pier.position.set(px, 0.94, pz);
          sdGroup.add(pier);
        }
      }
      const canopy = createInkBox(2.38, 0.14, 1.06, CREAM_BRICK);
      canopy.position.set(0, 1.94, -0.07);
      sdGroup.add(canopy);
      const terraBand = createInkBox(2.42, 0.08, 1.1, TERRA, { edges: false });
      terraBand.position.set(0, 1.84, -0.07);
      sdGroup.add(terraBand);

      // Morning-market warm fascia strip
      const mktLampMat = new THREE.MeshBasicMaterial({ color: 0xf9eed0 });
      lampMats.push(mktLampMat);
      const mktLight = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.05, 0.12), mktLampMat);
      mktLight.position.set(0, 1.78, -0.07);
      sdGroup.add(mktLight);

      // Warm breakfast counter + stacked bamboo steamer & rising translucent breakfast steam cue!
      const counter = createInkBox(1.62, 0.62, 0.44, '#c7935b', { castShadow: false });
      counter.position.set(0, 0.31, -0.14);
      sdGroup.add(counter);

      // Stacked bamboo breakfast steamers (阜杭豆漿 / 華山市場 breakfast cue)
      for (let t = 0; t < 3; t++) {
        const tier = createInkCylinder(0.18, 0.18, 0.1, 12, '#d8aa6a', { castShadow: false });
        tier.position.set(0.32, 0.67 + t * 0.1, -0.12);
        sdGroup.add(tier);
      }
      // Subtle translucent rising steam puffs above breakfast counter
      const steamMat = new THREE.MeshBasicMaterial({
        color: 0xfbf7ee,
        transparent: true,
        opacity: 0.44,
        depthWrite: false,
      });
      const steamGeo = new THREE.SphereGeometry(0.085, 7, 6);
      for (const [sx, sy, sz, ss] of [
        [0.28, 1.12, -0.12, 0.95],
        [0.36, 1.32, -0.15, 1.18],
        [0.3, 1.54, -0.12, 1.05],
      ]) {
        const puff = new THREE.Mesh(steamGeo, steamMat);
        puff.position.set(sx, sy, sz);
        puff.scale.set(ss, ss * 0.85, ss);
        puff.castShadow = false;
        sdGroup.add(puff);
      }

      const { mesh: sign, signMat } = createSignPlaque({
        width: 1.56,
        height: 0.44,
        depth: 0.08,
        frameColor: '#fbf8f0',
        emissiveColor: '#fff0c8',
        emissiveIntensity: 0.09,
        gradientMap: winMat.gradientMap,
        edgeThreshold: 22,
        castShadow: false,
        textureOptions: {
          text: '華山市場・早點',
          subtext: 'HUASHAN MARKET · BL13',
          badgeText: 'BL13',
          badgeBg: TERRA,
          badgeColor: '#ffffff',
          bgColor: '#fbf8f0',
          textColor: '#1a1a1a',
          borderColor: '#1a1a1a',
          accentColor: TERRA,
          width: Math.round(144 * (1.56 / 0.44)),
          height: 144,
          align: 'left',
        },
      });
      signMats.push(signMat);
      sign.position.set(0, 2.24, 0.36);
      sdGroup.add(sign);

      createPlanterBox(sdGroup, {
        x: 0,
        y: 0,
        z: 0.56,
        width: 1.84,
        height: 0.34,
        depth: 0.38,
        boxColor: CREAM_BRICK,
        rimColor: TERRA,
        rimHeight: 0.06,
        rimOverhang: 0.05,
        puffCount: 4,
        foliageSeed: 1,
      });

      g.add(sdGroup);
    },
  },

  'zhongxiao-xinsheng': {
    rightCenterpiece: true,
    decoratePlaza({ g, W, hallH, hallD, hallZ, winMat, signMats }) {
      // Zhonghe-Xinlu Orange (#f0a61a) interchange fascia stripe beneath Bannan Blue band
      const orangeBand = createInkBox(W - 0.8, 0.12, hallD + 0.13, MRT_ORANGE, { edges: false });
      orangeBand.position.set(0, 2.93 + hallH - 0.45, hallZ);
      g.add(orangeBand);

      const hsGroup = new THREE.Group();
      hsGroup.position.set(3.55, 0.14, -1.62); // x ∈ [2.20, 4.90], z ∈ [-2.28, -0.82]

      const BRICK = '#a84b3a';
      const BRICK_DARK = '#87382b';

      // 華山 1914 文創園區 weathered red-brick wine-factory gable arch
      for (const px of [-0.94, 0.94]) {
        const pier = createInkBox(0.36, 1.94, 0.48, BRICK);
        pier.position.set(px, 0.97, -0.06);
        hsGroup.add(pier);
      }
      const lintel = createInkBox(2.26, 0.3, 0.48, BRICK);
      lintel.position.set(0, 1.96, -0.06);
      hsGroup.add(lintel);

      // Pitched wine-factory triangular gable roof silhouette
      for (const dir of [-1, 1]) {
        const gableSlope = createInkBox(1.36, 0.12, 0.64, '#3d3f44');
        gableSlope.position.set(dir * 0.56, 2.32, -0.06);
        gableSlope.rotation.z = -dir * 0.38;
        hsGroup.add(gableSlope);
      }
      const gableFill = createInkBox(1.52, 0.44, 0.42, BRICK_DARK, { castShadow: false });
      gableFill.position.set(0, 2.24, -0.06);
      hsGroup.add(gableFill);

      // Arched dark-iron factory window frame inset
      const factoryWin = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.72, 0.08), winMat);
      factoryWin.position.set(0, 1.18, -0.26);
      factoryWin.castShadow = false;
      addInkEdges(factoryWin, 24, INK_LINE_MAT);
      hsGroup.add(factoryWin);

      // Creeping ivy foliage climbing the left weathered brick pier!
      const ivyGreens = ['#42733a', '#578c49', '#6ca358'];
      for (let i = 0; i < 6; i++) {
        const ivy = createInkSphere(0.14 + (i % 2) * 0.03, 7, 6, ivyGreens[i % 3], {
          castShadow: false,
        });
        ivy.position.set(-0.98 + (i % 2) * 0.16, 0.48 + i * 0.28, 0.22);
        hsGroup.add(ivy);
      }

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
          text: '華山1914文創',
          subtext: 'HUASHAN 1914 · BL14 × O07',
          badgeText: 'O07',
          badgeBg: MRT_ORANGE,
          badgeColor: '#1a1a1a',
          bgColor: '#fbf8f0',
          textColor: '#1a1a1a',
          borderColor: '#1a1a1a',
          accentColor: BRICK,
          width: Math.round(144 * (1.56 / 0.44)),
          height: 144,
          align: 'left',
        },
      });
      signMats.push(signMat);
      sign.position.set(0.06, 1.98, 0.26);
      hsGroup.add(sign);

      // Creeping ivy brick planter along front base
      createPlanterBox(hsGroup, {
        x: 0,
        y: 0,
        z: 0.56,
        width: 1.88,
        height: 0.34,
        depth: 0.38,
        boxColor: BRICK,
        rimColor: '#e5ddd0',
        rimHeight: 0.06,
        rimOverhang: 0.05,
        greens: ivyGreens,
        puffCount: 4,
        foliageSeed: 2,
      });

      g.add(hsGroup);
    },
  },

  'zhongxiao-dunhua': {
    rightCenterpiece: true,
    decoratePlaza({ g, winMat, signMats, lampMats, lanternMats }) {
      const zdGroup = new THREE.Group();
      zdGroup.position.set(3.55, 0.14, -1.62); // x ∈ [2.20, 4.90], z ∈ [-2.28, -0.82]

      // Sleek 東區林蔭大道 glass boutique pavilion
      for (const px of [-0.88, 0.88]) {
        for (const pz of [-0.46, 0.28]) {
          const col = createInkBox(0.085, 1.9, 0.085, '#3b3e44');
          col.position.set(px, 0.95, pz);
          zdGroup.add(col);
        }
      }
      const glassRoof = createInkBox(2.14, 0.11, 1.02, '#e8e2d5');
      glassRoof.position.set(0, 1.94, -0.09);
      zdGroup.add(glassRoof);
      const champagneTrim = createInkBox(2.18, 0.06, 1.06, '#c8a86e', { edges: false });
      champagneTrim.position.set(0, 1.86, -0.09);
      zdGroup.add(champagneTrim);

      const backGlass = createInkBox(1.72, 1.56, 0.07, '#cfe4ec', {
        edges: false,
        castShadow: false,
        matOpts: { transparent: true, opacity: 0.5 },
      });
      backGlass.position.set(0, 0.88, -0.46);
      zdGroup.add(backGlass);

      const stripMat = new THREE.MeshBasicMaterial({ color: 0xf7ecd2 });
      lampMats.push(stripMat);
      const ledBar = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.045, 0.1), stripMat);
      ledBar.position.set(0, 1.8, -0.09);
      zdGroup.add(ledBar);

      // Twin warm amber 東區 boulevard streetlamps flanking the glass pavilion
      const amberLampMat = createToonMaterial('#f5b858', {
        emissive: new THREE.Color('#ffaa38'),
        emissiveIntensity: 0.24,
      });
      lanternMats.push(amberLampMat);
      for (const lx of [-1.14, 1.14]) {
        const pole = createInkCylinder(0.036, 0.046, 1.86, 8, '#36393f', { castShadow: false });
        pole.position.set(lx, 0.93, 0.42);
        zdGroup.add(pole);
        const globe = new THREE.Mesh(new THREE.SphereGeometry(0.135, 10, 8), amberLampMat);
        globe.position.set(lx, 1.94, 0.42);
        globe.castShadow = false;
        addInkEdges(globe, 35, SOFT_INK_LINE_MAT);
        zdGroup.add(globe);
      }

      // Lush Dunhua boulevard tree tucked neatly inside right corner
      const blvdTree = createStreetTree(1);
      blvdTree.scale.setScalar(0.68);
      blvdTree.position.set(0.86, 0, -0.22);
      zdGroup.add(blvdTree);

      const { mesh: sign, signMat } = createSignPlaque({
        width: 1.56,
        height: 0.42,
        depth: 0.08,
        frameColor: '#fbf8f0',
        emissiveColor: '#fff0c8',
        emissiveIntensity: 0.09,
        gradientMap: winMat.gradientMap,
        edgeThreshold: 22,
        castShadow: false,
        textureOptions: {
          text: '東區林蔭大道',
          subtext: 'EAST DISTRICT · BL16',
          badgeText: 'BL16',
          badgeBg: MRT_BLUE,
          badgeColor: '#ffffff',
          bgColor: '#fbf8f0',
          textColor: '#1a1a1a',
          borderColor: '#1a1a1a',
          accentColor: '#c8a86e',
          width: Math.round(140 * (1.56 / 0.42)),
          height: 140,
          align: 'left',
        },
      });
      signMats.push(signMat);
      sign.position.set(0, 2.24, 0.34);
      zdGroup.add(sign);

      createPlanterBox(zdGroup, {
        x: 0,
        y: 0,
        z: 0.56,
        width: 1.84,
        height: 0.34,
        depth: 0.38,
        boxColor: '#ebe6dc',
        rimColor: '#c8a86e',
        rimHeight: 0.06,
        rimOverhang: 0.05,
        puffCount: 4,
        foliageSeed: 3,
      });

      g.add(zdGroup);
    },
  },

  'sys-memorial': {
    rightCenterpiece: true,
    decoratePlaza({ g, winMat, signMats, lampMats }) {
      const sysGroup = new THREE.Group();
      sysGroup.position.set(3.55, 0.14, -1.62); // x ∈ [2.20, 4.90], z ∈ [-2.28, -0.82]

      // Warm granite & sandstone plaza steps leading toward Taipei Dome / SYS Memorial
      for (let s = 0; s < 3; s++) {
        const stepH = 0.16 + s * 0.16;
        const stepZ = 0.48 - s * 0.34;
        const step = createInkBox(2.34, stepH, 0.36, s % 2 === 0 ? '#e5dfd2' : '#dad2c2', {
          castShadow: false,
        });
        step.position.set(0, stepH / 2, stepZ);
        sysGroup.add(step);
      }

      // Sleek silver-and-blue Taipei Dome plaza entrance portal on upper terrace
      const baseY = 0.48;
      for (const px of [-0.9, 0.9]) {
        const col = createInkBox(0.11, 1.54, 0.11, '#7a8591');
        col.position.set(px, baseY + 0.77, -0.2);
        sysGroup.add(col);
      }
      const curvedBar = createInkBox(2.22, 0.14, 0.76, '#dfe5eb');
      curvedBar.position.set(0, baseY + 1.56, -0.2);
      sysGroup.add(curvedBar);
      const blueTrim = createInkBox(2.26, 0.06, 0.8, MRT_BLUE, { edges: false, castShadow: false });
      blueTrim.position.set(0, baseY + 1.47, -0.2);
      sysGroup.add(blueTrim);

      const domeLampMat = new THREE.MeshBasicMaterial({ color: 0xf7f2de });
      lampMats.push(domeLampMat);
      const domeLed = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.05, 0.1), domeLampMat);
      domeLed.position.set(0, baseY + 1.42, -0.2);
      sysGroup.add(domeLed);

      const { mesh: sign, signMat } = createSignPlaque({
        width: 1.58,
        height: 0.44,
        depth: 0.08,
        frameColor: '#fbf8f0',
        emissiveColor: '#eef5ff',
        emissiveIntensity: 0.09,
        gradientMap: winMat.gradientMap,
        edgeThreshold: 22,
        castShadow: false,
        textureOptions: {
          text: '臺北大巨蛋',
          subtext: 'TAIPEI DOME · BL17',
          badgeText: 'BL17',
          badgeBg: MRT_BLUE,
          badgeColor: '#ffffff',
          bgColor: '#fbf8f0',
          textColor: '#1a1a1a',
          borderColor: '#1a1a1a',
          accentColor: MRT_BLUE,
          width: Math.round(144 * (1.58 / 0.44)),
          height: 144,
          align: 'left',
        },
      });
      signMats.push(signMat);
      sign.position.set(0, baseY + 1.88, 0.16);
      sysGroup.add(sign);

      for (const [px, seed] of [[-0.94, 0], [0.94, 2]]) {
        createPlanterBox(sysGroup, {
          x: px,
          y: 0.16,
          z: 0.52,
          width: 0.58,
          height: 0.28,
          depth: 0.32,
          boxColor: '#e5dfd2',
          rimColor: MRT_BLUE,
          rimHeight: 0.05,
          rimOverhang: 0.04,
          puffCount: 2,
          foliageSeed: seed,
        });
      }

      g.add(sysGroup);
    },
    decorateRoof({ roofGroup, roofW }) {
      // Iconic 臺北大巨蛋 (Taipei Dome) sweeping silver-white elliptical domed roof silhouette!
      const domeCollar = createInkCylinder(2.65, 2.85, 0.26, 20, '#464e57', { castShadow: false });
      domeCollar.scale.set(1.42, 1.0, 0.62);
      domeCollar.position.set(0, 0.24, -0.14);
      roofGroup.add(domeCollar);

      const domeGeo = new THREE.SphereGeometry(2.65, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52);
      const domeMat = createToonMaterial('#e6ebf0');
      const dome = new THREE.Mesh(domeGeo, domeMat);
      dome.scale.set(1.42, 0.52, 0.62);
      dome.position.set(0, 0.32, -0.14);
      dome.castShadow = false;
      addInkEdges(dome, 32, SOFT_INK_LINE_MAT);
      roofGroup.add(dome);

      // Subtle silver stadium roof crown rib ring
      const crownRib = createInkBox(roofW * 0.52, 0.08, 0.14, '#c4cdd6', { castShadow: false });
      crownRib.position.set(0, 1.66, -0.14);
      roofGroup.add(crownRib);
    },
  },

  'city-hall': {
    rightCenterpiece: true,
    decoratePlaza({ g, winMat, signMats, lampMats }) {
      const chGroup = new THREE.Group();
      chGroup.position.set(3.55, 0.14, -1.62); // x ∈ [2.20, 4.90], z ∈ [-2.28, -0.82]

      // Gleaming Xinyi glass skywalk canopy (信義商圈)
      for (const px of [-0.96, 0.96]) {
        for (const pz of [-0.46, 0.3]) {
          const col = createInkBox(0.095, 1.9, 0.095, '#3b434d');
          col.position.set(px, 0.95, pz);
          chGroup.add(col);
        }
      }
      const skyDeck = createInkBox(2.38, 0.13, 1.08, '#dce2e8');
      skyDeck.position.set(0, 1.94, -0.08);
      chGroup.add(skyDeck);

      // Glass skywalk balustrade on upper edge & rear curtain wall
      const skyGlass = createInkBox(2.22, 0.34, 0.06, '#cde4ee', {
        castShadow: false,
        matOpts: { transparent: true, opacity: 0.58 },
      });
      skyGlass.position.set(0, 2.18, 0.42);
      chGroup.add(skyGlass);

      const rearGlass = createInkBox(1.86, 1.56, 0.07, '#cde4ee', {
        edges: false,
        castShadow: false,
        matOpts: { transparent: true, opacity: 0.48 },
      });
      rearGlass.position.set(0, 0.88, -0.46);
      chGroup.add(rearGlass);

      // Warm golden Xinyi architectural strip lighting
      const goldLedMat = new THREE.MeshBasicMaterial({ color: 0xffe6a6 });
      lampMats.push(goldLedMat);
      const fasciaLed = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.055, 0.06), goldLedMat);
      fasciaLed.position.set(0, 1.92, 0.47);
      chGroup.add(fasciaLed);

      const { mesh: sign, signMat } = createSignPlaque({
        width: 1.56,
        height: 0.44,
        depth: 0.08,
        frameColor: '#fbf8f0',
        emissiveColor: '#fff2cc',
        emissiveIntensity: 0.1,
        gradientMap: winMat.gradientMap,
        edgeThreshold: 22,
        castShadow: false,
        textureOptions: {
          text: '信義商圈・101',
          subtext: 'XINYI SKYWALK · BL18',
          badgeText: '101',
          badgeBg: '#3c7075',
          badgeColor: '#ffffff',
          bgColor: '#fbf8f0',
          textColor: '#1a1a1a',
          borderColor: '#1a1a1a',
          accentColor: '#3c7075',
          width: Math.round(144 * (1.56 / 0.44)),
          height: 144,
          align: 'left',
        },
      });
      signMats.push(signMat);
      sign.position.set(0, 1.56, 0.42);
      chGroup.add(sign);

      createPlanterBox(chGroup, {
        x: 0,
        y: 0,
        z: 0.56,
        width: 1.88,
        height: 0.34,
        depth: 0.38,
        boxColor: '#48505a',
        rimColor: '#cfd6dc',
        rimHeight: 0.055,
        rimOverhang: 0.05,
        puffCount: 4,
        foliageSeed: 1,
      });

      g.add(chGroup);
    },
    decorateRoof({ roofGroup, winMat }) {
      // Iconic 台北 101 tiered bamboo-box miniature spire silhouette on roof (clear of viaduct/trains!)
      const JADE_GLASS = '#4f7d82';
      const FIN_SILVER = '#cfd8dc';
      const tx = 0;
      const tz = -0.14;

      // Tapered base podium
      const podium = createInkCylinder(0.62, 0.78, 0.46, 4, JADE_GLASS, { castShadow: false });
      podium.rotation.y = Math.PI / 4;
      podium.position.set(tx, 0.34, tz);
      roofGroup.add(podium);

      // 4 stacked flared bamboo-box tiers (signature Taipei 101 silhouette!)
      const tierCount = 4;
      let curY = 0.57;
      for (let t = 0; t < tierCount; t++) {
        const tierH = 0.38;
        const botR = 0.46 - t * 0.032;
        const topR = 0.58 - t * 0.036;
        const tier = createInkCylinder(topR, botR, tierH, 4, JADE_GLASS, { castShadow: false });
        tier.rotation.y = Math.PI / 4;
        tier.position.set(tx, curY + tierH / 2, tz);
        roofGroup.add(tier);

        // Crisp silver cornice collar between bamboo tiers
        const collar = createInkBox(topR * 1.48, 0.045, topR * 1.48, FIN_SILVER, {
          edges: false,
          castShadow: false,
        });
        collar.position.set(tx, curY + tierH, tz);
        roofGroup.add(collar);
        curY += tierH;
      }

      // Stepped pinnacle observatory + crisp Taipei 101 spire needle
      const obs = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.42), winMat);
      obs.position.set(tx, curY + 0.17, tz);
      obs.castShadow = false;
      addInkEdges(obs, 24, INK_LINE_MAT);
      roofGroup.add(obs);

      const spireBase = createInkBox(0.24, 0.28, 0.24, FIN_SILVER, { castShadow: false });
      spireBase.position.set(tx, curY + 0.46, tz);
      roofGroup.add(spireBase);

      const spireNeedle = createInkCylinder(0.015, 0.045, 0.72, 6, '#e2e8ee', { castShadow: false });
      spireNeedle.position.set(tx, curY + 0.92, tz);
      roofGroup.add(spireNeedle);
    },
  },

  yongchun: {
    rightCenterpiece: true,
    decoratePlaza({ g, winMat, signMats, lanternMats }) {
      const ycGroup = new THREE.Group();
      ycGroup.position.set(3.55, 0.14, -1.62); // x ∈ [2.20, 4.90], z ∈ [-2.28, -0.82]

      const VERMILION = '#bf3d2e';
      const AMBER = '#e3a23c';

      // Lively 虎林街夜市 vermilion-and-amber night-market entrance archway
      for (const px of [-0.94, 0.94]) {
        const plinth = createInkBox(0.32, 0.34, 0.32, '#e2dacb', { castShadow: false });
        plinth.position.set(px, 0.17, 0.06);
        ycGroup.add(plinth);

        const col = createInkCylinder(0.095, 0.105, 1.9, 10, VERMILION);
        col.position.set(px, 1.28, 0.06);
        ycGroup.add(col);
      }

      const crossBeam = createInkBox(2.26, 0.22, 0.28, VERMILION);
      crossBeam.position.set(0, 2.16, 0.06);
      ycGroup.add(crossBeam);

      const lowerEave = createInkBox(2.52, 0.11, 0.58, '#363b42');
      lowerEave.position.set(0, 2.36, 0.06);
      ycGroup.add(lowerEave);

      const amberRidge = createInkBox(1.94, 0.12, 0.36, AMBER);
      amberRidge.position.set(0, 2.52, 0.06);
      ycGroup.add(amberRidge);

      const { mesh: sign, signMat } = createSignPlaque({
        width: 1.56,
        height: 0.46,
        depth: 0.09,
        frameColor: AMBER,
        emissiveColor: '#ffe8a8',
        emissiveIntensity: 0.12,
        gradientMap: winMat.gradientMap,
        edgeThreshold: 22,
        castShadow: false,
        textureOptions: {
          text: '虎林街夜市',
          subtext: 'HULIN NIGHT MARKET · BL19',
          badgeText: 'BL19',
          badgeBg: AMBER,
          badgeColor: '#26140d',
          bgColor: VERMILION,
          textColor: '#fff7e4',
          borderColor: AMBER,
          accentColor: AMBER,
          width: Math.round(144 * (1.56 / 0.46)),
          height: 144,
          align: 'left',
        },
      });
      signMats.push(signMat);
      sign.position.set(0, 2.14, 0.24);
      ycGroup.add(sign);

      // 4 glowing red-amber paper lanterns beneath the archway
      const lanternMat = createToonMaterial('#ee5634', {
        emissive: new THREE.Color('#ff7b38'),
        emissiveIntensity: 0.24,
      });
      lanternMats.push(lanternMat);
      for (const lx of [-0.66, -0.26, 0.26, 0.66]) {
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), lanternMat);
        orb.scale.set(0.86, 1.24, 0.86);
        orb.position.set(lx, 1.8, 0.12);
        orb.castShadow = false;
        addInkEdges(orb, 35, SOFT_INK_LINE_MAT);
        ycGroup.add(orb);
      }

      for (const [px, seed] of [[-0.94, 1], [0.94, 3]]) {
        createPlanterBox(ycGroup, {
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

      g.add(ycGroup);
    },
  },

  houshanpi: {
    rightCenterpiece: true,
    decoratePlaza({ g, winMat, signMats, lampMats }) {
      const hsGroup = new THREE.Group();
      hsGroup.position.set(3.55, 0.14, -1.62); // x ∈ [2.20, 4.90], z ∈ [-2.28, -0.82]

      // 五分埔商圈 colorful striped fashion-arcade awning pergola
      for (const px of [-0.98, 0.98]) {
        for (const pz of [-0.46, 0.34]) {
          const post = createInkBox(0.09, 1.92, 0.09, '#363940');
          post.position.set(px, 0.96, pz);
          hsGroup.add(post);
        }
      }

      const fashionStripes = ['#cf6452', '#f7f0e2', '#dfa644', '#f7f0e2', '#4a8b8c', '#f7f0e2'];
      const awningW = 2.34;
      const stripeW = awningW / fashionStripes.length;
      for (let i = 0; i < fashionStripes.length; i++) {
        const strip = createInkBox(stripeW, 0.09, 1.06, fashionStripes[i], {
          castShadow: false,
          threshold: 25,
        });
        strip.position.set(-awningW / 2 + stripeW / 2 + i * stripeW, 1.96, -0.06);
        strip.rotation.x = 0.14;
        hsGroup.add(strip);
      }

      // Warm boutique string bulbs suspended beneath front eave
      const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe6a3 });
      lampMats.push(bulbMat);
      for (let b = 0; b < 5; b++) {
        const bx = -0.84 + b * 0.42;
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), bulbMat);
        bulb.position.set(bx, 1.78, 0.4);
        bulb.castShadow = false;
        hsGroup.add(bulb);
      }

      const { mesh: sign, signMat } = createSignPlaque({
        width: 1.56,
        height: 0.44,
        depth: 0.08,
        frameColor: '#fbf8f0',
        emissiveColor: '#fff0c8',
        emissiveIntensity: 0.09,
        gradientMap: winMat.gradientMap,
        edgeThreshold: 22,
        castShadow: false,
        textureOptions: {
          text: '五分埔商圈',
          subtext: 'WUFENPU FASHION · BL20',
          badgeText: 'BL20',
          badgeBg: '#cf6452',
          badgeColor: '#ffffff',
          bgColor: '#fbf8f0',
          textColor: '#1a1a1a',
          borderColor: '#1a1a1a',
          accentColor: '#4a8b8c',
          width: Math.round(144 * (1.56 / 0.44)),
          height: 144,
          align: 'left',
        },
      });
      signMats.push(signMat);
      sign.position.set(0, 2.24, 0.4);
      hsGroup.add(sign);

      createPlanterBox(hsGroup, {
        x: 0,
        y: 0,
        z: 0.56,
        width: 1.86,
        height: 0.34,
        depth: 0.38,
        boxColor: '#ebe5d8',
        rimColor: '#4a8b8c',
        rimHeight: 0.06,
        rimOverhang: 0.05,
        puffCount: 4,
        foliageSeed: 2,
      });

      g.add(hsGroup);
    },
  },

  kunyang: {
    rightCenterpiece: true,
    decoratePlaza({ g, winMat, signMats, lanternMats }) {
      const kyGroup = new THREE.Group();
      kyGroup.position.set(3.55, 0.14, -1.62); // x ∈ [2.20, 4.90], z ∈ [-2.28, -0.82]

      const CEDAR = '#b57e46';

      // Cozy blue-trimmed local station timber neighborhood courtyard pergola
      for (const px of [-0.94, 0.94]) {
        for (const pz of [-0.46, 0.32]) {
          const post = createInkBox(0.09, 1.9, 0.09, '#6e4d32');
          post.position.set(px, 0.95, pz);
          kyGroup.add(post);
        }
      }
      const canopy = createInkBox(2.26, 0.11, 1.04, CEDAR);
      canopy.position.set(0, 1.94, -0.07);
      kyGroup.add(canopy);
      const blueTrim = createInkBox(2.3, 0.065, 1.08, MRT_BLUE, { edges: false });
      blueTrim.position.set(0, 1.86, -0.07);
      kyGroup.add(blueTrim);

      for (let i = -3; i <= 3; i++) {
        const slat = createInkBox(0.06, 0.05, 1.08, '#966538', { edges: false, castShadow: false });
        slat.position.set(i * 0.3, 2.02, -0.07);
        kyGroup.add(slat);
      }

      // Warm neighborhood lantern bollard on front-left corner
      const bollard = createInkBox(0.16, 1.12, 0.16, '#46413c', { castShadow: false });
      bollard.position.set(-1.12, 0.56, 0.44);
      kyGroup.add(bollard);
      const lanternMat = createToonMaterial('#f2b454', {
        emissive: new THREE.Color('#ffaa3d'),
        emissiveIntensity: 0.22,
      });
      lanternMats.push(lanternMat);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), lanternMat);
      lamp.position.set(-1.12, 1.24, 0.44);
      lamp.castShadow = false;
      addInkEdges(lamp, 35, SOFT_INK_LINE_MAT);
      kyGroup.add(lamp);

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
          text: '昆陽・在地生活',
          subtext: 'KUNYANG · BL21',
          badgeText: 'BL21',
          badgeBg: MRT_BLUE,
          badgeColor: '#ffffff',
          bgColor: '#fbf8f0',
          textColor: '#1a1a1a',
          borderColor: '#1a1a1a',
          accentColor: MRT_BLUE,
          width: Math.round(140 * (1.54 / 0.42)),
          height: 140,
          align: 'left',
        },
      });
      signMats.push(signMat);
      sign.position.set(0.08, 2.24, 0.36);
      kyGroup.add(sign);

      createPlanterBox(kyGroup, {
        x: 0.14,
        y: 0,
        z: 0.56,
        width: 1.72,
        height: 0.34,
        depth: 0.38,
        boxColor: '#e5ddd0',
        rimColor: MRT_BLUE,
        rimHeight: 0.06,
        rimOverhang: 0.05,
        puffCount: 4,
        foliageSeed: 0,
      });

      g.add(kyGroup);
    },
  },

  nangang: {
    rightCenterpiece: true,
    decoratePlaza({ g, winMat, signMats, lampMats }) {
      const ngGroup = new THREE.Group();
      ngGroup.position.set(3.55, 0.14, -1.62); // x ∈ [2.20, 4.90], z ∈ [-2.28, -0.82]

      // Modern 南港車站 CITYLINK sleek glass cube (left-center)
      const cubeX = -0.32;
      const cubeZ = -0.14;
      const frame = createInkBox(1.54, 2.08, 0.94, '#edf0f2');
      frame.position.set(cubeX, 1.04, cubeZ);
      ngGroup.add(frame);

      const glass = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.76, 0.98), winMat);
      glass.position.set(cubeX, 1.06, cubeZ);
      glass.castShadow = false;
      addInkEdges(glass, 24, SOFT_INK_LINE_MAT);
      ngGroup.add(glass);

      const blueCrown = createInkBox(1.62, 0.12, 1.02, MRT_BLUE);
      blueCrown.position.set(cubeX, 2.12, cubeZ);
      ngGroup.add(blueCrown);

      // Playful colorful geometric storybook mural panels on right (Jimmy Liao 南港車站 vibe!)
      const artWall = createInkBox(0.86, 1.92, 0.24, '#f5f0e4');
      artWall.position.set(0.92, 0.96, -0.06);
      ngGroup.add(artWall);

      const storyPanels = [
        [0.74, 1.48, 0.34, 0.42, '#d96b52'], // warm coral
        [1.1, 1.48, 0.3, 0.42, '#e6b342'],   // sunny ochre
        [0.74, 0.96, 0.34, 0.46, '#4d94a6'], // storybook teal
        [1.1, 0.96, 0.3, 0.46, '#6ca368'],   // meadow sage
        [0.92, 0.48, 0.66, 0.34, '#d98c4a'], // warm apricot
      ];
      for (const [px, py, pw, ph, col] of storyPanels) {
        const panel = createInkBox(pw, ph, 0.05, col, { castShadow: false, threshold: 25 });
        panel.position.set(px, py, 0.08);
        ngGroup.add(panel);
      }

      const soffitMat = new THREE.MeshBasicMaterial({ color: 0xf6f0dc });
      lampMats.push(soffitMat);
      const railLamp = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.045, 0.08), soffitMat);
      railLamp.position.set(cubeX, 1.98, cubeZ + 0.48);
      ngGroup.add(railLamp);

      const { mesh: sign, signMat } = createSignPlaque({
        width: 1.62,
        height: 0.44,
        depth: 0.08,
        frameColor: '#fbf8f0',
        emissiveColor: '#eef5ff',
        emissiveIntensity: 0.09,
        gradientMap: winMat.gradientMap,
        edgeThreshold: 22,
        castShadow: false,
        textureOptions: {
          text: '南港車站・CITYLINK',
          subtext: 'NANGANG STATION · BL22',
          badgeText: 'BL22',
          badgeBg: MRT_BLUE,
          badgeColor: '#ffffff',
          bgColor: '#fbf8f0',
          textColor: '#1a1a1a',
          borderColor: '#1a1a1a',
          accentColor: '#d96b52',
          width: Math.round(144 * (1.62 / 0.44)),
          height: 144,
          align: 'left',
        },
      });
      signMats.push(signMat);
      sign.position.set(0.08, 2.4, 0.34);
      ngGroup.add(sign);

      createPlanterBox(ngGroup, {
        x: 0.08,
        y: 0,
        z: 0.56,
        width: 1.88,
        height: 0.34,
        depth: 0.38,
        boxColor: '#e6e2da',
        rimColor: MRT_BLUE,
        rimHeight: 0.06,
        rimOverhang: 0.05,
        puffCount: 4,
        foliageSeed: 1,
      });

      g.add(ngGroup);
    },
    decorateRoof({ roofGroup, roofW }) {
      const hubMonitor = createInkBox(roofW * 0.52, 0.24, 1.0, '#dce3ea', { castShadow: false });
      hubMonitor.position.set(0, 0.24, -0.14);
      roofGroup.add(hubMonitor);
      const blueCap = createInkBox(roofW * 0.53, 0.07, 1.04, MRT_BLUE, {
        edges: false,
        castShadow: false,
      });
      blueCap.position.set(0, 0.37, -0.14);
      roofGroup.add(blueCap);
    },
  },
};
