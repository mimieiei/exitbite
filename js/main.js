/**
 * 出站覓食 ExitBite — Main App Wiring & Single-Source-of-Truth State Orchestrator
 */

import {
  DAY_LABELS,
  getStoreStatus,
  getDayPeriod,
  formatTime,
  getTaipeiNow,
} from './core/clock.js?v=2026.12.31-1';
import {
  loadUserState,
  saveUserState,
  getActiveIds,
  getActiveNotesMap,
  getActiveCheckinsMap,
  exportBackupCode,
  importBackupCode,
  exportBackupJson,
  importBackupJson,
} from './core/storage.js?v=2026.12.31-1';
import { getWeatherForTime } from './core/weather.js?v=2026.12.31-1';
import { createStreetWorld } from './street/world.js?v=2026.12.31-1';
import { createHudController } from './ui/hud.js?v=2026.12.31-1';
import { createLabelsController } from './ui/labels.js?v=2026.12.31-1';
import { createPanelController } from './ui/panel.js?v=2026.12.31-1';
import { createListController } from './ui/list.js?v=2026.12.31-1';
import { createSegmentManager, persistLastSegment } from './app/segments.js?v=2026.12.31-1';
import {
  parseSlugFromHash,
  parseZoneFromHash,
  setStoreHash,
  clearStoreHash,
  bindHashRouting,
} from './app/router.js?v=2026.12.31-1';
import { createStoreRandomizer } from './app/randomizer.js?v=2026.12.31-1';
import { createToaster, copyTextWithFallback, downloadJsonFile } from './app/share.js?v=2026.12.31-1';
import { startLiveFeeds, initOnboardingHint } from './app/feeds.js?v=2026.12.31-1';

let userState = loadUserState();

const LAST_ZONE_DEBOUNCE_MS = 500;
let persistLastZoneTimer = null;
let pendingLastZone = null;

function flushPersistLastZone() {
  if (persistLastZoneTimer) {
    clearTimeout(persistLastZoneTimer);
    persistLastZoneTimer = null;
  }
  if (pendingLastZone && pendingLastZone !== userState.lastZone) {
    const zoneId = pendingLastZone;
    pendingLastZone = null;
    userState = saveUserState({ ...userState, lastZone: zoneId });
  } else {
    pendingLastZone = null;
  }
}

function persistLastZone(zoneId) {
  if (!zoneId) return;
  const nextZone = String(zoneId);
  if (nextZone === userState.lastZone && !pendingLastZone) return;
  pendingLastZone = nextZone;
  if (persistLastZoneTimer) clearTimeout(persistLastZoneTimer);
  persistLastZoneTimer = setTimeout(flushPersistLastZone, LAST_ZONE_DEBOUNCE_MS);
}

function getCurrentClock() {
  const { day, minutes: rawMinutes } = getTaipeiNow();
  const minutes = Math.min(1435, Math.floor(rawMinutes / 5) * 5);
  return { dayIndex: day, minutes };
}

function getTaipeiDateDot() {
  const { dateStr } = getTaipeiNow();
  return String(dateStr || '').replace(/-/g, '.');
}

