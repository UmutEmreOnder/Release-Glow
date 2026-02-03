import { useMemo } from 'react';
import { useFeatures } from '../contexts/FeaturesContext';
import { useGlowTargets } from '../contexts/TargetsContext';
import { useGlowExclusions } from '../contexts/ExclusionsContext';
import type { FeatureConfig } from '../types';

/**
 * Derives the single active feature from the intersection of
 * features config, mounted targets, and exclusions.
 *
 * Returns null until exclusions are hydrated from storage to prevent
 * a flash of a previously dismissed feature (ELIG-05 guard).
 *
 * Eligibility rules applied in order:
 * - ELIG-01: Only features in features[] are considered (implicit — upstream filter)
 * - ELIG-02: Feature's targetId must be mounted in the targets Map
 * - ELIG-03: Feature must not be excluded via isExcluded(id, version)
 * - ELIG-04: If rules.isEligible exists, it must return true
 * - ELIG-05: Skip silently — continue to next feature if any check fails
 *
 * DISPLAY-01: Only one feature can be active at a time (first eligible wins).
 */
export function useActiveFeature(): FeatureConfig | null {
  const features = useFeatures();
  const targets = useGlowTargets();
  const { isExcluded, isLoaded } = useGlowExclusions();

  return useMemo(() => {
    // Do not select a feature until exclusions are hydrated from storage
    if (!isLoaded) return null;

    for (const feature of features) {
      const isMounted = targets.has(feature.targetId);
      const excluded = isExcluded(feature.id, feature.version);
      const customCheck = feature.rules?.isEligible?.() ?? true;

      if (isMounted && !excluded && customCheck) {
        return feature;
      }
    }
    return null;
  }, [features, targets, isExcluded, isLoaded]);
}
