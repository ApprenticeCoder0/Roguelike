import { Artifact } from './types';
import { RELIC_ITEMS, DIVINE_ARTIFACTS, SUPPORT_ITEMS, toLegacyArtifact } from './loot';

// Legacy/Encyclopedia exported relics + Divine Artifacts list
export const ARTIFACTS: Artifact[] = RELIC_ITEMS.map(toLegacyArtifact);
export const DIVINE_RELICS: Artifact[] = DIVINE_ARTIFACTS.map(toLegacyArtifact);
export const SUPPORT_ARTIFACTS: Artifact[] = SUPPORT_ITEMS.map(toLegacyArtifact);
