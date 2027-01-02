/**
 * Top & Bottom Editorial HUD + Selection Criteria Modal Controller
 */

import { DAYS, DAY_LABELS, formatTime } from '../core/clock.js?v=2027.01.02-1';
import { escapeHtml, sanitizeHexColor } from './shared.js?v=2027.01.02-1';
import {
  renderPassportCanvas,
  renderPassportStationProgress,
  downloadPassportPng,
  sharePassportCard,
} from '../app/passport.js?v=2027.01.02-1';

function getWeatherSvg(condition) {
  const stroke = 'currentColor';
  switch (condition) {
    case 'clear-night':
      return `
        <svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <path d="M23.5 22.8A9.5 9.5 0 0 1 13.2 12.5a9.6 9.6 0 0 1 1.4-5 10.2 10.2 0 1 0 13.9 13.9 9.5 9.5 0 0 1-5 1.4Z"
            fill="#f4d06f" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
          <path d="M26 8.5v3M24.5 10h3" stroke="#f4d06f" stroke-width="1.6" stroke-linecap="round"/>
        </svg>`;
    case 'drizzle':
      return `
        <svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <path d="M11 22h14.5a5 5 0 0 0 .8-9.9A7.2 7.2 0 0 0 12.4 10a5.6 5.6 0 0 0-1.4 12Z"
            fill="#cbd8e8" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
          <path d="M13 25.5l-1.5 4M18.5 25.5l-1.5 4M24 25.5l-1.5 4"
            stroke="#3b82c4" stroke-width="2" stroke-linecap="round"/>
        </svg>`;
    case 'cloudy':
      return `
        <svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <path d="M10.5 24.5h15.5a5.2 5.2 0 0 0 .9-10.3A7.6 7.6 0 0 0 12.2 12a5.8 5.8 0 0 0-1.7 12.5Z"
            fill="#dfd9cc" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
        </svg>`;
    case 'partly':
      return `
        <svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <circle cx="14.5" cy="14" r="5.2" fill="#f3c13a" stroke="${stroke}" stroke-width="1.7"/>
          <path d="M14.5 5.5v2M8.3 7.8l1.4 1.4M6 14h2M20.7 7.8l-1.4 1.4"
            stroke="${stroke}" stroke-width="1.6" stroke-linecap="round"/>
          <path d="M13.5 25.5h13a4.6 4.6 0 0 0 .7-9.1A6.6 6.6 0 0 0 14.7 14.8a5 5 0 0 0-1.2 10.7Z"
            fill="#f4efe6" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
        </svg>`;
    case 'sunny':
    default:
      return `
        <svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <circle cx="18" cy="18" r="6.2" fill="#f3bf32" stroke="${stroke}" stroke-width="1.8"/>
          <path d="M18 6v3M18 27v3M6 18h3M27 18h3M9.5 9.5l2.2 2.2M24.3 24.3l2.2 2.2M26.5 9.5l-2.2 2.2M11.7 24.3l-2.2 2.2"
            stroke="${stroke}" stroke-width="1.8" stroke-linecap="round"/>
        </svg>`;
  }
}

function getZonePillBadge(zone) {
  const isMrt = zone.kind === 'mrt';
  const bg = sanitizeHexColor(
    zone.lineColor || zone.accentColor,
    isMrt ? '#008659' : '#2b5b84'
  );
  const text = String(zone.badge || (isMrt ? 'G' : (zone.code || zone.name || '校').slice(0, 1)));
  return {
    text,
    bg,
    label: isMrt ? `${zone.code ? `${zone.code} ` : ''}${zone.name}` : zone.name,
  };
}

