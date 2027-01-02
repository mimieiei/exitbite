/**
 * ExitBite 出站覓食 — First-Visit Frosted-Glass Welcome & Quick-Jump Modal
 * Self-mounts its overlay DOM onto document.body so index.html needs zero edits.
 */

const WELCOME_SEEN_KEY = 'exitbite_welcome_seen_v1';

const FALLBACK_CAMPUSES = [
  { id: 'ntu', name: '台灣大學', segmentId: 'g-south', badge: '台', lineColor: '#2b5b84' },
  { id: 'ntnu', name: '師範大學', segmentId: 'g-south', badge: '師', lineColor: '#a83232' },
  { id: 'ntust', name: '台科大', segmentId: 'g-south', badge: '科', lineColor: '#1f6a7a' },
  { id: 'shu', name: '世新大學', segmentId: 'g-south', badge: '世', lineColor: '#b35a20' },
  { id: 'ntpu', name: '臺北大學', segmentId: 'g-north', badge: '北', lineColor: '#2d5a8a' },
  { id: 'scu', name: '東吳大學', segmentId: 'g-north', badge: '東', lineColor: '#8b1e24' },
  { id: 'utaipei', name: '北市大', segmentId: 'g-north', badge: '市', lineColor: '#2c5f8a' },
  { id: 'ntue', name: '國北教大', segmentId: 'br-south', badge: '教', lineColor: '#2e6b5e' },
  { id: 'nccu', name: '政治大學', segmentId: 'br-south', badge: '政', lineColor: '#244b7a' },
  { id: 'usc', name: '實踐大學', segmentId: 'br-north', badge: '實', lineColor: '#9c2d3b' },
  { id: 'ntut', name: '北科大', segmentId: 'bl-east', badge: '北', lineColor: '#1b4f8a' },
];

const POPULAR_STATIONS = [
  { zoneId: 'gongguan', segmentId: 'g-south', badge: 'G07', name: '公館', lineColor: '#008659' },
  { zoneId: 'zhongshan', segmentId: 'g-north', badge: 'G14', name: '中山', lineColor: '#008659' },
  { zoneId: 'ximen', segmentId: 'g-north', badge: 'G12', name: '西門', lineColor: '#008659' },
  { zoneId: 'dazhi', segmentId: 'br-north', badge: 'BR14', name: '大直', lineColor: '#c48c31' },
  { zoneId: 'neihu', segmentId: 'br-north', badge: 'BR19', name: '內湖', lineColor: '#c48c31' },
  { zoneId: 'taipei-main', segmentId: 'bl-east', badge: 'BL12', name: '台北車站', lineColor: '#0070bd' },
  { zoneId: 'zhongxiao-dunhua', segmentId: 'bl-east', badge: 'BL16', name: '忠孝敦化', lineColor: '#0070bd' },
  { zoneId: 'city-hall', segmentId: 'bl-east', badge: 'BL18', name: '市政府', lineColor: '#0070bd' },
];

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function safeHex(color, fallback = '#008659') {
  return /^#[0-9a-fA-F]{6}$/.test(String(color || '').trim()) ? String(color).trim() : fallback;
}

function hasDeepLinkHash() {
  const hash = String(window.location.hash || '');
  return /^#\/(s|z|bingo)\//.test(hash);
}

