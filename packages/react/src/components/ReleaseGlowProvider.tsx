import { useEffect, useRef, type ReactNode } from 'react';
import type { ReleaseGlowProviderProps } from '../types';
import { TargetsProvider } from '../contexts/TargetsContext';
import { ExclusionsProvider } from '../contexts/ExclusionsContext';
import { FeaturesProvider } from '../contexts/FeaturesContext';
import { ActiveFeatureProvider } from '../contexts/ActiveFeatureContext';
import { RenderPopoverProvider } from '../contexts/RenderPopoverContext';

// Bundler-replaced global — avoid pulling in @types/node for a browser library
declare const process: { env: { NODE_ENV: string } };

// Track if provider has been mounted (for dev warning)
let providerMounted = false;

/**
 * ReleaseGlow context provider.
 * Wrap your app root with this provider to enable feature highlighting.
 *
 * @example
 * ```tsx
 * <ReleaseGlowProvider features={[{ id: 'new-button', version: '1.0', targetId: 'btn', title: 'New!' }]}>
 *   <App />
 * </ReleaseGlowProvider>
 * ```
 */
export function ReleaseGlowProvider({
  children,
  features,
  storageAdapter,
  onStorageError,
  renderPopover,
}: ReleaseGlowProviderProps): ReactNode {
  const isFirstMount = useRef(true);

  // Warn about multiple providers in development
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      if (providerMounted && isFirstMount.current) {
        console.warn(
          'ReleaseGlow: Multiple ReleaseGlowProvider instances detected. ' +
          'This may cause unexpected behavior. Ensure only one provider wraps your app.'
        );
      }
      providerMounted = true;
      isFirstMount.current = false;
    }

    return () => {
      if (process.env.NODE_ENV === 'development') {
        providerMounted = false;
      }
    };
  }, []);

  return (
    <FeaturesProvider features={features}>
      <TargetsProvider>
        <ExclusionsProvider
          features={features}
          storageAdapter={storageAdapter}
          onStorageError={onStorageError}
        >
          <ActiveFeatureProvider>
            <RenderPopoverProvider renderPopover={renderPopover}>
              {children}
            </RenderPopoverProvider>
          </ActiveFeatureProvider>
        </ExclusionsProvider>
      </TargetsProvider>
    </FeaturesProvider>
  );
}
