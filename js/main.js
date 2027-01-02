/**
 * 出站覓食 ExitBite — Main App Wiring & Single-Source-of-Truth State Orchestrator
 */

import {
  DAY_LABELS,
  getStoreStatus,
  getDayPeriod,
  formatTime,
  getTaipeiNow,
} from './core/clock.js?v=2027.01.02-1';
import {
  loadUserState,
  getActiveIds,
  getActiveNotesMap,
  getActiveCheckinsMap,
} from './core/storage.js?v=2027.01.02-1';
import { getWeatherForTime } from './core/weather.js?v=2027.01.02-1';
import { createStreetWorld } from './street/world.js?v=2027.01.02-1';
import { createHudController } from './ui/hud.js?v=2027.01.02-1';
import { createLabelsController } from './ui/labels.js?v=2027.01.02-1';
import { createPanelController } from './ui/panel.js?v=2027.01.02-1';
import { createListController } from './ui/list.js?v=2027.01.02-1';
import { createWelcomeModal } from './ui/welcome.js?v=2027.01.02-1';
import { createSegmentManager, persistLastSegment } from './app/segments.js?v=2027.01.02-1';
import {
  parseSlugFromHash,
  parseZoneFromHash,
  parseBingoFromHash,
  setStoreHash,
  setBingoHash,
  clearStoreHash,
  bindHashRouting,
} from './app/router.js?v=2027.01.02-1';
import { createStoreRandomizer } from './app/randomizer.js?v=2027.01.02-1';
import { createToaster, copyTextWithFallback, downloadJsonFile } from './app/share.js?v=2027.01.02-1';
import { startLiveFeeds, initOnboardingHint } from './app/feeds.js?v=2027.01.02-1';
import { createGlobalSearch } from './app/search.js?v=2027.01.02-1';
import { locateNearestZone } from './app/geo.js?v=2027.01.02-1';
import { createBingoModal } from './app/bingo.js?v=2027.01.02-1';
import {
  ALL_LINES_TOTAL_STORES,
  computeAllLinesStats,
  createUserStateActions,
} from './app/user-actions.js?v=2027.01.02-1';
import { buildPassportPayload } from './app/passport-data.js?v=2027.01.02-1';

let userState = loadUserState();

function getCurrentClock() {
  const { day, minutes: rawMinutes } = getTaipeiNow();
  const minutes = Math.min(1435, Math.floor(rawMinutes / 5) * 5);
  return { dayIndex: day, minutes };
}

function computeAnchorFingerprint(anchors) {
  if (!anchors) return '';
  let out = '';
  for (const z of anchors.zones || []) {
    out += `${z.id}:${Math.round((z.anchorX ?? z.x ?? 0) * 2)},${Math.round((z.anchorY ?? z.y ?? 0) * 2)},${z.visible ? 1 : 0}|`;
  }
  for (const s of anchors.stores || []) {
    out += `${s.id}:${Math.round((s.anchorX ?? s.x ?? 0) * 2)},${Math.round((s.anchorY ?? s.y ?? 0) * 2)},${s.visible ? 1 : 0}|`;
  }
  return out;
}

