import { DAYS } from '../core/clock.js?v=2027.01.02-1';

export const DATA_CACHE_BUST = '2027.01.02-1';
const LAST_SEGMENT_KEY = 'exitbite_last_segment';

export const FALLBACK_SEGMENTS_MANIFEST = {
  defaultSegment: 'g-south',
  segments: [
    {
      id: 'g-south',
      lineCode: 'G',
      lineColor: '#008659',
      label: '綠線南段',
      shortLabel: '中正紀念堂 — 新店',
      subtitle: '捷運綠線南段・大學城 3D 即時散步美食地圖',
      zonesFile: './data/zones.json',
      storesFile: './data/stores.json',
      zoneIds: [
        'cks-memorial',
        'guting',
        'ntnu',
        'taipower',
        'ntu',
        'gongguan',
        'ntust',
        'wanlong',
        'jingmei',
        'shu',
        'dapinglin',
        'qizhang',
        'xindian-office',
        'xindian',
      ],
      storePrefixes: [
        'cks-',
        'gt-',
        'ntnu-',
        'tp-',
        'ntu-',
        'gg-',
        'ntust-',
        'wl-',
        'jm-',
        'shu-',
        'dp-',
        'qz-',
        'xo-',
        'xd-',
      ],
    },
  ],
};

export function withCacheBust(url) {
  if (!url) return url;
  return url.includes('?') ? url : `${url}?v=${DATA_CACHE_BUST}`;
}

export function readSavedSegmentId() {
  try {
    return window.localStorage.getItem(LAST_SEGMENT_KEY) || '';
  } catch {
    return '';
  }
}

