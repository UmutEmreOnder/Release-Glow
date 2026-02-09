// @releaseglow/react - React components and hooks
// Phase 2: Core Provider & Target System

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
export { useGlowDismiss } from './hooks/useGlowDismiss';
