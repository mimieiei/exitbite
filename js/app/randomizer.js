import { getStoreStatus } from '../core/clock.js?v=2027.01.02-1';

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
    mode: 'all',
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
    visited = new Set(),
    checkins = new Map(),
    mode = null,
    zoneOnly = true,
    targetZoneId = null,
    priceTier = 'all',
    category = 'all',
    skipCurrent = false,
  }) {
    const validModes = new Set(['all', 'unvisited', 'revisit']);
    const effectiveMode = validModes.has(mode) ? mode : validModes.has(prefs.mode) ? prefs.mode : 'all';
    prefs.mode = effectiveMode;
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

    const rawOpenStores = stores.filter(isStoreOpenNow);
    if (rawOpenStores.length === 0) {
      return { ok: false, toast: '這個時段目前沒有營業中的店家，試試拖動時間軸！' };
    }

    // ALWAYS exclude personal avoid ('avoid') stores
    const allOpenStores = rawOpenStores.filter((s) => checkins.get(s.id)?.verdict !== 'avoid');
    if (allOpenStores.length === 0) {
      return { ok: false, toast: '目前營業中的店家都已被標記為「💣 個人避雷」，試試拖動時間軸或取消避雷！' };
    }

    const matchesMode = (s) => {
      if (effectiveMode === 'unvisited') return !visited.has(s.id);
      if (effectiveMode === 'revisit') return checkins.get(s.id)?.verdict === 'revisit';
      return true;
    };

    const modeOpenStores = allOpenStores.filter(matchesMode);
    if (modeOpenStores.length === 0) {
      if (effectiveMode === 'revisit') {
        return {
          ok: false,
          toast: '目前本段沒有營業中的「🔥 必回訪」口袋名單，先去打卡標記或切換「全部營業中」吧！',
        };
      }
      if (effectiveMode === 'unvisited') {
        return {
          ok: false,
          toast: '本段目前營業中的店家你全都踩點過了！🏆 試試切換「🔥 只抽必回訪」或「全部營業中」',
        };
      }
      return { ok: false, toast: '這個時段目前沒有可抽的營業中店家，試試拖動時間軸！' };
    }

    const effectiveZoneId = targetZoneId || activeZoneId || null;

    const matchesExtraFilters = (s) => {
      if (priceTier && priceTier !== 'all' && s.priceTier !== priceTier) return false;
      if (category && category !== 'all' && s.category !== category) return false;
      return true;
    };

    let pool = modeOpenStores.filter(matchesExtraFilters);
    if (zoneOnly && effectiveZoneId) {
      pool = pool.filter((s) => s.zoneId === effectiveZoneId);
    }

    let fallbackToast = null;
    if (pool.length === 0) {
      const modeText =
        effectiveMode === 'revisit'
          ? '「🔥 必回訪」'
          : effectiveMode === 'unvisited'
            ? '「🆕 沒吃過」'
            : '';
      if (zoneOnly) {
        const zName = zoneMap.get(effectiveZoneId)?.name || '此區';
        fallbackToast = `「${zName}」目前沒有符合條件的${modeText}營業中店家，已改從本段全區抽出！`;
        zoneOnly = false;
      } else {
        fallbackToast = `目前沒有符合該篩選條件的${modeText}營業中店家，已改從本段${modeText}營業中抽出！`;
      }
      priceTier = 'all';
      category = 'all';
      prefs.zoneOnly = false;
      prefs.priceTier = 'all';
      prefs.category = 'all';
      pool = modeOpenStores;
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
        ? modeOpenStores.filter((s) => s.zoneId === effectiveZoneId)
        : modeOpenStores;
    const presentCats = new Set(
      (scopeOpenPool.length > 0 ? scopeOpenPool : modeOpenStores)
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
        mode: effectiveMode,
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
