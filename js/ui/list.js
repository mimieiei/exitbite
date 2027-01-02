/**
 * Searchable & Multi-Facet Filterable Store Directory Drawer (#list-drawer)
 * - Instant search by name, cuisine, signature dish, or tag
 * - Filter pills: 狀態 (全部 / 營業中 / 我的收藏), 區域 (active phase zones), 類型, 價位 ($/$$/$$$)
 * - Defensive rendering: zero blank rows or missing accent colors
 */

import {
  escapeHtml,
  sanitizeHexColor,
  getStatusDisplay,
  attachMobileSwipeToClose,
} from './shared.js?v=2027.01.02-1';

const PREFERRED_CATEGORY_ORDER = [
  '早午餐',
  '小吃',
  '麵飯',
  '異國料理',
  '宵夜滷味',
  '甜品點心',
];

const SITUATION_CHIPS = [
  { id: 'lateNight', icon: '🌙', label: '宵夜場' },
  { id: 'fastQueue', icon: '⚡', label: '不太排隊' },
  { id: 'walk3', icon: '☔', label: '出站 3 分內' },
];

function parseWalkMinutes(store) {
  const m = String(store?.nearestExit || '').match(/(\d+)\s*分/);
  return m ? Number(m[1]) : 99;
}

function isLateNightStore(store) {
  const hours = store?.hours;
  if (!hours || typeof hours !== 'object') return false;
  for (const intervals of Object.values(hours)) {
    if (!Array.isArray(intervals)) continue;
    for (const rng of intervals) {
      if (!Array.isArray(rng) || rng.length < 2) continue;
      const open = Number(rng[0]);
      const close = Number(rng[1]);
      if (Number.isFinite(open) && Number.isFinite(close) && (close > 1380 || close <= open)) {
        return true;
      }
    }
  }
  return false;
}

