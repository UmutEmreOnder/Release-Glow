import { createContext, useContext, useCallback, type ReactNode } from 'react';
import { useActiveFeature } from '../hooks/useActiveFeature';
import { useGlowExclusions } from './ExclusionsContext';
import type { FeatureConfig } from '../types';

interface ActiveFeatureContextValue {
  activeFeature: FeatureConfig | null;
  dismissFeature: (featureId: string) => void;
}

const ActiveFeatureContext = createContext<ActiveFeatureContextValue | undefined>(undefined);

export interface ActiveFeatureProviderProps {
  children: ReactNode;
}

/**
 * Provides the derived active feature and a dismiss function to the tree.
 * Must be nested inside ExclusionsProvider (needs markExcluded) and all
 * other contexts that useActiveFeature reads.
 */
export function ActiveFeatureProvider({ children }: ActiveFeatureProviderProps): ReactNode {
  const activeFeature = useActiveFeature();
  const { markExcluded } = useGlowExclusions();

  const dismissFeature = useCallback(
    (featureId: string) => {
      // Only dismiss if this is the currently active feature
      if (activeFeature?.id !== featureId) return;

      // Mark as excluded in storage (persists across sessions)
      markExcluded(activeFeature.id, activeFeature.version);

      // Call optional onDismiss callback for app-level side effects
      activeFeature.onDismiss?.(activeFeature.id);
    },
    [activeFeature, markExcluded]
  );

  return (
    <ActiveFeatureContext.Provider value={{ activeFeature, dismissFeature }}>
      {children}
    </ActiveFeatureContext.Provider>
  );
}

/**
 * Get active feature and dismiss function.
 * Internal-only — the public dismiss API is useGlowDismiss (Plan 05).
 * @throws Error if used outside ReleaseGlowProvider
 */
export function useActiveFeatureContext(): ActiveFeatureContextValue {
  const context = useContext(ActiveFeatureContext);
  if (context === undefined) {
    throw new Error(
      'useActiveFeatureContext must be used within a ReleaseGlowProvider. ' +
      'Wrap your app or component tree with <ReleaseGlowProvider>.'
    );
  }
  return context;
}
