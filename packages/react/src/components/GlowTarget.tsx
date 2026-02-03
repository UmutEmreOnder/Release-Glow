import { useEffect, useRef, type ReactNode } from 'react';
import type { GlowTargetProps } from '../types';
import { useTargetsDispatch } from '../contexts/TargetsContext';
import { useActiveFeatureContext } from '../contexts/ActiveFeatureContext';
import { useRenderPopover } from '../contexts/RenderPopoverContext';
import { GlowPopover } from './GlowPopover';

/**
 * Wrapper component that registers a UI element as a highlighting target.
 *
 * When the wrapped element's feature is the active feature:
 * - If `highlight` is true (default), applies a visible highlight wrapper
 *   using user-provided highlightClassName/highlightStyle. The wrapper is
 *   a real box element (not display:contents) so border/box-shadow render.
 * - If `showMessage` is true (default) and a renderPopover function is
 *   available (global or per-target), renders a positioned popover via
 *   GlowPopover portal.
 *
 * When NOT active, the wrapper uses display:contents for layout neutrality
 * (preserves Phase 2 behavior — no extra layout box).
 *
 * Target unmount does NOT mark the feature as dismissed. The popover
 * disappears because useActiveFeature re-derives when the target leaves
 * the registry. The feature will re-show when the target remounts.
 *
 * @example
 * ```tsx
 * <GlowTarget targetId="new-export-button" placement="top">
 *   <button onClick={handleExport}>Export</button>
 * </GlowTarget>
 * ```
 */
export function GlowTarget({
  targetId,
  children,
  showMessage = true,
  highlight = true,
  placement = 'bottom',
  highlightClassName,
  highlightStyle,
  renderPopover: renderPopoverProp,
}: GlowTargetProps): ReactNode {
  const ref = useRef<HTMLDivElement>(null);
  const { registerTarget, unregisterTarget } = useTargetsDispatch();
  const { activeFeature, dismissFeature } = useActiveFeatureContext();
  const globalRenderPopover = useRenderPopover();

  // Register/unregister this target element in the targets Map.
  // Unmount only unregisters — it does NOT dismiss. useActiveFeature
  // re-derives automatically when the target disappears from the Map.
  useEffect(() => {
    const element = ref.current;

    if (element) {
      registerTarget(targetId, element);
    }

    return () => {
      unregisterTarget(targetId);
    };
  }, [targetId, registerTarget, unregisterTarget]);

  // This target is active when the derived active feature points to it
  const isActive = activeFeature?.targetId === targetId;

  // Per-target renderPopover overrides the global default
  const renderPopoverFn = renderPopoverProp ?? globalRenderPopover;

  // Highlight is visible when this target is active and highlight=true
  const showHighlight = isActive && highlight;

  // Popover renders when active, showMessage=true, a renderPopover exists,
  // and we have a DOM reference for positioning
  const showPopover = isActive && showMessage && renderPopoverFn && ref.current;

  return (
    <>
      <div
        ref={ref}
        className={showHighlight ? highlightClassName : undefined}
        style={showHighlight ? { ...highlightStyle } : { display: 'contents' }}
      >
        {children}
      </div>
      {showPopover && (
        <GlowPopover
          targetElement={ref.current}
          placement={placement}
          onDismiss={() => dismissFeature(activeFeature.id)}
          renderPopover={renderPopoverFn}
          title={activeFeature.title}
          description={activeFeature.description}
        />
      )}
    </>
  );
}