export function createListController({
  el,
  onClose,
  onSelectStore,
  onGlobalSearch,
  onSelectGlobalResult,
  onCopyBackupCode,
  onImportBackupCode,
  onExportBackupJson,
  onImportBackupJson,
  onOpenPassport,
}) {
  let isOpen = false;
  let zones = [];
  let stores = [];
  let zoneMap = new Map();
  let statusByStoreId = new Map();
  let bookmarks = new Set();
  let visited = new Set();
  let checkins = new Map();
  let selectedStoreId = null;
  let pasteRestoreOpen = false;
  let lastFocusedEl = null;

  const filters = {
    query: '',
    status: 'all', // 'all' | 'open' | 'fav' | 'visited'
    situations: new Set(), // 'lateNight' | 'fastQueue' | 'walk3'
    zoneId: 'all',
    category: 'all',
    priceTier: 'all',
    sortByWalk: false,
  };

  let shellBuilt = false;
  let countEl = null;
  let searchInputEl = null;
  let searchClearEl = null;
  let filtersHostEl = null;
  let itemsHostEl = null;
  let crosslineHostEl = null;
  let crosslineResults = [];
  let crosslineTimer = null;
  let crosslineReqId = 0;

  function ensureShell() {
    if (shellBuilt) return;
    shellBuilt = true;

    el.innerHTML = `
      <div class="drawer-handle" aria-hidden="true"></div>
      <div class="drawer-header">
        <div class="list-header-title-row">
          <div>
            <span class="list-title">店家總覽</span>
            <span class="list-count mono" data-list-count></span>
          </div>
          <div class="list-header-actions">
            <button type="button" class="list-passport-btn" data-list-passport title="產生並分享我的覓食護照">
              <span aria-hidden="true">🎫</span>
              <span>護照</span>
            </button>
            <button type="button" class="icon-btn" data-list-close aria-label="關閉店家列表">✕</button>
          </div>
        </div>

        <div class="search-box">
          <span class="search-icon" aria-hidden="true">⌕</span>
          <input
            type="search"
            class="search-input"
            data-list-search
            placeholder="搜尋全台北 3 線 1,042 家店名、站名、料理或標籤…"
            autocomplete="off"
          />
          <button type="button" class="search-clear" data-list-search-clear hidden aria-label="清除搜尋">×</button>
        </div>

        <div class="filter-groups" data-list-filters></div>
      </div>

      <div class="drawer-body">
        <div data-list-backup-host></div>
        <div class="store-list-items" data-list-items></div>
        <div class="list-crossline-host" data-list-crossline-host hidden></div>
      </div>
    `;

    countEl = el.querySelector('[data-list-count]');
    searchInputEl = el.querySelector('[data-list-search]');
    searchClearEl = el.querySelector('[data-list-search-clear]');
    filtersHostEl = el.querySelector('[data-list-filters]');
    itemsHostEl = el.querySelector('[data-list-items]');
    crosslineHostEl = el.querySelector('[data-list-crossline-host]');
    const backupHostEl = el.querySelector('[data-list-backup-host]');

    crosslineHostEl?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-crossline-idx]');
      if (!btn) return;
      const idx = Number(btn.dataset.crosslineIdx);
      const item = crosslineResults[idx];
      if (item) {
        onSelectGlobalResult?.(item);
      }
    });

    backupHostEl?.addEventListener('click', (e) => {
      if (e.target.closest('[data-backup-copy]')) {
        onCopyBackupCode?.();
        return;
      }
      if (e.target.closest('[data-backup-toggle-paste]')) {
        pasteRestoreOpen = !pasteRestoreOpen;
        renderBackupCard();
        if (pasteRestoreOpen) {
          backupHostEl.querySelector('[data-backup-paste-input]')?.focus();
        }
        return;
      }
      if (e.target.closest('[data-backup-apply-paste]')) {
        const input = backupHostEl.querySelector('[data-backup-paste-input]');
        const code = input?.value || '';
        const ok = onImportBackupCode?.(code);
        if (ok) {
          pasteRestoreOpen = false;
          renderBackupCard();
        }
        return;
      }
      if (e.target.closest('[data-backup-export-json]')) {
        onExportBackupJson?.();
        return;
      }
      if (e.target.closest('[data-backup-import-json-trigger]')) {
        const fileInput = backupHostEl.querySelector('[data-backup-import-file]');
        if (fileInput) {
          fileInput.value = '';
          fileInput.click();
        }
      }
    });

    backupHostEl?.addEventListener('change', (e) => {
      const fileInput = e.target.closest('[data-backup-import-file]');
      const file = fileInput?.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        onImportBackupJson?.(String(reader.result || ''));
      };
      reader.readAsText(file, 'utf-8');
    });

    el.querySelector('[data-list-close]')?.addEventListener('click', () => {
      onClose?.();
    });

    el.querySelector('[data-list-passport]')?.addEventListener('click', () => {
      onOpenPassport?.();
    });

    searchInputEl.addEventListener('input', () => {
      filters.query = searchInputEl.value.trim();
      searchClearEl.hidden = !filters.query;
      renderFilters();
      renderItems();
      scheduleCrosslineSearch();
    });

    searchClearEl.addEventListener('click', () => {
      filters.query = '';
      searchInputEl.value = '';
      searchClearEl.hidden = true;
      searchInputEl.focus();
      renderFilters();
      renderItems();
      scheduleCrosslineSearch();
    });

    filtersHostEl.addEventListener('click', (e) => {
      const resetBtn = e.target.closest('[data-filter-reset]');
      if (resetBtn) {
        resetFilters();
        return;
      }
      const sitBtn = e.target.closest('[data-filter-situation]');
      if (sitBtn) {
        const sitId = sitBtn.dataset.filterSituation;
        if (sitId) {
          if (filters.situations.has(sitId)) {
            filters.situations.delete(sitId);
          } else {
            filters.situations.add(sitId);
          }
          renderFilters();
          renderItems();
        }
        return;
      }
      const sortBtn = e.target.closest('[data-filter-sort="walk"]');
      if (sortBtn) {
        filters.sortByWalk = !filters.sortByWalk;
        renderFilters();
        renderItems();
        return;
      }
      const chip = e.target.closest('[data-filter-key]');
      if (!chip) return;
      const key = chip.dataset.filterKey;
      const val = chip.dataset.filterVal;
      if (key && val !== undefined) {
        filters[key] = filters[key] === val && val !== 'all' ? 'all' : val;
        renderFilters();
        renderItems();
      }
    });

    itemsHostEl.addEventListener('click', (e) => {
      const resetEmpty = e.target.closest('[data-empty-reset]');
      if (resetEmpty) {
        resetFilters();
        return;
      }
      const card = e.target.closest('[data-store-row]');
      if (!card) return;
      const id = card.dataset.storeRow;
      if (id) onSelectStore?.(id);
    });

    // Mobile swipe-down-to-close on header/handle
    attachMobileSwipeToClose(
      [el.querySelector('.drawer-header'), el.querySelector('.drawer-handle')],
      onClose
    );
  }

  function resetFilters() {
    filters.query = '';
    filters.status = 'all';
    filters.situations.clear();
    filters.zoneId = 'all';
    filters.category = 'all';
    filters.priceTier = 'all';
    filters.sortByWalk = false;
    if (searchInputEl) searchInputEl.value = '';
    if (searchClearEl) searchClearEl.hidden = true;
    renderFilters();
    renderItems();
  }

  function hasActiveFilter() {
    return (
      filters.query !== '' ||
      filters.status !== 'all' ||
      filters.situations.size > 0 ||
      filters.zoneId !== 'all' ||
      filters.category !== 'all' ||
      filters.priceTier !== 'all' ||
      filters.sortByWalk
    );
  }

  function getActiveFilterLabels() {
    const labels = [];
    if (filters.status === 'open') labels.push('營業中');
    else if (filters.status === 'fav') labels.push('我的收藏');
    else if (filters.status === 'visited') labels.push('已吃過');
    else if (filters.status === 'revisit') labels.push('必回訪');
    else if (filters.status === 'avoid') labels.push('個人避雷');
    for (const c of SITUATION_CHIPS) {
      if (filters.situations.has(c.id)) labels.push(c.label);
    }
    if (filters.zoneId !== 'all') {
      labels.push(zoneMap.get(filters.zoneId)?.name || filters.zoneId);
    }
    if (filters.category !== 'all') labels.push(filters.category);
    if (filters.priceTier !== 'all') labels.push(filters.priceTier);
    if (filters.query) labels.push(`「${filters.query}」`);
    return labels;
  }

  function setData({ zones: nextZones = [], stores: nextStores = [] }) {
    ensureShell();
    zones = nextZones;
    stores = nextStores;
    zoneMap = new Map(zones.map((z) => [z.id, z]));

    // Reset zone filter if active zone is no longer in current phase
    if (filters.zoneId !== 'all' && !zoneMap.has(filters.zoneId)) {
      filters.zoneId = 'all';
    }
    const validCategories = new Set(stores.map((s) => s.category).filter(Boolean));
    if (filters.category !== 'all' && !validCategories.has(filters.category)) {
      filters.category = 'all';
    }

    renderFilters();
    renderItems();
  }

  function normalizeCheckinsMap(next) {
    if (next instanceof Map) return next;
    if (next && typeof next === 'object') {
      return new Map(Object.entries(next));
    }
    return new Map();
  }

  function setCheckins(nextCheckins) {
    checkins = normalizeCheckinsMap(nextCheckins);
    if (shellBuilt) {
      renderFilters();
      renderItems();
    }
  }

  function updateContext({
    statusByStoreId: nextStatus,
    bookmarks: nextBookmarks,
    visited: nextVisited,
    checkins: nextCheckins,
    selectedStoreId: nextSelected,
  }) {
    if (nextStatus) statusByStoreId = nextStatus;
    if (nextBookmarks) bookmarks = nextBookmarks;
    if (nextVisited) visited = nextVisited;
    if (nextCheckins) checkins = normalizeCheckinsMap(nextCheckins);
    if (nextSelected !== undefined) selectedStoreId = nextSelected;
    if (shellBuilt) {
      renderFilters();
      renderItems();
    }
  }

  function getFilteredStores() {
    const q = filters.query.toLowerCase();

    return stores.filter((store) => {
      if (!store || !store.id) return false;

      if (filters.status === 'open') {
        const st = statusByStoreId.get(store.id);
        if (!st?.isOpen) return false;
      } else if (filters.status === 'fav') {
        if (!bookmarks.has(store.id)) return false;
      } else if (filters.status === 'visited') {
        if (!visited.has(store.id)) return false;
      } else if (filters.status === 'revisit') {
        if (checkins.get(store.id)?.verdict !== 'revisit') return false;
      } else if (filters.status === 'avoid') {
        if (checkins.get(store.id)?.verdict !== 'avoid') return false;
      }

      if (filters.situations.has('lateNight') && !isLateNightStore(store)) {
        return false;
      }
      if (filters.situations.has('fastQueue') && store.queueTip?.level !== 'fast') {
        return false;
      }
      if (filters.situations.has('walk3') && parseWalkMinutes(store) > 3) {
        return false;
      }

      if (filters.zoneId !== 'all' && store.zoneId !== filters.zoneId) {
        return false;
      }

      if (filters.category !== 'all' && store.category !== filters.category) {
        return false;
      }

      if (filters.priceTier !== 'all' && store.priceTier !== filters.priceTier) {
        return false;
      }

      if (q) {
        const haystack = [
          store.name,
          store.enName,
          store.cuisine,
          store.category,
          store.address,
          store.nearestExit,
          zoneMap.get(store.zoneId)?.name,
          ...(Array.isArray(store.signatureDishes) ? store.signatureDishes : []),
          ...(Array.isArray(store.tags) ? store.tags : []),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }

  function renderFilters() {
    if (!filtersHostEl) return;

    const presentCategories = new Set(stores.map((s) => s.category).filter(Boolean));
    const categories = [
      ...PREFERRED_CATEGORY_ORDER.filter((cat) => presentCategories.has(cat)),
      ...Array.from(presentCategories).filter((cat) => !PREFERRED_CATEGORY_ORDER.includes(cat)),
    ];
    const priceTiers = ['$', '$$', '$$$'].filter((tier) =>
      stores.some((s) => s.priceTier === tier)
    );
    const favCount = stores.filter((s) => bookmarks.has(s.id)).length;
    const visitedCount = stores.filter((s) => visited.has(s.id)).length;
    const revisitCount = stores.filter((s) => checkins.get(s.id)?.verdict === 'revisit').length;
    const avoidCount = stores.filter((s) => checkins.get(s.id)?.verdict === 'avoid').length;

    const chipHtml = (key, val, label) => {
      const active = filters[key] === val;
      return `<button type="button" class="filter-chip ${active ? 'active' : ''}" data-filter-key="${key}" data-filter-val="${escapeHtml(val)}">${escapeHtml(label)}</button>`;
    };

    const activeZoneName =
      filters.zoneId !== 'all' ? zoneMap.get(filters.zoneId)?.name || filters.zoneId : '';

    filtersHostEl.innerHTML = `
      <div class="filter-row">
        <span class="filter-label">狀態</span>
        ${chipHtml('status', 'all', '全部')}
        ${chipHtml('status', 'open', '營業中')}
        ${chipHtml('status', 'fav', `我的收藏${favCount > 0 ? ` (${favCount})` : ''}`)}
        ${chipHtml('status', 'visited', `已吃過${visitedCount > 0 ? ` (${visitedCount})` : ''}`)}
        ${chipHtml('status', 'revisit', `🔥 必回訪${revisitCount > 0 ? ` (${revisitCount})` : ''}`)}
        ${chipHtml('status', 'avoid', `💣 避雷${avoidCount > 0 ? ` (${avoidCount})` : ''}`)}
        ${hasActiveFilter() ? `<button type="button" class="filter-reset-btn" data-filter-reset>重設</button>` : ''}
      </div>
      <div class="filter-row">
        <span class="filter-label">情境</span>
        ${SITUATION_CHIPS.map((c) => {
          const active = filters.situations.has(c.id);
          return `<button type="button" class="filter-chip ${active ? 'active' : ''}" data-filter-situation="${c.id}" aria-pressed="${active ? 'true' : 'false'}">${c.icon} ${c.label}</button>`;
        }).join('')}
      </div>
      <div class="filter-row">
        <span class="filter-label">區域</span>
        ${chipHtml('zoneId', 'all', '全部')}
        ${zones.map((z) => chipHtml('zoneId', z.id, z.name || z.id)).join('')}
      </div>
      <div class="filter-row">
        <span class="filter-label">類型</span>
        ${chipHtml('category', 'all', '全部')}
        ${categories.map((cat) => chipHtml('category', cat, cat)).join('')}
      </div>
      <div class="filter-row">
        <span class="filter-label">價位</span>
        ${priceTiers.length > 0 ? `${chipHtml('priceTier', 'all', '全部')}${priceTiers.map((tier) => chipHtml('priceTier', tier, tier)).join('')}` : ''}
        <button
          type="button"
          class="filter-chip filter-chip-walk ${filters.sortByWalk ? 'active' : ''}"
          data-filter-sort="walk"
          aria-pressed="${filters.sortByWalk ? 'true' : 'false'}"
          title="依離該站／該校步行分鐘數由近到遠排序"
        >🚶 離站最近</button>
      </div>
      ${
        filters.sortByWalk
          ? `<div class="list-sort-hint">${
              activeZoneName
                ? `依離「${escapeHtml(activeZoneName)}」步行距離由近到遠排序`
                : '依離站／校園步行距離由近到遠排序'
            }</div>`
          : ''
      }
    `;
  }

  function renderBackupCard() {
    const backupHostEl = el.querySelector('[data-list-backup-host]');
    if (!backupHostEl) return;

    const showBackup = ['visited', 'fav', 'revisit', 'avoid'].includes(filters.status);
    if (!showBackup) {
      backupHostEl.innerHTML = '';
      backupHostEl.hidden = true;
      return;
    }

    backupHostEl.hidden = false;
    backupHostEl.innerHTML = `
      <section class="tier1-backup-card" aria-label="本機資料備份與還原">
        <div class="tier1-backup-head">
          <span class="tier1-backup-title">本機資料備份與還原</span>
        </div>
        <div class="tier1-backup-actions">
          <button type="button" class="backup-btn" data-backup-copy>📋 複製備份碼</button>
          <button type="button" class="backup-btn ${pasteRestoreOpen ? 'active' : ''}" data-backup-toggle-paste aria-expanded="${pasteRestoreOpen ? 'true' : 'false'}">📥 貼上還原</button>
          <button type="button" class="backup-btn" data-backup-export-json>💾 匯出 JSON</button>
          <button type="button" class="backup-btn" data-backup-import-json-trigger>📂 匯入 JSON</button>
          <input type="file" accept=".json,application/json" data-backup-import-file hidden />
        </div>
        ${
          pasteRestoreOpen
            ? `
          <div class="tier1-paste-row">
            <input
              type="text"
              class="tier1-paste-input mono"
              data-backup-paste-input
              placeholder="貼上 EB2:... 備份碼"
              autocomplete="off"
              spellcheck="false"
            />
            <button type="button" class="backup-btn backup-btn-primary" data-backup-apply-paste>還原</button>
          </div>
        `
            : ''
        }
        <p class="tier1-backup-note">🔒 資料存於本機瀏覽器（零帳號、不追蹤），換手機前可複製備份碼或下載 JSON。</p>
      </section>
    `;
  }

  function renderItems() {
    if (!itemsHostEl || !countEl) return;
    renderBackupCard();

    const filtered = getFilteredStores();
    const sorted = [...filtered].sort((a, b) => {
      if (filters.sortByWalk) {
        const wa = parseWalkMinutes(a);
        const wb = parseWalkMinutes(b);
        if (wa !== wb) return wa - wb;
      }
      const aOpen = statusByStoreId.get(a.id)?.isOpen ? 1 : 0;
      const bOpen = statusByStoreId.get(b.id)?.isOpen ? 1 : 0;
      if (aOpen !== bOpen) return bOpen - aOpen;
      return 0;
    });

    countEl.textContent = `${sorted.length} / ${stores.length} 家`;

    if (sorted.length === 0) {
      const activeLabels = getActiveFilterLabels();
      const emptyMsg =
        activeLabels.length > 0
          ? `目前條件（${escapeHtml(activeLabels.join(' · '))}）無符合店家`
          : '沒有符合目前篩選條件的店家';
      itemsHostEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-emoji" aria-hidden="true">🍜</div>
          <div>${emptyMsg}</div>
          <button type="button" class="pill-btn pill-btn-sm" data-empty-reset>重設所有篩選</button>
        </div>
      `;
      return;
    }

    itemsHostEl.innerHTML = sorted
      .map((store) => {
        const zone = zoneMap.get(store.zoneId);
        const accent = sanitizeHexColor(
          store.accentColor || zone?.lineColor || zone?.accentColor,
          '#c9a227'
        );
        const name = store.name || '未命名店家';
        const disp = getStatusDisplay(statusByStoreId.get(store.id));
        const stKind = disp.kind;
        const stLabel = disp.label;
        const stNextText = disp.nextText;
        const isFav = bookmarks.has(store.id);
        const isVisited = visited.has(store.id);
        const checkin = checkins.get(store.id) || null;
        const visitCount = Math.max(1, Number(checkin?.count) || 1);
        const countSuffix = visitCount > 1 ? ` · ${visitCount}訪` : '';
        let visitedChipHtml = '';
        if (checkin?.verdict === 'revisit') {
          visitedChipHtml = `<span class="list-card-verdict is-revisit">🔥 必回訪${countSuffix}</span>`;
        } else if (checkin?.verdict === 'good') {
          visitedChipHtml = `<span class="list-card-verdict is-good">👍 還不錯${countSuffix}</span>`;
        } else if (checkin?.verdict === 'avoid') {
          visitedChipHtml = `<span class="list-card-verdict is-avoid">💣 避雷${countSuffix}</span>`;
        } else if (isVisited) {
          visitedChipHtml = `<span class="list-card-visited">✓ 已吃過${countSuffix}</span>`;
        }
        const isSel = store.id === selectedStoreId;
        const qt = store.queueTip || null;
        const qtBadge = qt
          ? `<span class="list-card-queue is-${escapeHtml(qt.level || 'high')}">${qt.level === 'fast' ? '⚡ 翻桌快' : '🔥 易排隊'}</span>`
          : '';
        const rating = Number.isFinite(Number(store.rating)) ? Number(store.rating).toFixed(1) : '4.4';
        const walkMins = parseWalkMinutes(store);
        const walkChip =
          walkMins < 99
            ? `<span class="store-row-walk mono" title="${escapeHtml(store.nearestExit || '')}">🚶 ${walkMins} 分</span>`
            : '';
        const dishes = Array.isArray(store.signatureDishes) ? store.signatureDishes.slice(0, 2) : [];

        return `
          <button type="button" class="store-row-card ${isSel ? 'is-selected' : ''}" data-store-row="${escapeHtml(store.id)}" data-walk-minutes="${walkMins}">
            <span class="store-row-accent" style="background:${escapeHtml(accent)}"></span>
            <span class="store-row-content">
              <span class="store-row-top">
                <span class="store-row-name">${isFav ? '<span style="color:var(--bookmark-red)">♥ </span>' : ''}${escapeHtml(name)} ${qtBadge} ${visitedChipHtml}</span>
                <span class="store-row-rating mono"><span style="color:var(--accent-brand)">★</span> ${escapeHtml(rating)}</span>
              </span>
              <span class="store-row-meta">
                <span class="store-row-status ${stKind}">
                  <span class="status-dot ${stKind}"></span>
                  <span>${escapeHtml(stLabel)}</span>
                </span>
                ${stNextText ? `<span class="mono">· ${escapeHtml(stNextText)}</span>` : ''}
                <span>· ${escapeHtml(zone?.name || store.zoneId || '羅斯福路')}</span>
                <span>· ${escapeHtml(store.category || '美食')}</span>
                <span class="mono">· ${escapeHtml(store.priceTier || '$')}</span>
                ${walkChip}
              </span>
              ${
                dishes.length > 0
                  ? `<span class="store-row-dishes">
                      ${dishes
                        .map((d) => `<span class="store-row-dish-chip">${escapeHtml(d)}</span>`)
                        .join('')}
                    </span>`
                  : ''
              }
            </span>
          </button>
        `;
      })
      .join('');
  }

  function renderCrosslineResults() {
    if (!crosslineHostEl) return;
    if (!filters.query || crosslineResults.length === 0) {
      crosslineHostEl.innerHTML = '';
      crosslineHostEl.hidden = true;
      return;
    }
    crosslineHostEl.hidden = false;
    crosslineHostEl.innerHTML = `
      <div class="list-crossline-section" style="margin-top:14px;padding-top:12px;border-top:1.5px dashed var(--border-ink);">
        <div class="panel-section-title" style="margin-bottom:8px;">
          <span>🚇 其他捷運線符合結果（${crosslineResults.length}）</span>
          <span style="font-size:11px;font-weight:500;color:var(--ink-muted)">點擊切換區段</span>
        </div>
        <div class="store-list-items">
          ${crosslineResults
            .map((item, idx) => {
              const color = sanitizeHexColor(item.lineColor, '#008659');
              const badge = escapeHtml(item.badge || item.lineCode || 'G');
              const title = escapeHtml(item.title || item.name || item.zoneName || '');
              const sub = escapeHtml(item.subtitle || item.zoneName || '');
              const typeTag = item.type === 'zone' ? '站點' : '店家';
              return `
                <button type="button" class="store-row-card" data-crossline-idx="${idx}">
                  <span class="store-row-accent" style="background:${escapeHtml(color)}"></span>
                  <span class="store-row-content">
                    <span class="store-row-top">
                      <span class="store-row-name">
                        <span class="zone-pill-badge mono" style="background:${escapeHtml(color)};display:inline-flex;vertical-align:middle;margin-right:4px;">${badge}</span>
                        ${title}
                      </span>
                      <span class="mini-badge" style="font-size:10px;padding:1px 6px;">${typeTag} ↗</span>
                    </span>
                    <span class="store-row-meta">${sub}</span>
                  </span>
                </button>
              `;
            })
            .join('')}
        </div>
      </div>
    `;
  }

  function scheduleCrosslineSearch() {
    if (crosslineTimer) {
      clearTimeout(crosslineTimer);
      crosslineTimer = null;
    }
    const q = filters.query;
    if (!q || !onGlobalSearch) {
      crosslineReqId++;
      crosslineResults = [];
      renderCrosslineResults();
      return;
    }
    const reqId = ++crosslineReqId;
    crosslineTimer = setTimeout(async () => {
      try {
        const res = await onGlobalSearch(q);
        if (reqId !== crosslineReqId) return;
        crosslineResults = Array.isArray(res) ? res : [];
        renderCrosslineResults();
      } catch {
        if (reqId !== crosslineReqId) return;
        crosslineResults = [];
        renderCrosslineResults();
      }
    }, 120);
  }

  function open(preset = null) {
    ensureShell();
    if (preset) {
      if (preset.status !== undefined) {
        filters.status = ['all', 'open', 'fav', 'visited', 'revisit', 'avoid'].includes(
          preset.status
        )
          ? preset.status
          : 'all';
      }
      if (preset.zoneId !== undefined) {
        filters.zoneId = zoneMap.has(preset.zoneId) ? preset.zoneId : 'all';
      }
      if (preset.query !== undefined) {
        filters.query = String(preset.query || '').trim();
        if (searchInputEl) searchInputEl.value = filters.query;
        if (searchClearEl) searchClearEl.hidden = !filters.query;
      }
    }
    if (!isOpen && document.activeElement instanceof HTMLElement && !el.contains(document.activeElement)) {
      lastFocusedEl = document.activeElement;
    }
    isOpen = true;
    renderFilters();
    renderItems();
    scheduleCrosslineSearch();
    el.classList.add('open');
    el.setAttribute('aria-hidden', 'false');
    el.querySelector('[data-list-close]')?.focus({ preventScroll: true });
  }

  function close() {
    isOpen = false;
    el.classList.remove('open');
    el.setAttribute('aria-hidden', 'true');
    if (lastFocusedEl?.isConnected) {
      lastFocusedEl.focus({ preventScroll: true });
    }
    lastFocusedEl = null;
  }

  function setOpenOnly(flag) {
    if (flag) {
      filters.status = 'open';
    } else if (filters.status === 'open') {
      filters.status = 'all';
    }
    if (shellBuilt) {
      renderFilters();
      renderItems();
    }
  }

  function focusSearch() {
    if (searchInputEl) searchInputEl.focus();
  }

  return {
    setData,
    setCheckins,
    updateContext,
    setOpenOnly,
    open,
    close,
    focusSearch,
    isOpen: () => isOpen,
  };
}
