import * as THREE from 'three';

export const INK_COLOR = 0x1a1a1a;
export const SOFT_INK_COLOR = 0x4b443b;

let cachedToonGradient = null;

/**
 * 3-step nearest-filter DataTexture for crisp Japanese editorial cel shading.
 */
export function getToonGradient() {
  if (cachedToonGradient) return cachedToonGradient;
  const steps = new Uint8Array([132, 204, 255]);
  const tex = new THREE.DataTexture(steps, 3, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.unpackAlignment = 1;
  tex.needsUpdate = true;
  cachedToonGradient = tex;
  return tex;
}

export const INK_LINE_MAT = new THREE.LineBasicMaterial({
  color: INK_COLOR,
  transparent: false,
});

export const SOFT_INK_LINE_MAT = new THREE.LineBasicMaterial({
  color: SOFT_INK_COLOR,
  transparent: true,
  opacity: 0.55,
});

export const SILHOUETTE_HULL_MAT = new THREE.MeshBasicMaterial({
  color: INK_COLOR,
  side: THREE.BackSide,
});

/**
 * Safe color parser preventing NaN or invalid hex crashes.
 */
export function safeColor(hex, fallback = '#e8dfd0') {
  try {
    if (typeof hex === 'number' && Number.isFinite(hex)) {
      return new THREE.Color(hex);
    }
    if (typeof hex === 'string' && hex.trim().length > 0) {
      return new THREE.Color(hex.trim());
    }
  } catch {
    // fall through
  }
  return new THREE.Color(fallback);
}

/**
 * Create a cel-shaded MeshToonMaterial with polygonOffset so ink edges never z-fight.
 */
export function createToonMaterial(color, opts = {}) {
  const mat = new THREE.MeshToonMaterial({
    color: safeColor(color),
    gradientMap: getToonGradient(),
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
    ...opts,
  });
  return mat;
}

/**
 * Attach crisp ink EdgesGeometry outline to any mesh without intercepting raycasts.
 */
export function addInkEdges(mesh, thresholdAngle = 22, lineMaterial = INK_LINE_MAT) {
  if (!mesh || !mesh.geometry) return null;
  const edges = new THREE.EdgesGeometry(mesh.geometry, thresholdAngle);
  const lines = new THREE.LineSegments(edges, lineMaterial);
  lines.raycast = () => {};
  lines.userData._isInkEdge = true;
  mesh.add(lines);
  return lines;
}

/**
 * Attach an inverted-hull black silhouette outline (ideal for spheres, trees, pedestrians).
 */
export function addSilhouetteHull(mesh, scale = 1.075) {
  if (!mesh || !mesh.geometry) return null;
  const hull = new THREE.Mesh(mesh.geometry, SILHOUETTE_HULL_MAT);
  hull.scale.setScalar(scale);
  hull.raycast = () => {};
  hull.userData._isInkEdge = true;
  mesh.add(hull);
  return hull;
}

/**
 * Create a toon-shaded box with crisp black ink outlines.
 */
export function createInkBox(w, h, d, color, opts = {}) {
  const {
    edges = true,
    threshold = 20,
    lineMat = INK_LINE_MAT,
    castShadow = true,
    receiveShadow = true,
    matOpts = {},
  } = opts;
  const geo = new THREE.BoxGeometry(w, h, d);
  const mat = createToonMaterial(color, matOpts);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  if (edges) addInkEdges(mesh, threshold, lineMat);
  return mesh;
}

/**
 * Create a toon-shaded cylinder with ink edges or silhouette hull.
 */
export function createInkCylinder(rt, rb, h, radialSegments, color, opts = {}) {
  const {
    edges = true,
    silhouette = false,
    silhouetteScale = 1.08,
    threshold = 28,
    lineMat = INK_LINE_MAT,
    castShadow = true,
    receiveShadow = true,
    matOpts = {},
  } = opts;
  const geo = new THREE.CylinderGeometry(rt, rb, h, radialSegments);
  const mat = createToonMaterial(color, matOpts);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  if (silhouette) {
    addSilhouetteHull(mesh, silhouetteScale);
  } else if (edges) {
    addInkEdges(mesh, threshold, lineMat);
  }
  return mesh;
}

/**
 * Create a toon-shaded sphere with an editorial inverted-hull black silhouette outline.
 */
export function createInkSphere(radius, widthSegs, heightSegs, color, opts = {}) {
  const {
    silhouette = true,
    silhouetteScale = 1.075,
    castShadow = true,
    receiveShadow = true,
    matOpts = {},
  } = opts;
  const geo = new THREE.SphereGeometry(radius, widthSegs, heightSegs);
  const mat = createToonMaterial(color, matOpts);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  if (silhouette) addSilhouetteHull(mesh, silhouetteScale);
  return mesh;
}

/**
 * Create a crisp high-DPI Traditional Chinese signboard CanvasTexture.
 * Safely returns null in headless Node environments lacking `document`.
 */
export function createSignTexture({
  text = '',
  subtext = '',
  bgColor = '#faf6ec',
  textColor = '#1a1a1a',
  borderColor = '#1a1a1a',
  accentColor = '',
  badgeText = '',
  badgeBg = '#008659',
  badgeColor = '#ffffff',
  width = 512,
  height = 144,
  align = 'center',
} = {}) {
  if (typeof document === 'undefined') return null;

  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
  if (isMobile) {
    const scale = Math.min(0.75, 112 / Math.max(1, height));
    width = Math.max(128, Math.round(width * scale));
    height = Math.max(48, Math.round(height * scale));
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Background fill
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, width, height);

  // Optional top accent bar
  if (accentColor) {
    ctx.fillStyle = accentColor;
    ctx.fillRect(0, 0, width, Math.round(height * 0.14));
  }

  // Crisp inner ink border
  if (borderColor) {
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = Math.max(4, Math.round(height * 0.045));
    ctx.strokeRect(
      ctx.lineWidth / 2,
      ctx.lineWidth / 2,
      width - ctx.lineWidth,
      height - ctx.lineWidth
    );
  }

  const fontStack = '"Noto Sans TC", "PingFang TC", "Hiragino Sans CNS", "Microsoft JhengHei", sans-serif';
  const monoStack = '"DM Mono", ui-monospace, monospace';

  let textStartX = width / 2;
  let availWidth = width - 36;

  // Optional left station/campus badge (like MRT [捷運] badge on reference screenshot!)
  if (badgeText) {
    const padX = 22;
    const badgeH = Math.round(height * 0.56);
    const badgeW = Math.max(badgeH * 1.15, badgeText.length * Math.round(height * 0.25) + 28);
    const bx = padX;
    const by = Math.round((height - badgeH) / 2 + (accentColor ? height * 0.05 : 0));

    ctx.fillStyle = badgeBg;
    ctx.beginPath();
    const r = 10;
    ctx.roundRect ? ctx.roundRect(bx, by, badgeW, badgeH, r) : ctx.rect(bx, by, badgeW, badgeH);
    ctx.fill();

    ctx.fillStyle = badgeColor;
    ctx.font = `700 ${Math.round(badgeH * 0.5)}px ${fontStack}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText, bx + badgeW / 2, by + badgeH / 2 + 2);

    const rightAreaStart = bx + badgeW + 20;
    availWidth = width - rightAreaStart - 22;
    textStartX = align === 'left' ? rightAreaStart : rightAreaStart + availWidth / 2;
  } else if (align === 'left') {
    textStartX = 28;
    availWidth = width - 56;
  }

  // Main title text (auto-fit font size)
  const mainText = String(text || '').trim();
  const hasSub = Boolean(subtext && String(subtext).trim());
  const sideMargin = Math.round(height * 0.32);
  if (!badgeText && align !== 'left') {
    availWidth = Math.max(40, width - sideMargin * 2);
  }
  let fontSize = Math.round(height * (hasSub ? 0.38 : 0.56));
  ctx.font = `700 ${fontSize}px ${fontStack}`;
  while (ctx.measureText(mainText).width > availWidth && fontSize > 18) {
    fontSize -= 3;
    ctx.font = `700 ${fontSize}px ${fontStack}`;
  }

  ctx.fillStyle = textColor;
  ctx.textAlign = align === 'left' ? 'left' : 'center';
  ctx.textBaseline = 'middle';
  const mainY = hasSub ? height * 0.44 : height * 0.54;
  ctx.fillText(mainText, textStartX, mainY);

  if (hasSub) {
    const subSize = Math.round(height * 0.17);
    ctx.font = `500 ${subSize}px ${monoStack}`;
    ctx.fillStyle = textColor;
    ctx.globalAlpha = 0.72;
    ctx.fillText(String(subtext).trim(), textStartX, height * 0.76);
    ctx.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = isMobile ? 1 : 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Create a radial glowing light-pool texture for nighttime streetlamps on the road/sidewalk.
 */
export function createGlowPoolTexture(innerColor = 'rgba(255, 224, 150, 0.85)', midColor = 'rgba(255, 198, 105, 0.32)') {
  if (typeof document === 'undefined') return null;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.45, midColor);
  grad.addColorStop(1, 'rgba(255, 190, 90, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Approved muted Japanese-editorial chain brand storefront emblem definitions.
 */
export const BRAND_CONFIGS = {
  mcdonalds: { shape: 'square', totem: true, bg: '#9e2420', fg: '#f5c43d', accent: '#2b2e33' },
  sukiya: { shape: 'square', totem: true, bg: '#f5e27a', fg: '#b8322a', accent: '#2b2926' },
  yoshinoya: { shape: 'circle', totem: true, bg: '#d97228', fg: '#24211e', accent: '#faf4e6' },
  chientu: { shape: 'circle', totem: false, bg: '#9c2d24', fg: '#f7e8c6', accent: '#d99b38' },
  rododo: { shape: 'square', totem: false, bg: '#bd3c34', fg: '#faf2e1', accent: '#f2c249' },
  wagyushabu: { shape: 'circle', totem: false, bg: '#22262e', fg: '#e8c474', accent: '#9e302b' },
  secondfloor: { shape: 'circle', totem: false, bg: '#2c3d34', fg: '#f5efe0', accent: '#c9a86a' },
  mala: { shape: 'circle', totem: false, bg: '#8f2420', fg: '#f5d79c', accent: '#24262b' },
  wuhuama: { shape: 'circle', totem: false, bg: '#2e4a62', fg: '#faf4e6', accent: '#c99846' },
  longxianju: { shape: 'circle', totem: false, bg: '#2c382f', fg: '#e8cb88', accent: '#8f382e' },
  caramelmaple: { shape: 'circle', totem: false, bg: '#9e442c', fg: '#f7e8c8', accent: '#d98a36' },
  jilaoban: { shape: 'circle', totem: false, bg: '#b83f2e', fg: '#f5d26b', accent: '#2b2420' },
  miankuang: { shape: 'square', totem: false, bg: '#2b313a', fg: '#f5eee0', accent: '#d47835' },
  kouxuanpin: { shape: 'square', totem: false, bg: '#a33326', fg: '#f5e29e', accent: '#2b2420' },
  xindian: { shape: 'square', totem: false, bg: '#2d2b28', fg: '#e6d8be', accent: '#9e3a32' },
  starbucks: { shape: 'circle', totem: true, bg: '#00704a', fg: '#f7f3e8', accent: '#1e3932' },
  mos: { shape: 'square', totem: true, bg: '#c8102e', fg: '#faf6ec', accent: '#2b2926' },
  bafang: { shape: 'square', totem: false, bg: '#d49a2a', fg: '#1d1b18', accent: '#faf4e4' },
  louisa: { shape: 'circle', totem: true, bg: '#d96b27', fg: '#faf4e6', accent: '#2b2520' },
  formosa: { shape: 'circle', totem: false, bg: '#b83227', fg: '#f7d86a', accent: '#24201d' },
  sushiexpress: { shape: 'circle', totem: false, bg: '#e05a2b', fg: '#faf6ec', accent: '#233240' },
  liangshehan: { shape: 'square', totem: false, bg: '#9b2226', fg: '#f2c96b', accent: '#2b231e' },
  kfc: { shape: 'square', totem: true, bg: '#b81d24', fg: '#faf6ec', accent: '#1d1b18' },
  subway: { shape: 'square', totem: true, bg: '#006837', fg: '#f5c43d', accent: '#faf6ec' },
  sanshang: { shape: 'circle', totem: false, bg: '#c0392b', fg: '#faf3e0', accent: '#e8b948' },
};

const cachedBrandEmblemTextures = new Map();

/**
 * Create (or reuse cached shared) 160x160 procedural CanvasTexture brand emblem for a curated chain store.
 * Marked `userData = { shared: true }` so disposeObject3D never disposes shared textures.
 */
export function createBrandEmblemTexture(brandKey) {
  const cfg = BRAND_CONFIGS[brandKey];
  if (!cfg || typeof document === 'undefined') return null;
  if (cachedBrandEmblemTextures.has(brandKey)) {
    return cachedBrandEmblemTextures.get(brandKey);
  }

  const S = 160;
  const cx = S / 2;
  const cy = S / 2;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const tcFont = '"Noto Sans TC", "PingFang TC", "Hiragino Sans CNS", "Microsoft JhengHei", sans-serif';
  const serifFont = 'Georgia, "Noto Serif TC", "Times New Roman", serif';
  const ink = '#1d1b18';

  // Background fill & editorial ink border
  ctx.fillStyle = cfg.bg;
  ctx.fillRect(0, 0, S, S);
  if (cfg.shape === 'circle') {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, 73, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, S - 10, S - 10);
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  switch (brandKey) {
    case 'mcdonalds': {
      // Twin golden parabolic arches 'M'
      ctx.strokeStyle = cfg.fg;
      ctx.lineWidth = 16;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(30, 124);
      ctx.quadraticCurveTo(46, 20, 80, 96);
      ctx.quadraticCurveTo(114, 20, 130, 124);
      ctx.stroke();
      break;
    }
    case 'sukiya': {
      // Red rising-sun bowl arc + bold すき家
      ctx.fillStyle = cfg.fg;
      ctx.beginPath();
      ctx.arc(cx, 74, 46, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = cfg.bg;
      ctx.beginPath();
      ctx.arc(cx, 74, 24, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = cfg.fg;
      ctx.fillRect(26, 72, 108, 7);
      ctx.fillStyle = cfg.fg;
      ctx.font = `900 34px ${tcFont}`;
      ctx.fillText('すき家', cx, 108);
      break;
    }
    case 'yoshinoya': {
      // Circular bull-horn ring framing bold 吉
      ctx.strokeStyle = cfg.accent;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx, cy, 56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = cfg.fg;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(cx, cy + 4, 44, Math.PI * 1.18, Math.PI * 1.82, true);
      ctx.stroke();
      // Horns
      ctx.beginPath();
      ctx.moveTo(43, 62);
      ctx.quadraticCurveTo(30, 38, 52, 34);
      ctx.moveTo(117, 62);
      ctx.quadraticCurveTo(130, 38, 108, 34);
      ctx.stroke();
      ctx.fillStyle = cfg.fg;
      ctx.font = `900 62px ${tcFont}`;
      ctx.fillText('吉', cx, cy + 8);
      break;
    }
    case 'chientu': {
      // Coin-ring frame (古錢紋) with bold 錢
      ctx.strokeStyle = cfg.accent;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(cx, cy, 56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.strokeRect(42, 42, 76, 76);
      ctx.fillStyle = cfg.fg;
      ctx.font = `900 62px ${tcFont}`;
      ctx.fillText('錢', cx, cy + 3);
      break;
    }
    case 'rododo': {
      // Bold 肉 with playful starburst & 多多 subtitle
      ctx.fillStyle = cfg.accent;
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2;
        const r = i % 2 === 0 ? 60 : 48;
        const x = cx + Math.cos(ang) * r;
        const y = cy + Math.sin(ang) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = cfg.bg;
      ctx.font = `900 56px ${tcFont}`;
      ctx.fillText('肉', cx, 70);
      ctx.fillStyle = ink;
      ctx.font = `900 26px ${tcFont}`;
      ctx.fillText('多多', cx, 114);
      break;
    }
    case 'wagyushabu': {
      // Minimal Japanese kamon crest + red diamond + 牛涮
      ctx.strokeStyle = cfg.fg;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx, cy, 56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = cfg.accent;
      ctx.beginPath();
      ctx.moveTo(cx, 30);
      ctx.lineTo(130, cy);
      ctx.lineTo(cx, 130);
      ctx.lineTo(30, cy);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = cfg.fg;
      ctx.font = `900 44px ${tcFont}`;
      ctx.fillText('牛涮', cx, cy + 2);
      break;
    }
    case 'secondfloor': {
      // Elegant double-ring seal with serif 2F
      ctx.strokeStyle = cfg.accent;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, 57, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 48, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = cfg.fg;
      ctx.font = `700 62px ${serifFont}`;
      ctx.fillText('2F', cx, cy + 4);
      break;
    }
    case 'mala': {
      // Ornate red-gold stamp seal with 馬辣 + tiny chili accent
      ctx.strokeStyle = cfg.fg;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx, cy, 56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = cfg.fg;
      ctx.font = `900 46px ${tcFont}`;
      ctx.fillText('馬辣', cx, cy - 4);
      // Tiny stylized chili curve below
      ctx.strokeStyle = '#e86a42';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(58, 114);
      ctx.quadraticCurveTo(80, 128, 102, 110);
      ctx.stroke();
      break;
    }
    case 'wuhuama': {
      // 5-petal stylized plum blossom ring + 馬
      ctx.fillStyle = cfg.accent;
      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2 - Math.PI / 2;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(ang) * 34, cy + Math.sin(ang) * 34, 24, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = cfg.bg;
      ctx.beginPath();
      ctx.arc(cx, cy, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = cfg.fg;
      ctx.font = `900 54px ${tcFont}`;
      ctx.fillText('馬', cx, cy + 3);
      break;
    }
    case 'longxianju': {
      // Zen brush-circle (ensō) with 龍 seal
      ctx.strokeStyle = cfg.fg;
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy, 54, 0.25, Math.PI * 1.85);
      ctx.stroke();
      ctx.fillStyle = cfg.accent;
      ctx.fillRect(48, 48, 64, 64);
      ctx.fillStyle = cfg.fg;
      ctx.font = `900 48px ${tcFont}`;
      ctx.fillText('龍', cx, cy + 3);
      break;
    }
    case 'caramelmaple': {
      // Stylized 5-point maple leaf silhouette
      ctx.fillStyle = cfg.fg;
      ctx.beginPath();
      ctx.moveTo(cx, 24);
      ctx.lineTo(94, 62);
      ctx.lineTo(130, 52);
      ctx.lineTo(110, 88);
      ctx.lineTo(132, 108);
      ctx.lineTo(92, 108);
      ctx.lineTo(84, 134);
      ctx.lineTo(76, 134);
      ctx.lineTo(68, 108);
      ctx.lineTo(28, 108);
      ctx.lineTo(50, 88);
      ctx.lineTo(30, 52);
      ctx.lineTo(66, 62);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = cfg.accent;
      ctx.lineWidth = 4;
      ctx.stroke();
      break;
    }
    case 'jilaoban': {
      // Retro emblem with stylized rooster comb + 雞
      ctx.fillStyle = cfg.accent;
      ctx.beginPath();
      ctx.arc(cx, cy, 58, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = cfg.bg;
      ctx.beginPath();
      ctx.arc(62, 46, 10, 0, Math.PI * 2);
      ctx.arc(80, 40, 12, 0, Math.PI * 2);
      ctx.arc(98, 46, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = cfg.fg;
      ctx.font = `900 58px ${tcFont}`;
      ctx.fillText('雞', cx, cy + 12);
      break;
    }
    case 'miankuang': {
      // Clean geometric square frame with stylized 匡
      ctx.strokeStyle = cfg.accent;
      ctx.lineWidth = 8;
      ctx.strokeRect(26, 26, 108, 108);
      ctx.fillStyle = cfg.fg;
      ctx.font = `900 66px ${tcFont}`;
      ctx.fillText('匡', cx, cy + 4);
      break;
    }
    case 'kouxuanpin': {
      // Bold yellow-bordered seal with 口吅品
      ctx.strokeStyle = cfg.fg;
      ctx.lineWidth = 6;
      ctx.strokeRect(20, 28, 120, 104);
      ctx.fillStyle = cfg.fg;
      ctx.font = `900 38px ${tcFont}`;
      ctx.fillText('口吅品', cx, cy + 3);
      break;
    }
    case 'xindian': {
      // Minimalist architectural gold border + 辛殿
      ctx.strokeStyle = cfg.fg;
      ctx.lineWidth = 4;
      ctx.strokeRect(22, 22, 116, 116);
      ctx.fillStyle = cfg.accent;
      ctx.fillRect(22, 22, 116, 14);
      ctx.fillStyle = cfg.fg;
      ctx.font = `900 46px ${tcFont}`;
      ctx.fillText('辛殿', cx, cy + 6);
      break;
    }
    case 'starbucks': {
      // Forest green double-ring + cream 5-point crown/star emblem
      ctx.strokeStyle = cfg.fg;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx, cy, 56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 46, 0, Math.PI * 2);
      ctx.stroke();
      // 5-point star + subtle crown arcs
      ctx.fillStyle = cfg.fg;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * Math.PI * 2 - Math.PI / 2;
        const r = i % 2 === 0 ? 34 : 15;
        const x = cx + Math.cos(ang) * r;
        const y = cy + Math.sin(ang) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'mos': {
      // Bold crimson square with crisp cream MOS + subtle mountain/sun underline
      ctx.strokeStyle = cfg.fg;
      ctx.lineWidth = 5;
      ctx.strokeRect(20, 20, 120, 120);
      ctx.fillStyle = cfg.fg;
      ctx.font = `900 44px ${tcFont}`;
      ctx.fillText('MOS', cx, cy - 8);
      ctx.strokeStyle = cfg.fg;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(36, 108);
      ctx.quadraticCurveTo(80, 92, 124, 108);
      ctx.stroke();
      break;
    }
    case 'bafang': {
      // Amber-gold square with ink pleated dumpling crest + 八方
      ctx.fillStyle = cfg.accent;
      ctx.beginPath();
      ctx.arc(cx, 66, 36, Math.PI, 0);
      ctx.quadraticCurveTo(cx, 82, cx - 36, 66);
      ctx.fill();
      ctx.strokeStyle = cfg.fg;
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.fillStyle = cfg.fg;
      ctx.font = `900 40px ${tcFont}`;
      ctx.fillText('八方', cx, 110);
      break;
    }
    case 'louisa': {
      // Warm terracotta-orange medallion with classic profile silhouette + inner ring
      ctx.strokeStyle = cfg.fg;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, 56, 0, Math.PI * 2);
      ctx.stroke();
      // Stylized head + coffee-leaf hair crest silhouette
      ctx.fillStyle = cfg.fg;
      ctx.beginPath();
      ctx.arc(cx - 2, cy - 10, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx - 22, cy + 36);
      ctx.quadraticCurveTo(cx, cy + 8, cx + 26, cy + 36);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = cfg.bg;
      ctx.beginPath();
      ctx.arc(cx + 12, cy - 10, 7, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'formosa': {
      // Warm red seal with iconic curved handlebar mustache + bold 張
      ctx.strokeStyle = cfg.fg;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, 56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = cfg.fg;
      ctx.font = `900 50px ${tcFont}`;
      ctx.fillText('張', cx, cy - 12);
      // Iconic curved mustache
      ctx.strokeStyle = cfg.accent;
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(42, 108);
      ctx.quadraticCurveTo(60, 122, 80, 104);
      ctx.quadraticCurveTo(100, 122, 118, 108);
      ctx.stroke();
      break;
    }
    case 'sushiexpress': {
      // Coral-orange medallion with ocean wave arc + sushi crest (爭鮮)
      ctx.fillStyle = cfg.accent;
      ctx.beginPath();
      ctx.arc(cx, cy, 56, 0.15, Math.PI - 0.15);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = cfg.fg;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(42, 42, 76, 30, 14) : ctx.rect(42, 42, 76, 30);
      ctx.fill();
      ctx.fillStyle = cfg.bg;
      ctx.fillRect(68, 42, 24, 30);
      ctx.fillStyle = cfg.fg;
      ctx.font = `900 34px ${tcFont}`;
      ctx.fillText('爭鮮', cx, 106);
      break;
    }
    case 'liangshehan': {
      // Deep crimson square with double gold seal frame + bold 梁
      ctx.strokeStyle = cfg.fg;
      ctx.lineWidth = 6;
      ctx.strokeRect(22, 22, 116, 116);
      ctx.lineWidth = 2.5;
      ctx.strokeRect(32, 32, 96, 96);
      ctx.fillStyle = cfg.fg;
      ctx.font = `900 66px ${tcFont}`;
      ctx.fillText('梁', cx, cy + 4);
      break;
    }
    case 'kfc': {
      // Classic red-and-cream vertical stripes + crisp black bowtie emblem + KFC
      ctx.fillStyle = cfg.fg;
      ctx.fillRect(40, 12, 26, 136);
      ctx.fillRect(94, 12, 26, 136);
      ctx.fillStyle = cfg.bg;
      ctx.fillRect(24, 46, 112, 54);
      ctx.fillStyle = cfg.fg;
      ctx.font = `900 42px ${tcFont}`;
      ctx.fillText('KFC', cx, 74);
      // Iconic black bowtie below
      ctx.fillStyle = cfg.accent;
      ctx.beginPath();
      ctx.moveTo(cx, 116);
      ctx.lineTo(54, 104);
      ctx.lineTo(54, 128);
      ctx.closePath();
      ctx.moveTo(cx, 116);
      ctx.lineTo(106, 104);
      ctx.lineTo(106, 128);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'subway': {
      // Forest green square with opposing yellow & cream arrows + SUB
      ctx.fillStyle = cfg.fg;
      ctx.beginPath();
      ctx.moveTo(26, 54);
      ctx.lineTo(50, 38);
      ctx.lineTo(50, 48);
      ctx.lineTo(126, 48);
      ctx.lineTo(126, 60);
      ctx.lineTo(50, 60);
      ctx.lineTo(50, 70);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = cfg.accent;
      ctx.beginPath();
      ctx.moveTo(134, 106);
      ctx.lineTo(110, 90);
      ctx.lineTo(110, 100);
      ctx.lineTo(34, 100);
      ctx.lineTo(34, 112);
      ctx.lineTo(110, 112);
      ctx.lineTo(110, 122);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = cfg.fg;
      ctx.font = `900 32px ${tcFont}`;
      ctx.fillText('SUB', cx, cy + 1);
      break;
    }
    case 'sanshang': {
      // Warm red medallion with steaming noodle bowl + chopsticks + 巧福
      ctx.strokeStyle = cfg.accent;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx, cy, 56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = cfg.fg;
      ctx.beginPath();
      ctx.arc(cx, 66, 34, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      // Chopsticks
      ctx.strokeStyle = cfg.accent;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(46, 52);
      ctx.lineTo(116, 44);
      ctx.moveTo(48, 60);
      ctx.lineTo(116, 56);
      ctx.stroke();
      ctx.fillStyle = cfg.fg;
      ctx.font = `900 34px ${tcFont}`;
      ctx.fillText('巧福', cx, 114);
      break;
    }
    default:
      return null;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = typeof window !== 'undefined' && window.innerWidth < 768 ? 1 : 4;
  tex.userData = { shared: true };
  tex.needsUpdate = true;
  cachedBrandEmblemTextures.set(brandKey, tex);
  return tex;
}

let cachedTaegeukTexture = null;

/**
 * Create (or reuse cached shared) 160x160 muted Japanese-editorial Korean Taegeuk (太極) emblem texture
 * for Korean restaurant rooflines (warm white base, crimson/cobalt swirl, subtle trigrams).
 */
export function createTaegeukTexture() {
  if (typeof document === 'undefined') return null;
  if (cachedTaegeukTexture) return cachedTaegeukTexture;
  const size = 160;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const cx = size / 2;
  const cy = size / 2;

  // Warm white background + crisp ink ring
  ctx.fillStyle = '#f7f4ec';
  ctx.fillRect(0, 0, size, size);
  ctx.beginPath();
  ctx.arc(cx, cy, 74, 0, Math.PI * 2);
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#1d1b18';
  ctx.stroke();

  // Classic muted Taegeuk swirl (crimson top #b8322a, cobalt bottom #234d8c)
  const r = 40;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.32);

  // Full blue circle base
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = '#234d8c';
  ctx.fill();

  // Upper red semicircle
  ctx.beginPath();
  ctx.arc(0, 0, r, Math.PI, 0, false);
  ctx.fillStyle = '#b8322a';
  ctx.fill();

  // Left red half-lobe
  ctx.beginPath();
  ctx.arc(-r / 2, 0, r / 2, 0, Math.PI * 2);
  ctx.fillStyle = '#b8322a';
  ctx.fill();

  // Right blue half-lobe
  ctx.beginPath();
  ctx.arc(r / 2, 0, r / 2, 0, Math.PI * 2);
  ctx.fillStyle = '#234d8c';
  ctx.fill();

  // Crisp outer ink outline on Taegeuk disc
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#1d1b18';
  ctx.stroke();
  ctx.restore();

  // 4 subtle minimalist corner trigram bar accents (乾坤坎離)
  const drawTrigram = (angle, brokenMask) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.fillStyle = '#1d1b18';
    for (let i = 0; i < 3; i++) {
      const y = -50 - i * 5.2;
      if (brokenMask[i]) {
        ctx.fillRect(-10, y, 8.2, 2.8);
        ctx.fillRect(1.8, y, 8.2, 2.8);
      } else {
        ctx.fillRect(-10, y, 20, 2.8);
      }
    }
    ctx.restore();
  };
  drawTrigram(-Math.PI * 0.25, [0, 0, 0]);
  drawTrigram(Math.PI * 0.25, [1, 0, 1]);
  drawTrigram(-Math.PI * 0.75, [0, 1, 0]);
  drawTrigram(Math.PI * 0.75, [1, 1, 1]);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = typeof window !== 'undefined' && window.innerWidth < 768 ? 1 : 4;
  tex.userData = { shared: true };
  tex.needsUpdate = true;
  cachedTaegeukTexture = tex;
  return tex;
}

/**
 * Recursively dispose geometries, materials, and non-shared textures inside an Object3D.
 */
export function disposeObject3D(root) {
  if (!root) return;
  const sharedMats = new Set([INK_LINE_MAT, SOFT_INK_LINE_MAT, SILHOUETTE_HULL_MAT]);
  const disposedGeos = new Set();
  const disposedMats = new Set();
  const disposedTexs = new Set();

  const disposeTex = (tex) => {
    if (!tex || tex === cachedToonGradient || tex.userData?.shared === true) return;
    if (disposedTexs.has(tex)) return;
    disposedTexs.add(tex);
    if (typeof tex.dispose === 'function') tex.dispose();
  };

  root.traverse((obj) => {
    if (obj.geometry && !disposedGeos.has(obj.geometry) && typeof obj.geometry.dispose === 'function') {
      disposedGeos.add(obj.geometry);
      obj.geometry.dispose();
    }
    const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
    for (const mat of mats) {
      if (!mat || sharedMats.has(mat) || mat.userData?.shared === true) continue;
      if (disposedMats.has(mat)) continue;
      disposedMats.add(mat);
      disposeTex(mat.map);
      disposeTex(mat.emissiveMap);
      if (typeof mat.dispose === 'function') mat.dispose();
    }
  });
}
