/**
 * ExitBite User State Actions & Cross-Line Stats
 * - Single source of truth for bookmarks, visited check-ins, verdicts, visit counts, notes,
 *   debounced lastZone persistence, and EB2/JSON backup/restore.
 * - Shared by Store Panel, List Drawer, and Station Bingo Modal.
 */

import { getTaipeiNow } from '../core/clock.js?v=2027.01.02-1';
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
} from '../core/storage.js?v=2027.01.02-1';

export const ALL_LINES_CONFIG = [
  { code: 'G', label: '綠線', color: '#008659', total: 468 },
  { code: 'BR', label: '文湖線', color: '#c48c31', total: 393 },
  { code: 'BL', label: '板南線', color: '#0070bd', total: 181 },
];
export const ALL_LINES_TOTAL_STORES = ALL_LINES_CONFIG.reduce((sum, l) => sum + l.total, 0);
export const ALL_LINES_TOTAL_ZONES = 63;

const LAST_ZONE_DEBOUNCE_MS = 500;

export function getTaipeiDateDot() {
  const { dateStr } = getTaipeiNow();
  return String(dateStr || '').replace(/-/g, '.');
}

export function computeAllLinesStats({ visited, checkins, segmentManager, storeById, activeSegment }) {
  const lineVisited = { G: 0, BR: 0, BL: 0 };
  for (const id of visited) {
    const seg = segmentManager.findSegmentByStoreHint(id);
    const code = seg?.lineCode || (storeById?.has(id) ? activeSegment?.lineCode : null);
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
  for (const rec of checkins.values()) {
    if (rec?.verdict === 'revisit') revisitCount += 1;
  }
  return {
    totalStores: ALL_LINES_TOTAL_STORES,
    totalZones: ALL_LINES_TOTAL_ZONES,
    visitedCount: visited.size,
    revisitCount,
    lineStats,
  };
}

export function createUserStateActions({
  state,
  getUserState,
  setUserState,
  onSyncUi,
  showToast,
}) {
  let persistLastZoneTimer = null;
  let pendingLastZone = null;

  function flushPersistLastZone() {
    if (persistLastZoneTimer) {
      clearTimeout(persistLastZoneTimer);
      persistLastZoneTimer = null;
    }
    const cur = getUserState();
    if (pendingLastZone && pendingLastZone !== cur.lastZone) {
      const zoneId = pendingLastZone;
      pendingLastZone = null;
      setUserState(saveUserState({ ...cur, lastZone: zoneId }));
    } else {
      pendingLastZone = null;
    }
  }

  function persistLastZone(zoneId) {
    if (!zoneId) return;
    const nextZone = String(zoneId);
    if (nextZone === getUserState().lastZone && !pendingLastZone) return;
    pendingLastZone = nextZone;
    if (persistLastZoneTimer) clearTimeout(persistLastZoneTimer);
    persistLastZoneTimer = setTimeout(flushPersistLastZone, LAST_ZONE_DEBOUNCE_MS);
  }

  function commitAndSync(nextRawState) {
    const saved = saveUserState(nextRawState);
    syncFromUserState(saved);
    return saved;
  }

  function syncFromUserState(nextUserState) {
    setUserState(nextUserState);
    state.bookmarks = new Set(getActiveIds(nextUserState.bookmarks));
    state.visited = new Set(getActiveIds(nextUserState.visited));
    state.notes = getActiveNotesMap(nextUserState.notes);
    state.checkins = getActiveCheckinsMap(nextUserState);
    onSyncUi?.();
  }

  function toggleBookmark(storeId) {
    const cur = getUserState();
    const nextFav = !state.bookmarks.has(storeId);
    const nextBookmarks = { ...(cur.bookmarks || {}) };
    if (nextFav) {
      nextBookmarks[storeId] = { ts: Date.now() };
      showToast('已加入我的收藏 ♥');
    } else {
      nextBookmarks[storeId] = { ts: Date.now(), deleted: true };
      showToast('已從收藏名單移除');
    }
    commitAndSync({ ...cur, bookmarks: nextBookmarks });
    return nextFav;
  }

  function toggleVisited(storeId, { silent = false } = {}) {
    const cur = getUserState();
    const now = Date.now();
    const nextVisitedMap = { ...(cur.visited || {}) };
    const nextCheckinsMap = { ...(cur.checkins || {}) };
    let nextVisited = false;

    if (state.visited.has(storeId)) {
      nextVisitedMap[storeId] = { ts: now, deleted: true };
      nextCheckinsMap[storeId] = { ts: now, deleted: true };
      if (!silent) showToast('已取消吃過打卡');
    } else {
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

    commitAndSync({ ...cur, visited: nextVisitedMap, checkins: nextCheckinsMap });
    if (nextVisited && !silent) {
      showToast(`✓ 已打卡吃過！全線累計 ${state.visited.size} / ${ALL_LINES_TOTAL_STORES} 家`);
    }
    return nextVisited;
  }

  function setVerdict(storeId, verdict) {
    if (!storeId) return;
    const cur = getUserState();
    const now = Date.now();
    const nextVerdict = ['revisit', 'good', 'avoid'].includes(verdict) ? verdict : null;
    const nextVisitedMap = { ...(cur.visited || {}) };
    const nextCheckinsMap = { ...(cur.checkins || {}) };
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
    commitAndSync({ ...cur, visited: nextVisitedMap, checkins: nextCheckinsMap });

    const toastMap = {
      revisit: '🔥 已標記「必回訪」',
      good: '👍 已標記「還不錯」',
      avoid: '💣 已加入「個人避雷」（隨機抽籤將自動排除）',
    };
    showToast(nextVerdict ? toastMap[nextVerdict] : '已清除評價標記');
  }

  function incrementVisit(storeId) {
    if (!storeId) return;
    const cur = getUserState();
    const now = Date.now();
    const nextVisitedMap = { ...(cur.visited || {}) };
    const nextCheckinsMap = { ...(cur.checkins || {}) };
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
    commitAndSync({ ...cur, visited: nextVisitedMap, checkins: nextCheckinsMap });
    showToast(`🎉 已記錄第 ${nextCount} 訪！`);
  }

  function saveNote(storeId, noteText) {
    const cur = getUserState();
    const trimmed = String(noteText || '').trim();
    const nextNotes = { ...(cur.notes || {}) };
    if (trimmed) {
      state.notes[storeId] = trimmed;
      nextNotes[storeId] = { text: trimmed, ts: Date.now() };
    } else {
      delete state.notes[storeId];
      nextNotes[storeId] = { ts: Date.now(), deleted: true };
    }
    setUserState(saveUserState({ ...cur, notes: nextNotes }));
  }

  function importCode(code) {
    const res = importBackupCode(code, getUserState());
    if (res.ok) syncFromUserState(res.state);
    return res;
  }

  function importJson(jsonStr) {
    const res = importBackupJson(jsonStr, getUserState());
    if (res.ok) syncFromUserState(res.state);
    return res;
  }

  return {
    persistLastZone,
    flushPersistLastZone,
    syncFromUserState,
    toggleBookmark,
    toggleVisited,
    setVerdict,
    incrementVisit,
    saveNote,
    importCode,
    importJson,
    exportCode: () => exportBackupCode(getUserState()),
    exportJson: () => exportBackupJson(getUserState()),
    reloadFromStorage: () => {
      syncFromUserState(loadUserState());
      return getUserState();
    },
  };
}
