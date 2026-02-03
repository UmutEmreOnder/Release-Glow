import { createContext, useContext, useState, useCallback, useEffect, useMemo, type ReactNode } from 'react';
import type { StorageAdapter, FeatureConfig } from '../types';
import { LocalStorageAdapter } from '../storage';

interface ExclusionsContextValue {
  exclusions: Set<string>;
  isExcluded: (featureId: string, version: string) => boolean;
  markExcluded: (featureId: string, version: string) => Promise<void>;
  isLoaded: boolean;
}

const ExclusionsContext = createContext<ExclusionsContextValue | undefined>(undefined);

export interface ExclusionsProviderProps {
  children: ReactNode;
  features: FeatureConfig[];
  storageAdapter?: StorageAdapter;
  onStorageError?: (error: Error) => void;
}

// Storage key format: releaseglow:<featureId>@<version>
function makeStorageKey(featureId: string, version: string): string {
  return `releaseglow:${featureId}@${version}`;
}

// Exclusion identifier format: <featureId>@<version>
function makeExclusionId(featureId: string, version: string): string {
  return `${featureId}@${version}`;
}

export function ExclusionsProvider({
  children,
  features,
  storageAdapter,
  onStorageError,
}: ExclusionsProviderProps): ReactNode {
  const [exclusions, setExclusions] = useState<Set<string>>(() => new Set());
  const [isLoaded, setIsLoaded] = useState(false);

  // Memoize adapter so useEffect deps stay stable across renders.
  // Without this, a new LocalStorageAdapter is created every render,
  // causing the load effect to fire on every render (infinite loop).
  const adapter = useMemo<StorageAdapter>(
    () => storageAdapter ?? new LocalStorageAdapter(onStorageError),
    [storageAdapter, onStorageError]
  );

  // Load exclusions from storage on mount (SSR-safe: only runs on client)
  useEffect(() => {
    async function loadExclusions(): Promise<void> {
      const loaded = new Set<string>();

      for (const feature of features) {
        const key = makeStorageKey(feature.id, feature.version);
        try {
          const value = await adapter.getItem(key);
          if (value === 'true') {
            loaded.add(makeExclusionId(feature.id, feature.version));
          }
        } catch (error) {
          onStorageError?.(error as Error);
        }
      }

      setExclusions(loaded);
      setIsLoaded(true);
    }

    loadExclusions();
  }, [features, adapter, onStorageError]);

  const isExcluded = useCallback(
    (featureId: string, version: string): boolean => {
      return exclusions.has(makeExclusionId(featureId, version));
    },
    [exclusions]
  );

  const markExcluded = useCallback(
    async (featureId: string, version: string): Promise<void> => {
      const key = makeStorageKey(featureId, version);
      const exclusionId = makeExclusionId(featureId, version);

      try {
        await adapter.setItem(key, 'true');
      } catch (error) {
        onStorageError?.(error as Error);
      }

      setExclusions(prev => {
        const next = new Set(prev);
        next.add(exclusionId);
        return next;
      });
    },
    [adapter, onStorageError]
  );

  return (
    <ExclusionsContext.Provider value={{ exclusions, isExcluded, markExcluded, isLoaded }}>
      {children}
    </ExclusionsContext.Provider>
  );
}

/**
 * Get exclusion state and functions.
 * @throws Error if used outside ReleaseGlowProvider
 */
export function useGlowExclusions(): ExclusionsContextValue {
  const context = useContext(ExclusionsContext);
  if (context === undefined) {
    throw new Error(
      'useGlowExclusions must be used within a ReleaseGlowProvider. ' +
      'Wrap your app or component tree with <ReleaseGlowProvider>.'
    );
  }
  return context;
}
