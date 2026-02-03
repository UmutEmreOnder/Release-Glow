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

// Placeholder React components (will be implemented in Plan 02)
import type { ReactNode } from 'react';
import type { ReleaseGlowProviderProps, GlowTargetProps } from './types';

export function ReleaseGlowProvider({ children }: ReleaseGlowProviderProps): ReactNode {
  return children;
}

export function GlowTarget({ children }: GlowTargetProps): ReactNode {
  return children;
}
