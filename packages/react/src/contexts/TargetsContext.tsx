import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';

// State context - holds the current targets Map
const TargetsStateContext = createContext<Map<string, HTMLElement> | undefined>(undefined);

// Dispatch context - holds the register/unregister functions
interface TargetsDispatch {
  registerTarget: (targetId: string, element: HTMLElement) => void;
  unregisterTarget: (targetId: string) => void;
}
const TargetsDispatchContext = createContext<TargetsDispatch | undefined>(undefined);

export interface TargetsProviderProps {
  children: ReactNode;
}

export function TargetsProvider({ children }: TargetsProviderProps): ReactNode {
  const [targets, setTargets] = useState<Map<string, HTMLElement>>(() => new Map());

  const registerTarget = useCallback((targetId: string, element: HTMLElement) => {
    setTargets(prev => {
      const next = new Map(prev);
      next.set(targetId, element);
      return next;
    });
  }, []);

  const unregisterTarget = useCallback((targetId: string) => {
    setTargets(prev => {
      const next = new Map(prev);
      next.delete(targetId);
      return next;
    });
  }, []);

  return (
    <TargetsStateContext.Provider value={targets}>
      <TargetsDispatchContext.Provider value={{ registerTarget, unregisterTarget }}>
        {children}
      </TargetsDispatchContext.Provider>
    </TargetsStateContext.Provider>
  );
}

/**
 * Get current registered targets Map.
 * @throws Error if used outside ReleaseGlowProvider
 */
export function useGlowTargets(): Map<string, HTMLElement> {
  const context = useContext(TargetsStateContext);
  if (context === undefined) {
    throw new Error(
      'useGlowTargets must be used within a ReleaseGlowProvider. ' +
      'Wrap your app or component tree with <ReleaseGlowProvider>.'
    );
  }
  return context;
}

/**
 * Get target registration functions.
 * @throws Error if used outside ReleaseGlowProvider
 */
export function useTargetsDispatch(): TargetsDispatch {
  const context = useContext(TargetsDispatchContext);
  if (context === undefined) {
    throw new Error(
      'useTargetsDispatch must be used within a ReleaseGlowProvider. ' +
      'Wrap your app or component tree with <ReleaseGlowProvider>.'
    );
  }
  return context;
}
