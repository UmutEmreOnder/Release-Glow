// @releaseglow/react - React components and hooks
// Phase 2: Core Provider & Target System

import { VERSION } from '@releaseglow/core';

// Re-export core version
export { VERSION };

// Public types
export type {
  FeatureConfig,
  StorageAdapter,
  ReleaseGlowProviderProps,
  GlowTargetProps,
  RenderPopoverProps,
  Placement,
} from './types';

// Storage adapters
export { LocalStorageAdapter } from './storage';

// Components
export { ReleaseGlowProvider } from './components/ReleaseGlowProvider';
export { GlowTarget } from './components/GlowTarget';

// Hooks
export { useGlowTargets, useTargetsDispatch } from './contexts/TargetsContext';
export { useGlowExclusions } from './contexts/ExclusionsContext';
export { useFeatures } from './contexts/FeaturesContext';
export { useGlowDismiss } from './hooks/useGlowDismiss';
