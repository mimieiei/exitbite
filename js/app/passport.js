/**
 * 出站覓食護照 2.0 — Pure HTML5 Canvas Shareable 3-Line Progress Card (1080×1350, 4:5)
 * + Station Progress Checklist Helper for #passport-modal
 * Zero external dependencies; matches ExitBite Japanese-editorial grid-paper aesthetic.
 */

const CARD_W = 1080;
const CARD_H = 1350;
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

export function getFoodieRank(visitedCount) {
  const n = Math.max(0, Number(visitedCount) || 0);
  if (n >= 30) {
    return {
      icon: '👑',
      title: '台北出站覓食大師',
      sub: '行走的台北捷運美食活地圖，三線名店如數家珍！',
    };
  }
  if (n >= 15) {
    return {
      icon: '🏮',
      title: '沿線宵夜老饕',
      sub: '從午間麵飯到深夜滷味，每一站都有私房清單！',
    };
  }
  if (n >= 5) {
    return {
      icon: '🚇',
      title: '捷運巷弄探險家',
      sub: '出站三分鐘就能秒決定這餐吃什麼的可靠夥伴！',
    };
  }
  if (n >= 1) {
    return {
      icon: '🍜',
      title: '初出茅廬覓食客',
      sub: '巷弄雷達已啟動，繼續沿線解鎖更多在地好店！',
    };
  }
  return {
    icon: '🍙',
    title: '剛出站的餓肚子旅人',
    sub: '點開任一家店右上角 ✓，蓋下你的第一枚覓食印章！',
  };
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

function formatDateStamp(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}.${m}.${d}`;
}

export function renderPassportCanvas(summary = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext('2d');

  const ink = '#1c1a17';
  const inkMuted = '#59534b';
  const paper = '#f1ece1';
  const cardBg = '#fffdf8';
  const accent = safeHex(summary.lineColor, '#008659');
  const gold = '#deb841';

  const lineCode = String(summary.lineCode || 'G');
  const visitedCount = Math.max(0, Number(summary.visitedCount) || 0);
  const totalStores = Math.max(1, Number(summary.totalStores) || 1042);
  const revisitCount = Math.max(0, Number(summary.revisitCount) || 0);
  const clearedZonesCount = Math.max(
    0,
    Number(summary.clearedZonesCount ?? summary.visitedZonesCount) || 0
  );
  const totalZones = Math.max(1, Number(summary.totalZones) || 63);
  const favCount = Math.max(0, Number(summary.favCount) || 0);
  const topCategories = Array.isArray(summary.topCategories) ? summary.topCategories.slice(0, 4) : [];
  const recentStores = Array.isArray(summary.recentStores) ? summary.recentStores.slice(0, 4) : [];
  const lineStats =
    Array.isArray(summary.lineStats) && summary.lineStats.length > 0
      ? summary.lineStats
      : [
          { code: 'G', label: '綠線', color: '#008659', visited: visitedCount, total: totalStores },
        ];
  const hasMultiLine = lineStats.length >= 2;
  const headerSub = hasMultiLine
    ? '台北捷運三線・大學城總戰績'
    : `${summary.segmentLabel || '綠線全線'} · ${summary.segmentShort || '台北捷運・大學城'}`;
  const rank = getFoodieRank(visitedCount);
  const dateStamp = summary.dateStamp || formatDateStamp();

  // 1. Warm grid-paper background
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

  // 2. Outer editorial passport frame
  const pad = 42;
  const frameX = pad;
  const frameY = pad;
  const frameW = CARD_W - pad * 2;
  const frameH = CARD_H - pad * 2;
  drawNeoCard(ctx, frameX, frameY, frameW, frameH, 34, {
    fill: '#faf7f0',
    stroke: ink,
    lineWidth: 6,
    shadow: 12,
  });

  // Top tricolor or single-line accent strip clipped inside frame
  ctx.save();
  drawRoundedRect(ctx, frameX + 3, frameY + 3, frameW - 6, frameH - 6, 31);
  ctx.clip();
  if (hasMultiLine) {
    const segW = frameW / lineStats.length;
    lineStats.forEach((ls, idx) => {
      ctx.fillStyle = safeHex(ls.color, accent);
      ctx.fillRect(frameX + idx * segW, frameY, segW + 2, 24);
    });
  } else {
    ctx.fillStyle = accent;
    ctx.fillRect(frameX, frameY, frameW, 24);
  }
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(frameX, frameY + 24);
  ctx.lineTo(frameX + frameW, frameY + 24);
  ctx.stroke();
  ctx.restore();

  // 3. Header block
  const innerX = frameX + 44;
  const innerW = frameW - 88;
  const headerY = frameY + 56;

  ctx.save();
  ctx.beginPath();
  ctx.arc(innerX + 34, headerY + 34, 34, 0, Math.PI * 2);
  ctx.fillStyle = accent;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = ink;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 ${lineCode.length > 1 ? 26 : 32}px ${FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(lineCode, innerX + 34, headerY + 36);
  ctx.restore();

  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = ink;
  ctx.font = `700 44px ${FONT_SANS}`;
  ctx.fillText('出站覓食 ExitBite', innerX + 84, headerY + 34);

  ctx.fillStyle = inkMuted;
  ctx.font = `500 23px ${FONT_SANS}`;
  ctx.fillText(truncateText(ctx, headerSub, innerW - 320), innerX + 84, headerY + 70);
  ctx.restore();

  drawNeoCard(ctx, innerX + innerW - 210, headerY + 2, 210, 48, 24, {
    fill: gold,
    stroke: ink,
    lineWidth: 3.5,
    shadow: 4,
  });
  ctx.save();
  ctx.fillStyle = ink;
  ctx.font = `700 22px ${FONT_SANS}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🎫 覓食護照', innerX + innerW - 105, headerY + 27);

  ctx.fillStyle = inkMuted;
  ctx.font = `500 20px ${FONT_MONO}`;
  ctx.textAlign = 'right';
  ctx.fillText(dateStamp, innerX + innerW - 4, headerY + 74);
  ctx.restore();

  // 4. Foodie Rank Banner
  const rankY = headerY + 102;
  const rankH = 148;
  drawNeoCard(ctx, innerX, rankY, innerW, rankH, 24, {
    fill: cardBg,
    stroke: ink,
    lineWidth: 4,
    shadow: 7,
  });

  ctx.save();
  drawRoundedRect(ctx, innerX + 2, rankY + 2, innerW - 4, rankH - 4, 22);
  ctx.clip();
  ctx.fillStyle = accent;
  ctx.fillRect(innerX, rankY, 16, rankH);
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(innerX + 80, rankY + rankH / 2, 42, 0, Math.PI * 2);
  ctx.fillStyle = '#f5e9bd';
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = ink;
  ctx.stroke();
  ctx.font = `44px ${FONT_SANS}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(rank.icon, innerX + 80, rankY + rankH / 2 + 4);
  ctx.restore();

  ctx.save();
  ctx.textAlign = 'left';
  ctx.fillStyle = inkMuted;
  ctx.font = `700 19px ${FONT_SANS}`;
  ctx.fillText('目前覓食稱號', innerX + 144, rankY + 42);

  ctx.fillStyle = ink;
  ctx.font = `700 38px ${FONT_SANS}`;
  ctx.fillText(rank.title, innerX + 144, rankY + 90);

  ctx.fillStyle = inkMuted;
  ctx.font = `500 20px ${FONT_SANS}`;
  ctx.fillText(truncateText(ctx, rank.sub, innerW - 170), innerX + 144, rankY + 124);
  ctx.restore();

  // 5. Four Hero Stat Tiles
  const statsY = rankY + rankH + 26;
  const statGap = 18;
  const statW = (innerW - statGap * 3) / 4;
  const statH = 152;
  const tiles = [
    { label: '總踩點', big: String(visitedCount), unit: `/ ${totalStores}`, tint: '#dff2e6' },
    { label: '🔥 必回訪', big: String(revisitCount), unit: '家愛店', tint: '#fae9ce' },
    { label: '🏅 已制霸', big: String(clearedZonesCount), unit: `/ ${totalZones} 站`, tint: '#f5e9bd' },
    { label: '♥ 收藏', big: String(favCount), unit: '家口袋', tint: '#ffe7e7' },
  ];

  tiles.forEach((tile, i) => {
    const tx = innerX + i * (statW + statGap);
    drawNeoCard(ctx, tx, statsY, statW, statH, 20, {
      fill: cardBg,
      stroke: ink,
      lineWidth: 3.5,
      shadow: 6,
    });

    ctx.save();
    drawRoundedRect(ctx, tx + 16, statsY + 16, statW - 32, 32, 16);
    ctx.fillStyle = tile.tint;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = ink;
    ctx.stroke();
    ctx.fillStyle = ink;
    ctx.font = `700 18px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tile.label, tx + statW / 2, statsY + 33);
    ctx.restore();

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = ink;
    ctx.font = `700 50px ${FONT_MONO}`;
    ctx.fillText(tile.big, tx + statW / 2, statsY + 108);

    ctx.fillStyle = inkMuted;
    ctx.font = `600 19px ${FONT_MONO}`;
    ctx.fillText(tile.unit, tx + statW / 2, statsY + 136);
    ctx.restore();
  });

  // 6. 3-Line Progress Bars Card
  const linesY = statsY + statH + 26;
  const lineRowH = 58;
  const linesH = 74 + lineStats.length * lineRowH;
  drawNeoCard(ctx, innerX, linesY, innerW, linesH, 22, {
    fill: cardBg,
    stroke: ink,
    lineWidth: 4,
    shadow: 7,
  });

  const overallPct = Math.min(100, Math.round((visitedCount / totalStores) * 1000) / 10);
  ctx.save();
  ctx.fillStyle = ink;
  ctx.font = `700 23px ${FONT_SANS}`;
  ctx.textAlign = 'left';
  ctx.fillText(hasMultiLine ? '全台北三線攻略進度' : '沿線攻略進度', innerX + 26, linesY + 42);

  ctx.fillStyle = accent;
  ctx.font = `700 26px ${FONT_MONO}`;
  ctx.textAlign = 'right';
  ctx.fillText(
    `${overallPct.toFixed(overallPct > 0 && overallPct < 10 ? 1 : 0)}%`,
    innerX + innerW - 26,
    linesY + 43
  );
  ctx.restore();

  lineStats.forEach((ls, idx) => {
    const ry = linesY + 62 + idx * lineRowH;
    const lColor = safeHex(ls.color, '#008659');
    const lVisited = Math.max(0, Number(ls.visited) || 0);
    const lTotal = Math.max(1, Number(ls.total) || 1);
    const lCode = String(ls.code || 'G');
    const lLabel = String(ls.label || lCode);

    // Line pill badge
    ctx.save();
    drawRoundedRect(ctx, innerX + 26, ry + 6, 56, 36, 18);
    ctx.fillStyle = lColor;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = ink;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 18px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(lCode, innerX + 54, ry + 25);
    ctx.restore();

    // Line Chinese label
    ctx.save();
    ctx.fillStyle = ink;
    ctx.font = `700 21px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(lLabel, innerX + 94, ry + 25);
    ctx.restore();

    // Progress bar track
    const barX = innerX + 188;
    const barW = innerW - 352;
    const barY = ry + 12;
    const barH = 24;
    ctx.save();
    drawRoundedRect(ctx, barX, barY, barW, barH, 12);
    ctx.fillStyle = '#ede6d7';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = ink;
    ctx.stroke();

    if (lVisited > 0) {
      const fillW = Math.max(22, Math.round((lVisited / lTotal) * barW));
      drawRoundedRect(ctx, barX, barY, Math.min(barW, fillW), barH, 12);
      ctx.fillStyle = lColor;
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // X / Y mono readout
    ctx.save();
    ctx.fillStyle = ink;
    ctx.font = `700 20px ${FONT_MONO}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${lVisited} / ${lTotal}`, innerX + innerW - 26, ry + 25);
    ctx.restore();
  });

  // 7. Stamp / Category Collection Area
  const stampsY = linesY + linesH + 24;
  const footY = frameY + frameH - 68;
  const stampsH = Math.max(220, footY - stampsY - 30);
  drawNeoCard(ctx, innerX, stampsY, innerW, stampsH, 24, {
    fill: cardBg,
    stroke: ink,
    lineWidth: 4,
    shadow: 7,
  });

  ctx.save();
  ctx.fillStyle = ink;
  ctx.font = `700 23px ${FONT_SANS}`;
  ctx.textAlign = 'left';
  ctx.fillText(visitedCount > 0 ? '我的覓食集章' : '待解鎖的覓食集章', innerX + 26, stampsY + 42);
  ctx.restore();

  if (topCategories.length > 0) {
    let cx = innerX + 26;
    const cy = stampsY + 58;
    for (const [cat, count] of topCategories) {
      const label = `${cat} ×${count}`;
      ctx.font = `700 19px ${FONT_SANS}`;
      const tw = ctx.measureText(label).width;
      const pw = tw + 28;
      if (cx + pw > innerX + innerW - 24) break;
      ctx.save();
      drawRoundedRect(ctx, cx, cy, pw, 34, 17);
      ctx.fillStyle = '#ede6d7';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = ink;
      ctx.stroke();
      ctx.fillStyle = ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, cx + pw / 2, cy + 18);
      ctx.restore();
      cx += pw + 10;
    }
  }

  // Stamp pills grid (2 columns × 2 rows)
  const gridStartY = topCategories.length > 0 ? stampsY + 108 : stampsY + 66;
  const colGap = 18;
  const rowGap = 14;
  const cellW = (innerW - 52 - colGap) / 2;
  const cellH = Math.min(72, Math.floor((stampsY + stampsH - gridStartY - 22 - rowGap) / 2));

  if (recentStores.length > 0) {
    recentStores.slice(0, 4).forEach((item, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const sx = innerX + 26 + col * (cellW + colGap);
      const sy = gridStartY + row * (cellH + rowGap);

      ctx.save();
      drawRoundedRect(ctx, sx, sy, cellW, cellH, 16);
      ctx.fillStyle = '#faf7f0';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = ink;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(sx + 30, sy + cellH / 2, 17, 0, Math.PI * 2);
      ctx.fillStyle = accent;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = ink;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = `700 18px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('✓', sx + 30, sy + cellH / 2 + 1);

      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = ink;
      ctx.font = `700 21px ${FONT_SANS}`;
      ctx.fillText(truncateText(ctx, item.name, cellW - 72), sx + 58, sy + Math.round(cellH * 0.48));

      ctx.fillStyle = inkMuted;
      ctx.font = `500 17px ${FONT_SANS}`;
      const metaLine = [item.zoneName, item.category].filter(Boolean).join(' · ');
      ctx.fillText(truncateText(ctx, metaLine, cellW - 72), sx + 58, sy + Math.round(cellH * 0.82));
      ctx.restore();
    });
  } else {
    const starterLabels = ['出站第一碗麵', '排隊人氣名店', '深夜宵夜滷味', '校園周邊愛店'];
    starterLabels.forEach((label, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const sx = innerX + 26 + col * (cellW + colGap);
      const sy = gridStartY + row * (cellH + rowGap);

      ctx.save();
      drawRoundedRect(ctx, sx, sy, cellW, cellH, 16);
      ctx.fillStyle = '#faf7f0';
      ctx.fill();
      ctx.setLineDash([8, 6]);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = 'rgba(28, 26, 23, 0.32)';
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = inkMuted;
      ctx.font = `600 20px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`○  ${label}`, sx + cellW / 2, sy + cellH / 2);
      ctx.restore();
    });
  }

  // 8. Footer with multi-line route dots + URL
  ctx.save();
  if (hasMultiLine) {
    const segW = innerW / lineStats.length;
    lineStats.forEach((ls, idx) => {
      ctx.strokeStyle = safeHex(ls.color, accent);
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(innerX + idx * segW, footY);
      ctx.lineTo(innerX + (idx + 1) * segW, footY);
      ctx.stroke();
    });
  } else {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(innerX, footY);
    ctx.lineTo(innerX + innerW, footY);
    ctx.stroke();
  }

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
  ctx.fillText('mimieiei.github.io/exitbite', innerX, footY + 40);

  ctx.fillStyle = inkMuted;
  ctx.font = `500 20px ${FONT_SANS}`;
  ctx.textAlign = 'right';
  ctx.fillText('台北捷運・大學城 3D 即時散步美食地圖', innerX + innerW, footY + 40);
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

/**
 * Renders the "本段各站攻略進度" checklist inside #passport-modal.
 * @param {HTMLElement} containerEl
 * @param {Array<{id:string, code?:string, name:string, lineColor?:string, visited:number, total:number}>} zoneProgress
 */
export function renderPassportStationProgress(containerEl, zoneProgress = []) {
  if (!containerEl) return;
  const rows = Array.isArray(zoneProgress) ? zoneProgress : [];
  if (rows.length === 0) {
    containerEl.hidden = true;
    containerEl.innerHTML = '';
    return;
  }

  const clearedCount = rows.filter((z) => z.total > 0 && z.visited >= z.total).length;

  containerEl.hidden = false;
  containerEl.innerHTML = `
    <div class="passport-stations-head">
      <span class="passport-stations-title">本段各站攻略進度</span>
      <span class="passport-stations-summary mono">🏅 已制霸 ${clearedCount} / ${rows.length} 站</span>
    </div>
    <ul class="passport-station-list">
      ${rows
        .map((z) => {
          const total = Math.max(0, Number(z.total) || 0);
          const visited = Math.max(0, Number(z.visited) || 0);
          const pct = total > 0 ? Math.min(100, Math.round((visited / total) * 100)) : 0;
          const isCleared = total > 0 && visited >= total;
          const color = safeHex(z.lineColor, '#008659');
          const badgeText = String(z.code || z.name?.slice(0, 1) || '站');
          return `
            <li class="passport-station-row ${isCleared ? 'is-cleared' : ''}">
              <span class="passport-station-badge mono" style="background:${escapeHtml(color)}">${escapeHtml(badgeText)}</span>
              <span class="passport-station-name">${escapeHtml(z.name || z.id)}</span>
              <span class="passport-station-bar" aria-hidden="true">
                <span class="passport-station-fill" style="width:${pct}%;background:${escapeHtml(color)}"></span>
              </span>
              <span class="passport-station-count mono">${visited}/${total}</span>
              ${isCleared ? '<span class="passport-cleared-badge">🏅 制霸</span>' : ''}
            </li>
          `;
        })
        .join('')}
    </ul>
  `;
}

export async function downloadPassportPng(canvas, filename) {
  if (!canvas) return false;
  const safeName = filename || `exitbite-passport-${formatDateStamp().replace(/\./g, '')}.png`;
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  const url = blob ? URL.createObjectURL(blob) : canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = url;
  a.download = safeName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  if (blob) {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return true;
}

export async function sharePassportCard(canvas, summary = {}) {
  if (!canvas) return { method: 'none' };
  const rank = getFoodieRank(summary.visitedCount);
  const visitedCount = Math.max(0, Number(summary.visitedCount) || 0);
  const totalStores = Math.max(1, Number(summary.totalStores) || 1042);
  const shareText = `🎫 我的「出站覓食 ExitBite」覓食護照：已攻略 ${visitedCount}/${totalStores} 家（${rank.title}）👉 https://mimieiei.github.io/exitbite/`;

  try {
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (
      blob &&
      typeof File === 'function' &&
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function'
    ) {
      const file = new File([blob], 'exitbite-passport.png', { type: 'image/png' });
      if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: '出站覓食 ExitBite｜我的覓食護照',
          text: shareText,
          files: [file],
        });
        return { method: 'share' };
      }
    }
  } catch (err) {
    if (err && err.name === 'AbortError') {
      return { method: 'cancelled' };
    }
  }

  await downloadPassportPng(canvas);
  return { method: 'download' };
}
