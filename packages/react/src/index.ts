// @releaseglow/react - React components and hooks
// Stub exports for build verification

import { VERSION, type ReleaseGlowConfig, type FeatureConfig } from '@releaseglow/core';

export { VERSION, type ReleaseGlowConfig, type FeatureConfig };

// Re-export core for convenience
export * from '@releaseglow/core';

// Placeholder React components (will be implemented in Phase 2)
import type { ReactNode } from 'react';

export interface ReleaseGlowProviderProps {
  config: ReleaseGlowConfig;
  children: ReactNode;
}

export interface GlowTargetProps {
  targetId: string;
  children: ReactNode;
}

// Stub components for build verification
export function ReleaseGlowProvider({ children }: ReleaseGlowProviderProps): ReactNode {
  return children;
}

export function GlowTarget({ children }: GlowTargetProps): ReactNode {
  return children;
}
