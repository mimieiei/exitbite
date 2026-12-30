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
import { MRT_RED, MRT_BLUE, MRT_ORANGE, createSignPlaque, createPlanterBox } from './shared.js?v=2026.12.30-1';

const MRT_BROWN = '#c48c31';
const MRT_ORANGE_LINE = '#f8b61c';

/**
 * Green Line North/East MRT station architectural variants (G19 松山 — G11 小南門).
 */
export const NORTH_MRT_VARIANTS = {
  songshan: {
    rightCenterpiece: true,
    decoratePlaza({ g, winMat, signMats, lanternMats }) {
      // Iconic miniature 饒河街觀光夜市 red-gold double-tier archway on right-front plaza (z ∈ [-1.66, -0.96])
      const archGroup = new THREE.Group();
      archGroup.position.set(3.55, 0.14, -1.32);

      const ARCH_RED = '#c2362a';
      const ARCH_DARK_RED = '#9e261d';
      const ARCH_GOLD = '#eab949';
      const ARCH_STONE = '#e8dfd0';

      for (const side of [-1, 1]) {
        const colX = side * 1.02;
        const plinth = createInkBox(0.36, 0.28, 0.36, ARCH_STONE);
        plinth.position.set(colX, 0.14, 0);
        archGroup.add(plinth);
        const col = createInkCylinder(0.105, 0.12, 2.18, 10, ARCH_RED);
        col.position.set(colX, 1.36, 0);
        archGroup.add(col);
        const collar = createInkCylinder(0.14, 0.14, 0.11, 10, ARCH_GOLD);
        collar.position.set(colX, 2.34, 0);
        archGroup.add(collar);
      }

      const lowerBeam = createInkBox(2.4, 0.2, 0.32, ARCH_RED);
      lowerBeam.position.set(0, 2.44, 0);
      archGroup.add(lowerBeam);
      const goldTrim = createInkBox(2.54, 0.08, 0.38, ARCH_GOLD);
      goldTrim.position.set(0, 2.58, 0);
      archGroup.add(goldTrim);

      // Double-tier ornate red-gold upturned eave roof
      const midRoof = createInkBox(2.74, 0.14, 0.54, ARCH_DARK_RED);
      midRoof.position.set(0, 3.16, 0);
      archGroup.add(midRoof);
      const topRoof = createInkBox(2.14, 0.14, 0.42, ARCH_RED);
      topRoof.position.set(0, 3.4, 0);
      archGroup.add(topRoof);
      const ridge = createInkBox(2.26, 0.09, 0.16, ARCH_GOLD);
      ridge.position.set(0, 3.51, 0);
      archGroup.add(ridge);
      for (const side of [-1, 1]) {
        const eaveTip = createInkBox(0.34, 0.09, 0.5, ARCH_GOLD);
        eaveTip.position.set(side * 1.46, 3.22, 0);
        eaveTip.rotation.z = side * 0.28;
        archGroup.add(eaveTip);
      }

      const { mesh: rhSign, signMat: rhSignMat } = createSignPlaque({
        width: 2.02,
        height: 0.52,
        depth: 0.14,
        frameColor: ARCH_DARK_RED,
        emissiveColor: '#ffcf75',
        emissiveIntensity: 0.12,
        gradientMap: winMat.gradientMap,
        edgeThreshold: 20,
        textureOptions: {
          text: '饒河夜市',
          subtext: 'RAOHE NIGHT MARKET',
          badgeText: '夜市',
          badgeBg: ARCH_GOLD,
          badgeColor: '#5c1510',
          bgColor: '#b52a20',
          textColor: '#fff6dc',
          borderColor: ARCH_GOLD,
          accentColor: ARCH_GOLD,
          width: Math.round(160 * (2.02 / 0.52)),
          height: 160,
          align: 'left',
        },
      });
      signMats.push(rhSignMat);
      rhSign.position.set(0, 2.84, 0.04);
      archGroup.add(rhSign);

      const lanternMat = createToonMaterial('#e64532', {
        emissive: new THREE.Color('#ff9d3b'),
        emissiveIntensity: 0.16,
      });
      lanternMats.push(lanternMat);
      for (const lx of [-0.72, -0.24, 0.24, 0.72]) {
        const cord = createInkBox(0.025, 0.18, 0.025, '#2b2420', { edges: false, castShadow: false });
        cord.position.set(lx, 2.26, 0.06);
        archGroup.add(cord);
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.135, 10, 8), lanternMat);
        orb.scale.set(0.95, 1.2, 0.95);
        orb.position.set(lx, 2.06, 0.06);
        orb.castShadow = false;
        addInkEdges(orb, 35, SOFT_INK_LINE_MAT);
        archGroup.add(orb);
        const capTop = createInkCylinder(0.055, 0.07, 0.04, 8, ARCH_GOLD, { castShadow: false });
        capTop.position.set(lx, 2.2, 0.06);
        archGroup.add(capTop);
      }
      g.add(archGroup);

      // Subtle 松山慈祐宮 warm temple lantern accents under concourse front soffit
      const cyRail = createInkBox(1.8, 0.045, 0.045, '#3b332d', { edges: false, castShadow: false });
      cyRail.position.set(0.35, 2.46, -2.56);
      g.add(cyRail);
      for (const lx of [-0.25, 0.35, 0.95]) {
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), lanternMat);
        orb.scale.set(0.95, 1.18, 0.95);
        orb.position.set(lx, 2.22, -2.56);
        orb.castShadow = false;
        addInkEdges(orb, 35, SOFT_INK_LINE_MAT);
        g.add(orb);
      }
    },
    decorateRoof({ roofGroup, roofW, lineColor }) {
      const termCrest = createInkBox(roofW * 0.44, 0.26, 0.84, lineColor);
      termCrest.position.set(0, 0.24, -0.1);
      roofGroup.add(termCrest);
      const termCap = createInkBox(roofW * 0.48, 0.09, 0.94, '#f4efe3');
      termCap.position.set(0, 0.4, -0.1);
      roofGroup.add(termCap);
    },
  },

  'nanjing-sanmin': {
    rightCenterpiece: true,
    decoratePlaza({ g }) {
      // 民生社區綠蔭林蔭: warm cedar shade pergola + layered greenery planters + classic Taipei retro green postbox!
      const msGroup = new THREE.Group();
      msGroup.position.set(3.55, 0.14, -1.62); // x ∈ [2.25, 4.85], z ∈ [-2.30, -0.82]

      for (const rx of [-1.05, 0, 1.05]) {
        for (const rz of [-0.5, 0.44]) {
          const post = createInkBox(0.085, 1.98, 0.085, '#3d3935');
          post.position.set(rx, 0.99, rz);
          msGroup.add(post);
        }
        const beam = createInkBox(0.11, 0.13, 1.16, '#b88450');
        beam.position.set(rx, 2.02, -0.03);
        msGroup.add(beam);
      }
      for (const lz of [-0.4, -0.14, 0.12, 0.38]) {
        const slat = createInkBox(2.44, 0.06, 0.08, '#c99863', { castShadow: false });
        slat.position.set(0, 2.11, lz);
        msGroup.add(slat);
      }

      // Lush layered Minsheng Community foliage planter box
      createPlanterBox(msGroup, {
        x: 0.15,
        y: 0,
        z: -0.34,
        width: 2.08,
        height: 0.4,
        depth: 0.5,
        boxColor: '#dfd6c5',
        rimColor: '#b88450',
        rimHeight: 0.07,
        greens: ['#4a7a3b', '#5d9448', '#76ab5c'],
        puffCount: 5,
        foliageSeed: 2,
      });

      const shadeTree = createStreetTree(2);
      shadeTree.scale.setScalar(0.76);
      shadeTree.position.set(1.18, 0, 0.24);
      msGroup.add(shadeTree);

      // Classic Taipei retro green (+ red express) postbox accent (z = +0.56 -> world -1.06)
      for (const [bx, col, dark] of [[-0.98, '#2a7a4b', '#1e5c38'], [-0.62, '#b83b2e', '#8c2a20']]) {
        const ped = createInkBox(0.18, 0.28, 0.18, dark, { castShadow: false });
        ped.position.set(bx, 0.14, 0.56);
        msGroup.add(ped);
        const body = createInkBox(0.26, 0.68, 0.22, col, { castShadow: false });
        body.position.set(bx, 0.62, 0.56);
        msGroup.add(body);
        const cap = createInkBox(0.3, 0.08, 0.26, dark, { castShadow: false });
        cap.position.set(bx, 0.98, 0.56);
        msGroup.add(cap);
        const slot = createInkBox(0.16, 0.04, 0.04, '#1d1b18', { edges: false, castShadow: false });
        slot.position.set(bx, 0.8, 0.67);
        msGroup.add(slot);
      }

      g.add(msGroup);
    },
  },

  'taipei-arena': {
    rightCenterpiece: true,
    decoratePlaza({ g, winMat, signMats }) {
      // Iconic miniature 台北小巨蛋 (Taipei Arena) silver-white elliptical dome + glowing cyan LED media ribbon!
      const arenaGroup = new THREE.Group();
      arenaGroup.position.set(3.55, 0.14, -1.66); // maxZ = -1.66 + 0.94 = -0.72 <= -0.66

      const plinth = createInkCylinder(1.2, 1.28, 0.22, 18, '#d4d8dc', { castShadow: false });
      plinth.scale.set(1.12, 1, 0.72);
      plinth.position.set(0, 0.11, 0);
      arenaGroup.add(plinth);

      // Sculpted silver-white elliptical dome pavilion
      const domeGeo = new THREE.SphereGeometry(1.14, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.54);
      const domeMat = createToonMaterial('#e8ecf0');
      const dome = new THREE.Mesh(domeGeo, domeMat);
      dome.scale.set(1.12, 0.96, 0.72);
      dome.position.set(0, 0.2, 0);
      dome.castShadow = true;
      addInkEdges(dome, 26, SOFT_INK_LINE_MAT);
      arenaGroup.add(dome);

      // Subtle architectural roof rib rings
      for (const [ry, rr] of [[0.72, 1.06], [1.06, 0.76]]) {
        const ring = createInkCylinder(rr, rr + 0.04, 0.05, 18, '#cfd6de', { edges: false, castShadow: false });
        ring.scale.set(1.12, 1, 0.72);
        ring.position.set(0, ry, 0);
        arenaGroup.add(ring);
      }

      // Glowing subtle cyan-teal LED media-ribbon band along front facade (wired to signMats for bright night glow!)
      const ledMat = createToonMaterial('#56d4e0', {
        emissive: new THREE.Color('#38c7db'),
        emissiveIntensity: 0.28,
        side: THREE.DoubleSide,
      });
      signMats.push(ledMat);
      const ledGeo = new THREE.CylinderGeometry(1.15, 1.18, 0.24, 18, 1, true, -Math.PI * 0.42, Math.PI * 0.84);
      const ledRibbon = new THREE.Mesh(ledGeo, ledMat);
      ledRibbon.scale.set(1.12, 1, 0.72);
      ledRibbon.position.set(0, 0.44, 0);
      ledRibbon.castShadow = false;
      arenaGroup.add(ledRibbon);

      // Compact "小巨蛋" waterfront/plaque sign on front rim (z = +0.78 -> world -0.88)
      const { mesh: arPlaque, signMat: arSignMat } = createSignPlaque({
        width: 1.04,
        height: 0.34,
        depth: 0.07,
        frameColor: '#2d353e',
        emissiveColor: '#c9f2f7',
        emissiveIntensity: 0.1,
        gradientMap: winMat.gradientMap,
        edgeThreshold: 22,
        castShadow: false,
        textureOptions: {
          text: '台北小巨蛋',
          subtext: 'TAIPEI ARENA',
          badgeText: 'G17',
          badgeBg: '#2e8f9e',
          badgeColor: '#ffffff',
          bgColor: '#262d35',
          textColor: '#f5f8fa',
          borderColor: '#56d4e0',
          accentColor: '#56d4e0',
          width: Math.round(128 * (1.04 / 0.34)),
          height: 128,
          align: 'left',
        },
      });
      signMats.push(arSignMat);
      arPlaque.position.set(0, 0.26, 0.78);
      arenaGroup.add(arPlaque);

      g.add(arenaGroup);
    },
  },

  'nanjing-fuxing': {
    rightCenterpiece: true,
    decoratePlaza({ g, W, hallH, hallD, hallZ, winMat, signMats, lampMats }) {
      // 文湖線轉乘 (BR11 × G16): Wenhu Brown fascia stripe + glass-and-steel transfer pavilion + twin transfer totem!
      const brownBand = createInkBox(W - 0.8, 0.12, hallD + 0.13, MRT_BROWN, { edges: false });
      brownBand.position.set(0, 2.93 + hallH - 0.45, hallZ);
      g.add(brownBand);

      const nfGroup = new THREE.Group();
      nfGroup.position.set(3.55, 0.14, -1.64); // x ∈ [2.15, 4.95], z ∈ [-2.34, -0.82]

      // Sleek glass-and-steel metro transfer pavilion
      for (const px of [-0.92, 0.92]) {
        for (const pz of [-0.52, 0.28]) {
          const col = createInkBox(0.09, 1.76, 0.09, '#32383e');
          col.position.set(px, 0.88, pz);
          nfGroup.add(col);
        }
      }
      const pavRoof = createInkBox(2.26, 0.14, 1.12, '#32383e');
      pavRoof.position.set(0, 1.82, -0.12);
      nfGroup.add(pavRoof);
      const brownTrim = createInkBox(2.22, 0.07, 1.08, MRT_BROWN, { edges: false });
      brownTrim.position.set(0, 1.72, -0.12);
      nfGroup.add(brownTrim);
      const backGlass = createInkBox(1.76, 1.56, 0.07, '#cde0e6', {
        edges: false,
        castShadow: false,
        matOpts: { transparent: true, opacity: 0.48 },
      });
      backGlass.position.set(0, 0.86, -0.52);
      nfGroup.add(backGlass);
      const stripMat = new THREE.MeshBasicMaterial({ color: 0xf7eed6 });
      lampMats.push(stripMat);
      const ceilingStrip = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.05, 0.12), stripMat);
      ceilingStrip.position.set(0, 1.66, -0.12);
      nfGroup.add(ceilingStrip);

      // Twin Wenhu Brown (#c48c31) + Green (#008659) transfer totem pylon
      const tx = -1.24;
      const tz = 0.42;
      const totemBody = createInkBox(0.4, 1.66, 0.14, '#2b3036');
      totemBody.position.set(tx, 0.83, tz);
      nfGroup.add(totemBody);
      const brBar = createInkBox(0.14, 1.24, 0.16, MRT_BROWN, { edges: false, castShadow: false });
      brBar.position.set(tx - 0.09, 0.72, tz);
      nfGroup.add(brBar);
      const gBar = createInkBox(0.14, 1.24, 0.16, '#008659', { edges: false, castShadow: false });
      gBar.position.set(tx + 0.09, 0.72, tz);
      nfGroup.add(gBar);

      const { mesh: nfSign, signMat: nfSignMat } = createSignPlaque({
        width: 1.52,
        height: 0.44,
        depth: 0.08,
        frameColor: '#fbf8f0',
        emissiveColor: '#fff0c8',
        emissiveIntensity: 0.08,
        gradientMap: winMat.gradientMap,
        edgeThreshold: 22,
        castShadow: false,
        textureOptions: {
          text: '文湖線轉乘',
          subtext: 'BR11 × G16',
          badgeText: 'BR',
          badgeBg: MRT_BROWN,
          badgeColor: '#ffffff',
          bgColor: '#fbf8f0',
          textColor: '#1a1a1a',
          borderColor: '#1a1a1a',
          accentColor: MRT_BROWN,
          width: Math.round(144 * (1.52 / 0.44)),
          height: 144,
          align: 'left',
        },
      });
      signMats.push(nfSignMat);
      nfSign.position.set(0.12, 1.98, 0.42);
      nfGroup.add(nfSign);

      // Qingcheng St café terrace planter
      createPlanterBox(nfGroup, {
        x: 0.24,
        y: 0,
        z: 0.58,
        width: 1.66,
        height: 0.34,
        depth: 0.38,
        boxColor: '#e6dfd2',
        rimColor: MRT_BROWN,
        rimHeight: 0.06,
        rimOverhang: 0.06,
        puffCount: 4,
        foliageSeed: 1,
      });

      g.add(nfGroup);
    },
  },

  'songjiang-nanjing': {
    rightCenterpiece: true,
    decoratePlaza({ g, W, hallH, hallD, hallZ, winMat, signMats }) {
      // 四平陽光商圈 + 中和新蘆線 (O08 × G15): Orange transfer stripe + sunny terracotta/cream striped arcade awning!
      const orangeBand = createInkBox(W - 0.8, 0.12, hallD + 0.13, MRT_ORANGE_LINE, { edges: false });
      orangeBand.position.set(0, 2.93 + hallH - 0.45, hallZ);
      g.add(orangeBand);

      const sjGroup = new THREE.Group();
      sjGroup.position.set(3.55, 0.14, -1.6); // x ∈ [2.25, 4.85], z ∈ [-2.28, -0.82]

      // Bronze-iron arcade posts
      for (const px of [-1.1, 1.1]) {
        for (const pz of [-0.44, 0.44]) {
          const post = createInkBox(0.085, 1.94, 0.085, '#423a34');
          post.position.set(px, 0.97, pz);
          sjGroup.add(post);
        }
      }

      // Sunny terracotta/cream striped arcade awning canopy
      const stripeCount = 7;
      const totalW = 2.46;
      const segW = totalW / stripeCount;
      for (let s = 0; s < stripeCount; s++) {
        const sx = -totalW / 2 + (s + 0.5) * segW;
        const col = s % 2 === 0 ? '#cc6443' : '#faf4e4';
        const seg = createInkBox(segW * 0.98, 0.1, 1.14, col, { castShadow: false });
        seg.position.set(sx, 2.02, 0);
        seg.rotation.x = 0.14;
        sjGroup.add(seg);
        const val = createInkBox(segW * 0.98, 0.16, 0.05, col, { edges: false, castShadow: false });
        val.position.set(sx, 1.88, 0.56);
        sjGroup.add(val);
      }

      // Backlit "四平陽光商圈" signboard perched on arcade header
      const { mesh: sjSign, signMat: sjSignMat } = createSignPlaque({
        width: 1.82,
        height: 0.46,
        depth: 0.08,
        frameColor: '#cc6443',
        emissiveColor: '#ffe8b8',
        emissiveIntensity: 0.1,
        gradientMap: winMat.gradientMap,
        edgeThreshold: 22,
        castShadow: false,
        textureOptions: {
          text: '四平陽光商圈',
          subtext: 'O08 × G15 · SIPING ARCADE',
          badgeText: 'O08',
          badgeBg: MRT_ORANGE_LINE,
          badgeColor: '#1a1a1a',
          bgColor: '#fbf7ee',
          textColor: '#2a221c',
          borderColor: '#cc6443',
          accentColor: MRT_ORANGE_LINE,
          width: Math.round(144 * (1.82 / 0.46)),
          height: 144,
          align: 'left',
        },
      });
      signMats.push(sjSignMat);
      sjSign.position.set(0, 2.34, 0.36);
      sjGroup.add(sjSign);

      // Crisp architectural granite-and-orange planters flanking the arcade front (z = +0.54 -> world -1.06)
      for (const [px, seed] of [[-0.68, 0], [0.68, 2]]) {
        createPlanterBox(sjGroup, {
          x: px,
          y: 0,
          z: 0.54,
          width: 0.96,
          height: 0.36,
          depth: 0.4,
          boxColor: '#dad4c8',
          rimColor: MRT_ORANGE_LINE,
          rimHeight: 0.06,
          rimOverhang: 0.06,
          puffCount: 3,
          foliageSeed: seed,
        });
      }

      g.add(sjGroup);
    },
  },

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
