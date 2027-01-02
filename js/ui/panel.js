/**
 * Store Detail Slide Drawer / Mobile Bottom Sheet (#panel)
 * - Editorial Neo-brutalist card with inline SVG dish illustrations (zero broken images)
 * - Live open/closed status & 7-day hours table synced to the simulated clock
 * - LocalStorage bookmarks & personal tasting memo
 */

import { DAY_LABELS, formatTime } from '../core/clock.js?v=2027.01.02-1';
import {
  getStatusDisplay,
  attachMobileSwipeToClose,
} from './shared.js?v=2027.01.02-1';
import {
  buildShareInvite,
  renderCheckinBarInner,
  renderPanelHtml,
} from './panel-templates.js?v=2027.01.02-1';

export function createPanelController({
  el,
  onClose,
  onToggleBookmark,
  onToggleVisited,
  onSetVerdict,
  onIncrementVisit,
  onChangeRandomMode,
  onSaveNote,
  onTagClick,
  onCopyLink,
  onRerollRandom,
}) {
  let currentStore = null;
  let currentZone = null;
  let currentCheckin = null;
  let isOpen = false;
  let saveTimer = null;
  let pendingSave = null;
  let lastFocusedEl = null;

  const displayDayOrder = [1, 2, 3, 4, 5, 6, 0];

  function flushPendingNoteSave() {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    if (pendingSave) {
      const { storeId, value } = pendingSave;
      pendingSave = null;
      onSaveNote?.(storeId, value);
    }
  }

  function open({
    store,
    zone,
    status,
    dayIndex,
    minutes,
    isBookmarked,
    isVisited = false,
    checkin = null,
    note,
    randomMeta = null,
  }) {
    if (!store) return;
    flushPendingNoteSave();
    const wasOpen = isOpen;
    if (!wasOpen && document.activeElement instanceof HTMLElement && !el.contains(document.activeElement)) {
      lastFocusedEl = document.activeElement;
    }
    currentStore = store;
    currentZone = zone || null;
    currentCheckin = isVisited
      ? checkin || { verdict: null, count: 1, lastDate: '' }
      : null;
    isOpen = true;

    el.innerHTML = renderPanelHtml({
      store,
      zone,
      status,
      dayIndex,
      minutes,
      isBookmarked,
      isVisited,
      currentCheckin,
      note,
      randomMeta,
    });

    // Wire events inside panel
    el.querySelector('[data-panel-close]')?.addEventListener('click', () => {
      onClose?.();
    });

    const handleFavClick = () => {
      if (!currentStore) return;
      const nextFav = onToggleBookmark?.(currentStore.id);
      syncBookmarkUI(Boolean(nextFav));
    };

    el.querySelector('[data-panel-fav]')?.addEventListener('click', handleFavClick);
    el.querySelector('[data-panel-fav-inline]')?.addEventListener('click', handleFavClick);

    el.querySelector('[data-panel-visited]')?.addEventListener('click', () => {
      if (!currentStore) return;
      const nextVisited = onToggleVisited?.(currentStore.id);
      const visBool = Boolean(nextVisited);
      syncVisitedUI(visBool);
      syncCheckinUI(
        visBool,
        visBool ? currentCheckin || { verdict: null, count: 1, lastDate: '' } : null
      );
    });

    el.querySelector('[data-panel-checkin-bar]')?.addEventListener('click', (e) => {
      if (!currentStore) return;
      const incBtn = e.target.closest('[data-panel-visit-inc]');
      if (incBtn) {
        const prevCheckin = currentCheckin;
        const res = onIncrementVisit?.(currentStore.id);
        if (res && typeof res === 'object') {
          syncCheckinUI(true, res);
        } else if (currentCheckin === prevCheckin) {
          const prevCount = Math.max(1, Number(prevCheckin?.count) || 1);
          syncCheckinUI(true, {
            ...(prevCheckin || { verdict: null, lastDate: '' }),
            count: prevCount + 1,
          });
        }
        return;
      }
      const vBtn = e.target.closest('[data-panel-verdict]');
      if (vBtn) {
        const val = vBtn.dataset.panelVerdict;
        const prevCheckin = currentCheckin;
        const nextVerdict = prevCheckin?.verdict === val ? null : val;
        const res = onSetVerdict?.(currentStore.id, nextVerdict);
        if (res && typeof res === 'object') {
          syncCheckinUI(true, res);
        } else if (currentCheckin === prevCheckin) {
          syncCheckinUI(true, {
            ...(prevCheckin || { count: 1, lastDate: '' }),
            verdict: nextVerdict,
          });
        }
      }
    });

    el.querySelector('[data-panel-copy-link]')?.addEventListener('click', async () => {
      if (!currentStore) return;
      const invite = buildShareInvite(currentStore, currentZone);
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        try {
          await navigator.share({
            title: invite.title,
            text: invite.text,
            url: invite.url,
          });
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
      }
      onCopyLink?.(currentStore, invite.text);
    });

    el.querySelector('[data-panel-random-reroll]')?.addEventListener('click', () => {
      onRerollRandom?.({
        zoneOnly: Boolean(randomMeta?.zoneOnly),
        targetZoneId: randomMeta?.zoneId || currentStore?.zoneId || null,
        priceTier: randomMeta?.priceTier || 'all',
        category: randomMeta?.category || 'all',
        mode: randomMeta?.mode || 'all',
        skipCurrent: true,
      });
    });

    el.querySelector('[data-panel-random-scope]')?.addEventListener('click', () => {
      const nextZoneOnly = !randomMeta?.zoneOnly;
      onRerollRandom?.({
        zoneOnly: nextZoneOnly,
        targetZoneId: randomMeta?.zoneId || currentStore?.zoneId || null,
        priceTier: randomMeta?.priceTier || 'all',
        category: randomMeta?.category || 'all',
        mode: randomMeta?.mode || 'all',
        skipCurrent: false,
      });
    });

    for (const mBtn of el.querySelectorAll('[data-random-mode]')) {
      mBtn.addEventListener('click', () => {
        const nextMode = mBtn.dataset.randomMode || 'all';
        onChangeRandomMode?.(nextMode);
      });
    }

    for (const pBtn of el.querySelectorAll('[data-random-price]')) {
      pBtn.addEventListener('click', () => {
        onRerollRandom?.({
          zoneOnly: Boolean(randomMeta?.zoneOnly),
          targetZoneId: randomMeta?.zoneId || currentStore?.zoneId || null,
          priceTier: pBtn.dataset.randomPrice || 'all',
          category: randomMeta?.category || 'all',
          mode: randomMeta?.mode || 'all',
          skipCurrent: false,
        });
      });
    }

    for (const cBtn of el.querySelectorAll('[data-random-cat]')) {
      cBtn.addEventListener('click', () => {
        onRerollRandom?.({
          zoneOnly: Boolean(randomMeta?.zoneOnly),
          targetZoneId: randomMeta?.zoneId || currentStore?.zoneId || null,
          priceTier: randomMeta?.priceTier || 'all',
          category: cBtn.dataset.randomCat || 'all',
          mode: randomMeta?.mode || 'all',
          skipCurrent: false,
        });
      });
    }

    // Mobile swipe-down-to-close on header/handle
    attachMobileSwipeToClose(
      [el.querySelector('.drawer-header'), el.querySelector('.drawer-handle')],
      onClose
    );

    for (const tagBtn of el.querySelectorAll('[data-panel-tag]')) {
      tagBtn.addEventListener('click', () => {
        const tag = tagBtn.dataset.panelTag;
        if (tag) onTagClick?.(tag);
      });
    }

    const memoInput = el.querySelector('[data-panel-memo]');
    const savedHint = el.querySelector('[data-memo-saved]');
    if (memoInput) {
      const storeId = store.id;
      memoInput.addEventListener('input', () => {
        const val = memoInput.value;
        pendingSave = { storeId, value: val };
        if (saveTimer) clearTimeout(saveTimer);
        if (savedHint) savedHint.textContent = '儲存中…';
        saveTimer = setTimeout(() => {
          flushPendingNoteSave();
          if (currentStore?.id === storeId && savedHint) {
            savedHint.textContent = '已儲存在本機 ✓';
          }
        }, 220);
      });
    }

    el.classList.add('open');
    el.setAttribute('aria-hidden', 'false');
    const bodyEl = el.querySelector('.drawer-body');
    if (bodyEl) bodyEl.scrollTop = 0;
    if (!wasOpen) {
      el.querySelector('[data-panel-close]')?.focus({ preventScroll: true });
    }
  }

  function syncVisitedUI(isVis) {
    const btn = el.querySelector('[data-panel-visited]');
    if (btn) {
      btn.classList.toggle('is-visited', isVis);
      btn.setAttribute('aria-pressed', String(isVis));
      btn.title = isVis ? '已吃過打卡（點擊取消）' : '標記已吃過';
      btn.setAttribute('aria-label', isVis ? '取消已吃過打卡' : '標記已吃過');
    }
  }

  function syncBookmarkUI(isFav) {
    const topBtn = el.querySelector('[data-panel-fav]');
    if (topBtn) {
      topBtn.classList.toggle('is-fav', isFav);
      topBtn.setAttribute('aria-pressed', String(isFav));
      topBtn.textContent = isFav ? '♥' : '♡';
      topBtn.title = isFav ? '取消收藏' : '加入收藏';
    }
    const inlineBtn = el.querySelector('[data-panel-fav-inline]');
    if (inlineBtn) {
      inlineBtn.classList.toggle('is-fav', isFav);
      inlineBtn.textContent = isFav ? '♥ 已收藏到口袋名單' : '♡ 加入收藏名單';
    }
  }

  function refreshTime({ dayIndex, minutes, status }) {
    if (!isOpen || !currentStore) return;
    const disp = getStatusDisplay(status);
    const statusKind = disp.kind;
    const statusLabel = disp.label;
    const nextText = disp.nextText;

    const banner = el.querySelector('[data-panel-status-banner]');
    const dot = el.querySelector('[data-panel-status-dot]');
    const labelEl = el.querySelector('[data-panel-status-label]');
    const nextEl = el.querySelector('[data-panel-next-text]');
    const simClock = el.querySelector('[data-panel-sim-clock]');

    if (banner) banner.className = `status-banner ${statusKind}`;
    if (dot) dot.className = `status-dot ${statusKind}`;
    if (labelEl) labelEl.textContent = statusLabel;
    if (nextEl) nextEl.textContent = nextText;
    if (simClock) simClock.textContent = `(${DAY_LABELS[dayIndex] || '週一'} ${formatTime(minutes)})`;

    const rows = el.querySelectorAll('[data-day-row]');
    for (const row of rows) {
      const idx = Number(row.dataset.dayRow);
      const isToday = idx === dayIndex;
      row.classList.toggle('is-today', isToday);
      const firstTd = row.querySelector('td');
      if (firstTd) {
        firstTd.textContent = `${DAY_LABELS[idx]}${isToday ? ' ·' : ''}`;
      }
    }
  }

  function syncCheckinUI(isVis, checkin = null) {
    const bar = el.querySelector('[data-panel-checkin-bar]');
    if (!bar) return;
    if (!isVis) {
      currentCheckin = null;
      bar.hidden = true;
      bar.innerHTML = '';
      return;
    }
    currentCheckin = checkin || { verdict: null, count: 1, lastDate: '' };
    bar.hidden = false;
    bar.innerHTML = renderCheckinBarInner(currentCheckin);
  }

  function syncUserState({ isBookmarked, isVisited, checkin, note } = {}) {
    if (!isOpen || !currentStore) return;
    if (typeof isBookmarked === 'boolean') syncBookmarkUI(isBookmarked);
    if (typeof isVisited === 'boolean') {
      syncVisitedUI(isVisited);
      syncCheckinUI(isVisited, checkin !== undefined ? checkin : currentCheckin);
    } else if (checkin !== undefined) {
      syncCheckinUI(Boolean(checkin), checkin);
    }
    if (typeof note === 'string') {
      const memoInput = el.querySelector('[data-panel-memo]');
      if (memoInput && document.activeElement !== memoInput) {
        memoInput.value = note;
      }
    }
  }

  function close() {
    flushPendingNoteSave();
    isOpen = false;
    currentStore = null;
    currentZone = null;
    el.classList.remove('open');
    el.setAttribute('aria-hidden', 'true');
    if (lastFocusedEl?.isConnected) {
      lastFocusedEl.focus({ preventScroll: true });
    }
    lastFocusedEl = null;
  }

  function getOpenStoreId() {
    return isOpen && currentStore ? currentStore.id : null;
  }

  return {
    open,
    close,
    refreshTime,
    syncBookmarkUI,
    syncUserState,
    getOpenStoreId,
    isOpen: () => isOpen,
  };
}
