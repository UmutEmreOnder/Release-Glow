import { useEffect, useRef, type ReactNode } from 'react';
import type { GlowTargetProps } from '../types';
import { useTargetsDispatch } from '../contexts/TargetsContext';

/**
 * Wrapper component that registers a UI element as a highlighting target.
 *
 * Wrap any component you want to highlight with GlowTarget and provide a targetId
 * that matches a feature's targetId in your config.
 *
 * @example
 * ```tsx
 * <GlowTarget targetId="new-export-button">
 *   <button onClick={handleExport}>Export</button>
 * </GlowTarget>
 * ```
 *
 * Note: GlowTarget wraps children in a div to capture the DOM reference.
 * This adds one DOM node but ensures compatibility with all child components.
 */
export function GlowTarget({ targetId, children }: GlowTargetProps): ReactNode {
  const ref = useRef<HTMLDivElement>(null);
  const { registerTarget, unregisterTarget } = useTargetsDispatch();

  useEffect(() => {
    const element = ref.current;

    if (element) {
      registerTarget(targetId, element);
    }

    // Cleanup: unregister on unmount or when targetId changes
    return () => {
      unregisterTarget(targetId);
    };
  }, [targetId, registerTarget, unregisterTarget]);

  return (
    <div ref={ref} style={{ display: 'contents' }}>
      {children}
    </div>
  );
}
