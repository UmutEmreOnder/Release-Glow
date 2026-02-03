import { render, renderHook, type RenderOptions, type RenderResult, type RenderHookResult } from '@testing-library/react';
import { type ReactNode } from 'react';
import { ReleaseGlowProvider } from '../components/ReleaseGlowProvider';
import type { FeatureConfig, StorageAdapter, RenderPopoverProps } from '../types';

interface WrapperOptions {
  features: FeatureConfig[];
  storageAdapter?: StorageAdapter;
  renderPopover?: (props: RenderPopoverProps) => ReactNode;
}

function createWrapper({ features, storageAdapter, renderPopover }: WrapperOptions) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <ReleaseGlowProvider features={features} storageAdapter={storageAdapter} renderPopover={renderPopover}>
        {children}
      </ReleaseGlowProvider>
    );
  };
}

export function renderWithProvider(ui: React.ReactElement, options: WrapperOptions & Omit<RenderOptions, 'wrapper'> = { features: [] }): RenderResult {
  const { features, storageAdapter, renderPopover, ...renderOptions } = options;
  return render(ui, {
    wrapper: createWrapper({ features, storageAdapter, renderPopover }),
    ...renderOptions,
  });
}

export function renderHookWithProvider<Result>(hook: () => Result, options: WrapperOptions): RenderHookResult<Result, undefined> {
  return renderHook(hook, {
    wrapper: createWrapper(options),
  });
}

export class MockStorageAdapter implements StorageAdapter {
  readonly store: Map<string, string> = new Map<string, string>();

  async getItem(key: string): Promise<string | null> {
    return this.store.get(key) ?? null;
  }
  async setItem(key: string, value: string): Promise<void> {
    this.store.set(key, value);
  }
  async removeItem(key: string): Promise<void> {
    this.store.delete(key);
  }
}