export function persistLastSegment(segmentId) {
  if (!segmentId) return;
  try {
    window.localStorage.setItem(LAST_SEGMENT_KEY, segmentId);
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export function normalizeZone(z, idx) {
  const rawPhase = Number(z?.phase);
  const phase = Number.isFinite(rawPhase) && rawPhase >= 1 ? Math.floor(rawPhase) : 1;
  const kind = z?.kind === 'campus' ? 'campus' : 'mrt';
  const normalized = {
    id: String(z?.id || `zone-${idx}`),
    name: String(z?.name || z?.id || '未命名區域'),
    enName: String(z?.enName || ''),
    code: String(z?.code || ''),
    kind,
    phase,
    accentColor: String(z?.accentColor || (kind === 'mrt' ? '#008659' : '#2b5b84')),
    subtitle: String(z?.subtitle || ''),
    landmarkType: String(z?.landmarkType || ''),
  };
  if (z?.badge != null) normalized.badge = z.badge;
  if (z?.lineColor != null) normalized.lineColor = z.lineColor;
  if (z?.shortEnName != null) normalized.shortEnName = z.shortEnName;
  if (z?.busStopLabel != null) normalized.busStopLabel = z.busStopLabel;
  if (z?.youbikeStationNo != null) normalized.youbikeStationNo = z.youbikeStationNo;
  if (z?.cctv && typeof z.cctv === 'object') normalized.cctv = z.cctv;
  if (Array.isArray(z?.transfers) && z.transfers.length > 0) {
    normalized.transfers = z.transfers
      .filter((t) => t && typeof t === 'object' && t.targetSegment)
      .map((t) => ({
        lineCode: String(t.lineCode || '').trim(),
        lineColor: String(t.lineColor || '#008659').trim(),
        targetSegment: String(t.targetSegment).trim(),
        targetZoneId: t.targetZoneId ? String(t.targetZoneId).trim() : '',
        label: String(t.label || `轉乘 ${t.lineCode || ''} →`).trim(),
      }));
  }
  return normalized;
}

export function normalizeStore(s, idx, zoneMap) {
  const zone = zoneMap.get(s?.zoneId);
  const phase = Number(s?.phase) === 2 || zone?.phase === 2 ? 2 : 1;
  const id = String(s?.id || `store-${idx}`);
  const slug = String(s?.slug || id);
  const fallbackColor = zone?.accentColor || '#c9a227';

  const normalizedHours = {};
  for (const dayKey of DAYS) {
    const arr = s?.hours?.[dayKey];
    normalizedHours[dayKey] = Array.isArray(arr) ? arr : [];
  }

  return {
    ...s,
    id,
    slug,
    name: String(s?.name || '未命名店家').trim() || '未命名店家',
    enName: String(s?.enName || '').trim(),
    phase,
    zoneId: String(s?.zoneId || zone?.id || 'guting'),
    category: String(s?.category || '在地美食').trim(),
    cuisine: String(s?.cuisine || '').trim(),
    priceTier: ['$', '$$', '$$$'].includes(s?.priceTier) ? s.priceTier : '$',
    priceRange: String(s?.priceRange || '').trim(),
    rating: Number.isFinite(Number(s?.rating)) ? Number(s.rating) : 4.4,
    reviewCount: String(s?.reviewCount || '').trim(),
    accentColor: String(s?.accentColor || fallbackColor).trim() || fallbackColor,
    awningColor: String(s?.awningColor || s?.accentColor || fallbackColor).trim() || fallbackColor,
    archetype: String(s?.archetype || 'shopfront'),
    roofStyle: String(s?.roofStyle || 'cutaway'),
    widthScale: Number.isFinite(Number(s?.widthScale)) ? Number(s.widthScale) : 1,
    signShort: String(s?.signShort || s?.name || '美食').slice(0, 12),
    signatureDishes: Array.isArray(s?.signatureDishes)
      ? s.signatureDishes.map((d) => String(d || '').trim()).filter(Boolean)
      : [],
    selectionReason: String(s?.selectionReason || '').trim(),
    description: String(s?.description || '').trim(),
    address: String(s?.address || '').trim(),
    nearestExit: String(s?.nearestExit || '').trim(),
    phone: String(s?.phone || '').trim(),
    hours: normalizedHours,
    tags: Array.isArray(s?.tags)
      ? s.tags.map((t) => String(t || '').trim()).filter(Boolean)
      : [],
    googleMapsQuery: String(s?.googleMapsQuery || '').trim(),
  };
}

/**
 * Loads the segments manifest and provides cached segment bundle loading & lookup.
 */
export async function createSegmentManager() {
  let manifest = FALLBACK_SEGMENTS_MANIFEST;
  try {
    const segRes = await fetch(withCacheBust('./data/segments.json'));
    if (segRes.ok) {
      const parsed = await segRes.json();
      if (Array.isArray(parsed?.segments) && parsed.segments.length > 0) {
        manifest = parsed;
      }
    }
  } catch {
    // Use fallback manifest
  }

  const segmentsList = manifest.segments;
  const segmentById = new Map(segmentsList.map((seg) => [seg.id, seg]));
  const segmentCache = new Map();

  function findSegmentByZoneId(zoneId) {
    if (!zoneId) return null;
    return segmentsList.find((seg) => Array.isArray(seg.zoneIds) && seg.zoneIds.includes(zoneId)) || null;
  }

  function findSegmentByStoreHint(slugOrId) {
    if (!slugOrId) return null;
    const lower = String(slugOrId).toLowerCase();
    return (
      segmentsList.find(
        (seg) =>
          Array.isArray(seg.storePrefixes) &&
          seg.storePrefixes.some((prefix) => lower.startsWith(String(prefix).toLowerCase()))
      ) || null
    );
  }

  async function loadSegmentData(segmentId) {
    if (segmentCache.has(segmentId)) {
      return segmentCache.get(segmentId);
    }
    const seg = segmentById.get(segmentId) || segmentsList[0];
    const [zonesRes, storesRes] = await Promise.all([
      fetch(withCacheBust(seg.zonesFile)),
      fetch(withCacheBust(seg.storesFile)),
    ]);
    if (!zonesRes.ok || !storesRes.ok) {
      throw new Error(`HTTP ${zonesRes.status} / ${storesRes.status}`);
    }
    const [rawZones, rawStores] = await Promise.all([zonesRes.json(), storesRes.json()]);
    const zones = (Array.isArray(rawZones?.zones) ? rawZones.zones : []).map(normalizeZone);
    const zMap = new Map(zones.map((z) => [z.id, z]));
    const stores = (Array.isArray(rawStores?.stores) ? rawStores.stores : []).map((s, idx) =>
      normalizeStore(s, idx, zMap)
    );
    const bundle = {
      segment: seg,
      allZones: zones,
      zoneMap: zMap,
      allStores: stores,
      storeById: new Map(stores.map((s) => [s.id, s])),
      storeBySlug: new Map(stores.map((s) => [s.slug, s])),
      meta: rawStores?.meta || {},
    };
    segmentCache.set(seg.id, bundle);
    return bundle;
  }

  function resolveInitialSegmentId({ initialSlug, initialHashZoneId } = {}) {
    const deepLinkSeg =
      (initialHashZoneId && findSegmentByZoneId(initialHashZoneId)) ||
      (initialSlug && findSegmentByStoreHint(initialSlug)) ||
      null;
    const savedSegmentId = readSavedSegmentId();
    return (
      deepLinkSeg?.id ||
      (segmentById.has(savedSegmentId) ? savedSegmentId : null) ||
      (segmentById.has(manifest.defaultSegment) ? manifest.defaultSegment : null) ||
      segmentsList[0].id
    );
  }

  async function findBundleContainingStore(slugOrId, excludeSegmentId = null) {
    for (const seg of segmentsList) {
      if (seg.id === excludeSegmentId) continue;
      try {
        const candidate = await loadSegmentData(seg.id);
        if (candidate.storeBySlug.has(slugOrId) || candidate.storeById.has(slugOrId)) {
          return candidate;
        }
      } catch {
        // Ignore secondary segment load errors
      }
    }
    return null;
  }

  return {
    manifest,
    segmentsList,
    segmentById,
    isCached: (segmentId) => segmentCache.has(segmentId),
    getSegment: (segmentId) => segmentById.get(segmentId) || null,
    hasSegment: (segmentId) => segmentById.has(segmentId),
    findSegmentByZoneId,
    findSegmentByStoreHint,
    loadSegmentData,
    resolveInitialSegmentId,
    findBundleContainingStore,
  };
}
