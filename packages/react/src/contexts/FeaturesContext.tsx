import { createContext, useContext, type ReactNode } from 'react';
import type { FeatureConfig } from '../types';

const FeaturesContext = createContext<FeatureConfig[] | undefined>(undefined);

export interface FeaturesProviderProps {
  children: ReactNode;
  features: FeatureConfig[];
}

export function FeaturesProvider({ children, features }: FeaturesProviderProps): ReactNode {
  return (
    <FeaturesContext.Provider value={features}>
      {children}
    </FeaturesContext.Provider>
  );
}

/**
 * Get features configuration array.
 * @throws Error if used outside ReleaseGlowProvider
 */
export function useFeatures(): FeatureConfig[] {
  const context = useContext(FeaturesContext);
  if (context === undefined) {
    throw new Error(
      'useFeatures must be used within a ReleaseGlowProvider. ' +
      'Wrap your app or component tree with <ReleaseGlowProvider>.'
    );
  }
  return context;
}
