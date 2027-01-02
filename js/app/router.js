/**
 * Hash deep-link routing utilities (#/s/<slug>, #/z/<zoneId>, #/bingo/<zoneId>) with cross-segment support.
 */

export function parseSlugFromHash() {
  const hash = window.location.hash || '';
  const match = hash.match(/^#\/s\/(.+)$/);
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

export function parseZoneFromHash() {
  const hash = window.location.hash || '';
  const match = hash.match(/^#\/z\/(.+)$/);
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

export function parseBingoFromHash() {
  const hash = window.location.hash || '';
  const match = hash.match(/^#\/bingo\/(.+)$/);
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

export function setZoneHash(zoneId) {
  const target = `#/z/${encodeURIComponent(zoneId)}`;
  if (window.location.hash !== target) {
    history.replaceState(null, '', target);
  }
}

export function setBingoHash(zoneId) {
  const target = `#/bingo/${encodeURIComponent(zoneId)}`;
  if (window.location.hash !== target) {
    history.replaceState(null, '', target);
  }
}

export function setStoreHash(slug) {
  const target = `#/s/${encodeURIComponent(slug)}`;
  if (window.location.hash !== target) {
    history.replaceState(null, '', target);
  }
}

export function clearStoreHash() {
  if (window.location.hash) {
    history.replaceState(null, '', window.location.pathname + window.location.search);
  }
}

export function bindHashRouting({
  segmentManager,
  getActiveContext,
  onSelectStore,
  onFocusZone,
  onOpenBingo,
  onSwitchSegment,
  onClearSelection,
}) {
  const handleHashChange = async () => {
    const ctx = getActiveContext();
    const slug = parseSlugFromHash();
    if (slug) {
      const target = ctx.storeBySlug.get(slug) || ctx.storeById.get(slug);
      if (target) {
        if (target.id !== ctx.selectedStoreId) {
          onSelectStore(target.id);
        }
        return;
      }
      const hintedSeg = segmentManager.findSegmentByStoreHint(slug);
      if (hintedSeg && hintedSeg.id !== ctx.segmentId) {
        await onSwitchSegment(hintedSeg.id, { targetStoreSlug: slug, instant: false, silent: true });
        return;
      }
      const foundBundle = await segmentManager.findBundleContainingStore(slug, ctx.segmentId);
      if (foundBundle) {
        await onSwitchSegment(foundBundle.segment.id, { targetStoreSlug: slug, instant: false, silent: true });
      }
      return;
    }

    const bingoZoneId = parseBingoFromHash();
    if (bingoZoneId) {
      const targetZone = ctx.zoneMap.get(bingoZoneId);
      if (targetZone) {
        onOpenBingo?.(targetZone);
        return;
      }
      const targetSeg = segmentManager.findSegmentByZoneId(bingoZoneId);
      if (targetSeg && targetSeg.id !== ctx.segmentId) {
        await onSwitchSegment(targetSeg.id, {
          targetZoneId: bingoZoneId,
          openBingo: true,
          instant: false,
          silent: true,
        });
      }
      return;
    }

    const zoneId = parseZoneFromHash();
    if (zoneId) {
      const targetZone = ctx.zoneMap.get(zoneId);
      if (targetZone) {
        onFocusZone(targetZone);
        return;
      }
      const targetSeg = segmentManager.findSegmentByZoneId(zoneId);
      if (targetSeg && targetSeg.id !== ctx.segmentId) {
        await onSwitchSegment(targetSeg.id, { targetZoneId: zoneId, instant: false, silent: true });
      }
      return;
    }

    onClearSelection();
  };

  window.addEventListener('hashchange', handleHashChange);
  return () => window.removeEventListener('hashchange', handleHashChange);
}
