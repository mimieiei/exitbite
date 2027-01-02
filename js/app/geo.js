/**
 * ExitBite GPS Nearest MRT Station / Campus Locator
 * - Accurate WGS84 coordinates for all 63 zones across Green (G), Wenhu (BR), and Bannan (BL) lines
 * - Haversine great-circle distance calculation with friendly Traditional Chinese UX messages
 */

export const ZONE_COORDS = {
  // === Green Line South (g-south, 14 zones) ===
  cksm: { lat: 25.0327, lng: 121.5183 },
  guting: { lat: 25.0264, lng: 121.5229 },
  ntnu: { lat: 25.0261, lng: 121.5276 },
  taipower: { lat: 25.0207, lng: 121.5282 },
  ntu: { lat: 25.0173, lng: 121.5398 },
  gongguan: { lat: 25.0149, lng: 121.5342 },
  ntust: { lat: 25.0137, lng: 121.5406 },
  wanlong: { lat: 25.0019, lng: 121.5391 },
  jingmei: { lat: 24.9935, lng: 121.5410 },
  shu: { lat: 24.9882, lng: 121.5441 },
  dapinglin: { lat: 24.9829, lng: 121.5414 },
  qizhang: { lat: 24.9752, lng: 121.5429 },
  'xindian-office': { lat: 24.9673, lng: 121.5414 },
  xindian: { lat: 24.9578, lng: 121.5376 },

  // === Green Line North (g-north, 12 zones) ===
  songshan: { lat: 25.0501, lng: 121.5777 },
  'nanjing-sanmin': { lat: 25.0517, lng: 121.5646 },
  'taipei-arena': { lat: 25.0519, lng: 121.5517 },
  'nanjing-fuxing': { lat: 25.0523, lng: 121.5440 },
  ntpu: { lat: 25.0573, lng: 121.5423 },
  'songjiang-nanjing': { lat: 25.0520, lng: 121.5331 },
  zhongshan: { lat: 25.0527, lng: 121.5204 },
  beimen: { lat: 25.0496, lng: 121.5102 },
  ximen: { lat: 25.0421, lng: 121.5083 },
  scu: { lat: 25.0398, lng: 121.5091 },
  xiaonanmen: { lat: 25.0353, lng: 121.5103 },
  utaipei: { lat: 25.0356, lng: 121.5137 },

  // === Wenhu Line South (br-south, 12 zones) ===
  'zhongxiao-fuxing': { lat: 25.0416, lng: 121.5438 },
  daan: { lat: 25.0329, lng: 121.5435 },
  'tech-building': { lat: 25.0261, lng: 121.5435 },
  ntue: { lat: 25.0241, lng: 121.5447 },
  liuzhangli: { lat: 25.0238, lng: 121.5531 },
  linguang: { lat: 25.0185, lng: 121.5588 },
  xinhai: { lat: 25.0055, lng: 121.5571 },
  'wanfang-hospital': { lat: 24.9994, lng: 121.5581 },
  'wanfang-community': { lat: 24.9986, lng: 121.5681 },
  muzha: { lat: 24.9982, lng: 121.5731 },
  nccu: { lat: 24.9875, lng: 121.5761 },
  'taipei-zoo': { lat: 24.9982, lng: 121.5794 },

  // === Wenhu Line North (br-north, 14 zones) ===
  'zhongshan-junior-high': { lat: 25.0609, lng: 121.5442 },
  'songshan-airport': { lat: 25.0630, lng: 121.5519 },
  dazhi: { lat: 25.0795, lng: 121.5469 },
  usc: { lat: 25.0837, lng: 121.5473 },
  'jiannan-rd': { lat: 25.0849, lng: 121.5556 },
  xihu: { lat: 25.0821, lng: 121.5672 },
  gangqian: { lat: 25.0800, lng: 121.5751 },
  wende: { lat: 25.0785, lng: 121.5848 },
  neihu: { lat: 25.0837, lng: 121.5944 },
  'dahu-park': { lat: 25.0838, lng: 121.6021 },
  huzhou: { lat: 25.0727, lng: 121.6072 },
  donghu: { lat: 25.0672, lng: 121.6115 },
  'nangang-software-park': { lat: 25.0599, lng: 121.6160 },
  'nangang-exhibition': { lat: 25.0553, lng: 121.6175 },

  // === Bannan Line East (bl-east, 11 zones) ===
  'taipei-main': { lat: 25.0463, lng: 121.5175 },
  'shandao-temple': { lat: 25.0448, lng: 121.5232 },
  'zhongxiao-xinsheng': { lat: 25.0424, lng: 121.5329 },
  ntut: { lat: 25.0429, lng: 121.5356 },
  'zhongxiao-dunhua': { lat: 25.0415, lng: 121.5510 },
  'sys-memorial': { lat: 25.0413, lng: 121.5579 },
  'city-hall': { lat: 25.0412, lng: 121.5652 },
  yongchun: { lat: 25.0409, lng: 121.5763 },
  houshanpi: { lat: 25.0444, lng: 121.5825 },
  kunyang: { lat: 25.0505, lng: 121.5933 },
  nangang: { lat: 25.0521, lng: 121.6067 },
};

