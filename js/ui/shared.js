/**
 * Shared UI Helpers for ExitBite (出站覓食)
 * - HTML escaping & safe hex color validation
 * - Unified store status -> label/kind mapping
 * - Mobile swipe-down-to-close drawer gesture
 */

const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function sanitizeHexColor(color, fallback = '#008659') {
  const s = String(color ?? '').trim();
  if (HEX_COLOR_RE.test(s)) return s;
  return HEX_COLOR_RE.test(fallback) ? fallback : '#008659';
}

export function getStatusDisplay(status) {
  const isOpen = Boolean(status?.isOpen);
  const closesSoon = Boolean(status?.closesSoon);
  const kind = isOpen ? (closesSoon ? 'soon' : 'open') : 'closed';
  const label = isOpen ? (closesSoon ? '即將打烊' : '營業中') : '休息中';
  const nextText = status?.nextText || (isOpen ? '營業中' : '今日公休');
  return { isOpen, closesSoon, kind, label, nextText };
}

export function attachMobileSwipeToClose(elements, onClose, threshold = 56) {
  const list = (Array.isArray(elements) ? elements : [elements]).filter(Boolean);
  if (list.length === 0) return;

  let touchStartY = null;
  const onTouchStart = (e) => {
    if (window.innerWidth > 768) return;
    touchStartY = e.touches?.[0]?.clientY ?? null;
  };
  const onTouchEnd = (e) => {
    if (touchStartY === null || window.innerWidth > 768) return;
    const endY = e.changedTouches?.[0]?.clientY ?? touchStartY;
    if (endY - touchStartY > threshold) {
      onClose?.();
    }
    touchStartY = null;
  };

  for (const el of list) {
    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
  }
}
