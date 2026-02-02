// @releaseglow/core - Eligibility and storage logic
// Stub exports for build verification

export const VERSION = '0.1.0' as const;

// Placeholder types that will be implemented in Phase 2
export interface FeatureConfig {
  id: string;
  version: string;
  title: string;
  description?: string;
}

export interface ReleaseGlowConfig {
  features: FeatureConfig[];
  activeFeatureIds: string[];
}

// Placeholder function for build verification
export function createConfig(config: ReleaseGlowConfig): ReleaseGlowConfig {
  return config;
}
