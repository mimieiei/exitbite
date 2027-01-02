/**
 * ExitBite 出站覓食 — Single-Station / Campus "你吃過幾家？" Bingo Challenge Modal & Canvas Card
 * - Interactive quick tap-to-check pills synced with storage
 * - Live HTML5 Canvas preview in 9:16 IG Stories (1080×1920) or 4:5 Threads/Post (1080×1350)
 * - Self-mounts its overlay DOM onto document.body so index.html needs zero edits.
 */

const FONT_SANS = '"Noto Sans TC", "PingFang TC", -apple-system, BlinkMacSystemFont, sans-serif';
const FONT_MONO = '"DM Mono", ui-monospace, SFMono-Regular, Menlo, monospace';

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

function formatDateStamp(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}.${m}.${d}`;
}

export function getBingoRank(visitedCount, totalStores, zoneName = '') {
  const total = Math.max(1, Number(totalStores) || 1);
  const visited = Math.max(0, Number(visitedCount) || 0);
  const pct = (visited / total) * 100;
  const shortZone = String(zoneName || '在地')
    .replace(/站$|大學$|校區$/g, '')
    .slice(0, 4) || '在地';

  if (visited >= total) {
    return { icon: '🏆', title: '制霸認證', pct: 100 };
  }
  if (pct >= 60) {
    return { icon: '🔥', title: `資深${shortZone}胃`, pct: Math.round(pct) };
  }
  if (pct >= 30) {
    return { icon: '🍜', title: '在地老饕', pct: Math.round(pct) };
  }
  if (visited >= 1) {
    return { icon: '🚇', title: '出站探險家', pct: Math.max(1, Math.round(pct)) };
  }
  return { icon: '🍙', title: '準備開吃', pct: 0 };
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawNeoCard(
  ctx,
  x,
  y,
  w,
  h,
  r,
  { fill = '#fffdf8', stroke = '#1c1a17', lineWidth = 4, shadow = 8 } = {}
) {
  if (shadow > 0) {
    ctx.save();
    drawRoundedRect(ctx, x + shadow, y + shadow, w, h, r);
    ctx.fillStyle = stroke;
    ctx.fill();
    ctx.restore();
  }
  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = lineWidth;
  ctx.strokeStyle = stroke;
  ctx.stroke();
  ctx.restore();
}

function truncateText(ctx, text, maxWidth) {
  const str = String(text || '');
  if (ctx.measureText(str).width <= maxWidth) return str;
  let out = str;
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out}…`;
}

function wrapStoreName(ctx, text, maxWidth, maxLines = 2) {
  const chars = Array.from(String(text || ''));
  const lines = [];
  let line = '';
  for (const ch of chars) {
    const next = line + ch;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = ch;
      if (lines.length === maxLines - 1) break;
    } else {
      line = next;
    }
  }
  if (lines.length < maxLines) {
    const usedLen = lines.join('').length;
    const rem = chars.slice(usedLen).join('');
    if (rem) lines.push(truncateText(ctx, rem, maxWidth));
  }
  return lines;
}

