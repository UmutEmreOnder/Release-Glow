import type { ReactNode } from 'react';

// Feature configuration - array of features
export interface FeatureConfig {
  id: string;
  version: string;
  targetId: string;
  title: string;
  description?: string;
}

// Storage adapter interface - Promise-based for async backend support
export interface StorageAdapter {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

// Provider props
export interface ReleaseGlowProviderProps {
  children: ReactNode;
  features: FeatureConfig[];
  storageAdapter?: StorageAdapter;
  onStorageError?: (error: Error) => void;
}

// Target component props
export interface GlowTargetProps {
  targetId: string;
  children: ReactNode;
}

// Internal types for context consumers
export interface TargetsContextValue {
  targets: Map<string, HTMLElement>;
  registerTarget: (targetId: string, element: HTMLElement) => void;
  unregisterTarget: (targetId: string) => void;
}

export interface ExclusionsContextValue {
  exclusions: Set<string>;
  isExcluded: (featureId: string, version: string) => boolean;
  markExcluded: (featureId: string, version: string) => Promise<void>;
}
