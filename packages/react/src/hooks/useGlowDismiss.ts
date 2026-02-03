import { useCallback } from 'react';
import { useActiveFeatureContext } from '../contexts/ActiveFeatureContext';

/**
 * Hook to programmatically dismiss a feature.
 *
 * Returns a dismiss function that marks the feature as seen when called.
 * If the specified feature is not currently active, the dismiss is a no-op.
 *
 * @param featureId - The ID of the feature to dismiss
 * @returns A function that dismisses the feature when called
 *
 * @example
 * ```tsx
 * function FeatureContent() {
 *   const dismiss = useGlowDismiss('new-export-button');
 *   return <button onClick={dismiss}>Got it!</button>;
 * }
 * ```
 */
export function useGlowDismiss(featureId: string): () => void {
  const { activeFeature, dismissFeature } = useActiveFeatureContext();

  return useCallback(() => {
    // No-op if the requested feature is not currently active
    if (activeFeature?.id !== featureId) return;
    dismissFeature(featureId);
  }, [activeFeature?.id, featureId, dismissFeature]);
}