const ALL_LINES_CONFIG = [
  { code: 'G', label: '綠線', color: '#008659', total: 468 },
  { code: 'BR', label: '文湖線', color: '#c48c31', total: 393 },
  { code: 'BL', label: '板南線', color: '#0070bd', total: 181 },
];
const ALL_LINES_TOTAL_STORES = ALL_LINES_CONFIG.reduce((sum, l) => sum + l.total, 0);
const ALL_LINES_TOTAL_ZONES = 63;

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

  // Determine initial segment from deep-link hash, saved segment, or manifest default
  const initialSlug = parseSlugFromHash();
  const initialHashZoneId = !initialSlug ? parseZoneFromHash() : null;
  const initialSegmentId = segmentManager.resolveInitialSegmentId({
    initialSlug,
    initialHashZoneId,
  });

  let activeBundle;
  try {
    activeBundle = await segmentManager.loadSegmentData(initialSegmentId);
    // If a store slug didn't match a prefix and wasn't in initial segment, search other segments lazily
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

  function getActiveZones() {
    return allZones;
  }

  function getActiveStores() {
    return allStores;
  }

  function computeAllLinesStats() {
    const lineVisited = { G: 0, BR: 0, BL: 0 };
    for (const id of state.visited) {
      const seg = segmentManager.findSegmentByStoreHint(id);
      const code = seg?.lineCode || (storeById.has(id) ? activeSegment?.lineCode : null);
      if (code && code in lineVisited) {
        lineVisited[code] += 1;
      }
    }
    const lineStats = ALL_LINES_CONFIG.map((cfg) => ({
      code: cfg.code,
      label: cfg.label,
      color: cfg.color,
      visited: lineVisited[cfg.code] || 0,
      total: cfg.total,
    }));
    let revisitCount = 0;
    for (const rec of state.checkins.values()) {
      if (rec?.verdict === 'revisit') revisitCount += 1;
    }
    return {
      totalStores: ALL_LINES_TOTAL_STORES,
      totalZones: ALL_LINES_TOTAL_ZONES,
      visitedCount: state.visited.size,
      revisitCount,
      lineStats,
    };
  }

  function refreshVisitedPill() {
    hud.updateVisitedProgress(state.visited.size, ALL_LINES_TOTAL_STORES);
  }

  function syncUiFromUserState(nextUserState) {
    userState = nextUserState;
    state.bookmarks = new Set(getActiveIds(userState.bookmarks));
    state.visited = new Set(getActiveIds(userState.visited));
    state.notes = getActiveNotesMap(userState.notes);
    state.checkins = getActiveCheckinsMap(userState);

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
    labelsDirty = true;
  }

  // Initialize 3D WebGL Street World
  const world = createStreetWorld(canvas, {});

  let labelsDirty = true;
  let lastAnchorHash = '';
  let worldActiveZoneId = null;
  let isBooted = false;
  let segmentSwitchToken = 0;
  let liveFeeds = null;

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

  // Initialize UI Controllers
  const hud = createHudController({
    onSegmentChange: (nextSegmentId) => {
      if (!nextSegmentId || nextSegmentId === state.segmentId) return;
      switchSegment(nextSegmentId, { instant: true, silent: false });
    },
    onTransfer: handleTransfer,
    onZoneJump: (zoneId) => {
      state.activeZoneId = zoneId;
      persistLastZone(zoneId);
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
      const activeStores = getActiveStores();
      const visitedInScope = activeStores.filter((s) => state.visited.has(s.id)).length;
      if (panel.isOpen()) closeStorePanel({ keepHash: false });
      listDrawer.open({ status: 'visited', zoneId: 'all' });
      syncDrawerState();
      if (visitedInScope === 0) {
        showToast('點任一家餐廳右上角 ✓ 打卡，或直接貼上備份碼還原！');
      }
    },
    onPassportClick: () => {
      openPassportSummary();
    },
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
    onToggleBookmark: (storeId) => {
      const nextFav = !state.bookmarks.has(storeId);
      const nextBookmarks = { ...(userState.bookmarks || {}) };
      if (nextFav) {
        state.bookmarks.add(storeId);
        nextBookmarks[storeId] = { ts: Date.now() };
        showToast('已加入我的收藏 ♥');
      } else {
        state.bookmarks.delete(storeId);
        nextBookmarks[storeId] = { ts: Date.now(), deleted: true };
        showToast('已從收藏名單移除');
      }
      userState = saveUserState({ ...userState, bookmarks: nextBookmarks });
      labels.updateStatuses(state.statusByStoreId, state.bookmarks, state.visited);
      listDrawer.updateContext({
        statusByStoreId: state.statusByStoreId,
        bookmarks: state.bookmarks,
        visited: state.visited,
        selectedStoreId: state.selectedStoreId,
      });
      labelsDirty = true;
      return nextFav;
    },
    onToggleVisited: (storeId) => {
      let nextVisited = false;
      const now = Date.now();
      const nextVisitedMap = { ...(userState.visited || {}) };
      const nextCheckinsMap = { ...(userState.checkins || {}) };
      if (state.visited.has(storeId)) {
        state.visited.delete(storeId);
        nextVisitedMap[storeId] = { ts: now, deleted: true };
        nextCheckinsMap[storeId] = { ts: now, deleted: true };
        showToast('已取消吃過打卡');
      } else {
        state.visited.add(storeId);
        nextVisitedMap[storeId] = { ts: now };
        const prev = nextCheckinsMap[storeId];
        nextCheckinsMap[storeId] = {
          verdict: prev && !prev.deleted ? prev.verdict ?? null : null,
          count: prev && !prev.deleted && prev.count >= 1 ? prev.count : 1,
          lastDate: getTaipeiDateDot(),
          ts: now,
        };
        nextVisited = true;
      }
      userState = saveUserState({
        ...userState,
        visited: nextVisitedMap,
        checkins: nextCheckinsMap,
      });
      state.checkins = getActiveCheckinsMap(userState);
      refreshVisitedPill();
      if (nextVisited) {
        showToast(`✓ 已打卡吃過！全線累計 ${state.visited.size} / ${ALL_LINES_TOTAL_STORES} 家`);
      }
      labels.updateStatuses(state.statusByStoreId, state.bookmarks, state.visited);
      listDrawer.setCheckins?.(state.checkins);
      listDrawer.updateContext({
        statusByStoreId: state.statusByStoreId,
        bookmarks: state.bookmarks,
        visited: state.visited,
        selectedStoreId: state.selectedStoreId,
      });
      if (panel.isOpen() && state.selectedStoreId === storeId) {
        panel.syncUserState({
          isBookmarked: state.bookmarks.has(storeId),
          isVisited: state.visited.has(storeId),
          note: state.notes[storeId] || '',
          checkin: state.checkins.get(storeId) || null,
        });
      }
      labelsDirty = true;
      return nextVisited;
    },
    onSetVerdict: (storeId, verdict) => {
      if (!storeId) return;
      const now = Date.now();
      const nextVerdict = ['revisit', 'good', 'avoid'].includes(verdict) ? verdict : null;
      const nextVisitedMap = { ...(userState.visited || {}) };
      const nextCheckinsMap = { ...(userState.checkins || {}) };
      state.visited.add(storeId);
      if (!nextVisitedMap[storeId] || nextVisitedMap[storeId].deleted) {
        nextVisitedMap[storeId] = { ts: now };
      }
      const existing = state.checkins.get(storeId);
      nextCheckinsMap[storeId] = {
        verdict: nextVerdict,
        count: existing?.count >= 1 ? existing.count : 1,
        lastDate: existing?.lastDate || getTaipeiDateDot(),
        ts: now,
      };
      userState = saveUserState({
        ...userState,
        visited: nextVisitedMap,
        checkins: nextCheckinsMap,
      });
      state.checkins = getActiveCheckinsMap(userState);
      refreshVisitedPill();
      listDrawer.setCheckins?.(state.checkins);
      listDrawer.updateContext({
        statusByStoreId: state.statusByStoreId,
        bookmarks: state.bookmarks,
        visited: state.visited,
        selectedStoreId: state.selectedStoreId,
      });
      if (panel.isOpen() && state.selectedStoreId === storeId) {
        panel.syncUserState({
          isBookmarked: state.bookmarks.has(storeId),
          isVisited: state.visited.has(storeId),
          note: state.notes[storeId] || '',
          checkin: state.checkins.get(storeId) || null,
        });
      }
      const toastMap = {
        revisit: '🔥 已標記「必回訪」',
        good: '👍 已標記「還不錯」',
        avoid: '💣 已加入「個人避雷」（隨機抽籤將自動排除）',
      };
      showToast(nextVerdict ? toastMap[nextVerdict] : '已清除評價標記');
    },
    onIncrementVisit: (storeId) => {
      if (!storeId) return;
      const now = Date.now();
      const nextVisitedMap = { ...(userState.visited || {}) };
      const nextCheckinsMap = { ...(userState.checkins || {}) };
      state.visited.add(storeId);
      if (!nextVisitedMap[storeId] || nextVisitedMap[storeId].deleted) {
        nextVisitedMap[storeId] = { ts: now };
      }
      const existing = state.checkins.get(storeId);
      const nextCount = (existing?.count >= 1 ? existing.count : 1) + 1;
      nextCheckinsMap[storeId] = {
        verdict: existing?.verdict ?? null,
        count: nextCount,
        lastDate: getTaipeiDateDot(),
        ts: now,
      };
      userState = saveUserState({
        ...userState,
        visited: nextVisitedMap,
        checkins: nextCheckinsMap,
      });
      state.checkins = getActiveCheckinsMap(userState);
      refreshVisitedPill();
      listDrawer.setCheckins?.(state.checkins);
      listDrawer.updateContext({
        statusByStoreId: state.statusByStoreId,
        bookmarks: state.bookmarks,
        visited: state.visited,
        selectedStoreId: state.selectedStoreId,
      });
      if (panel.isOpen() && state.selectedStoreId === storeId) {
        panel.syncUserState({
          isBookmarked: state.bookmarks.has(storeId),
          isVisited: state.visited.has(storeId),
          note: state.notes[storeId] || '',
          checkin: state.checkins.get(storeId) || null,
        });
      }
      showToast(`🎉 已記錄第 ${nextCount} 訪！`);
    },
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
    onSaveNote: (storeId, noteText) => {
      const trimmed = String(noteText || '').trim();
      const nextNotes = { ...(userState.notes || {}) };
      if (trimmed) {
        state.notes[storeId] = trimmed;
        nextNotes[storeId] = { text: trimmed, ts: Date.now() };
      } else {
        delete state.notes[storeId];
        nextNotes[storeId] = { ts: Date.now(), deleted: true };
      }
      userState = saveUserState({ ...userState, notes: nextNotes });
    },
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
    onCopyBackupCode: async () => {
      const code = exportBackupCode(userState);
      const copied = await copyTextWithFallback(code, {
        useExecCommand: false,
        promptMessage: '請複製以下本機備份碼：',
      });
      if (copied) {
        showToast('📋 已複製本機備份碼（EB2:…）');
      }
    },
    onImportBackupCode: (code) => {
      const res = importBackupCode(code, userState);
      if (!res.ok) {
        showToast(`⚠️ ${res.error || '備份碼還原失敗'}`);
        return false;
      }
      syncUiFromUserState(res.state);
      showToast(
        `✓ 已合併還原：已吃過 ${res.stats.visitedCount} 家・收藏 ${res.stats.bookmarkCount} 家・筆記 ${res.stats.noteCount} 筆`
      );
      return true;
    },
    onExportBackupJson: () => {
      const stamp = new Date().toISOString().slice(0, 10);
      downloadJsonFile(`exitbite-backup-${stamp}.json`, exportBackupJson(userState));
      showToast('💾 已下載 JSON 備份檔');
    },
    onImportBackupJson: (jsonStr) => {
      const res = importBackupJson(jsonStr, userState);
      if (!res.ok) {
        showToast(`⚠️ ${res.error || 'JSON 匯入失敗'}`);
        return false;
      }
      syncUiFromUserState(res.state);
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
    const activeZones = getActiveZones();
    const activeStores = getActiveStores();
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

    const allLines = computeAllLinesStats();

    if (panel.isOpen()) closeStorePanel({ keepHash: false });
    hud.openPassportModal(
      {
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
      },
      { onToast: showToast }
    );
  }

  window.__EXITBITE_STORAGE__ = {
    loadUserState,
    exportBackupCode: () => exportBackupCode(userState),
    importBackupCode: (code) => {
      const res = importBackupCode(code, userState);
      if (res.ok) syncUiFromUserState(res.state);
      return res;
    },
    exportBackupJson: () => exportBackupJson(userState),
    importBackupJson: (jsonStr) => {
      const res = importBackupJson(jsonStr, userState);
      if (res.ok) syncUiFromUserState(res.state);
      return res;
    },
    reloadFromStorage: () => {
      syncUiFromUserState(loadUserState());
      return userState;
    },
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
    if (isBooted) persistLastZone(store.zoneId);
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
    { targetZoneId = null, targetStoreSlug = null, instant = true, silent = false } = {}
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

    const keepHash = Boolean(targetZoneId || targetStoreSlug);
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
      persistLastZone(state.activeZoneId);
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
      persistLastZone(zoneId);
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
        persistLastZone(worldActiveZoneId);
        hud.setActiveZone(worldActiveZoneId);
      }
    }
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    const tag = e.target?.tagName;
    const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

    if (e.key === 'Escape') {
      if (hud.isPassportModalOpen()) {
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
    if (isBooted) persistLastZone(zone.id);
    hud.setActiveZone(zone.id);
    world.focusZone(zone.id, { instant });
    labelsDirty = true;
  }

  // Hash routing (#/s/<slug> and #/z/<zoneId>, with cross-segment auto-switch)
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
    onSwitchSegment: switchSegment,
    onClearSelection: () => {
      if (panel.isOpen()) closeStorePanel({ keepHash: true });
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
  const deepLinkedZone = initialHashZoneId ? zoneMap.get(initialHashZoneId) || null : null;

  if (deepLinkedZone) {
    state.activeZoneId = deepLinkedZone.id;
  }

  rebuildActiveSegment({
    preserveZone: true,
    targetZoneId: deepLinkedZone?.id || null,
    skipFocus: Boolean(deepLinkedStore || deepLinkedZone),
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
  } else if (deepLinkedZone) {
    focusDeepLinkedZone(deepLinkedZone, { instant: true });
  }

  initOnboardingHint(onboardingHintEl);

  // Register lightweight offline Service Worker
  if (
    'serviceWorker' in navigator &&
    (window.location.protocol === 'http:' || window.location.protocol === 'https:')
  ) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  // Smooth 60fps label & SVG leader line synchronization loop
  function syncLabelsFrame() {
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
    requestAnimationFrame(syncLabelsFrame);
  }
  requestAnimationFrame(syncLabelsFrame);

  // Reveal scene once first render pass settles
  window.__ROOSEVELT_WORLD__ = world;
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      if (loadingEl) loadingEl.classList.add('is-hidden');
    });
  });

  // Cleanup on unload
  window.addEventListener('beforeunload', () => {
    flushPersistLastZone();
    unbindHashRouting();
    liveFeeds?.dispose();
    world.dispose();
  });
}

init();
