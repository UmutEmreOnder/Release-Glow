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
} from './types';

// Storage adapters
export { LocalStorageAdapter } from './storage';

// Components
export { ReleaseGlowProvider } from './components';

// Hooks
export { useGlowTargets, useTargetsDispatch } from './contexts/TargetsContext';
export { useGlowExclusions } from './contexts/ExclusionsContext';
export { useFeatures } from './contexts/FeaturesContext';

// Placeholder GlowTarget (will be implemented in Plan 03)
import type { ReactNode } from 'react';
import type { GlowTargetProps } from './types';

export function GlowTarget({ children }: GlowTargetProps): ReactNode {
  return children;
}
