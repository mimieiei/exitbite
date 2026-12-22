/**
 * Backward-compatible facade for landmark creation.
 * Implementation is modularized under ./landmarks/ for multi-line scalability.
 */
export {
  createLandmark,
  registerMrtVariant,
  registerCampusLandmark,
} from './landmarks/registry.js?v=2026.12.22-1';