const EARTH_RADIUS_M = 6371000;

export function haversineMeters(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * EARTH_RADIUS_M * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function formatDistanceLabel(meters) {
  if (!Number.isFinite(meters) || meters < 0) return '';
  if (meters < 1000) return `約 ${Math.max(10, Math.round(meters / 10) * 10)} 公尺`;
  return `約 ${(meters / 1000).toFixed(1)} 公里`;
}

export function findNearestZoneByCoords(lat, lng, allZones = []) {
  let best = null;
  let bestDist = Infinity;

  for (const z of allZones) {
    if (!z?.id) continue;
    const coords =
      Number.isFinite(z.lat) && Number.isFinite(z.lng)
        ? { lat: z.lat, lng: z.lng }
        : ZONE_COORDS[z.id];
    if (!coords) continue;
    const dist = haversineMeters(lat, lng, coords.lat, coords.lng);
    if (dist < bestDist) {
      bestDist = dist;
      best = z;
    }
  }

  if (!best) return null;
  return {
    zone: best,
    segmentId: best.segmentId || null,
    distanceMeters: bestDist,
    distanceLabel: formatDistanceLabel(bestDist),
    isFarFromTaipei: bestDist > 30000,
  };
}

/**
 * Locate the nearest ExitBite MRT station or campus via browser Geolocation API (8s timeout).
 * Always resolves (never rejects) with `{ ok: true, zone, segmentId, distanceMeters, distanceLabel, isFarFromTaipei }`
 * or `{ ok: false, error: string }`.
 */
export function locateNearestZone(allZones = [], { timeoutMs = 8000 } = {}) {
  return new Promise((resolve) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      resolve({ ok: false, error: '此瀏覽器不支援 GPS 定位，請直接點選站點或搜尋' });
      return;
    }
    if (!Array.isArray(allZones) || allZones.length === 0) {
      resolve({ ok: false, error: '尚未載入站點清單，請稍後再試' });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const result = findNearestZoneByCoords(latitude, longitude, allZones);
        if (!result) {
          resolve({ ok: false, error: '無法比對附近站點座標' });
          return;
        }
        resolve({ ok: true, ...result });
      },
      (err) => {
        if (err?.code === 1) {
          resolve({ ok: false, error: '未授權位置權限，請改用上方搜尋或直接選站' });
        } else if (err?.code === 3) {
          resolve({ ok: false, error: 'GPS 定位逾時（超過 8 秒），請稍後再試或直接選站' });
        } else {
          resolve({ ok: false, error: '目前無法取得定位資訊，請直接選擇捷運站或大學' });
        }
      },
      {
        enableHighAccuracy: false,
        timeout: timeoutMs,
        maximumAge: 60000,
      }
    );
  });
}