export function createHudController({
  onSegmentChange,
  onTransfer,
  onZoneJump,
  onDayChange,
  onMinutesChange,
  onResetNow,
  onRandomPick,
  onToggleOpenOnly,
  onVisitedClick,
  onWelcomeClick,
  onBingoClick,
  onPassportClick,
  onToggleList,
}) {
  const titleEl = document.getElementById('site-title');
  const subtitleEl = document.getElementById('site-subtitle');
  const segmentSwitcherEl = document.getElementById('segment-switcher');
  const segmentBadgeEl = document.getElementById('segment-switcher-badge');
  const segmentLabelEl = document.getElementById('segment-switcher-label');
  const segmentMenuEl = document.getElementById('segment-menu');
  const openOnlyBtn = document.getElementById('btn-open-only');
  const visitedProgressEl = document.getElementById('visited-progress');
  const welcomeBtnEl = document.getElementById('btn-welcome');
  const bingoBtnEl = document.getElementById('btn-bingo');
  const passportBtnEl = document.getElementById('btn-passport');
  const criteriaBtn = document.getElementById('btn-criteria');
  const criteriaModal = document.getElementById('criteria-modal');
  const cctvModal = document.getElementById('cctv-modal');
  const passportModal = document.getElementById('passport-modal');

  const weatherIconEl = document.getElementById('weather-icon');
  const periodZhEl = document.getElementById('period-zh');
  const statusLineEl = document.getElementById('status-line');
  const weatherLineEl = document.getElementById('weather-line');

  const zonePillsEl = document.getElementById('zone-pills');
  const zoneScrollPrevEl = document.getElementById('zone-scroll-prev');
  const zoneScrollNextEl = document.getElementById('zone-scroll-next');
  const daySelectEl = document.getElementById('day-select');
  const timeSliderEl = document.getElementById('time-slider');
  const clockReadoutEl = document.getElementById('clock-readout');
  const btnNowEl = document.getElementById('btn-now');
  const btnRandomEl = document.getElementById('btn-random');
  const btnListEl = document.getElementById('btn-list');

  let currentMeta = null;
  let currentActiveZoneId = null;
  let currentZonesById = new Map();
  let currentSegments = [];
  let currentSegmentId = null;
  let lastFocusedBeforeModal = null;

  // Populate weekday selector (Mon..Sun for Taiwan familiarity, value = 0..6 matching DAYS)
  const displayDayOrder = [1, 2, 3, 4, 5, 6, 0];
  daySelectEl.innerHTML = displayDayOrder
    .map((idx) => `<option value="${idx}">${escapeHtml(DAY_LABELS[idx] || DAYS[idx])}</option>`)
    .join('');

  // Zone pills horizontal scroll buttons & desktop mouse-wheel support
  function updateZoneScrollBtns() {
    if (!zonePillsEl || !zoneScrollPrevEl || !zoneScrollNextEl) return;
    const maxScroll = zonePillsEl.scrollWidth - zonePillsEl.clientWidth;
    const hasOverflow = maxScroll > 4;
    zoneScrollPrevEl.hidden = !hasOverflow || zonePillsEl.scrollLeft <= 4;
    zoneScrollNextEl.hidden = !hasOverflow || zonePillsEl.scrollLeft >= maxScroll - 4;
  }

  if (zonePillsEl) {
    zonePillsEl.addEventListener('scroll', updateZoneScrollBtns, { passive: true });
    zonePillsEl.addEventListener(
      'wheel',
      (e) => {
        if (zonePillsEl.scrollWidth <= zonePillsEl.clientWidth + 2) return;
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
          zonePillsEl.scrollLeft += e.deltaY;
          e.preventDefault();
          e.stopPropagation();
        }
      },
      { passive: false }
    );
    window.addEventListener('resize', updateZoneScrollBtns, { passive: true });
  }

  zoneScrollPrevEl?.addEventListener('click', () => {
    const step = Math.max(240, Math.round(zonePillsEl.clientWidth * 0.55));
    zonePillsEl.scrollBy({ left: -step, behavior: 'smooth' });
  });

  zoneScrollNextEl?.addEventListener('click', () => {
    const step = Math.max(240, Math.round(zonePillsEl.clientWidth * 0.55));
    zonePillsEl.scrollBy({ left: step, behavior: 'smooth' });
  });

  // Segment switcher dropdown popover
  function closeSegmentMenu({ restoreFocus = false } = {}) {
    if (!segmentMenuEl || !segmentSwitcherEl) return;
    segmentMenuEl.hidden = true;
    segmentSwitcherEl.setAttribute('aria-expanded', 'false');
    if (restoreFocus) {
      segmentSwitcherEl.focus({ preventScroll: true });
    }
  }

  function positionSegmentMenu() {
    if (!segmentMenuEl || !segmentSwitcherEl) return;
    const rect = segmentSwitcherEl.getBoundingClientRect();
    const menuWidth = Math.max(236, segmentMenuEl.offsetWidth || 236);
    const maxLeft = Math.max(12, window.innerWidth - menuWidth - 12);
    const left = Math.max(12, Math.min(rect.left, maxLeft));
    segmentMenuEl.style.top = `${Math.round(rect.bottom + 6)}px`;
    segmentMenuEl.style.left = `${Math.round(left)}px`;
  }

  function openSegmentMenu() {
    if (!segmentMenuEl || !segmentSwitcherEl) return;
    segmentMenuEl.hidden = false;
    segmentSwitcherEl.setAttribute('aria-expanded', 'true');
    positionSegmentMenu();
    const activeOpt =
      segmentMenuEl.querySelector('.segment-option.active') ||
      segmentMenuEl.querySelector('.segment-option');
    activeOpt?.focus({ preventScroll: true });
  }

  segmentSwitcherEl?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (segmentMenuEl?.hidden) {
      openSegmentMenu();
    } else {
      closeSegmentMenu();
    }
  });

  segmentMenuEl?.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const opts = Array.from(segmentMenuEl.querySelectorAll('.segment-option'));
    if (opts.length === 0) return;
    e.preventDefault();
    const idx = opts.indexOf(document.activeElement);
    const nextIdx =
      e.key === 'ArrowDown'
        ? (idx + 1) % opts.length
        : (idx - 1 + opts.length) % opts.length;
    opts[nextIdx]?.focus({ preventScroll: true });
  });

  document.addEventListener('click', (e) => {
    if (!segmentMenuEl || segmentMenuEl.hidden) return;
    if (
      !segmentMenuEl.contains(e.target) &&
      !segmentSwitcherEl?.contains(e.target)
    ) {
      closeSegmentMenu();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && segmentMenuEl && !segmentMenuEl.hidden) {
      closeSegmentMenu({ restoreFocus: true });
    }
  });

  window.addEventListener(
    'resize',
    () => {
      if (segmentMenuEl && !segmentMenuEl.hidden) {
        positionSegmentMenu();
      }
    },
    { passive: true }
  );

  // Bind weekday select & time slider
  daySelectEl.addEventListener('change', () => {
    const val = Number(daySelectEl.value);
    if (Number.isInteger(val) && val >= 0 && val <= 6) {
      onDayChange?.(val);
    }
  });

  timeSliderEl.addEventListener('input', () => {
    const mins = Number(timeSliderEl.value);
    updateSliderFill(mins);
    onMinutesChange?.(mins);
  });

  btnNowEl.addEventListener('click', () => {
    onResetNow?.();
  });

  btnRandomEl?.addEventListener('click', () => {
    const dice = btnRandomEl.querySelector('.dice-icon');
    if (dice) {
      dice.classList.remove('rolling');
      void dice.offsetWidth;
      dice.classList.add('rolling');
    }
    onRandomPick?.();
  });

  btnListEl.addEventListener('click', () => {
    onToggleList?.();
  });

  openOnlyBtn?.addEventListener('click', () => {
    onToggleOpenOnly?.();
  });

  visitedProgressEl?.addEventListener('click', () => {
    onVisitedClick?.();
  });

  welcomeBtnEl?.addEventListener('click', () => {
    onWelcomeClick?.();
  });

  bingoBtnEl?.addEventListener('click', () => {
    onBingoClick?.();
  });

  passportBtnEl?.addEventListener('click', () => {
    onPassportClick?.();
  });

  criteriaBtn.addEventListener('click', () => {
    openCriteriaModal();
  });

  criteriaModal.addEventListener('click', (e) => {
    if (e.target === criteriaModal || e.target.closest('[data-close-modal]')) {
      closeCriteriaModal();
    }
  });

  function updateSliderFill(minutes) {
    const pct = Math.max(0, Math.min(100, (minutes / 1435) * 100));
    timeSliderEl.style.setProperty('--slider-pct', `${pct.toFixed(2)}%`);
  }

  function setMeta(meta) {
    currentMeta = meta || {};
    if (titleEl) {
      titleEl.innerHTML = `出站覓食 <span class="site-title-en mono">ExitBite</span>`;
    }
  }

  function setSegments(segments = [], activeSegmentId = null) {
    currentSegments = Array.isArray(segments) ? segments : [];
    currentSegmentId = activeSegmentId || currentSegments[0]?.id || null;
    const activeSeg =
      currentSegments.find((s) => s.id === currentSegmentId) || currentSegments[0] || null;

    if (activeSeg) {
      const bg = sanitizeHexColor(activeSeg.lineColor, '#008659');
      if (segmentBadgeEl) {
        segmentBadgeEl.textContent = String(activeSeg.lineCode || 'G');
        segmentBadgeEl.style.background = bg;
      }
      if (segmentLabelEl) {
        segmentLabelEl.textContent = activeSeg.label || '綠線南段';
      }
    }

    if (segmentMenuEl) {
      segmentMenuEl.innerHTML = currentSegments
        .map((seg) => {
          const isActive = seg.id === currentSegmentId;
          const bg = sanitizeHexColor(seg.lineColor, '#008659');
          const countLabel =
            Array.isArray(seg.zoneIds) && seg.zoneIds.length > 0
              ? `${seg.zoneIds.length} 區`
              : '';
          const subText = [seg.shortLabel, countLabel].filter(Boolean).join(' · ');
          return `
            <button
              type="button"
              class="segment-option ${isActive ? 'active' : ''}"
              role="menuitemradio"
              aria-checked="${isActive ? 'true' : 'false'}"
              data-segment-id="${escapeHtml(seg.id)}"
            >
              <span class="segment-badge mono" style="background:${escapeHtml(bg)}">${escapeHtml(seg.lineCode || 'G')}</span>
              <span class="segment-option-text">
                <span class="segment-option-title">
                  <span>${escapeHtml(seg.label || seg.id)}</span>
                  ${isActive ? '<span class="segment-option-check" aria-hidden="true">✓</span>' : ''}
                </span>
                ${subText ? `<span class="segment-option-sub">${escapeHtml(subText)}</span>` : ''}
              </span>
            </button>
          `;
        })
        .join('');

      for (const opt of segmentMenuEl.querySelectorAll('[data-segment-id]')) {
        opt.addEventListener('click', () => {
          const nextId = opt.dataset.segmentId;
          closeSegmentMenu();
          if (nextId && nextId !== currentSegmentId) {
            onSegmentChange?.(nextId);
          }
        });
      }
    }
  }

  function setZones(segment, zones = []) {
    if (segment?.subtitle && subtitleEl) {
      subtitleEl.textContent = segment.subtitle;
    } else if (subtitleEl) {
      subtitleEl.textContent = '台北捷運・大學城 3D 即時散步美食地圖';
    }

    if (segment?.id && currentSegments.length > 0) {
      setSegments(currentSegments, segment.id);
    }

    // Rebuild zone quick-jump pills
    currentZonesById = new Map(zones.filter((z) => z?.id).map((z) => [z.id, z]));
    zonePillsEl.innerHTML = '';

    const buildEdgeTransferBtn = (edgeTransfer) => {
      if (!edgeTransfer?.targetSegment) return null;
      const tColor = sanitizeHexColor(edgeTransfer.lineColor, '#008659');
      const tCode = String(edgeTransfer.lineCode || 'G');
      const tLabel = String(edgeTransfer.label || `轉乘 ${tCode}`);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'zone-pill zone-pill-transfer';
      btn.style.setProperty('--transfer-color', tColor);
      btn.title = tLabel;
      btn.innerHTML = `
        <span class="zone-pill-badge mono" style="background:${escapeHtml(tColor)}">${escapeHtml(tCode)}</span>
        <span>${escapeHtml(tLabel)}</span>
      `;
      btn.addEventListener('click', () => {
        onTransfer?.(edgeTransfer);
      });
      return btn;
    };

    const edgeTransfer = segment?.edgeTransfer;
    if (edgeTransfer && edgeTransfer.position !== 'end') {
      const tBtn = buildEdgeTransferBtn(edgeTransfer);
      if (tBtn) zonePillsEl.appendChild(tBtn);
    }

    for (const zone of zones) {
      const info = getZonePillBadge(zone);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'zone-pill';
      btn.dataset.zoneId = zone.id;
      btn.innerHTML = `
        <span class="zone-pill-badge" style="background:${escapeHtml(info.bg)}">${escapeHtml(info.text)}</span>
        <span>${escapeHtml(info.label)}</span>
      `;
      btn.addEventListener('click', () => {
        setActiveZone(zone.id);
        onZoneJump?.(zone.id);
      });
      zonePillsEl.appendChild(btn);
    }

    if (edgeTransfer && edgeTransfer.position === 'end') {
      const tBtn = buildEdgeTransferBtn(edgeTransfer);
      if (tBtn) zonePillsEl.appendChild(tBtn);
    }

    if (currentActiveZoneId && currentZonesById.has(currentActiveZoneId)) {
      setActiveZone(currentActiveZoneId);
    }
    requestAnimationFrame(updateZoneScrollBtns);
  }

  function setActiveZone(zoneId) {
    currentActiveZoneId = zoneId;
    const pills = zonePillsEl.querySelectorAll('.zone-pill');
    let activePill = null;
    for (const pill of pills) {
      const active = pill.dataset.zoneId === zoneId;
      pill.classList.toggle('active', active);
      pill.setAttribute('aria-current', active ? 'true' : 'false');
      if (active) activePill = pill;
    }
    if (activePill && typeof activePill.scrollIntoView === 'function') {
      activePill.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
    }
    requestAnimationFrame(updateZoneScrollBtns);
  }

  function updateClockAndStatus({ dayIndex, minutes, period, weather, openCount, totalCount }) {
    if (String(daySelectEl.value) !== String(dayIndex)) {
      daySelectEl.value = String(dayIndex);
    }
    if (Number(timeSliderEl.value) !== minutes) {
      timeSliderEl.value = String(minutes);
    }
    updateSliderFill(minutes);

    const dayLabel = DAY_LABELS[dayIndex] || '週一';
    clockReadoutEl.textContent = `${dayLabel} ${formatTime(minutes)}`;

    periodZhEl.textContent = period?.zh || '下午';
    statusLineEl.textContent = `${period?.en || 'afternoon'} · ${openCount} / ${totalCount} 家營業中`;

    const wLabel = weather?.label || '晴';
    const wTemp = Number.isFinite(weather?.tempC) ? `${Math.round(weather.tempC)}°` : '26°';
    const wRain = Number.isFinite(weather?.rainProb) ? `${Math.round(weather.rainProb)}%` : '10%';
    if (weather?.isLive) {
      const tag = weather.isForecast ? '預報' : 'LIVE';
      weatherLineEl.innerHTML = `<span class="weather-live-tag ${weather.isForecast ? 'is-forecast' : ''}">${tag}</span> ${escapeHtml(wLabel)} · ${escapeHtml(wTemp)} · 降雨 ${escapeHtml(wRain)}`;
    } else {
      weatherLineEl.textContent = `${wLabel} · ${wTemp} · 降雨 ${wRain}`;
    }

    const cond = weather?.condition || (period?.isNight ? 'clear-night' : 'sunny');
    if (weatherIconEl.dataset.cond !== cond) {
      weatherIconEl.dataset.cond = cond;
      weatherIconEl.innerHTML = getWeatherSvg(cond);
    }
  }

  function setListOpen(isOpen) {
    btnListEl.setAttribute('aria-expanded', String(Boolean(isOpen)));
  }

  function openCriteriaModal() {
    const criteria =
      Array.isArray(currentMeta?.selectionCriteria) && currentMeta.selectionCriteria.length > 0
        ? currentMeta.selectionCriteria
        : [
            {
              title: '在地口碑與長期代表性',
              detail: '優先收錄高評價高評論數名店、米其林必比登推薦與深耕古亭至公館多年的老字號。',
            },
            {
              title: '全時段營業節奏',
              detail: '均衡涵蓋早餐、午間飯麵、午後咖啡甜點、晚餐聚餐與深夜滷味宵夜，滑動 24 小時皆有亮燈店家。',
            },
            {
              title: '真實營業狀態查核',
              detail: '逐筆核對最新地址、捷運出口步程與一週七天營業時間，排除已永久歇業店家。',
            },
          ];

    criteriaModal.innerHTML = `
      <div class="modal-card">
        <div class="modal-head">
          <h2 class="modal-title" id="criteria-modal-title">★ 關於出站覓食 ExitBite・評選標準</h2>
          <button type="button" class="icon-btn" data-close-modal aria-label="關閉視窗">✕</button>
        </div>
        <ul class="criteria-list">
          ${criteria
            .map(
              (c) => `
            <li class="criteria-item">
              <div class="criteria-item-title">${escapeHtml(c.title || '評選指標')}</div>
              <p class="criteria-item-detail">${escapeHtml(c.detail || '')}</p>
            </li>
          `
            )
            .join('')}
        </ul>
        <div class="about-guardrail-card">
          <div class="about-guardrail-title">關於本站・致敬與免責聲明</div>
          <ul class="about-guardrail-list">
            <li><strong>非商業開源作品與致敬：</strong>本站為個人非商業練習與親友分享專案；日系編輯風等角街景靈感致敬 <a href="https://nh-food.goquite.online/" target="_blank" rel="noopener noreferrer">內湖美食街</a>，所有程式碼、3D 場景與店家策展資料皆由作者獨立製作。</li>
            <li><strong>資料核對與免責：</strong>資料最後核對 <strong>2026 年 12 月</strong>；台北餐飲異動頻繁，實際營業狀態、公休日與價位請以 Google Maps 最新公告為準（如發現歇業或異動，歡迎於店家頁底部點擊「回報歇業／時段異動」）。</li>
            <li><strong>隱私與本機儲存：</strong>您的已吃過打卡、收藏名單與吃貨筆記僅儲存在本機瀏覽器（零帳號、不追蹤、不蒐集個人資料），換機前可於「已吃過」列表使用備份碼或 JSON 匯出。</li>
          </ul>
        </div>
        <div class="modal-foot-note">
          <strong>涵蓋範圍：</strong>貫通台北捷運<strong>松山新店線（綠線 G19–G01 全線 19 站）</strong>、<strong>文湖線（棕線 BR24–BR01 全線 24 站）</strong>與<strong>板南線東段（藍線 BL12 台北車站—BL22 南港）</strong>三大路線，並延伸至<strong>師大、台大、台科大、世新、臺北大學、東吳、北市大、國北教大、政大、實踐、北科大</strong>十一大校園生活圈，全網 63 區 1,042 家實地交叉驗證午晚餐正餐與凌晨深夜宵夜。<br/>
          <strong>操作提示：</strong>拖曳畫面或按鍵盤 <code>←</code> / <code>→</code> 漫步街區、滾輪縮放、拖動下方時間軸觀察日夜光影與營業狀態變化。
        </div>
      </div>
    `;
    lastFocusedBeforeModal =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    criteriaModal.hidden = false;
    criteriaModal.querySelector('[data-close-modal]')?.focus({ preventScroll: true });
  }

  function closeCriteriaModal() {
    criteriaModal.hidden = true;
    if (lastFocusedBeforeModal?.isConnected) {
      lastFocusedBeforeModal.focus({ preventScroll: true });
    }
    lastFocusedBeforeModal = null;
  }

  function isCriteriaModalOpen() {
    return !criteriaModal.hidden;
  }

  function setOpenOnly(active) {
    if (!openOnlyBtn) return;
    openOnlyBtn.classList.toggle('active', Boolean(active));
    openOnlyBtn.setAttribute('aria-pressed', String(Boolean(active)));
  }

  function updateVisitedProgress(visitedCount, totalCount) {
    if (!visitedProgressEl) return;
    visitedProgressEl.hidden = false;
    if (visitedCount > 0) {
      visitedProgressEl.classList.remove('is-empty');
      visitedProgressEl.classList.add('has-visited');
      visitedProgressEl.textContent = `✓ 已吃過 ${visitedCount}/${totalCount}`;
      visitedProgressEl.title = `已吃過 ${visitedCount} / ${totalCount} 家（點擊查看已吃過清單）`;
    } else {
      visitedProgressEl.classList.add('is-empty');
      visitedProgressEl.classList.remove('has-visited');
      visitedProgressEl.textContent = `🍽 已吃過 0/${totalCount}`;
      visitedProgressEl.title = '點任一家餐廳右上角 ✓ 即可紀錄吃過的愛店';
    }
  }

  function closeCctvModal() {
    if (cctvModal) {
      cctvModal.hidden = true;
      // Unmount iframe when closed so live HLS video stops consuming bandwidth
      cctvModal.innerHTML = '';
    }
    if (lastFocusedBeforeModal?.isConnected) {
      lastFocusedBeforeModal.focus({ preventScroll: true });
    }
    lastFocusedBeforeModal = null;
  }

  function isCctvModalOpen() {
    return Boolean(cctvModal && !cctvModal.hidden);
  }

  cctvModal?.addEventListener('click', (e) => {
    if (e.target === cctvModal || e.target.closest('[data-cctv-close]')) {
      closeCctvModal();
    }
  });

  function openCctvModal(zoneId) {
    if (!cctvModal) return;

    const zone =
      currentZonesById.get(zoneId) ||
      Array.from(currentZonesById.values()).find((z) => z?.cctv?.streamUrl);
    const cctv = zone?.cctv;
    if (!cctv?.streamUrl) return;
    const zoneName = zone.name || zone.id;

    cctvModal.innerHTML = `
      <div class="modal-card cctv-card">
        <div class="modal-head">
          <h2 id="cctv-modal-title" class="modal-title">📹 ${escapeHtml(zoneName)}・即時路口影像</h2>
          <button type="button" class="icon-btn" data-cctv-close aria-label="關閉即時影像視窗">✕</button>
        </div>
        <div class="cctv-meta-bar">
          <span>📍 ${escapeHtml(cctv.intersection)}</span>
          <span class="mono"><span class="weather-live-tag">LIVE</span> 臺北市交工處 · ${escapeHtml(cctv.cameraId)}</span>
        </div>
        <div class="cctv-viewport" data-cctv-viewport>
          <iframe
            src="${escapeHtml(cctv.streamUrl)}"
            title="${escapeHtml(zoneName)} ${escapeHtml(cctv.intersection)} 即時影像"
            allow="autoplay; fullscreen"
            scrolling="no"
            referrerpolicy="no-referrer"
          ></iframe>
        </div>
        <div class="cctv-actions">
          <button type="button" class="pill-btn pill-btn-sm" data-cctv-refresh>🔄 重新連線</button>
          <a class="pill-btn pill-btn-sm" href="${escapeHtml(cctv.streamUrl)}" target="_blank" rel="noopener noreferrer">↗ 新分頁開啟</a>
          <a class="pill-btn pill-btn-sm" href="${escapeHtml(cctv.fallbackUrl)}" target="_blank" rel="noopener noreferrer">🗺 周邊監視器</a>
        </div>
        <div class="modal-foot-note" style="margin-top:10px">
          影像來源：臺北市政府交通管制工程處公開即時影像（點位由交通部 TDX 開放資料核對；關閉視窗即自動停止串流）。
        </div>
      </div>
    `;

    lastFocusedBeforeModal =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    cctvModal.hidden = false;
    cctvModal.querySelector('[data-cctv-close]')?.focus({ preventScroll: true });

    const refreshBtn = cctvModal.querySelector('[data-cctv-refresh]');
    refreshBtn?.addEventListener('click', () => {
      const iframe = cctvModal.querySelector('iframe');
      if (iframe) {
        iframe.src = cctv.streamUrl;
      }
    });
  }

  function closePassportModal() {
    if (passportModal) {
      passportModal.hidden = true;
      passportModal.innerHTML = '';
    }
    if (lastFocusedBeforeModal?.isConnected) {
      lastFocusedBeforeModal.focus({ preventScroll: true });
    }
    lastFocusedBeforeModal = null;
  }

  function isPassportModalOpen() {
    return Boolean(passportModal && !passportModal.hidden);
  }

  passportModal?.addEventListener('click', (e) => {
    if (e.target === passportModal || e.target.closest('[data-passport-close]')) {
      closePassportModal();
    }
  });

  function openPassportModal(summary, { onToast } = {}) {
    if (!passportModal) return;
    const rendered = renderPassportCanvas(summary);

    passportModal.innerHTML = `
      <div class="modal-card passport-card">
        <div class="modal-head">
          <h2 id="passport-modal-title" class="modal-title">🎫 出站覓食護照</h2>
          <button type="button" class="icon-btn" data-passport-close aria-label="關閉護照預覽">✕</button>
        </div>
        <div class="passport-preview-frame">
          <img
            class="passport-preview-img"
            src="${rendered.dataUrl}"
            alt="出站覓食護照預覽圖卡"
          />
        </div>
        <div class="passport-stations" data-passport-stations hidden></div>
        <div class="passport-actions">
          <button type="button" class="pill-btn" data-passport-download>
            <span aria-hidden="true">📥</span>
            <span>下載圖卡</span>
          </button>
          <button type="button" class="pill-btn passport-action-primary" data-passport-share>
            <span aria-hidden="true">📤</span>
            <span>分享護照</span>
          </button>
        </div>
        <div class="modal-foot-note" style="margin-top:10px">
          4:5 比例 PNG 圖卡（1080×1350），適合直接分享至 IG 限動或 LINE 群組。
        </div>
      </div>
    `;

    lastFocusedBeforeModal =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const stationsEl = passportModal.querySelector('[data-passport-stations]');
    if (stationsEl && Array.isArray(summary?.zoneProgress)) {
      renderPassportStationProgress(stationsEl, summary.zoneProgress);
    }
    passportModal.hidden = false;
    passportModal.querySelector('[data-passport-close]')?.focus({ preventScroll: true });

    passportModal.querySelector('[data-passport-download]')?.addEventListener('click', async () => {
      await downloadPassportPng(rendered.canvas);
      onToast?.('📥 已下載出站覓食護照圖卡 ✓');
    });

    passportModal.querySelector('[data-passport-share]')?.addEventListener('click', async () => {
      const res = await sharePassportCard(rendered.canvas, summary);
      if (res.method === 'share') {
        onToast?.('📤 已分享出站覓食護照 ✓');
      } else if (res.method === 'download') {
        onToast?.('📥 瀏覽器不支援直接分享圖片，已自動下載圖卡 ✓');
      }
    });
  }

  return {
    setMeta,
    setSegments,
    setZones,
    setActiveZone,
    setOpenOnly,
    updateVisitedProgress,
    updateClockAndStatus,
    setListOpen,
    openCriteriaModal,
    closeCriteriaModal,
    isCriteriaModalOpen,
    openCctvModal,
    closeCctvModal,
    isCctvModalOpen,
    openPassportModal,
    closePassportModal,
    isPassportModalOpen,
  };
}
