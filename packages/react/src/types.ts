import type { CSSProperties, ReactNode } from 'react';

// Feature configuration - array of features
export interface FeatureConfig {
  id: string;
  version: string;
  targetId: string;
  title: string;
  description?: string;
  rules?: {
    isEligible?: () => boolean;
  };
  onDismiss?: (featureId: string) => void;
}

// Props passed to the renderPopover render prop
export interface RenderPopoverProps {
  title: string;
  description?: string;
  dismiss: () => void;
}

// Popover placement relative to the target element
export type Placement = 'top' | 'bottom' | 'left' | 'right';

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
  renderPopover?: (props: RenderPopoverProps) => ReactNode;
}

// Target component props
export interface GlowTargetProps {
  targetId: string;
  children: ReactNode;
  showMessage?: boolean;                                        // default: true
  highlight?: boolean;                                          // default: true
  placement?: Placement;                                        // default: 'bottom'
  highlightClassName?: string;
  highlightStyle?: CSSProperties;
  renderPopover?: (props: RenderPopoverProps) => ReactNode;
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
