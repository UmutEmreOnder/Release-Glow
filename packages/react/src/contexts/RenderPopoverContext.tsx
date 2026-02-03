import { createContext, useContext, type ReactNode } from 'react';
import type { RenderPopoverProps } from '../types';

type RenderPopoverFn = (props: RenderPopoverProps) => ReactNode;

const RenderPopoverContext = createContext<RenderPopoverFn | undefined>(undefined);

export interface RenderPopoverProviderProps {
  children: ReactNode;
  renderPopover?: RenderPopoverFn;
}

export function RenderPopoverProvider({
  children,
  renderPopover,
}: RenderPopoverProviderProps): ReactNode {
  return (
    <RenderPopoverContext.Provider value={renderPopover}>
      {children}
    </RenderPopoverContext.Provider>
  );
}

/**
 * Get the global renderPopover function (if provided).
 * Returns undefined if no global renderPopover was set.
 * Does NOT throw — GlowTarget handles the undefined case gracefully
 * when a per-target renderPopover is provided instead.
 */
export function useRenderPopover(): RenderPopoverFn | undefined {
  return useContext(RenderPopoverContext);
}
