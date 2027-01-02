/**
 * ExitBite Passport 2.0 Payload Builder
 * - Pure computation of cross-line stats, station progress, top categories, and recent check-ins.
 */

export function buildPassportPayload({
  activeSegment,
  activeZones,
  activeStores,
  zoneMap,
  state,
  userState,
  allLines,
}) {
  const visitedStores = activeStores.filter((s) => state.visited.has(s.id));
  const visitedZoneIds = new Set(visitedStores.map((s) => s.zoneId).filter(Boolean));
  const favCount = state.bookmarks.size;

  const storesByZoneId = new Map();
  for (const s of activeStores) {
    if (!storesByZoneId.has(s.zoneId)) storesByZoneId.set(s.zoneId, []);
    storesByZoneId.get(s.zoneId).push(s);
  }

  const zoneProgress = activeZones.map((z) => {
    const zStores = storesByZoneId.get(z.id) || [];
    const visited = zStores.filter((s) => state.visited.has(s.id)).length;
    return {
      id: z.id,
      code: z.code || z.badge || '',
      name: z.name,
      lineColor: z.lineColor || z.accentColor || '#008659',
      visited,
      total: zStores.length,
    };
  });
  const clearedZonesCount = zoneProgress.filter((zp) => zp.total > 0 && zp.visited >= zp.total).length;

  const catCounts = new Map();
  for (const s of visitedStores) {
    if (s.category) {
      catCounts.set(s.category, (catCounts.get(s.category) || 0) + 1);
    }
  }
  const topCategories = Array.from(catCounts.entries()).sort((a, b) => b[1] - a[1]);

  const visitedMap =
    userState?.visited && typeof userState.visited === 'object' ? userState.visited : {};
  const recentStores = [...visitedStores]
    .sort((a, b) => (Number(visitedMap[b.id]?.ts) || 0) - (Number(visitedMap[a.id]?.ts) || 0))
    .slice(0, 6)
    .map((s) => ({
      name: s.name,
      category: s.category,
      zoneName: zoneMap.get(s.zoneId)?.name || s.zoneId,
    }));

  return {
    lineCode: activeSegment?.lineCode || 'G',
    lineColor: activeSegment?.lineColor || '#008659',
    segmentLabel: activeSegment?.label || '綠線南段',
    segmentShort: activeSegment?.shortLabel || '台北捷運・大學城',
    visitedCount: allLines.visitedCount,
    totalStores: allLines.totalStores,
    visitedZonesCount: visitedZoneIds.size,
    totalZones: allLines.totalZones,
    revisitCount: allLines.revisitCount,
    clearedZonesCount,
    lineStats: allLines.lineStats,
    zoneProgress,
    favCount,
    topCategories,
    recentStores,
  };
}
