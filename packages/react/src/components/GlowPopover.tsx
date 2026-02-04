import { useState, useEffect, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  useFloating,
  autoUpdate,
  offset,
  flip,
  shift,
  useDismiss,
  useInteractions,
} from '@floating-ui/react';
import type { Placement, RenderPopoverProps } from '../types';

export interface GlowPopoverProps {
  targetElement: HTMLElement;
  placement: Placement;
  onDismiss: () => void;
  renderPopover: (props: RenderPopoverProps) => ReactNode;
  title: string;
  description?: string;
  className?: string;
  style?: CSSProperties;
}

/**
 * Internal portal-rendered popover component.
 *
 * Renders positioned content into document.body via createPortal to escape
 * z-index and overflow:hidden constraints. Positioning and auto-flip are
 * handled by @floating-ui/react. ESC key and click-outside dismiss are
 * handled by useDismiss.
 *
 * This component is NOT exported from the public index — it is an
 * implementation detail consumed by GlowTarget.
 */
export function GlowPopover({
  targetElement,
  placement,
  onDismiss,
  renderPopover,
  title,
  description,
  className,
  style,
}: GlowPopoverProps): ReactNode {
  const [isOpen, setIsOpen] = useState(true);

  const { refs, floatingStyles, context } = useFloating({
    open: isOpen,
    onOpenChange: (open) => {
      if (!open) {
        onDismiss();
      }
      setIsOpen(open);
    },
    placement,
    strategy: 'fixed',
    middleware: [
      offset(8),  // 8px gap between target and popover
      flip(),     // auto-flip to opposite side on viewport clip
      shift(),    // nudge along axis if still overflowing after flip
    ],
    whileElementsMounted: autoUpdate,
  });

  // Set the reference element to the target DOM node
  useEffect(() => {
    refs.setReference(targetElement);
  }, [targetElement, refs]);

  const dismiss = useDismiss(context, {
    escapeKey: true,
    outsidePress: true,
  });

  const { getFloatingProps } = useInteractions([dismiss]);

  // Don't render if closed
  if (!isOpen) return null;

  // Dismiss callback for renderPopover — routes through onOpenChange so that
  // close-button, ESC, and click-outside all share the same dismiss path.
  // onOpenChange calls onDismiss() then setIsOpen(false); no direct calls needed here.
  const dismissCallback = () => {
    context.onOpenChange(false);
  };

  return createPortal(
    <div
      ref={refs.setFloating}
      style={{ ...floatingStyles, ...style }}
      className={className}
      {...getFloatingProps()}
    >
      {renderPopover({ title, description, dismiss: dismissCallback })}
    </div>,
    document.body
  );
}
