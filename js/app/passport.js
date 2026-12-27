/**
 * 出站覓食護照 — Pure HTML5 Canvas Shareable Progress Card (1080×1350, 4:5)
 * Zero external dependencies; matches ExitBite Japanese-editorial grid-paper aesthetic.
 */

const CARD_W = 1080;
const CARD_H = 1350;
const FONT_SANS = '"Noto Sans TC", "PingFang TC", -apple-system, BlinkMacSystemFont, sans-serif';
const FONT_MONO = '"DM Mono", ui-monospace, SFMono-Regular, Menlo, monospace';

export function getFoodieRank(visitedCount) {
  const n = Math.max(0, Number(visitedCount) || 0);
  if (n >= 30) {
    return {
      icon: '👑',
      title: '台北出站覓食大師',
      sub: '行走的台北捷運美食活地圖，沿線名店如數家珍！',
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

function drawNeoCard(ctx, x, y, w, h, r, { fill = '#fffdf8', stroke = '#1c1a17', lineWidth = 4, shadow = 8 } = {}) {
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
  const accent = /^#[0-9a-fA-F]{6}$/.test(String(summary.lineColor || ''))
    ? summary.lineColor
    : '#008659';
  const gold = '#deb841';

  const lineCode = String(summary.lineCode || 'G');
  const segmentLabel = String(summary.segmentLabel || '綠線全線');
  const segmentShort = String(summary.segmentShort || '台北捷運・大學城');
  const visitedCount = Math.max(0, Number(summary.visitedCount) || 0);
  const totalStores = Math.max(1, Number(summary.totalStores) || 1);
  const visitedZonesCount = Math.max(0, Number(summary.visitedZonesCount) || 0);
  const totalZones = Math.max(1, Number(summary.totalZones) || 1);
  const favCount = Math.max(0, Number(summary.favCount) || 0);
  const topCategories = Array.isArray(summary.topCategories) ? summary.topCategories.slice(0, 4) : [];
  const recentStores = Array.isArray(summary.recentStores) ? summary.recentStores.slice(0, 6) : [];
  const pct = Math.min(100, Math.round((visitedCount / totalStores) * 1000) / 10);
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
  const pad = 44;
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

  // Top line-color accent strip clipped inside frame
  ctx.save();
  drawRoundedRect(ctx, frameX + 3, frameY + 3, frameW - 6, frameH - 6, 31);
  ctx.clip();
  ctx.fillStyle = accent;
  ctx.fillRect(frameX, frameY, frameW, 24);
  ctx.restore();

  // Divider line under top strip
  ctx.save();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(frameX, frameY + 24);
  ctx.lineTo(frameX + frameW, frameY + 24);
  ctx.stroke();
  ctx.restore();

  // 3. Header block
  const innerX = frameX + 46;
  const innerW = frameW - 92;
  const headerY = frameY + 62;

  // Line code circular badge
  ctx.save();
  ctx.beginPath();
  ctx.arc(innerX + 34, headerY + 34, 34, 0, Math.PI * 2);
  ctx.fillStyle = accent;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = ink;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 32px ${FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(lineCode, innerX + 34, headerY + 36);
  ctx.restore();

  // Brand title + subtitle
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = ink;
  ctx.font = `700 46px ${FONT_SANS}`;
  ctx.fillText('出站覓食 ExitBite', innerX + 86, headerY + 36);

  ctx.fillStyle = inkMuted;
  ctx.font = `500 24px ${FONT_SANS}`;
  ctx.fillText(
    truncateText(ctx, `${segmentLabel} · ${segmentShort}`, innerW - 320),
    innerX + 86,
    headerY + 72
  );
  ctx.restore();

  // Right PASSPORT stamp pill + date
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
  const rankY = headerY + 110;
  const rankH = 166;
  drawNeoCard(ctx, innerX, rankY, innerW, rankH, 24, {
    fill: cardBg,
    stroke: ink,
    lineWidth: 4,
    shadow: 8,
  });

  // Left subtle accent strip inside rank card
  ctx.save();
  drawRoundedRect(ctx, innerX + 2, rankY + 2, innerW - 4, rankH - 4, 22);
  ctx.clip();
  ctx.fillStyle = accent;
  ctx.fillRect(innerX, rankY, 16, rankH);
  ctx.restore();

  // Rank icon circle
  ctx.save();
  ctx.beginPath();
  ctx.arc(innerX + 84, rankY + rankH / 2, 46, 0, Math.PI * 2);
  ctx.fillStyle = '#f5e9bd';
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = ink;
  ctx.stroke();
  ctx.font = `48px ${FONT_SANS}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(rank.icon, innerX + 84, rankY + rankH / 2 + 4);
  ctx.restore();

  ctx.save();
  ctx.textAlign = 'left';
  ctx.fillStyle = inkMuted;
  ctx.font = `700 20px ${FONT_SANS}`;
  ctx.fillText('目前覓食稱號', innerX + 154, rankY + 48);

  ctx.fillStyle = ink;
  ctx.font = `700 42px ${FONT_SANS}`;
  ctx.fillText(rank.title, innerX + 154, rankY + 100);

  ctx.fillStyle = inkMuted;
  ctx.font = `500 21px ${FONT_SANS}`;
  ctx.fillText(truncateText(ctx, rank.sub, innerW - 184), innerX + 154, rankY + 138);
  ctx.restore();

  // 5. Three Big Stat Tiles
  const statsY = rankY + rankH + 34;
  const statGap = 24;
  const statW = (innerW - statGap * 2) / 3;
  const statH = 176;
  const tiles = [
    { label: '已攻略店家', big: String(visitedCount), unit: `/ ${totalStores} 家`, tint: '#dff2e6' },
    { label: '已踏足站點', big: String(visitedZonesCount), unit: `/ ${totalZones} 區`, tint: '#f5e9bd' },
    { label: '口袋收藏', big: String(favCount), unit: '家愛店', tint: '#ffe7e7' },
  ];

  tiles.forEach((tile, i) => {
    const tx = innerX + i * (statW + statGap);
    drawNeoCard(ctx, tx, statsY, statW, statH, 22, {
      fill: cardBg,
      stroke: ink,
      lineWidth: 4,
      shadow: 7,
    });

    // Small top tint pill
    ctx.save();
    drawRoundedRect(ctx, tx + 20, statsY + 20, 128, 34, 17);
    ctx.fillStyle = tile.tint;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = ink;
    ctx.stroke();
    ctx.fillStyle = ink;
    ctx.font = `700 19px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tile.label, tx + 84, statsY + 38);
    ctx.restore();

    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = ink;
    ctx.font = `700 62px ${FONT_MONO}`;
    ctx.fillText(tile.big, tx + 24, statsY + 128);

    ctx.fillStyle = inkMuted;
    ctx.font = `600 22px ${FONT_MONO}`;
    ctx.fillText(tile.unit, tx + 24, statsY + 158);
    ctx.restore();
  });

  // 6. Progress Bar Card
  const progY = statsY + statH + 30;
  const progH = 116;
  drawNeoCard(ctx, innerX, progY, innerW, progH, 22, {
    fill: cardBg,
    stroke: ink,
    lineWidth: 4,
    shadow: 7,
  });

  ctx.save();
  ctx.fillStyle = ink;
  ctx.font = `700 24px ${FONT_SANS}`;
  ctx.textAlign = 'left';
  ctx.fillText('沿線攻略進度', innerX + 26, progY + 44);

  ctx.fillStyle = accent;
  ctx.font = `700 30px ${FONT_MONO}`;
  ctx.textAlign = 'right';
  ctx.fillText(`${pct.toFixed(pct > 0 && pct < 10 ? 1 : 0)}%`, innerX + innerW - 26, progY + 45);
  ctx.restore();

  const barX = innerX + 26;
  const barY = progY + 66;
  const barW = innerW - 52;
  const barH = 26;
  ctx.save();
  drawRoundedRect(ctx, barX, barY, barW, barH, 13);
  ctx.fillStyle = '#ede6d7';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = ink;
  ctx.stroke();

  if (visitedCount > 0) {
    const fillW = Math.max(26, Math.round((visitedCount / totalStores) * barW));
    drawRoundedRect(ctx, barX, barY, Math.min(barW, fillW), barH, 13);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // 7. Stamp / Category Collection Area
  const stampsY = progY + progH + 30;
  const stampsH = 382;
  drawNeoCard(ctx, innerX, stampsY, innerW, stampsH, 24, {
    fill: cardBg,
    stroke: ink,
    lineWidth: 4,
    shadow: 7,
  });

  ctx.save();
  ctx.fillStyle = ink;
  ctx.font = `700 24px ${FONT_SANS}`;
  ctx.textAlign = 'left';
  ctx.fillText(visitedCount > 0 ? '我的覓食集章' : '待解鎖的覓食集章', innerX + 28, stampsY + 44);
  ctx.restore();

  if (topCategories.length > 0) {
    let cx = innerX + 28;
    const cy = stampsY + 64;
    for (const [cat, count] of topCategories) {
      const label = `${cat} ×${count}`;
      ctx.font = `700 20px ${FONT_SANS}`;
      const tw = ctx.measureText(label).width;
      const pw = tw + 30;
      if (cx + pw > innerX + innerW - 24) break;
      ctx.save();
      drawRoundedRect(ctx, cx, cy, pw, 36, 18);
      ctx.fillStyle = '#ede6d7';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = ink;
      ctx.stroke();
      ctx.fillStyle = ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, cx + pw / 2, cy + 19);
      ctx.restore();
      cx += pw + 12;
    }
  }

  // Stamp pills grid (2 columns × 3 rows)
  const gridStartY = topCategories.length > 0 ? stampsY + 118 : stampsY + 72;
  const colGap = 20;
  const rowGap = 16;
  const cellW = (innerW - 56 - colGap) / 2;
  const cellH = 74;

  if (recentStores.length > 0) {
    recentStores.forEach((item, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const sx = innerX + 28 + col * (cellW + colGap);
      const sy = gridStartY + row * (cellH + rowGap);

      ctx.save();
      drawRoundedRect(ctx, sx, sy, cellW, cellH, 16);
      ctx.fillStyle = '#faf7f0';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = ink;
      ctx.stroke();

      // Green check stamp circle
      ctx.beginPath();
      ctx.arc(sx + 32, sy + cellH / 2, 18, 0, Math.PI * 2);
      ctx.fillStyle = accent;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = ink;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = `700 20px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('✓', sx + 32, sy + cellH / 2 + 1);

      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = ink;
      ctx.font = `700 22px ${FONT_SANS}`;
      ctx.fillText(truncateText(ctx, item.name, cellW - 76), sx + 62, sy + 35);

      ctx.fillStyle = inkMuted;
      ctx.font = `500 18px ${FONT_SANS}`;
      const metaLine = [item.zoneName, item.category].filter(Boolean).join(' · ');
      ctx.fillText(truncateText(ctx, metaLine, cellW - 76), sx + 62, sy + 60);
      ctx.restore();
    });
  } else {
    // Starter state with 6 cute dashed stamp slots
    const starterLabels = [
      '出站第一碗麵',
      '排隊人氣名店',
      '深夜宵夜滷味',
      '校園周邊愛店',
      '週末早午餐',
      '銅板甜品點心',
    ];
    starterLabels.forEach((label, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const sx = innerX + 28 + col * (cellW + colGap);
      const sy = gridStartY + 12 + row * (cellH + rowGap);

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
      ctx.font = `600 21px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`○  ${label}`, sx + cellW / 2, sy + cellH / 2);
      ctx.restore();
    });
  }

  // 8. Footer with MRT route dots + URL
  const footY = frameY + frameH - 72;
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
  ctx.font = `500 20px ${FONT_SANS}`;
  ctx.textAlign = 'right';
  ctx.fillText('台北捷運・大學城 3D 即時散步美食地圖', innerX + innerW, footY + 42);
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
  const totalStores = Math.max(1, Number(summary.totalStores) || 1);
  const shareText = `🎫 我的「出站覓食 ExitBite」覓食護照：已攻略 ${visitedCount}/${totalStores} 家（${rank.title}）👉 https://mimieiei.github.io/exitbite/`;

  try {
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (blob && typeof File === 'function' && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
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
