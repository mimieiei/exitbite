import { getStoreStatus } from '../core/clock.js?v=2026.12.22-1';

export const PREFERRED_RANDOM_CATEGORY_ORDER = [
  '麵飯',
  '小吃',
  '宵夜滷味',
  '異國料理',
  '早午餐',
  '甜品點心',
];

export function getMealLabelForMinutes(minutes) {
  const m = ((Number(minutes) % 1440) + 1440) % 1440;
  if (m >= 600 && m < 900) return '午餐';
  if (m >= 900 && m < 1020) return '午後正餐';
  if (m >= 1020 && m < 1290) return '晚餐';
  return '宵夜';
}

/**
 * Encapsulates the "今天吃什麼" open-store randomizer state (skip history, filter prefs, graceful fallback).
 */
export function createStoreRandomizer() {
  const skippedIds = new Set();
  const prefs = {
    zoneOnly: false,
    priceTier: 'all',
    category: 'all',
  };

  function resetSkipped() {
    skippedIds.clear();
  }

  function getPrefs() {
    return { ...prefs };
  }

  function pick({
    stores,
    zoneMap,
    statusByStoreId,
    activeSegment,
    activeZoneId,
    selectedStoreId,
    dayIndex,
    minutes,
    zoneOnly = true,
    targetZoneId = null,
    priceTier = 'all',
    category = 'all',
    skipCurrent = false,
  }) {
    prefs.zoneOnly = Boolean(zoneOnly);
    prefs.priceTier = priceTier || 'all';
    prefs.category = category || 'all';

    if (skipCurrent && selectedStoreId) {
      skippedIds.add(selectedStoreId);
    }

    const isStoreOpenNow = (store) => {
      const st = statusByStoreId.get(store.id) || getStoreStatus(store, dayIndex, minutes);
      return Boolean(st?.isOpen);
    };

    const allOpenStores = stores.filter(isStoreOpenNow);
    const effectiveZoneId = targetZoneId || activeZoneId || null;

    const matchesExtraFilters = (s) => {
      if (priceTier && priceTier !== 'all' && s.priceTier !== priceTier) return false;
      if (category && category !== 'all' && s.category !== category) return false;
      return true;
    };

    let pool = allOpenStores.filter(matchesExtraFilters);
    if (zoneOnly && effectiveZoneId) {
      pool = pool.filter((s) => s.zoneId === effectiveZoneId);
    }

    let fallbackToast = null;
    if (pool.length === 0) {
      if (allOpenStores.length === 0) {
        return { ok: false, toast: '這個時段目前沒有營業中的店家，試試拖動時間軸！' };
      }
      if (zoneOnly) {
        const zName = zoneMap.get(effectiveZoneId)?.name || '此區';
        fallbackToast = `「${zName}」目前沒有符合條件的營業中店家，已改從全區抽出！`;
        zoneOnly = false;
      } else {
        fallbackToast = '目前沒有符合該篩選條件的營業中店家，已改從全部營業中抽出！';
      }
      priceTier = 'all';
      category = 'all';
      prefs.zoneOnly = false;
      prefs.priceTier = 'all';
      prefs.category = 'all';
      pool = allOpenStores;
    }

    let freshCandidates = pool.filter(
      (s) => !skippedIds.has(s.id) && (pool.length <= 1 || s.id !== selectedStoreId)
    );
    if (freshCandidates.length === 0) {
      skippedIds.clear();
      freshCandidates =
        pool.length > 1 && selectedStoreId
          ? pool.filter((s) => s.id !== selectedStoreId)
          : pool;
    }

    const picked = freshCandidates[Math.floor(Math.random() * freshCandidates.length)];
    if (!picked) return { ok: false, toast: null };

    const scopeOpenPool =
      zoneOnly && effectiveZoneId
        ? allOpenStores.filter((s) => s.zoneId === effectiveZoneId)
        : allOpenStores;
    const presentCats = new Set(
      (scopeOpenPool.length > 0 ? scopeOpenPool : allOpenStores)
        .map((s) => s.category)
        .filter(Boolean)
    );
    const availableCategories = [
      ...PREFERRED_RANDOM_CATEGORY_ORDER.filter((cat) => presentCats.has(cat)),
      ...Array.from(presentCats).filter((cat) => !PREFERRED_RANDOM_CATEGORY_ORDER.includes(cat)),
    ];

    const pickedZone = zoneMap.get(picked.zoneId);
    const pickedZoneName = pickedZone?.name || picked.zoneId;
    const scopeLabel = activeSegment?.label || '全區';
    const mealLabel = getMealLabelForMinutes(minutes);

    return {
      ok: true,
      store: picked,
      toast: fallbackToast || `🎲 ${mealLabel}抽中「${picked.name}」（${pickedZoneName} · 營業中）`,
      randomMeta: {
        mealLabel,
        openCount: pool.length,
        scopeLabel,
        zoneOnly,
        zoneId: picked.zoneId,
        zoneName: pickedZoneName,
        priceTier,
        category,
        categories: availableCategories,
      },
    };
  }

  return {
    pick,
    resetSkipped,
    getPrefs,
  };
}
