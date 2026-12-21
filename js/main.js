/**
 * 出站覓食 ExitBite — Main App Wiring & Single-Source-of-Truth State Orchestrator
 */

import {
  DAYS,
  DAY_LABELS,
  getStoreStatus,
  getDayPeriod,
  formatTime,
  getTaipeiNow,
} from './core/clock.js?v=2026.12.21-4';
import {
  loadUserState,
  saveUserState,
  getActiveIds,
  getActiveNotesMap,
  exportBackupCode,
  importBackupCode,
  exportBackupJson,
  importBackupJson,
} from './core/storage.js?v=2026.12.21-4';
import { getWeatherForTime, fetchLiveTaipeiWeather } from './core/weather.js?v=2026.12.21-4';
import { fetchLiveYouBike } from './core/youbike.js?v=2026.12.21-4';
import { createStreetWorld } from './street/world.js?v=2026.12.21-4';
import { createHudController } from './ui/hud.js?v=2026.12.21-4';
import { createLabelsController } from './ui/labels.js?v=2026.12.21-4';
import { createPanelController } from './ui/panel.js?v=2026.12.21-4';
import { createListController } from './ui/list.js?v=2026.12.21-4';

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

function normalizeZone(z, idx) {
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
  return normalized;
}

function normalizeStore(s, idx, zoneMap) {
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

function parseSlugFromHash() {
  const hash = window.location.hash || '';
  const match = hash.match(/^#\/s\/(.+)$/);
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

function parseZoneFromHash() {
  const hash = window.location.hash || '';
  const match = hash.match(/^#\/z\/(.+)$/);
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

function setStoreHash(slug) {
  const target = `#/s/${encodeURIComponent(slug)}`;
  if (window.location.hash !== target) {
    history.replaceState(null, '', target);
  }
}

function clearStoreHash() {
  if (window.location.hash) {
    history.replaceState(null, '', window.location.pathname + window.location.search);
  }
}

const DATA_CACHE_BUST = '2026.12.21-4';
const LAST_SEGMENT_KEY = 'exitbite_last_segment';
const ONBOARDED_KEY = 'exitbite_onboarded_v1';

const FALLBACK_SEGMENTS_MANIFEST = {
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

function withCacheBust(url) {
  if (!url) return url;
  return url.includes('?') ? url : `${url}?v=${DATA_CACHE_BUST}`;
}

function readSavedSegmentId() {
  try {
    return window.localStorage.getItem(LAST_SEGMENT_KEY) || '';
  } catch {
    return '';
  }
}

function persistLastSegment(segmentId) {
  if (!segmentId) return;
  try {
    window.localStorage.setItem(LAST_SEGMENT_KEY, segmentId);
  } catch {
    // Ignore storage quota / private mode errors
  }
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

  let toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('show');
    }, 2100);
  }

  // Load segments manifest (with graceful fallback to default g-south)
  let segmentsManifest = FALLBACK_SEGMENTS_MANIFEST;
  try {
    const segRes = await fetch(withCacheBust('./data/segments.json'));
    if (segRes.ok) {
      const parsed = await segRes.json();
      if (Array.isArray(parsed?.segments) && parsed.segments.length > 0) {
        segmentsManifest = parsed;
      }
    }
  } catch {
    // Use fallback manifest
  }

  const segmentsList = segmentsManifest.segments;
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

  // Determine initial segment from deep-link hash, saved segment, or manifest default
  const initialSlug = parseSlugFromHash();
  const initialHashZoneId = !initialSlug ? parseZoneFromHash() : null;
  const deepLinkSeg =
    (initialHashZoneId && findSegmentByZoneId(initialHashZoneId)) ||
    (initialSlug && findSegmentByStoreHint(initialSlug)) ||
    null;
  const savedSegmentId = readSavedSegmentId();
  const initialSegmentId =
    deepLinkSeg?.id ||
    (segmentById.has(savedSegmentId) ? savedSegmentId : null) ||
    (segmentById.has(segmentsManifest.defaultSegment) ? segmentsManifest.defaultSegment : null) ||
    segmentsList[0].id;

  let activeBundle;
  try {
    activeBundle = await loadSegmentData(initialSegmentId);
    // If a store slug didn't match a prefix and wasn't in initial segment, search other segments lazily
    if (initialSlug && !activeBundle.storeBySlug.has(initialSlug) && !activeBundle.storeById.has(initialSlug)) {
      for (const seg of segmentsList) {
        if (seg.id === activeBundle.segment.id) continue;
        try {
          const candidate = await loadSegmentData(seg.id);
          if (candidate.storeBySlug.has(initialSlug) || candidate.storeById.has(initialSlug)) {
            activeBundle = candidate;
            break;
          }
        } catch {
          // Ignore secondary segment load errors
        }
      }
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
    statusByStoreId: new Map(),
  };

  function syncUiFromUserState(nextUserState) {
    userState = nextUserState;
    state.bookmarks = new Set(getActiveIds(userState.bookmarks));
    state.visited = new Set(getActiveIds(userState.visited));
    state.notes = getActiveNotesMap(userState.notes);

    const activeStores = getActiveStores();
    const visitedInScope = activeStores.filter((s) => state.visited.has(s.id)).length;
    hud.updateVisitedProgress(visitedInScope, activeStores.length);
    labels.updateStatuses(state.statusByStoreId, state.bookmarks, state.visited);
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
      });
    }
    labelsDirty = true;
  }

  const randomSkippedIds = new Set();
  const randomPrefs = {
    zoneOnly: false,
    priceTier: 'all',
    category: 'all',
  };

  function getActiveZones() {
    return allZones;
  }

  function getActiveStores() {
    return allStores;
  }

  // Initialize 3D WebGL Street World
  const world = createStreetWorld(canvas, {});

  let labelsDirty = true;
  let lastAnchorHash = '';
  let worldActiveZoneId = null;
  let isBooted = false;
  let segmentSwitchToken = 0;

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

  // Initialize UI Controllers
  const hud = createHudController({
    onSegmentChange: (nextSegmentId) => {
      if (!nextSegmentId || nextSegmentId === state.segmentId) return;
      switchSegment(nextSegmentId, { instant: true, silent: false });
    },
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
      randomSkippedIds.clear();
      pickRandomOpenStore({
        zoneOnly: true,
        targetZoneId: state.activeZoneId || null,
        priceTier: randomPrefs.priceTier,
        category: randomPrefs.category,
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
    onToggleList: () => {
      if (listDrawer.isOpen()) {
        listDrawer.close();
        syncDrawerState();
      } else {
        if (panel.isOpen()) {
          closeStorePanel({ keepHash: false });
        }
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
      const nextVisitedMap = { ...(userState.visited || {}) };
      if (state.visited.has(storeId)) {
        state.visited.delete(storeId);
        nextVisitedMap[storeId] = { ts: Date.now(), deleted: true };
        showToast('已取消吃過打卡');
      } else {
        state.visited.add(storeId);
        nextVisitedMap[storeId] = { ts: Date.now() };
        nextVisited = true;
      }
      userState = saveUserState({ ...userState, visited: nextVisitedMap });
      const activeStores = getActiveStores();
      const visitedInScope = activeStores.filter((s) => state.visited.has(s.id)).length;
      hud.updateVisitedProgress(visitedInScope, activeStores.length);
      if (nextVisited) {
        showToast(`✓ 已打卡吃過！目前攻略 ${visitedInScope} / ${activeStores.length} 家`);
      }
      labels.updateStatuses(state.statusByStoreId, state.bookmarks, state.visited);
      listDrawer.updateContext({
        statusByStoreId: state.statusByStoreId,
        bookmarks: state.bookmarks,
        visited: state.visited,
        selectedStoreId: state.selectedStoreId,
      });
      labelsDirty = true;
      return nextVisited;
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
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(payload);
          showToast('已複製約飯推薦，可直接貼到 LINE ✓');
          return;
        }
      } catch {
        // Fallback below
      }
      try {
        const ta = document.createElement('textarea');
        ta.value = payload;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        ta.style.pointerEvents = 'none';
        document.body.appendChild(ta);
        ta.select();
        ta.setSelectionRange(0, payload.length);
        const copied = document.execCommand('copy');
        document.body.removeChild(ta);
        if (copied) {
          showToast('已複製約飯推薦，可直接貼到 LINE ✓');
          return;
        }
      } catch {
        // Fallback below
      }
      setStoreHash(store.slug);
      window.prompt('請複製以下約飯推薦文案：', payload);
    },
    onRerollRandom: ({ zoneOnly, targetZoneId, priceTier, category, skipCurrent } = {}) => {
      pickRandomOpenStore({ zoneOnly, targetZoneId, priceTier, category, skipCurrent });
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
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(code);
          showToast('📋 已複製本機備份碼（EB2:…）');
          return;
        }
      } catch {
        // Fallback below
      }
      window.prompt('請複製以下本機備份碼：', code);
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
      const jsonStr = exportBackupJson(userState);
      const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const stamp = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `exitbite-backup-${stamp}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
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
  });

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

  function getMealLabelForMinutes(minutes) {
    const m = ((Number(minutes) % 1440) + 1440) % 1440;
    if (m >= 600 && m < 900) return '午餐';
    if (m >= 900 && m < 1020) return '午後正餐';
    if (m >= 1020 && m < 1290) return '晚餐';
    return '宵夜';
  }

  const PREFERRED_RANDOM_CATEGORY_ORDER = [
    '麵飯',
    '小吃',
    '宵夜滷味',
    '異國料理',
    '早午餐',
    '甜品點心',
  ];

  function pickRandomOpenStore({
    zoneOnly = true,
    targetZoneId = null,
    priceTier = 'all',
    category = 'all',
    skipCurrent = false,
  } = {}) {
    randomPrefs.zoneOnly = Boolean(zoneOnly);
    randomPrefs.priceTier = priceTier || 'all';
    randomPrefs.category = category || 'all';

    if (skipCurrent && state.selectedStoreId) {
      randomSkippedIds.add(state.selectedStoreId);
    }

    const activeStores = getActiveStores();
    const isStoreOpenNow = (store) => {
      const st =
        state.statusByStoreId.get(store.id) ||
        getStoreStatus(store, state.dayIndex, state.minutes);
      return Boolean(st?.isOpen);
    };

    const allOpenStores = activeStores.filter(isStoreOpenNow);
    const effectiveZoneId = targetZoneId || state.activeZoneId || null;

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
        showToast('這個時段目前沒有營業中的店家，試試拖動時間軸！');
        return;
      }
      // Graceful fallback: relax filters if strict combination yields 0 open stores
      if (zoneOnly) {
        const zName = zoneMap.get(effectiveZoneId)?.name || '此區';
        fallbackToast = `「${zName}」目前沒有符合條件的營業中店家，已改從全區抽出！`;
        zoneOnly = false;
      } else {
        fallbackToast = '目前沒有符合該篩選條件的營業中店家，已改從全部營業中抽出！';
      }
      priceTier = 'all';
      category = 'all';
      randomPrefs.zoneOnly = false;
      randomPrefs.priceTier = 'all';
      randomPrefs.category = 'all';
      pool = allOpenStores;
    }

    // Avoid repeating already-skipped stores in this round; auto-reset when exhausted
    let freshCandidates = pool.filter(
      (s) => !randomSkippedIds.has(s.id) && (pool.length <= 1 || s.id !== state.selectedStoreId)
    );
    if (freshCandidates.length === 0) {
      randomSkippedIds.clear();
      freshCandidates =
        pool.length > 1 && state.selectedStoreId
          ? pool.filter((s) => s.id !== state.selectedStoreId)
          : pool;
    }

    const picked = freshCandidates[Math.floor(Math.random() * freshCandidates.length)];
    if (!picked) return;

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
    const mealLabel = getMealLabelForMinutes(state.minutes);

    selectAndOpenStore(picked.id, {
      focusCamera: true,
      updateHash: true,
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
    });

    showToast(
      fallbackToast || `🎲 ${mealLabel}抽中「${picked.name}」（${pickedZoneName} · 營業中）`
    );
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

    // Sync day/night editorial theme on <html>
    document.documentElement.dataset.theme = period.isNight ? 'night' : 'day';

    // Compute live status for all active-phase stores
    let openCount = 0;
    const nextMap = new Map();
    for (const store of activeStores) {
      const st = getStoreStatus(store, state.dayIndex, state.minutes);
      nextMap.set(store.id, st);
      if (st.isOpen) openCount += 1;
    }
    state.statusByStoreId = nextMap;

    // Drive 3D street lighting, shop interior glow, weather particles
    world.setTime(state.dayIndex, state.minutes, weather);

    // Update HUD readouts
    hud.updateClockAndStatus({
      dayIndex: state.dayIndex,
      minutes: state.minutes,
      period,
      weather,
      openCount,
      totalCount: activeStores.length,
    });

    // Update floating labels
    labels.updateStatuses(state.statusByStoreId, state.bookmarks, state.visited);
    const visitedInScope = activeStores.filter((s) => state.visited.has(s.id)).length;
    hud.updateVisitedProgress(visitedInScope, activeStores.length);

    // Refresh open drawers in place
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
    hud.setSegments(segmentsList, activeSegment.id);
    hud.setZones(activeSegment, activeZones);
    labels.setData({ zones: activeZones, stores: activeStores });
    listDrawer.setData({ zones: activeZones, stores: activeStores });

    world.buildStreet({
      zones: activeZones,
      stores: activeStores,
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
    if (!segmentById.has(nextSegmentId)) return;
    const token = ++segmentSwitchToken;
    const wasCached = segmentCache.has(nextSegmentId);
    const nextSegMeta = segmentById.get(nextSegmentId);

    if (!wasCached && !silent) {
      showToast(`正在載入「${nextSegMeta.label}」街景…`);
    }

    let bundle;
    try {
      bundle = await loadSegmentData(nextSegmentId);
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
    randomSkippedIds.clear();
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

    refreshLiveYouBike({ force: true });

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
      if (hud.isCctvModalOpen()) {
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
  window.addEventListener('hashchange', async () => {
    const slug = parseSlugFromHash();
    if (slug) {
      const target = storeBySlug.get(slug) || storeById.get(slug);
      if (target) {
        if (target.id !== state.selectedStoreId) {
          selectAndOpenStore(target.id, { focusCamera: true, updateHash: false });
        }
        return;
      }
      const hintedSeg = findSegmentByStoreHint(slug);
      if (hintedSeg && hintedSeg.id !== state.segmentId) {
        await switchSegment(hintedSeg.id, { targetStoreSlug: slug, instant: false, silent: true });
        return;
      }
      for (const seg of segmentsList) {
        if (seg.id === state.segmentId) continue;
        try {
          const candidate = await loadSegmentData(seg.id);
          if (candidate.storeBySlug.has(slug) || candidate.storeById.has(slug)) {
            await switchSegment(seg.id, { targetStoreSlug: slug, instant: false, silent: true });
            return;
          }
        } catch {
          // Ignore
        }
      }
      return;
    }
    const zoneId = parseZoneFromHash();
    if (zoneId) {
      const targetZone = zoneMap.get(zoneId);
      if (targetZone) {
        focusDeepLinkedZone(targetZone, { instant: false });
        return;
      }
      const targetSeg = findSegmentByZoneId(zoneId);
      if (targetSeg && targetSeg.id !== state.segmentId) {
        await switchSegment(targetSeg.id, { targetZoneId: zoneId, instant: false, silent: true });
      }
      return;
    }
    if (panel.isOpen()) closeStorePanel({ keepHash: true });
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
  const WEATHER_POLL_MS = 15 * 60 * 1000;
  const YOUBIKE_POLL_MS = 2 * 60 * 1000;
  let lastWeatherFetchAt = 0;
  let lastYouBikeFetchAt = 0;

  const refreshLiveWeather = ({ force = false } = {}) => {
    if (!force && document.hidden) return;
    lastWeatherFetchAt = Date.now();
    fetchLiveTaipeiWeather().then((ok) => {
      if (ok) applyTimeUpdate();
    });
  };
  const refreshLiveYouBike = ({ force = false } = {}) => {
    if (!force && document.hidden) return;
    lastYouBikeFetchAt = Date.now();
    fetchLiveYouBike(allZones).then((ybMap) => {
      if (ybMap) {
        labels.updateYouBike(ybMap);
        world.setYouBikeData(ybMap);
        labelsDirty = true;
      }
    });
  };
  refreshLiveWeather({ force: true });
  refreshLiveYouBike({ force: true });
  const weatherTimer = setInterval(() => refreshLiveWeather(), WEATHER_POLL_MS);
  const youbikeTimer = setInterval(() => refreshLiveYouBike(), YOUBIKE_POLL_MS);

  const onVisibilityChange = () => {
    if (document.hidden) return;
    const now = Date.now();
    if (now - lastYouBikeFetchAt >= YOUBIKE_POLL_MS) {
      refreshLiveYouBike();
    }
    if (now - lastWeatherFetchAt >= WEATHER_POLL_MS) {
      refreshLiveWeather();
    }
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  if (deepLinkedStore) {
    selectAndOpenStore(deepLinkedStore.id, { focusCamera: true, updateHash: false, instant: true });
  } else if (deepLinkedZone) {
    focusDeepLinkedZone(deepLinkedZone, { instant: true });
  }

  // First-visit onboarding micro-hint (auto-fades after 4.5s or first interaction)
  if (onboardingHintEl) {
    let alreadyOnboarded = false;
    try {
      alreadyOnboarded = Boolean(window.localStorage.getItem(ONBOARDED_KEY));
    } catch {
      alreadyOnboarded = false;
    }
    if (!alreadyOnboarded) {
      try {
        window.localStorage.setItem(ONBOARDED_KEY, '1');
      } catch {
        // Ignore storage errors
      }
      onboardingHintEl.hidden = false;
      requestAnimationFrame(() => onboardingHintEl.classList.add('show'));

      let dismissed = false;
      let hintTimer = null;
      const dismissHint = () => {
        if (dismissed) return;
        dismissed = true;
        if (hintTimer) clearTimeout(hintTimer);
        onboardingHintEl.classList.remove('show');
        window.removeEventListener('pointerdown', dismissHint);
        window.removeEventListener('keydown', dismissHint);
        setTimeout(() => {
          onboardingHintEl.hidden = true;
        }, 320);
      };
      hintTimer = setTimeout(dismissHint, 4500);
      window.addEventListener('pointerdown', dismissHint, { once: true, passive: true });
      window.addEventListener('keydown', dismissHint, { once: true });
    }
  }

  // Register lightweight offline Service Worker
  if (
    'serviceWorker' in navigator &&
    (window.location.protocol === 'http:' || window.location.protocol === 'https:')
  ) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  // Smooth 60fps label & SVG leader line synchronization loop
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
    clearInterval(weatherTimer);
    clearInterval(youbikeTimer);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    world.dispose();
  });
}

init();