export function renderBingoCanvas({
  zone = {},
  stores = [],
  segment = null,
  visitedIds = new Set(),
  checkins = new Map(),
  ratio = '9:16',
  dateStamp = formatDateStamp(),
} = {}) {
  const isStory = ratio !== '4:5';
  const CARD_W = 1080;
  const CARD_H = isStory ? 1920 : 1350;

  const canvas = document.createElement('canvas');
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext('2d');

  const ink = '#1c1a17';
  const inkMuted = '#59534b';
  const paper = '#f1ece1';
  const cardBg = '#fffdf8';
  const gold = '#deb841';
  const accent = safeHex(zone?.lineColor || zone?.accentColor || segment?.lineColor, '#008659');

  const storeList = Array.isArray(stores) ? stores : [];
  const visitedSet =
    visitedIds instanceof Set
      ? visitedIds
      : new Set(Array.isArray(visitedIds) ? visitedIds : []);
  const checkinMap =
    checkins instanceof Map
      ? checkins
      : checkins && typeof checkins === 'object'
        ? new Map(Object.entries(checkins))
        : new Map();

  const total = storeList.length;
  const visitedCount = storeList.filter((s) => visitedSet.has(s.id) || checkinMap.has(s.id)).length;
  const rank = getBingoRank(visitedCount, total, zone?.name || '');
  const badgeCode = String(zone?.code || zone?.badge || segment?.lineCode || 'G');
  const zoneTitle = String(zone?.name || zone?.id || '台北美食');

  // 1. Grid paper background
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  ctx.save();
  ctx.strokeStyle = 'rgba(28, 26, 23, 0.065)';
  ctx.lineWidth = 2;
  const grid = 36;
  for (let gx = 0; gx <= CARD_W; gx += grid) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, CARD_H);
    ctx.stroke();
  }
  for (let gy = 0; gy <= CARD_H; gy += grid) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(CARD_W, gy);
    ctx.stroke();
  }
  ctx.restore();

  // 2. Outer editorial frame
  const pad = 42;
  const frameX = pad;
  const frameY = isStory ? 64 : pad;
  const frameW = CARD_W - pad * 2;
  const frameH = CARD_H - frameY - (isStory ? 64 : pad);

  drawNeoCard(ctx, frameX, frameY, frameW, frameH, 34, {
    fill: '#faf7f0',
    stroke: ink,
    lineWidth: 6,
    shadow: 12,
  });

  // Top color ribbon
  ctx.save();
  drawRoundedRect(ctx, frameX + 3, frameY + 3, frameW - 6, frameH - 6, 31);
  ctx.clip();
  ctx.fillStyle = accent;
  ctx.fillRect(frameX, frameY, frameW, 26);
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(frameX, frameY + 26);
  ctx.lineTo(frameX + frameW, frameY + 26);
  ctx.stroke();
  ctx.restore();

  const innerX = frameX + 42;
  const innerW = frameW - 84;
  const headerY = frameY + (isStory ? 62 : 50);

  // 3. Header: Zone badge + title + ExitBite pill
  const badgeW = Math.max(72, badgeCode.length * 24 + 28);
  drawNeoCard(ctx, innerX, headerY + 4, badgeW, 56, 28, {
    fill: accent,
    stroke: ink,
    lineWidth: 4,
    shadow: 4,
  });
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 ${badgeCode.length > 2 ? 24 : 28}px ${FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeCode, innerX + badgeW / 2, headerY + 34);
  ctx.restore();

  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = ink;
  ctx.font = `700 ${isStory ? 50 : 44}px ${FONT_SANS}`;
  ctx.fillText(
    truncateText(ctx, `${zoneTitle} 你吃過幾家？`, innerW - badgeW - 220),
    innerX + badgeW + 20,
    headerY + 46
  );

  ctx.fillStyle = inkMuted;
  ctx.font = `600 22px ${FONT_SANS}`;
  ctx.fillText(
    `出站覓食 ExitBite · 美食賓果挑戰`,
    innerX + badgeW + 20,
    headerY + 80
  );
  ctx.restore();

  // Right date stamp
  ctx.save();
  ctx.fillStyle = inkMuted;
  ctx.font = `600 20px ${FONT_MONO}`;
  ctx.textAlign = 'right';
  ctx.fillText(dateStamp, innerX + innerW, headerY + 36);
  ctx.restore();

  // 4. Score & Rank Banner
  const scoreY = headerY + (isStory ? 112 : 98);
  const scoreH = isStory ? 170 : 138;
  drawNeoCard(ctx, innerX, scoreY, innerW, scoreH, 24, {
    fill: cardBg,
    stroke: ink,
    lineWidth: 4,
    shadow: 7,
  });

  // Big score left
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = accent;
  ctx.font = `700 ${isStory ? 74 : 62}px ${FONT_MONO}`;
  const bigNum = String(visitedCount);
  ctx.fillText(bigNum, innerX + 30, scoreY + (isStory ? 84 : 72));
  const numW = ctx.measureText(bigNum).width;

  ctx.fillStyle = inkMuted;
  ctx.font = `700 ${isStory ? 34 : 28}px ${FONT_MONO}`;
  ctx.fillText(`/ ${total} 家`, innerX + 38 + numW, scoreY + (isStory ? 82 : 70));
  ctx.restore();

  // Rank badge right
  const rankLabel = `${rank.icon} ${rank.title}`;
  ctx.font = `700 ${isStory ? 28 : 24}px ${FONT_SANS}`;
  const rankTw = ctx.measureText(rankLabel).width;
  const rankPillW = Math.min(innerW * 0.52, rankTw + 52);
  const rankPillH = isStory ? 58 : 50;
  drawNeoCard(ctx, innerX + innerW - rankPillW - 26, scoreY + (isStory ? 26 : 20), rankPillW, rankPillH, 29, {
    fill: visitedCount >= total && total > 0 ? gold : '#f5e9bd',
    stroke: ink,
    lineWidth: 3.5,
    shadow: 4,
  });
  ctx.save();
  ctx.fillStyle = ink;
  ctx.font = `700 ${isStory ? 27 : 23}px ${FONT_SANS}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    truncateText(ctx, rankLabel, rankPillW - 24),
    innerX + innerW - rankPillW / 2 - 26,
    scoreY + (isStory ? 56 : 46)
  );
  ctx.restore();

  // Progress bar inside score card
  const barX = innerX + 30;
  const barY = scoreY + scoreH - (isStory ? 44 : 36);
  const barW = innerW - 140;
  const barH = 22;
  ctx.save();
  drawRoundedRect(ctx, barX, barY, barW, barH, 11);
  ctx.fillStyle = '#ede6d7';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = ink;
  ctx.stroke();

  if (visitedCount > 0 && total > 0) {
    const fillW = Math.max(22, Math.round((visitedCount / total) * barW));
    drawRoundedRect(ctx, barX, barY, Math.min(barW, fillW), barH, 11);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.stroke();
  }

  ctx.fillStyle = ink;
  ctx.font = `700 24px ${FONT_MONO}`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${rank.pct}%`, innerX + innerW - 28, barY + barH / 2 + 1);
  ctx.restore();

  // 5. Full Store Bingo Checklist Grid
  const gridY = scoreY + scoreH + (isStory ? 34 : 24);
  const footY = frameY + frameH - (isStory ? 84 : 68);
  const availH = Math.max(360, footY - gridY - (isStory ? 34 : 24));

  const cols = total <= 10 ? 2 : 3;
  const rows = Math.max(1, Math.ceil(total / cols));
  const gapX = isStory ? 20 : 16;
  const gapY = isStory ? 20 : 14;
  const cellW = (innerW - gapX * (cols - 1)) / cols;
  const cellH = Math.min(isStory ? 182 : 122, Math.floor((availH - gapY * (rows - 1)) / rows));

  // Center grid vertically inside availH if extra breathing room exists
  const usedGridH = rows * cellH + (rows - 1) * gapY;
  const startGridY = gridY + Math.max(0, Math.floor((availH - usedGridH) / 2));

  storeList.forEach((store, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const sx = innerX + col * (cellW + gapX);
    const sy = startGridY + row * (cellH + gapY);

    const isVisited = visitedSet.has(store.id) || checkinMap.has(store.id);
    const verdict = checkinMap.get(store.id)?.verdict || null;

    if (isVisited) {
      drawNeoCard(ctx, sx, sy, cellW, cellH, 18, {
        fill: cardBg,
        stroke: ink,
        lineWidth: 3.5,
        shadow: 5,
      });

      // Top-right stamp circle
      const stampR = isStory ? 20 : 16;
      const stampX = sx + cellW - stampR - 12;
      const stampY = sy + stampR + 12;
      ctx.save();
      ctx.beginPath();
      ctx.arc(stampX, stampY, stampR, 0, Math.PI * 2);
      ctx.fillStyle = verdict === 'revisit' ? '#d95d1e' : accent;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = ink;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = `700 ${isStory ? 20 : 17}px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(verdict === 'revisit' ? '🔥' : '✓', stampX, stampY + 1);
      ctx.restore();

      // Store name (2 lines max)
      ctx.save();
      ctx.fillStyle = ink;
      ctx.font = `700 ${isStory ? 24 : 20}px ${FONT_SANS}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      const lines = wrapStoreName(ctx, store.name || store.signShort || '', cellW - 36, 2);
      const lineH = isStory ? 31 : 25;
      const baseY = sy + (isStory ? 66 : 48);
      lines.forEach((ln, li) => {
        ctx.fillText(ln, sx + 16, baseY + li * lineH);
      });

      // Category tiny footer tag
      if (store.category) {
        ctx.fillStyle = accent;
        ctx.font = `700 ${isStory ? 17 : 15}px ${FONT_SANS}`;
        ctx.fillText(truncateText(ctx, store.category, cellW - 32), sx + 16, sy + cellH - 14);
      }
      ctx.restore();
    } else {
      // Unvisited muted dashed cell
      ctx.save();
      drawRoundedRect(ctx, sx, sy, cellW, cellH, 18);
      ctx.fillStyle = '#f2ece0';
      ctx.fill();
      ctx.setLineDash([7, 6]);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = 'rgba(28, 26, 23, 0.26)';
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#7c756b';
      ctx.font = `600 ${isStory ? 22 : 18}px ${FONT_SANS}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      const lines = wrapStoreName(ctx, store.name || store.signShort || '', cellW - 32, 2);
      const lineH = isStory ? 29 : 23;
      const baseY = sy + Math.round(cellH * 0.44);
      lines.forEach((ln, li) => {
        ctx.fillText(ln, sx + 16, baseY + li * lineH);
      });
      ctx.restore();
    }
  });

  // 6. Footer with MRT route dots + URL
  ctx.save();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(innerX, footY);
  ctx.lineTo(innerX + innerW, footY);
  ctx.stroke();

  const dotCount = 7;
  for (let i = 0; i < dotCount; i++) {
    const dx = innerX + (innerW / (dotCount - 1)) * i;
    ctx.beginPath();
    ctx.arc(dx, footY, 9, 0, Math.PI * 2);
    ctx.fillStyle = '#faf7f0';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = ink;
    ctx.stroke();
  }

  ctx.fillStyle = ink;
  ctx.font = `700 22px ${FONT_MONO}`;
  ctx.textAlign = 'left';
  ctx.fillText('mimieiei.github.io/exitbite', innerX, footY + 42);

  ctx.fillStyle = inkMuted;
  ctx.font = `600 20px ${FONT_SANS}`;
  ctx.textAlign = 'right';
  ctx.fillText(`來挑戰 #${zoneTitle}吃過幾家`, innerX + innerW, footY + 42);
  ctx.restore();

  return {
    canvas,
    dataUrl: canvas.toDataURL('image/png'),
    toBlob: () =>
      new Promise((resolve) => {
        canvas.toBlob((blob) => resolve(blob), 'image/png');
      }),
  };
}

async function downloadCanvasPng(canvas, filename) {
  if (!canvas) return;
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  const url = blob ? URL.createObjectURL(blob) : canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  if (blob) {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export function createBingoModal({ onClose, onToast } = {}) {
  let overlayEl = null;
  let lastFocusedEl = null;
  let isOpenState = false;
  let activeRatio = '9:16';
  let currentPayload = null;
  let localVisited = new Set();
  let localCheckins = new Map();
  let lastRendered = null;

  function ensureDom() {
    if (overlayEl) return;
    overlayEl = document.getElementById('bingo-modal');
    if (!overlayEl) {
      overlayEl = document.createElement('div');
      overlayEl.id = 'bingo-modal';
      overlayEl.className = 'modal-overlay bingo-modal';
      overlayEl.setAttribute('role', 'dialog');
      overlayEl.setAttribute('aria-modal', 'true');
      overlayEl.setAttribute('aria-labelledby', 'bingo-modal-title');
      overlayEl.hidden = true;
      document.body.appendChild(overlayEl);
    }

    overlayEl.addEventListener('click', (e) => {
      if (e.target === overlayEl || e.target.closest('[data-bingo-close]')) {
        close();
        return;
      }

      const storeBtn = e.target.closest('[data-bingo-store]');
      if (storeBtn && currentPayload) {
        const storeId = storeBtn.dataset.bingoStore;
        const result = currentPayload.onToggleStore?.(storeId);
        const nowVisited =
          typeof result === 'boolean' ? result : !localVisited.has(storeId);
        if (nowVisited) {
          localVisited.add(storeId);
        } else {
          localVisited.delete(storeId);
          localCheckins.delete(storeId);
        }
        updateLiveViews();
        return;
      }

      const ratioBtn = e.target.closest('[data-bingo-ratio]');
      if (ratioBtn && currentPayload) {
        const nextRatio = ratioBtn.dataset.bingoRatio === '4:5' ? '4:5' : '9:16';
        if (nextRatio !== activeRatio) {
          activeRatio = nextRatio;
          updateLiveViews();
        }
        return;
      }

      if (e.target.closest('[data-bingo-share]') && currentPayload && lastRendered) {
        handleShareImage();
        return;
      }

      if (e.target.closest('[data-bingo-copy-link]') && currentPayload) {
        handleCopyChallengeLink();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isOpenState) {
        close();
      }
    });
  }

  async function handleShareImage() {
    if (!lastRendered?.canvas || !currentPayload) return;
    const { zone, stores } = currentPayload;
    const visitedCount = stores.filter((s) => localVisited.has(s.id)).length;
    const rank = getBingoRank(visitedCount, stores.length, zone?.name);
    const filename = `exitbite-bingo-${zone?.id || 'station'}-${activeRatio.replace(':', 'x')}.png`;
    const shareText = `🎯 我在「${zone?.name || ''}」吃過 ${visitedCount}/${stores.length} 家（${rank.icon} ${rank.title}）！你吃過幾家？👉 ${window.location.origin}${window.location.pathname}#/bingo/${encodeURIComponent(zone?.id || '')}`;

    try {
      const blob = await lastRendered.toBlob();
      if (
        blob &&
        typeof File === 'function' &&
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function'
      ) {
        const file = new File([blob], filename, { type: 'image/png' });
        if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: `${zone?.name || ''} 美食賓果｜出站覓食 ExitBite`,
            text: shareText,
            files: [file],
          });
          onToast?.('📤 已分享賓果戰績圖卡 ✓');
          return;
        }
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }

    await downloadCanvasPng(lastRendered.canvas, filename);
    onToast?.('📥 已儲存賓果戰績圖卡 PNG ✓');
  }

  async function handleCopyChallengeLink() {
    if (!currentPayload?.zone?.id) return;
    const zoneId = currentPayload.zone.id;
    if (typeof currentPayload.onCopyLink === 'function') {
      currentPayload.onCopyLink(zoneId);
      return;
    }
    const url = `${window.location.origin}${window.location.pathname}#/bingo/${encodeURIComponent(zoneId)}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        onToast?.('🔗 已複製賓果挑戰連結 ✓');
        return;
      }
    } catch {
      // Fallback below
    }
    window.prompt('請複製賓果挑戰連結：', url);
  }

  function updateLiveViews() {
    if (!overlayEl || !currentPayload) return;
    const { zone, stores, segment } = currentPayload;
    const total = stores.length;
    const visitedCount = stores.filter((s) => localVisited.has(s.id)).length;
    const rank = getBingoRank(visitedCount, total, zone?.name);

    const scoreEl = overlayEl.querySelector('[data-bingo-score]');
    if (scoreEl) scoreEl.textContent = `${visitedCount} / ${total} 家`;

    const rankEl = overlayEl.querySelector('[data-bingo-rank]');
    if (rankEl) rankEl.textContent = `${rank.icon} ${rank.title}`;

    for (const btn of overlayEl.querySelectorAll('[data-bingo-store]')) {
      const sid = btn.dataset.bingoStore;
      const checked = localVisited.has(sid);
      btn.classList.toggle('is-checked', checked);
      btn.setAttribute('aria-pressed', String(checked));
      const mark = btn.querySelector('.bingo-pill-mark');
      if (mark) mark.textContent = checked ? '✓' : '＋';
    }

    for (const rBtn of overlayEl.querySelectorAll('[data-bingo-ratio]')) {
      const isActive = rBtn.dataset.bingoRatio === activeRatio;
      rBtn.classList.toggle('active', isActive);
      rBtn.setAttribute('aria-pressed', String(isActive));
    }

    lastRendered = renderBingoCanvas({
      zone,
      stores,
      segment,
      visitedIds: localVisited,
      checkins: localCheckins,
      ratio: activeRatio,
    });

    const frameEl = overlayEl.querySelector('[data-bingo-preview-frame]');
    if (frameEl) {
      frameEl.classList.toggle('is-story', activeRatio === '9:16');
      frameEl.classList.toggle('is-post', activeRatio === '4:5');
    }
    const imgEl = overlayEl.querySelector('[data-bingo-preview-img]');
    if (imgEl && lastRendered) {
      imgEl.src = lastRendered.dataUrl;
    }
  }

  function open({
    zone,
    stores = [],
    segment = null,
    visited = null,
    checkins = null,
    onToggleStore,
    onCopyLink,
  } = {}) {
    if (!zone) return;
    ensureDom();

    const checkinMap =
      checkins instanceof Map
        ? new Map(checkins)
        : checkins && typeof checkins === 'object'
          ? new Map(Object.entries(checkins))
          : new Map();
    const visitedSet =
      visited instanceof Set
        ? new Set(visited)
        : Array.isArray(visited)
          ? new Set(visited)
          : new Set(checkinMap.keys());
    for (const id of checkinMap.keys()) visitedSet.add(id);

    localVisited = visitedSet;
    localCheckins = checkinMap;
    currentPayload = { zone, stores, segment, onToggleStore, onCopyLink };

    const accent = safeHex(zone?.lineColor || zone?.accentColor || segment?.lineColor, '#008659');
    const badgeCode = String(zone?.code || zone?.badge || segment?.lineCode || 'G');

    overlayEl.innerHTML = `
      <div class="modal-card bingo-card">
        <div class="modal-head">
          <div class="bingo-head-title-wrap">
            <span class="welcome-chip-badge mono" style="background:${escapeHtml(accent)}">${escapeHtml(badgeCode)}</span>
            <h2 id="bingo-modal-title" class="modal-title">${escapeHtml(zone.name || zone.id)}・你吃過幾家？</h2>
          </div>
          <button type="button" class="icon-btn" data-bingo-close aria-label="關閉賓果挑戰">✕</button>
        </div>

        <div class="bingo-score-bar">
          <span class="bingo-score-num mono" data-bingo-score></span>
          <span class="bingo-rank-badge" data-bingo-rank></span>
        </div>

        <section class="bingo-checklist-section" aria-label="快速勾選吃過的店家">
          <div class="bingo-hint">點一下立刻打勾，下方圖卡即時同步更新：</div>
          <div class="bingo-pills">
            ${stores
              .map((s) => {
                const checked = localVisited.has(s.id);
                return `
                  <button
                    type="button"
                    class="bingo-store-pill ${checked ? 'is-checked' : ''}"
                    data-bingo-store="${escapeHtml(s.id)}"
                    aria-pressed="${checked ? 'true' : 'false'}"
                    style="--bingo-accent:${escapeHtml(accent)}"
                  >
                    <span class="bingo-pill-mark" aria-hidden="true">${checked ? '✓' : '＋'}</span>
                    <span>${escapeHtml(s.name || s.id)}</span>
                  </button>
                `;
              })
              .join('')}
          </div>
        </section>

        <section class="bingo-preview-section" aria-label="即時戰績圖卡預覽">
          <div class="bingo-ratio-row" role="group" aria-label="切換圖卡比例">
            <button type="button" class="bingo-ratio-btn ${activeRatio === '9:16' ? 'active' : ''}" data-bingo-ratio="9:16" aria-pressed="${activeRatio === '9:16' ? 'true' : 'false'}">
              📱 9:16 IG 限動
            </button>
            <button type="button" class="bingo-ratio-btn ${activeRatio === '4:5' ? 'active' : ''}" data-bingo-ratio="4:5" aria-pressed="${activeRatio === '4:5' ? 'true' : 'false'}">
              🖼 4:5 Threads／貼文
            </button>
          </div>
          <div class="bingo-preview-frame ${activeRatio === '9:16' ? 'is-story' : 'is-post'}" data-bingo-preview-frame>
            <img class="bingo-preview-img" data-bingo-preview-img alt="${escapeHtml(zone.name || '')} 美食賓果戰績圖卡預覽" />
          </div>
        </section>

        <div class="bingo-actions">
          <button type="button" class="pill-btn passport-action-primary" data-bingo-share>
            <span aria-hidden="true">📤</span>
            <span>分享／儲存圖卡</span>
          </button>
          <button type="button" class="pill-btn" data-bingo-copy-link>
            <span aria-hidden="true">🔗</span>
            <span>複製挑戰連結</span>
          </button>
        </div>
      </div>
    `;

    if (!isOpenState && document.activeElement instanceof HTMLElement) {
      lastFocusedEl = document.activeElement;
    }
    isOpenState = true;
    overlayEl.hidden = false;
    updateLiveViews();
    overlayEl.querySelector('[data-bingo-close]')?.focus({ preventScroll: true });
  }

  function refresh(visited, checkins) {
    if (!isOpenState || !currentPayload) return;
    if (checkins instanceof Map) localCheckins = new Map(checkins);
    if (visited instanceof Set) localVisited = new Set(visited);
    for (const id of localCheckins.keys()) localVisited.add(id);
    updateLiveViews();
  }

  function close() {
    if (!overlayEl || !isOpenState) return;
    isOpenState = false;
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
    refresh,
    isOpen: () => isOpenState,
  };
}
