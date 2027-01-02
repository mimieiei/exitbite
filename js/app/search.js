/**
 * ExitBite Cross-Line Global Search Index (All 5 Segments · 63 Zones · 1,042 Stores)
 * - Lazily fetches & caches remaining segment JSONs only when search/welcome/GPS is used
 *   (never blocks initial 3D street boot!)
 * - Ranks results: exact station/campus match -> exact store match -> prefix/fuzzy match
 */

import { ZONE_COORDS } from './geo.js?v=2027.01.02-1';

function normalizeText(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[\s・·\-_()（）「」【】、，,./]+/g, '');
}

/**
 * Create a cross-segment global search controller.
 * Accepts either `{ segmentManager }` (preferred, reuses segmentManager's cache!)
 * or `{ segments, cacheBust }`.
 */
export function createGlobalSearch({ segmentManager = null, segments = [], cacheBust = '' } = {}) {
  const segList = segmentManager?.segmentsList || segments || [];
  let loaded = false;
  let loadPromise = null;
  let indexedZones = [];
  let indexedStores = [];

  function buildUrl(file) {
    if (!file) return '';
    if (!cacheBust || file.includes('?')) return file;
    return `${file}?v=${cacheBust}`;
  }

  function ingestBundle(seg, zones, stores) {
    const lineColor = seg.lineColor || '#008659';
    const lineCode = seg.lineCode || 'G';
    const zNameById = new Map();

    for (const z of zones || []) {
      if (!z?.id) continue;
      zNameById.set(z.id, z.name || z.id);
      const coords = ZONE_COORDS[z.id] || {};
      const isCampus = z.kind === 'campus';
      const badge = String(z.badge || (isCampus ? (z.code || z.name || '校').slice(0, 1) : lineCode));
      const color = z.lineColor || z.accentColor || lineColor;
      const haystack = normalizeText(
        [z.name, z.enName, z.shortEnName, z.code, z.id, z.subtitle, seg.label].join(' ')
      );
      indexedZones.push({
        id: z.id,
        segmentId: seg.id,
        lineCode,
        lineColor: color,
        accentColor: z.accentColor || color,
        badge,
        code: z.code || '',
        name: z.name || z.id,
        enName: z.enName || '',
        shortEnName: z.shortEnName || '',
        subtitle: z.subtitle || '',
        kind: z.kind || 'mrt',
        isCampus,
        storeCount: Number(z.storeCount) || 0,
        lat: Number.isFinite(z.lat) ? z.lat : coords.lat,
        lng: Number.isFinite(z.lng) ? z.lng : coords.lng,
        _normName: normalizeText(z.name),
        _normCode: normalizeText(z.code),
        _normEn: normalizeText(z.enName || z.shortEnName),
        _haystack: haystack,
      });
    }

    for (const s of stores || []) {
      if (!s?.id) continue;
      const zoneName = zNameById.get(s.zoneId) || s.zoneId;
      const dishes = Array.isArray(s.signatureDishes) ? s.signatureDishes.join(' ') : '';
      const tags = Array.isArray(s.tags) ? s.tags.join(' ') : '';
      const haystack = normalizeText(
        [s.name, s.enName, s.signShort, s.category, s.cuisine, dishes, tags, zoneName].join(' ')
      );
      indexedStores.push({
        id: s.id,
        slug: s.slug || s.id,
        name: s.name || s.id,
        category: s.category || '',
        cuisine: s.cuisine || '',
        priceTier: s.priceTier || '$',
        zoneId: s.zoneId,
        zoneName,
        segmentId: seg.id,
        lineCode,
        lineColor,
        badge: lineCode,
        store: s,
        _normName: normalizeText(s.name),
        _normShort: normalizeText(s.signShort),
        _haystack: haystack,
      });
    }
  }

  async function ensureLoaded() {
    if (loaded) return;
    if (loadPromise) return loadPromise;

    loadPromise = (async () => {
      indexedZones = [];
      indexedStores = [];

      const results = await Promise.all(
        segList.map(async (seg) => {
          try {
            if (segmentManager?.loadSegmentData) {
              const bundle = await segmentManager.loadSegmentData(seg.id);
              return { seg, zones: bundle.allZones, stores: bundle.allStores };
            }
            const [zRes, sRes] = await Promise.all([
              fetch(buildUrl(seg.zonesFile)),
              fetch(buildUrl(seg.storesFile)),
            ]);
            if (!zRes.ok || !sRes.ok) return null;
            const [zDoc, sDoc] = await Promise.all([zRes.json(), sRes.json()]);
            return { seg, zones: zDoc?.zones || [], stores: sDoc?.stores || [] };
          } catch {
            return null;
          }
        })
      );

      for (const item of results) {
        if (item) ingestBundle(item.seg, item.zones, item.stores);
      }
      loaded = true;
    })();

    try {
      await loadPromise;
    } finally {
      loadPromise = null;
    }
  }

  async function getAllZones() {
    await ensureLoaded();
    return indexedZones;
  }

  async function search(query, { limit = 8 } = {}) {
    const raw = String(query || '').trim();
    if (!raw) return [];
    await ensureLoaded();

    const q = normalizeText(raw);
    if (!q) return [];

    const scored = [];

    // 1. Score zones (highest priority: exact station/campus name or code)
    for (const z of indexedZones) {
      let score = 0;
      if (z._normName === q || z._normCode === q) {
        score = 1000;
      } else if (z._normName.startsWith(q) || z._normCode.startsWith(q) || z._normEn.startsWith(q)) {
        score = 860;
      } else if (z._normName.includes(q)) {
        score = 780;
      } else if (z._haystack.includes(q)) {
        score = 620;
      }
      if (score > 0) {
        scored.push({
          score,
          item: {
            type: 'zone',
            segmentId: z.segmentId,
            zoneId: z.id,
            zoneName: z.name,
            title: z.isCampus ? z.name : `${z.code ? `${z.code} ` : ''}${z.name}`,
            lineCode: z.lineCode,
            lineColor: z.lineColor,
            badge: z.badge,
            isCampus: z.isCampus,
            subtitle: z.subtitle || (z.isCampus ? '大學生活圈' : `${z.lineCode} 捷運站`),
          },
        });
      }
    }

    // 2. Score stores (exact store name -> prefix -> substring -> dish/cuisine/tag)
    for (const s of indexedStores) {
      let score = 0;
      if (s._normName === q || s._normShort === q) {
        score = 920;
      } else if (s._normName.startsWith(q) || s._normShort.startsWith(q)) {
        score = 740;
      } else if (s._normName.includes(q)) {
        score = 660;
      } else if (s._haystack.includes(q)) {
        score = 480;
      }
      if (score > 0) {
        scored.push({
          score,
          item: {
            type: 'store',
            segmentId: s.segmentId,
            zoneId: s.zoneId,
            storeId: s.id,
            storeSlug: s.slug,
            store: s.store,
            title: s.name,
            zoneName: s.zoneName,
            lineCode: s.lineCode,
            lineColor: s.lineColor,
            badge: s.badge,
            subtitle: `${s.zoneName} · ${s.category || '在地美食'} · ${s.priceTier}`,
          },
        });
      }
    }

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, Math.max(1, limit)).map((x) => x.item);
  }

  return {
    ensureLoaded,
    getAllZones,
    search,
    isLoaded: () => loaded,
  };
}