async function init() {
  const canvas = document.getElementById('street-canvas');
  const svgLeaders = document.getElementById('leaders');
  const labelsEl = document.getElementById('labels');
  const panelEl = document.getElementById('panel');
  const listDrawerEl = document.getElementById('list-drawer');
  const backdropEl = document.getElementById('drawer-backdrop');
  const loadingEl = document.getElementById('loading-overlay');
  const toastEl = document.getElementById('toast');
  const onboardingHintEl = document.getElementById('onboarding-hint');

  const showToast = createToaster(toastEl);
  const segmentManager = await createSegmentManager();
  const randomizer = createStoreRandomizer();
  const globalSearch = createGlobalSearch({ segmentManager });

  // Determine initial segment from deep-link hash (#/s/, #/bingo/, #/z/), saved segment, or manifest default
  const initialSlug = parseSlugFromHash();
  const initialBingoZoneId = !initialSlug ? parseBingoFromHash() : null;
  const initialHashZoneId = !initialSlug && !initialBingoZoneId ? parseZoneFromHash() : null;
  const initialSegmentId = segmentManager.resolveInitialSegmentId({
    initialSlug,
    initialHashZoneId: initialBingoZoneId || initialHashZoneId,
  });

  let activeBundle;
  try {
    activeBundle = await segmentManager.loadSegmentData(initialSegmentId);
    if (initialSlug && !activeBundle.storeBySlug.has(initialSlug) && !activeBundle.storeById.has(initialSlug)) {
      const found = await segmentManager.findBundleContainingStore(initialSlug, activeBundle.segment.id);
      if (found) activeBundle = found;
    }
  } catch (err) {
    console.error('[exitbite] Failed to load data:', err);
    if (loadingEl) {
      loadingEl.innerHTML = `
        <div class="loading-card" style="flex-direction:column;border-radius:16px;padding:18px 22px;text-align:center;">
          <span class="loading-emoji">⚠️</span>
          <span>無法載入街區資料，請確認透過本機伺服器開啟（例如 python3 -m http.server）</span>
        </div>
      `;
    }
    return;
  }

  let activeSegment = activeBundle.segment;
  let allZones = activeBundle.allZones;
  let zoneMap = activeBundle.zoneMap;
  let allStores = activeBundle.allStores;
  let storeById = activeBundle.storeById;
  let storeBySlug = activeBundle.storeBySlug;
  let meta = activeBundle.meta;

  const initialClock = getCurrentClock();
  const savedZone = userState.lastZone || '';
  const initialZoneId = zoneMap.has(savedZone) ? savedZone : allZones[0]?.id || 'guting';
  const state = {
    segmentId: activeSegment.id,
    dayIndex: initialClock.dayIndex,
    minutes: initialClock.minutes,
    openOnly: false,
    selectedStoreId: null,
    activeZoneId: initialZoneId,
    bookmarks: new Set(getActiveIds(userState.bookmarks)),
    visited: new Set(getActiveIds(userState.visited)),
    notes: getActiveNotesMap(userState.notes),
    checkins: getActiveCheckinsMap(userState),
    statusByStoreId: new Map(),
  };

  const getActiveZones = () => allZones;
  const getActiveStores = () => allStores;

  // Initialize 3D WebGL Street World
  const world = createStreetWorld(canvas, {});

  let labelsDirty = true;
  let lastAnchorHash = '';
  let worldActiveZoneId = null;
  let isBooted = false;
  let segmentSwitchToken = 0;
  let liveFeeds = null;
  let labelsRafId = null;

  function refreshVisitedPill() {
    hud.updateVisitedProgress(state.visited.size, ALL_LINES_TOTAL_STORES);
  }

  const userActions = createUserStateActions({
    state,
    getUserState: () => userState,
    setUserState: (next) => {
      userState = next;
    },
    onSyncUi: () => {
      refreshVisitedPill();
      labels.updateStatuses(state.statusByStoreId, state.bookmarks, state.visited);
      listDrawer.setCheckins?.(state.checkins);
      listDrawer.updateContext({
        statusByStoreId: state.statusByStoreId,
        bookmarks: state.bookmarks,
        visited: state.visited,
        selectedStoreId: state.selectedStoreId,
      });
      if (panel.isOpen() && state.selectedStoreId) {
        panel.syncUserState({
          isBookmarked: state.bookmarks.has(state.selectedStoreId),
          isVisited: state.visited.has(state.selectedStoreId),
          note: state.notes[state.selectedStoreId] || '',
          checkin: state.checkins.get(state.selectedStoreId) || null,
        });
      }
      if (bingoModal.isOpen()) {
        bingoModal.refresh(state.visited, state.checkins);
      }
      labelsDirty = true;
    },
    showToast,
  });

  function syncDrawerState() {
    const anyOpen = panel.isOpen() || listDrawer.isOpen();
    document.body.classList.toggle('drawer-open', anyOpen);
    hud.setListOpen(listDrawer.isOpen());

    if (backdropEl) {
      if (anyOpen) {
        backdropEl.hidden = false;
        requestAnimationFrame(() => backdropEl.classList.add('open'));
      } else {
        backdropEl.classList.remove('open');
        backdropEl.hidden = true;
      }
    }

    labelsDirty = true;
  }

  function pickRandomOpenStore(options = {}) {
    const res = randomizer.pick({
      stores: getActiveStores(),
      zoneMap,
      statusByStoreId: state.statusByStoreId,
      activeSegment,
      activeZoneId: state.activeZoneId,
      selectedStoreId: state.selectedStoreId,
      dayIndex: state.dayIndex,
      minutes: state.minutes,
      visited: state.visited,
      checkins: state.checkins,
      ...options,
    });
    if (!res.ok) {
      if (res.toast) showToast(res.toast);
      return;
    }
    selectAndOpenStore(res.store.id, {
      focusCamera: true,
      updateHash: true,
      randomMeta: res.randomMeta,
    });
    if (res.toast) showToast(res.toast);
  }

  function handleTransfer(transfer) {
    if (!transfer?.targetSegment) return;
    if (!segmentManager.hasSegment(transfer.targetSegment)) return;
    const targetSeg = segmentManager.getSegment(transfer.targetSegment);
    const lineCode = transfer.lineCode || targetSeg?.lineCode || '';
    switchSegment(transfer.targetSegment, {
      targetZoneId: transfer.targetZoneId || null,
      instant: true,
      silent: true,
    }).then(() => {
      showToast(
        `已轉乘至 ${targetSeg?.label || transfer.targetSegment}${lineCode ? `（${lineCode}）` : ''}`
      );
    });
  }

  async function jumpToZoneAcrossSegments({ zoneId, segmentId, openBingo = false } = {}) {
    if (!zoneId) return;
    const resolvedSegId = segmentId || segmentManager.findSegmentByZoneId(zoneId)?.id || state.segmentId;
    if (resolvedSegId && resolvedSegId !== state.segmentId) {
      await switchSegment(resolvedSegId, {
        targetZoneId: zoneId,
        openBingo,
        instant: true,
        silent: false,
      });
      return;
    }
    const z = zoneMap.get(zoneId);
    if (z) {
      state.activeZoneId = z.id;
      userActions.persistLastZone(z.id);
      hud.setActiveZone(z.id);
      world.focusZone(z.id, { instant: false });
      labelsDirty = true;
      if (openBingo) openBingoForZone(z.id);
    }
  }

  async function jumpToSearchResult(item) {
    if (!item) return;
    if (item.type === 'store') {
      const targetSegId = item.segmentId || state.segmentId;
      if (targetSegId !== state.segmentId) {
        await switchSegment(targetSegId, {
          targetStoreSlug: item.storeSlug || item.storeId,
          instant: true,
          silent: true,
        });
      } else if (item.storeId) {
        selectAndOpenStore(item.storeId, { focusCamera: true, updateHash: true });
      }
      return;
    }
    if (item.zoneId) {
      await jumpToZoneAcrossSegments({ zoneId: item.zoneId, segmentId: item.segmentId });
    }
  }

  const bingoModal = createBingoModal({
    onToast: showToast,
    onClose: () => {
      if (parseBingoFromHash()) clearStoreHash();
    },
  });

  function openBingoForZone(zoneId) {
    const targetZone = zoneMap.get(zoneId || state.activeZoneId) || allZones[0];
    if (!targetZone) return;
    if (panel.isOpen()) closeStorePanel({ keepHash: true });
    if (listDrawer.isOpen()) {
      listDrawer.close();
      syncDrawerState();
    }
    const zoneStores = allStores.filter((s) => s.zoneId === targetZone.id);
    setBingoHash(targetZone.id);
    bingoModal.open({
      zone: targetZone,
      stores: zoneStores,
      segment: activeSegment,
      visited: state.visited,
      checkins: state.checkins,
      onToggleStore: (storeId) => userActions.toggleVisited(storeId, { silent: true }),
      onCopyLink: async (zId) => {
        const shareUrl = `${window.location.origin}${window.location.pathname}#/bingo/${encodeURIComponent(zId)}`;
        const count = zoneStores.filter((s) => state.visited.has(s.id)).length;
        const text = `🎯 出站覓食賓果挑戰｜「${targetZone.name}」我已攻略 ${count}/${zoneStores.length} 家！換你來勾選看看 👉 ${shareUrl}`;
        const copied = await copyTextWithFallback(text, {
          useExecCommand: true,
          promptMessage: '請複製以下賓果挑戰連結：',
        });
        if (copied) showToast('🔗 已複製賓果挑戰連結，貼給朋友比比看！');
      },
    });
  }

  const welcomeModal = createWelcomeModal({
    onLocateNearest: async () => {
      const zones = await globalSearch.getAllZones();
      const res = await locateNearestZone(zones);
      if (!res.ok) {
        return { ok: false, message: res.error };
      }
      welcomeModal.close();
      await jumpToZoneAcrossSegments({ zoneId: res.zone.id, segmentId: res.segmentId });
      showToast(
        `📍 最近的站點：${res.zone.name}（${res.distanceLabel}）${res.isFarFromTaipei ? ' · 目前不在大台北地區' : ''}`
      );
      return {
        ok: true,
        zone: res.zone,
        segmentId: res.segmentId,
        distanceMeters: res.distanceMeters,
        message: `已定位到「${res.zone.name}」（${res.distanceLabel}）`,
      };
    },
    onSearch: async (query) => {
      const results = await globalSearch.search(query, { limit: 6 });
      return results.map((r) => ({
        ...r,
        name: r.title || r.zoneName,
      }));
    },
    onSelectResult: (item) => {
      welcomeModal.close();
      jumpToSearchResult(item);
    },
    onSelectZone: ({ zoneId, segmentId }) => {
      welcomeModal.close();
      jumpToZoneAcrossSegments({ zoneId, segmentId });
    },
  });

  function openWelcomeModal() {
    if (panel.isOpen()) closeStorePanel({ keepHash: false });
    if (listDrawer.isOpen()) {
      listDrawer.close();
      syncDrawerState();
    }
    welcomeModal.open();
    globalSearch.getAllZones().then((zs) => {
      if (zs?.length) welcomeModal.setZones(zs);
    });
  }

  // Initialize UI Controllers
  const hud = createHudController({
    onSegmentChange: (nextSegmentId) => {
      if (!nextSegmentId || nextSegmentId === state.segmentId) return;
      switchSegment(nextSegmentId, { instant: true, silent: false });
    },
    onTransfer: handleTransfer,
    onZoneJump: (zoneId) => {
      state.activeZoneId = zoneId;
      userActions.persistLastZone(zoneId);
      world.focusZone(zoneId, { instant: false });
      labelsDirty = true;
    },
    onDayChange: (dayIndex) => {
      state.dayIndex = dayIndex;
      applyTimeUpdate();
    },
    onMinutesChange: (minutes) => {
      state.minutes = minutes;
      applyTimeUpdate();
    },
    onResetNow: () => {
      const now = getCurrentClock();
      state.dayIndex = now.dayIndex;
      state.minutes = now.minutes;
      applyTimeUpdate();
      showToast(`已回到現在時間：${DAY_LABELS[now.dayIndex]} ${formatTime(now.minutes)}`);
    },
    onRandomPick: () => {
      randomizer.resetSkipped();
      const prefs = randomizer.getPrefs();
      pickRandomOpenStore({
        zoneOnly: true,
        targetZoneId: state.activeZoneId || null,
        priceTier: prefs.priceTier,
        category: prefs.category,
        skipCurrent: false,
      });
    },
    onToggleOpenOnly: () => {
      state.openOnly = !state.openOnly;
      hud.setOpenOnly(state.openOnly);
      labels.setOpenOnly(state.openOnly);
      world.setOpenOnly(state.openOnly);
      listDrawer.setOpenOnly(state.openOnly);
      labelsDirty = true;
      showToast(state.openOnly ? '● 只看營業中：休息中店家已半透明淡化' : '已顯示全部店家');
    },
    onVisitedClick: () => {
      const visitedInScope = getActiveStores().filter((s) => state.visited.has(s.id)).length;
      if (panel.isOpen()) closeStorePanel({ keepHash: false });
      listDrawer.open({ status: 'visited', zoneId: 'all' });
      syncDrawerState();
      if (visitedInScope === 0) {
        showToast('點任一家餐廳右上角 ✓ 打卡，或直接貼上備份碼還原！');
      }
    },
    onWelcomeClick: openWelcomeModal,
    onBingoClick: () => openBingoForZone(state.activeZoneId),
    onPassportClick: () => openPassportSummary(),
    onToggleList: () => {
      if (listDrawer.isOpen()) {
        listDrawer.close();
        syncDrawerState();
      } else {
        if (panel.isOpen()) closeStorePanel({ keepHash: false });
        listDrawer.open();
        syncDrawerState();
      }
    },
  });

  const labels = createLabelsController({
    svgEl: svgLeaders,
    labelsEl,
    onStoreClick: (storeId) => {
      selectAndOpenStore(storeId, { focusCamera: true, updateHash: true });
    },
    onZoneClick: (zoneId) => {
      state.activeZoneId = zoneId;
      hud.setActiveZone(zoneId);
      world.focusZone(zoneId, { instant: false });
    },
    onZoneBrowse: (zoneId) => {
      state.activeZoneId = zoneId;
      hud.setActiveZone(zoneId);
      world.focusZone(zoneId, { instant: false });
      if (panel.isOpen()) closeStorePanel({ keepHash: false });
      listDrawer.open({ zoneId });
      syncDrawerState();
    },
    onZoneCctv: (zoneId) => {
      hud.openCctvModal(zoneId);
    },
    onTransfer: handleTransfer,
    onStoreHover: () => {
      labelsDirty = true;
    },
  });

  const panel = createPanelController({
    el: panelEl,
    onClose: () => {
      closeStorePanel({ keepHash: false });
    },
    onToggleBookmark: userActions.toggleBookmark,
    onToggleVisited: userActions.toggleVisited,
    onSetVerdict: userActions.setVerdict,
    onIncrementVisit: userActions.incrementVisit,
    onChangeRandomMode: (mode) => {
      randomizer.resetSkipped();
      const prefs = randomizer.getPrefs();
      pickRandomOpenStore({
        zoneOnly: prefs.zoneOnly,
        targetZoneId: state.activeZoneId || null,
        priceTier: prefs.priceTier,
        category: prefs.category,
        mode,
        skipCurrent: false,
      });
    },
    onSaveNote: userActions.saveNote,
    onTagClick: (tag) => {
      closeStorePanel({ keepHash: false });
      listDrawer.open({ query: tag });
      syncDrawerState();
    },
    onCopyLink: async (store, shareText) => {
      const shareUrl = `${window.location.origin}${window.location.pathname}#/s/${encodeURIComponent(store.slug)}`;
      const payload = shareText || shareUrl;
      const copied = await copyTextWithFallback(payload, {
        useExecCommand: true,
        promptMessage: '請複製以下約飯推薦文案：',
        onBeforePrompt: () => setStoreHash(store.slug),
      });
      if (copied) {
        showToast('已複製約飯推薦，可直接貼到 LINE ✓');
      }
    },
    onRerollRandom: ({ zoneOnly, targetZoneId, priceTier, category, mode, skipCurrent } = {}) => {
      pickRandomOpenStore({ zoneOnly, targetZoneId, priceTier, category, mode, skipCurrent });
    },
  });

  const listDrawer = createListController({
    el: listDrawerEl,
    onClose: () => {
      listDrawer.close();
      syncDrawerState();
    },
    onSelectStore: (storeId) => {
      listDrawer.close();
      selectAndOpenStore(storeId, { focusCamera: true, updateHash: true });
    },
    onGlobalSearch: async (query) => {
      const results = await globalSearch.search(query, { limit: 14 });
      return results.filter((r) => r.segmentId !== state.segmentId).slice(0, 8);
    },
    onSelectGlobalResult: (item) => {
      listDrawer.close();
      syncDrawerState();
      jumpToSearchResult(item);
    },
    onCopyBackupCode: async () => {
      const copied = await copyTextWithFallback(userActions.exportCode(), {
        useExecCommand: false,
        promptMessage: '請複製以下本機備份碼：',
      });
      if (copied) showToast('📋 已複製本機備份碼（EB2:…）');
    },
    onImportBackupCode: (code) => {
      const res = userActions.importCode(code);
      if (!res.ok) {
        showToast(`⚠️ ${res.error || '備份碼還原失敗'}`);
        return false;
      }
      showToast(
        `✓ 已合併還原：已吃過 ${res.stats.visitedCount} 家・收藏 ${res.stats.bookmarkCount} 家・筆記 ${res.stats.noteCount} 筆`
      );
      return true;
    },
    onExportBackupJson: () => {
      const stamp = new Date().toISOString().slice(0, 10);
      downloadJsonFile(`exitbite-backup-${stamp}.json`, userActions.exportJson());
      showToast('💾 已下載 JSON 備份檔');
    },
    onImportBackupJson: (jsonStr) => {
      const res = userActions.importJson(jsonStr);
      if (!res.ok) {
        showToast(`⚠️ ${res.error || 'JSON 匯入失敗'}`);
        return false;
      }
      showToast(
        `✓ 已匯入 JSON：已吃過 ${res.stats.visitedCount} 家・收藏 ${res.stats.bookmarkCount} 家・筆記 ${res.stats.noteCount} 筆`
      );
      return true;
    },
    onOpenPassport: () => {
      listDrawer.close();
      syncDrawerState();
      openPassportSummary();
    },
  });

  function openPassportSummary() {
    if (panel.isOpen()) closeStorePanel({ keepHash: false });
    const allLines = computeAllLinesStats({
      visited: state.visited,
      checkins: state.checkins,
      segmentManager,
      storeById,
      activeSegment,
    });
    const payload = buildPassportPayload({
      activeSegment,
      activeZones: getActiveZones(),
      activeStores: getActiveStores(),
      zoneMap,
      state,
      userState,
      allLines,
    });
    hud.openPassportModal(payload, { onToast: showToast });
  }

  window.__EXITBITE_STORAGE__ = {
    loadUserState,
    exportBackupCode: userActions.exportCode,
    importBackupCode: userActions.importCode,
    exportBackupJson: userActions.exportJson,
    importBackupJson: userActions.importJson,
    reloadFromStorage: userActions.reloadFromStorage,
  };

  if (backdropEl) {
    backdropEl.addEventListener('click', () => {
      if (panel.isOpen()) closeStorePanel({ keepHash: false });
      if (listDrawer.isOpen()) listDrawer.close();
      syncDrawerState();
    });
  }

  function closeStorePanel({ keepHash = false } = {}) {
    panel.close();
    state.selectedStoreId = null;
    world.setSelectedStore(null);
    labels.setSelected(null);
    listDrawer.updateContext({ selectedStoreId: null });
    if (!keepHash) clearStoreHash();
    syncDrawerState();
  }

  function selectAndOpenStore(
    storeId,
    { focusCamera = true, updateHash = true, instant = false, randomMeta = null } = {}
  ) {
    const store = storeById.get(storeId);
    if (!store) return;

    if (listDrawer.isOpen()) {
      listDrawer.close();
    }

    state.selectedStoreId = store.id;
    state.activeZoneId = store.zoneId;
    if (isBooted) userActions.persistLastZone(store.zoneId);
    hud.setActiveZone(store.zoneId);
    world.setSelectedStore(store.id);
    labels.setSelected(store.id);

    if (focusCamera) {
      world.focusStore(store.id, { instant });
    }

    const status =
      state.statusByStoreId.get(store.id) ||
      getStoreStatus(store, state.dayIndex, state.minutes);

    panel.open({
      store,
      zone: zoneMap.get(store.zoneId),
      status,
      dayIndex: state.dayIndex,
      minutes: state.minutes,
      isBookmarked: state.bookmarks.has(store.id),
      isVisited: state.visited.has(store.id),
      note: state.notes[store.id] || '',
      checkin: state.checkins.get(store.id) || null,
      randomMeta,
    });

    listDrawer.updateContext({ selectedStoreId: store.id });
    if (updateHash) setStoreHash(store.slug);
    syncDrawerState();
  }

  function applyTimeUpdate() {
    const activeStores = getActiveStores();
    const period = getDayPeriod(state.minutes);
    const weather = getWeatherForTime(state.dayIndex, state.minutes);

    document.documentElement.dataset.theme = period.isNight ? 'night' : 'day';

    let openCount = 0;
    const nextMap = new Map();
    for (const store of activeStores) {
      const st = getStoreStatus(store, state.dayIndex, state.minutes);
      nextMap.set(store.id, st);
      if (st.isOpen) openCount += 1;
    }
    state.statusByStoreId = nextMap;

    world.setTime(state.dayIndex, state.minutes, weather);

    hud.updateClockAndStatus({
      dayIndex: state.dayIndex,
      minutes: state.minutes,
      period,
      weather,
      openCount,
      totalCount: activeStores.length,
    });

    labels.updateStatuses(state.statusByStoreId, state.bookmarks, state.visited);
    refreshVisitedPill();

    const openStoreId = panel.getOpenStoreId();
    if (openStoreId) {
      panel.refreshTime({
        dayIndex: state.dayIndex,
        minutes: state.minutes,
        status: state.statusByStoreId.get(openStoreId),
      });
    }

    listDrawer.updateContext({
      statusByStoreId: state.statusByStoreId,
      bookmarks: state.bookmarks,
      visited: state.visited,
      selectedStoreId: state.selectedStoreId,
    });

    labelsDirty = true;
  }

  function rebuildActiveSegment({
    preserveZone = true,
    targetZoneId = null,
    skipFocus = false,
    instant = false,
    resetCamera = false,
  } = {}) {
    const activeZones = getActiveZones();
    const activeStores = getActiveStores();
    const preferredZoneId =
      targetZoneId && zoneMap.has(targetZoneId)
        ? targetZoneId
        : preserveZone && activeZones.some((z) => z.id === state.activeZoneId)
          ? state.activeZoneId
          : activeZones[0]?.id;
    worldActiveZoneId = null;

    if (state.selectedStoreId && !storeById.has(state.selectedStoreId)) {
      closeStorePanel({ keepHash: false });
    }

    hud.setMeta(meta);
    hud.setSegments(segmentManager.segmentsList, activeSegment.id);
    hud.setZones(activeSegment, activeZones);
    labels.setData({ zones: activeZones, stores: activeStores });
    listDrawer.setData({ zones: activeZones, stores: activeStores });
    listDrawer.setCheckins?.(state.checkins);

    world.buildStreet({
      zones: activeZones,
      stores: activeStores,
      lineColor: activeSegment?.lineColor || '#008659',
      resetCamera,
    });

    applyTimeUpdate();
    world.setOpenOnly(state.openOnly);

    if (state.selectedStoreId && storeById.has(state.selectedStoreId)) {
      world.setSelectedStore(state.selectedStoreId);
      labels.setSelected(state.selectedStoreId);
    }

    if (!skipFocus && preferredZoneId) {
      state.activeZoneId = preferredZoneId;
      hud.setActiveZone(preferredZoneId);
      world.focusZone(preferredZoneId, { instant });
    }

    labelsDirty = true;
  }

  async function switchSegment(
    nextSegmentId,
    { targetZoneId = null, targetStoreSlug = null, openBingo = false, instant = true, silent = false } = {}
  ) {
    if (!segmentManager.hasSegment(nextSegmentId)) return;
    const token = ++segmentSwitchToken;
    const wasCached = segmentManager.isCached(nextSegmentId);
    const nextSegMeta = segmentManager.getSegment(nextSegmentId);

    if (!wasCached && !silent) {
      showToast(`正在載入「${nextSegMeta.label}」街景…`);
    }

    let bundle;
    try {
      bundle = await segmentManager.loadSegmentData(nextSegmentId);
    } catch (err) {
      console.error('[exitbite] Failed to switch segment:', err);
      showToast('切換區段失敗，請稍後再試');
      return;
    }

    if (token !== segmentSwitchToken) return;

    const keepHash = Boolean(targetZoneId || targetStoreSlug || openBingo);
    if (panel.isOpen()) closeStorePanel({ keepHash });
    if (listDrawer.isOpen()) {
      listDrawer.close();
      syncDrawerState();
    }

    activeSegment = bundle.segment;
    allZones = bundle.allZones;
    zoneMap = bundle.zoneMap;
    allStores = bundle.allStores;
    storeById = bundle.storeById;
    storeBySlug = bundle.storeBySlug;
    meta = bundle.meta;
    state.segmentId = activeSegment.id;
    state.selectedStoreId = null;
    randomizer.resetSkipped();
    persistLastSegment(activeSegment.id);

    const targetStore = targetStoreSlug
      ? storeBySlug.get(targetStoreSlug) || storeById.get(targetStoreSlug) || null
      : null;

    rebuildActiveSegment({
      preserveZone: false,
      targetZoneId: targetZoneId || null,
      skipFocus: Boolean(targetStore),
      instant,
      resetCamera: true,
    });

    if (targetStore) {
      selectAndOpenStore(targetStore.id, { focusCamera: true, updateHash: false, instant });
    } else if (state.activeZoneId) {
      userActions.persistLastZone(state.activeZoneId);
      if (openBingo) openBingoForZone(state.activeZoneId);
    }

    liveFeeds?.refreshYouBike({ force: true });

    if (!silent) {
      showToast(
        `已切換至：${activeSegment.label}${activeSegment.shortLabel ? `（${activeSegment.shortLabel}）` : ''}`
      );
    }
  }

  // Bind 3D World click & camera events
  world.onStoreClick((storeId) => {
    if (storeId) {
      selectAndOpenStore(storeId, { focusCamera: true, updateHash: true });
    }
  });

  world.onZoneClick((zoneId) => {
    if (zoneId) {
      state.activeZoneId = zoneId;
      userActions.persistLastZone(zoneId);
      hud.setActiveZone(zoneId);
      world.focusZone(zoneId, { instant: false });
    }
  });

  world.onCameraMove((payload) => {
    labelsDirty = true;
    if (payload?.activeZoneId) {
      worldActiveZoneId = payload.activeZoneId;
      if (isBooted && worldActiveZoneId !== state.activeZoneId) {
        state.activeZoneId = worldActiveZoneId;
        userActions.persistLastZone(worldActiveZoneId);
        hud.setActiveZone(worldActiveZoneId);
      }
    }
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    const tag = e.target?.tagName;
    const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

    if (e.key === 'Escape') {
      if (bingoModal.isOpen()) {
        bingoModal.close();
      } else if (welcomeModal.isOpen()) {
        welcomeModal.close();
      } else if (hud.isPassportModalOpen()) {
        hud.closePassportModal();
      } else if (hud.isCctvModalOpen()) {
        hud.closeCctvModal();
      } else if (hud.isCriteriaModalOpen()) {
        hud.closeCriteriaModal();
      } else if (panel.isOpen()) {
        closeStorePanel({ keepHash: false });
      } else if (listDrawer.isOpen()) {
        listDrawer.close();
        syncDrawerState();
      }
      return;
    }

    if (!isTyping && e.key === '/') {
      e.preventDefault();
      if (panel.isOpen()) closeStorePanel({ keepHash: false });
      listDrawer.open();
      syncDrawerState();
      listDrawer.focusSearch();
    }
  });

  function focusDeepLinkedZone(zone, { instant = false } = {}) {
    if (!zone) return;
    if (panel.isOpen()) closeStorePanel({ keepHash: true });
    state.activeZoneId = zone.id;
    if (isBooted) userActions.persistLastZone(zone.id);
    hud.setActiveZone(zone.id);
    world.focusZone(zone.id, { instant });
    labelsDirty = true;
  }

  // Hash routing (#/s/<slug>, #/z/<zoneId>, #/bingo/<zoneId>) with cross-segment auto-switch
  const unbindHashRouting = bindHashRouting({
    segmentManager,
    getActiveContext: () => ({
      segmentId: state.segmentId,
      selectedStoreId: state.selectedStoreId,
      storeBySlug,
      storeById,
      zoneMap,
    }),
    onSelectStore: (storeId) => {
      selectAndOpenStore(storeId, { focusCamera: true, updateHash: false });
    },
    onFocusZone: (zone) => {
      focusDeepLinkedZone(zone, { instant: false });
    },
    onOpenBingo: (zone) => {
      focusDeepLinkedZone(zone, { instant: false });
      openBingoForZone(zone.id);
    },
    onSwitchSegment: switchSegment,
    onClearSelection: () => {
      if (panel.isOpen()) closeStorePanel({ keepHash: true });
      if (bingoModal.isOpen()) bingoModal.close();
    },
  });

  // Resize handler
  window.addEventListener('resize', () => {
    world.resize();
    labels.invalidateSizes();
    labelsDirty = true;
  });

  // Initial setup
  const deepLinkedStore = initialSlug
    ? storeBySlug.get(initialSlug) || storeById.get(initialSlug)
    : null;
  const deepLinkedBingoZone = initialBingoZoneId ? zoneMap.get(initialBingoZoneId) || null : null;
  const deepLinkedZone = initialHashZoneId ? zoneMap.get(initialHashZoneId) || null : null;

  if (deepLinkedBingoZone) {
    state.activeZoneId = deepLinkedBingoZone.id;
  } else if (deepLinkedZone) {
    state.activeZoneId = deepLinkedZone.id;
  }

  rebuildActiveSegment({
    preserveZone: true,
    targetZoneId: deepLinkedBingoZone?.id || deepLinkedZone?.id || null,
    skipFocus: Boolean(deepLinkedStore || deepLinkedZone || deepLinkedBingoZone),
    instant: true,
    resetCamera: true,
  });
  isBooted = true;

  // Non-blocking Live Neighborhood feeds: Open-Meteo real Taipei weather + YouBike 2.0
  liveFeeds = startLiveFeeds({
    getZones: () => allZones,
    onWeatherUpdated: () => applyTimeUpdate(),
    onYouBikeUpdated: (ybMap) => {
      labels.updateYouBike(ybMap);
      world.setYouBikeData(ybMap);
      labelsDirty = true;
    },
  });

  if (deepLinkedStore) {
    selectAndOpenStore(deepLinkedStore.id, { focusCamera: true, updateHash: false, instant: true });
  } else if (deepLinkedBingoZone) {
    focusDeepLinkedZone(deepLinkedBingoZone, { instant: true });
    openBingoForZone(deepLinkedBingoZone.id);
  } else if (deepLinkedZone) {
    focusDeepLinkedZone(deepLinkedZone, { instant: true });
  } else if (welcomeModal.shouldAutoOpen()) {
    openWelcomeModal();
  }

  initOnboardingHint(onboardingHintEl);

  // Register lightweight offline Service Worker
  if (
    'serviceWorker' in navigator &&
    (window.location.protocol === 'http:' || window.location.protocol === 'https:')
  ) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  // Smooth 60fps label & SVG leader line synchronization loop (pauses cleanly in background tabs!)
  function syncLabelsFrame() {
    if (document.hidden) {
      labelsRafId = null;
      return;
    }
    const anchors = world.getProjectedAnchors();
    const fp = computeAnchorFingerprint(anchors);
    if (labelsDirty || fp !== lastAnchorHash) {
      labelsDirty = false;
      lastAnchorHash = fp;
      const drawerOpen = panel.isOpen() || listDrawer.isOpen();
      const { closestZoneId } = labels.render(anchors, { drawerOpen });
      const resolvedZone = worldActiveZoneId || closestZoneId;
      if (resolvedZone && resolvedZone !== state.activeZoneId) {
        state.activeZoneId = resolvedZone;
        hud.setActiveZone(resolvedZone);
      }
    }
    labelsRafId = requestAnimationFrame(syncLabelsFrame);
  }
  function handleVisibilityChange() {
    if (!document.hidden && labelsRafId === null) {
      labelsDirty = true;
      labelsRafId = requestAnimationFrame(syncLabelsFrame);
    }
  }
  document.addEventListener('visibilitychange', handleVisibilityChange);
  labelsRafId = requestAnimationFrame(syncLabelsFrame);

  // Reveal scene once first render pass settles
  window.__ROOSEVELT_WORLD__ = world;
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      if (loadingEl) loadingEl.classList.add('is-hidden');
    });
  });

  // Cleanup on unload
  window.addEventListener('beforeunload', () => {
    if (labelsRafId !== null) {
      cancelAnimationFrame(labelsRafId);
      labelsRafId = null;
    }
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    userActions.flushPersistLastZone();
    unbindHashRouting();
    liveFeeds?.dispose();
    world.dispose();
  });
}

init();
