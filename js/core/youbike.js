/**
 * Live Taipei YouBike 2.0 Station Availability Fetcher
 * Uses official YouBike 2.0 public JSON endpoint (CORS: *).
 */

const YOUBIKE_API_URL = 'https://apis.youbike.com.tw/json/station-yb2.json';
const YOUBIKE_CACHE_KEY = 'exitbite_youbike_cache_v1';
const YOUBIKE_CACHE_TTL_MS = 2 * 60 * 1000;
const YOUBIKE_TIMEOUT_MS = 10_000;

function buildStationLookup(zones) {
  const map = new Map();
  if (!Array.isArray(zones)) return map;
  for (const zone of zones) {
    const zoneId = String(zone?.id || '').trim();
    const stationNo = String(zone?.youbikeStationNo || '').trim();
    if (!zoneId || !stationNo) continue;
    const shortName = String(zone?.busStopLabel || zone?.name || zoneId).trim();
    map.set(stationNo, { zoneId, stationNo, shortName });
  }
  return map;
}

function readFreshYouBikeCache(expectedZoneIds) {
  try {
    const raw = localStorage.getItem(YOUBIKE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !Number.isFinite(parsed.ts) ||
      Date.now() - parsed.ts >= YOUBIKE_CACHE_TTL_MS ||
      !parsed.data ||
      typeof parsed.data !== 'object'
    ) {
      return null;
    }
    const map = new Map(Object.entries(parsed.data));
    if (map.size === 0) return null;
    if (expectedZoneIds && expectedZoneIds.size > 0) {
      for (const zoneId of expectedZoneIds) {
        if (!map.has(zoneId)) return null;
      }
    }
    return map;
  } catch {
    return null;
  }
}

function writeYouBikeCache(resultMap) {
  try {
    localStorage.setItem(
      YOUBIKE_CACHE_KEY,
      JSON.stringify({
        ts: Date.now(),
        data: Object.fromEntries(resultMap.entries()),
      })
    );
  } catch {
    // Ignore storage quota or private mode errors
  }
}

/**
 * Fetch live YouBike 2.0 availability for the given zones (reading each zone's `youbikeStationNo`).
 * Uses a 2-minute localStorage cache (extracted stations only) and 10s AbortController timeout.
 * Returns Map<zoneId, { stationNo, stationName, shortName, bikes, docks, eyb, updatedAt }> or null on failure.
 */
export async function fetchLiveYouBike(zones = [], { bypassCache = false } = {}) {
  const stationNoToZone = buildStationLookup(zones);
  if (stationNoToZone.size === 0) return null;

  const expectedZoneIds = new Set([...stationNoToZone.values()].map((cfg) => cfg.zoneId));
  if (!bypassCache) {
    const cached = readFreshYouBikeCache(expectedZoneIds);
    if (cached) return cached;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), YOUBIKE_TIMEOUT_MS);
  try {
    const res = await fetch(YOUBIKE_API_URL, { signal: controller.signal });
    if (!res.ok) return null;
    const list = await res.json();
    if (!Array.isArray(list)) return null;

    const result = new Map();
    for (const st of list) {
      const no = String(st?.station_no || '');
      const match = stationNoToZone.get(no);
      if (!match) continue;

      const bikes = Number(st.available_spaces ?? 0);
      const docks = Number(st.empty_spaces ?? 0);
      const eyb = Number(st.available_spaces_detail?.eyb ?? 0);
      const rawUpdated = String(st.updated_at || st.time || '');
      const hhmm = rawUpdated.length >= 16 ? rawUpdated.slice(11, 16) : '';

      result.set(match.zoneId, {
        stationNo: no,
        stationName: st.name_tw || match.shortName,
        shortName: match.shortName,
        bikes: Number.isFinite(bikes) ? bikes : 0,
        docks: Number.isFinite(docks) ? docks : 0,
        eyb: Number.isFinite(eyb) ? eyb : 0,
        updatedAt: hhmm,
      });

      if (result.size === stationNoToZone.size) break;
    }

    if (result.size > 0) {
      writeYouBikeCache(result);
      return result;
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}
