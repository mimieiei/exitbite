import { buildMrtStation } from './mrt-shell.js?v=2026.12.31-1';
import { SOUTH_MRT_VARIANTS } from './mrt-south.js?v=2026.12.31-1';
import { NORTH_MRT_VARIANTS } from './mrt-north.js?v=2026.12.31-1';
import { WENHU_MRT_VARIANTS } from './mrt-wenhu.js?v=2026.12.31-1';
import { BANNAN_MRT_VARIANTS } from './mrt-bannan.js?v=2026.12.31-1';
import { CAMPUS_BUILDERS, buildNtnuCampus } from './campuses.js?v=2026.12.31-1';

/**
 * Registry of all MRT station architectural variants keyed by canonical station slug.
 * Future stations (Red/Blue/Orange lines) register here or via registerMrtVariant().
 */
export const MRT_VARIANTS = {
  ...SOUTH_MRT_VARIANTS,
  ...NORTH_MRT_VARIANTS,
  ...WENHU_MRT_VARIANTS,
  ...BANNAN_MRT_VARIANTS,
};

export function registerMrtVariant(variantKey, spec) {
  if (!variantKey || !spec) return;
  MRT_VARIANTS[variantKey] = spec;
}

export function registerCampusLandmark(typeKey, builder) {
  if (!typeKey || typeof builder !== 'function') return;
  CAMPUS_BUILDERS[typeKey] = builder;
}

function resolveMrtVariantKey(rawType, zoneId) {
  if (rawType) {
    const stripped = rawType.startsWith('mrt-') ? rawType.slice(4) : rawType;
    if (MRT_VARIANTS[stripped]) return stripped;
  }
  if (zoneId && MRT_VARIANTS[zoneId]) return zoneId;
  return null;
}

/**
 * Landmark factory for all MRT stations and university campuses across segments.
 */
export function createLandmark(zone) {
  const type = zone?.landmarkType || zone?.landmark || '';

  if (type && CAMPUS_BUILDERS[type]) {
    return CAMPUS_BUILDERS[type](zone);
  }
  if (zone?.id && CAMPUS_BUILDERS[`campus-${zone.id}`]) {
    return CAMPUS_BUILDERS[`campus-${zone.id}`](zone);
  }

  const mrtKey = resolveMrtVariantKey(type, zone?.id);
  if (mrtKey) {
    return buildMrtStation(zone, MRT_VARIANTS[mrtKey]);
  }

  if (zone?.kind === 'campus') {
    return buildNtnuCampus(zone);
  }

  return buildMrtStation(zone, MRT_VARIANTS.taipower);
}