export function createWelcomeModal({
  zones: initialZones = [],
  onLocateNearest,
  onSearch,
  onSelectResult,
  onSelectZone,
  onOpen,
  onClose,
} = {}) {
  let zones = Array.isArray(initialZones) ? initialZones : [];
  let overlayEl = null;
  let searchInputEl = null;
  let searchResultsEl = null;
  let locateBtnEl = null;
  let locateStatusEl = null;
  let campusHostEl = null;
  let lastFocusedEl = null;
  let searchTimer = null;
  let searchSeq = 0;
  let latestResults = [];
  let isOpenState = false;
  let isLocating = false;

  function markSeen() {
    try {
      window.localStorage.setItem(WELCOME_SEEN_KEY, '1');
    } catch {
      // Ignore private-mode / quota errors
    }
  }

  function shouldAutoOpen() {
    if (hasDeepLinkHash()) return false;
    try {
      return !window.localStorage.getItem(WELCOME_SEEN_KEY);
    } catch {
      return false;
    }
  }

  function getCampusList() {
    const fromZones = zones
      .filter((z) => z && (z.isCampus || z.kind === 'campus'))
      .map((z) => ({
        id: z.id,
        name: z.name || z.id,
        segmentId: z.segmentId || '',
        badge: String(z.badge || z.code || (z.name || '校').slice(0, 1)),
        lineColor: safeHex(z.lineColor || z.accentColor, '#2b5b84'),
      }));
    return fromZones.length > 0 ? fromZones : FALLBACK_CAMPUSES;
  }

  function renderCampusChips() {
    if (!campusHostEl) return;
    const campuses = getCampusList();
    campusHostEl.innerHTML = campuses
      .map(
        (c) => `
          <button
            type="button"
            class="welcome-chip"
            data-welcome-zone="${escapeHtml(c.id)}"
            data-welcome-segment="${escapeHtml(c.segmentId)}"
          >
            <span class="welcome-chip-badge mono" style="background:${escapeHtml(c.lineColor)}">${escapeHtml(c.badge)}</span>
            <span>${escapeHtml(c.name)}</span>
          </button>
        `
      )
      .join('');
  }

  function renderSearchResults(items, query) {
    if (!searchResultsEl) return;
    const trimmed = String(query || '').trim();
    if (!trimmed) {
      latestResults = [];
      searchResultsEl.hidden = true;
      searchResultsEl.innerHTML = '';
      return;
    }
    const list = Array.isArray(items) ? items.slice(0, 6) : [];
    latestResults = list;
    searchResultsEl.hidden = false;

    if (list.length === 0) {
      searchResultsEl.innerHTML = `
        <div class="welcome-search-empty">找不到「${escapeHtml(trimmed)}」相關站點或店家</div>
      `;
      return;
    }

    searchResultsEl.innerHTML = list
      .map((item, idx) => {
        const color = safeHex(item.lineColor, '#008659');
        const badge = String(item.badge || (item.type === 'zone' ? '站' : '店'));
        const title = item.store?.name || item.name || item.zoneName || item.zoneId || '';
        const typeLabel = item.type === 'store' ? '店家' : '站點';
        const sub = item.subtitle || (item.type === 'store' ? item.zoneName : '');
        return `
          <button type="button" class="welcome-search-item" data-search-idx="${idx}">
            <span class="welcome-chip-badge mono" style="background:${escapeHtml(color)}">${escapeHtml(badge)}</span>
            <span class="welcome-search-item-text">
              <span class="welcome-search-item-title">${escapeHtml(title)}</span>
              ${sub ? `<span class="welcome-search-item-sub">${escapeHtml(sub)}</span>` : ''}
            </span>
            <span class="welcome-search-type">${typeLabel}</span>
          </button>
        `;
      })
      .join('');
  }

  function ensureDom() {
    if (overlayEl) return;
    overlayEl = document.getElementById('welcome-modal');
    if (!overlayEl) {
      overlayEl = document.createElement('div');
      overlayEl.id = 'welcome-modal';
      overlayEl.className = 'modal-overlay welcome-modal';
      overlayEl.setAttribute('role', 'dialog');
      overlayEl.setAttribute('aria-modal', 'true');
      overlayEl.setAttribute('aria-labelledby', 'welcome-modal-title');
      overlayEl.hidden = true;
      document.body.appendChild(overlayEl);
    }

    overlayEl.innerHTML = `
      <div class="modal-card welcome-card">
        <div class="welcome-accent-strip" aria-hidden="true">
          <span style="background:#008659"></span>
          <span style="background:#c48c31"></span>
          <span style="background:#0070bd"></span>
        </div>

        <div class="welcome-head">
          <div class="welcome-title-wrap">
            <h2 id="welcome-modal-title" class="welcome-title">
              <span aria-hidden="true">🍜</span>
              <span>出站覓食 <span class="site-title-en mono">ExitBite</span></span>
            </h2>
            <p class="welcome-subtitle">3 條捷運線・63 區・1,042 家台北出站美食</p>
          </div>
          <button type="button" class="icon-btn" data-welcome-close aria-label="關閉歡迎選單">✕</button>
        </div>

        <div class="welcome-primary-actions">
          <button type="button" class="welcome-locate-btn" data-welcome-locate>
            <span aria-hidden="true">📍</span>
            <span data-welcome-locate-label>找離我最近的捷運站</span>
          </button>
          <div class="welcome-locate-status" data-welcome-locate-status hidden role="status" aria-live="polite"></div>

          <div class="welcome-search-wrap">
            <span class="search-icon" aria-hidden="true">🔍</span>
            <input
              type="search"
              class="welcome-search-input"
              data-welcome-search
              placeholder="跨線搜尋捷運站、大學、店名或料理…"
              autocomplete="off"
              aria-label="全站跨線搜尋站點或店家"
            />
          </div>
          <div class="welcome-search-results" data-welcome-search-results hidden></div>
        </div>

        <section class="welcome-section" aria-label="11 所大學直達">
          <div class="welcome-section-title">🎓 11 所大學直達</div>
          <div class="welcome-chips" data-welcome-campuses></div>
        </section>

        <section class="welcome-section" aria-label="3 條線熱門站點快選">
          <div class="welcome-section-title">🚇 3 條線熱門站點快選</div>
          <div class="welcome-chips" data-welcome-popular>
            ${POPULAR_STATIONS.map(
              (s) => `
                <button
                  type="button"
                  class="welcome-chip"
                  data-welcome-zone="${escapeHtml(s.zoneId)}"
                  data-welcome-segment="${escapeHtml(s.segmentId)}"
                >
                  <span class="welcome-chip-badge mono" style="background:${escapeHtml(s.lineColor)}">${escapeHtml(s.badge)}</span>
                  <span>${escapeHtml(s.name)}</span>
                </button>
              `
            ).join('')}
          </div>
        </section>

        <div class="welcome-foot">
          <button type="button" class="welcome-start-btn" data-welcome-start>
            <span>直接開始逛街 →</span>
          </button>
        </div>
      </div>
    `;

    searchInputEl = overlayEl.querySelector('[data-welcome-search]');
    searchResultsEl = overlayEl.querySelector('[data-welcome-search-results]');
    locateBtnEl = overlayEl.querySelector('[data-welcome-locate]');
    locateStatusEl = overlayEl.querySelector('[data-welcome-locate-status]');
    campusHostEl = overlayEl.querySelector('[data-welcome-campuses]');

    renderCampusChips();

    // Backdrop & close buttons
    overlayEl.addEventListener('click', (e) => {
      if (
        e.target === overlayEl ||
        e.target.closest('[data-welcome-close]') ||
        e.target.closest('[data-welcome-start]')
      ) {
        close();
        return;
      }

      const resultBtn = e.target.closest('[data-search-idx]');
      if (resultBtn) {
        const idx = Number(resultBtn.dataset.searchIdx);
        const item = latestResults[idx];
        if (item) {
          close();
          onSelectResult?.(item);
        }
        return;
      }

      const zoneBtn = e.target.closest('[data-welcome-zone]');
      if (zoneBtn) {
        const zoneId = zoneBtn.dataset.welcomeZone;
        const segmentId = zoneBtn.dataset.welcomeSegment || '';
        if (zoneId) {
          close();
          if (onSelectZone) {
            onSelectZone({ zoneId, segmentId });
          } else if (onSelectResult) {
            onSelectResult({ type: 'zone', zoneId, segmentId });
          }
        }
      }
    });

    // Locate nearest MRT station
    locateBtnEl?.addEventListener('click', async () => {
      if (isLocating || !onLocateNearest) return;
      isLocating = true;
      const labelEl = locateBtnEl.querySelector('[data-welcome-locate-label]');
      locateBtnEl.disabled = true;
      if (labelEl) labelEl.textContent = '定位中，尋找最近捷運站…';
      if (locateStatusEl) {
        locateStatusEl.hidden = false;
        locateStatusEl.textContent = '正在取得位置資訊…';
      }
      try {
        const res = await onLocateNearest();
        if (res && res.ok === false) {
          if (locateStatusEl) {
            locateStatusEl.hidden = false;
            locateStatusEl.textContent = res.message || '無法取得定位，請手動選站或搜尋';
          }
        } else if (res && res.zone) {
          const dist = Number.isFinite(res.distanceMeters)
            ? res.distanceMeters >= 1000
              ? `約 ${(res.distanceMeters / 1000).toFixed(1)} 公里`
              : `約 ${Math.round(res.distanceMeters)} 公尺`
            : '';
          if (locateStatusEl) {
            locateStatusEl.hidden = false;
            locateStatusEl.textContent = `✓ 已定位：${res.zone.name}${dist ? `（${dist}）` : ''}`;
          }
          setTimeout(() => {
            if (isOpenState) close();
          }, 550);
        } else if (isOpenState) {
          close();
        }
      } catch (err) {
        if (locateStatusEl) {
          locateStatusEl.hidden = false;
          locateStatusEl.textContent = err?.message || '定位失敗，請改用搜尋或直接選站';
        }
      } finally {
        isLocating = false;
        locateBtnEl.disabled = false;
        if (labelEl) labelEl.textContent = '找離我最近的捷運站';
      }
    });

    // Live cross-line search
    searchInputEl?.addEventListener('input', () => {
      const q = searchInputEl.value;
      if (searchTimer) clearTimeout(searchTimer);
      if (!q.trim()) {
        renderSearchResults([], '');
        return;
      }
      searchTimer = setTimeout(async () => {
        const seq = ++searchSeq;
        if (!onSearch) return;
        try {
          const results = await onSearch(q.trim());
          if (seq !== searchSeq) return;
          renderSearchResults(results, q);
        } catch {
          if (seq !== searchSeq) return;
          renderSearchResults([], q);
        }
      }, 110);
    });

    // Keyboard Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isOpenState) {
        close();
      }
    });
  }

  function setZones(nextZones = []) {
    if (Array.isArray(nextZones) && nextZones.length > 0) {
      zones = nextZones;
      renderCampusChips();
    }
  }

  function open({ zones: nextZones } = {}) {
    ensureDom();
    if (Array.isArray(nextZones) && nextZones.length > 0) {
      setZones(nextZones);
    }
    if (!isOpenState && document.activeElement instanceof HTMLElement) {
      lastFocusedEl = document.activeElement;
    }
    isOpenState = true;
    if (locateStatusEl) {
      locateStatusEl.hidden = true;
      locateStatusEl.textContent = '';
    }
    if (searchInputEl) {
      searchInputEl.value = '';
    }
    renderSearchResults([], '');
    overlayEl.hidden = false;
    onOpen?.();
    overlayEl.querySelector('[data-welcome-locate]')?.focus({ preventScroll: true });
  }

  function close() {
    if (!overlayEl || !isOpenState) return;
    isOpenState = false;
    markSeen();
    overlayEl.hidden = true;
    onClose?.();
    if (lastFocusedEl?.isConnected) {
      lastFocusedEl.focus({ preventScroll: true });
    }
    lastFocusedEl = null;
  }

  return {
    open,
    close,
    isOpen: () => isOpenState,
    setZones,
    shouldAutoOpen,
    markSeen,
  };
}
