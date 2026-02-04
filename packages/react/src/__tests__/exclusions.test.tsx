import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { screen, waitFor, fireEvent, cleanup, within } from '@testing-library/react';
import { GlowTarget } from '../components/GlowTarget';
import { LocalStorageAdapter } from '../storage/LocalStorageAdapter';
import { renderWithProvider, MockStorageAdapter } from './helpers';
import type { RenderPopoverProps } from '../types';

// Minimal popover: renders title + a "Got it!" dismiss button.
function TestPopover({ title, dismiss }: RenderPopoverProps) {
  return (
    <div>
      <span>{title}</span>
      <button onClick={dismiss}>Got it!</button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// MockStorageAdapter integration tests
// ---------------------------------------------------------------------------
describe('Exclusion persistence via MockStorageAdapter', () => {
  // Portal-rendered popovers attach to document.body outside the render
  // container.  Explicit cleanup between tests prevents stale popovers
  // from leaking "Got it!" buttons into subsequent assertions.
  afterEach(cleanup);

  it('dismiss writes exclusion with version-scoped key', async () => {
    const storage = new MockStorageAdapter();

    renderWithProvider(
      <GlowTarget targetId="export-btn">
        <button>Export</button>
      </GlowTarget>,
      {
        features: [
          { id: 'new-export', version: '1.0.0', targetId: 'export-btn', title: 'New Export' },
        ],
        storageAdapter: storage,
        renderPopover: TestPopover,
      }
    );

    // Wait for popover to appear (exclusions must hydrate first)
    await waitFor(() => {
      expect(screen.getByText('New Export')).toBeDefined();
    });

    // Dismiss via the "Got it!" button
    fireEvent.click(screen.getByText('Got it!'));

    // Exclusion must be persisted with the exact version-scoped key
    await waitFor(() => {
      expect(storage.store.get('releaseglow:new-export@1.0.0')).toBe('true');
    });
  });

  it('different versions are separate exclusions', async () => {
    const storage = new MockStorageAdapter();
    // Pre-populate exclusion for version 1.0.0
    storage.store.set('releaseglow:feature@1.0.0', 'true');

    renderWithProvider(
      <GlowTarget targetId="feature-btn">
        <button>Feature Button</button>
      </GlowTarget>,
      {
        features: [
          // Same id, but version 2.0.0 — should NOT be excluded
          { id: 'feature', version: '2.0.0', targetId: 'feature-btn', title: 'Updated Feature' },
        ],
        storageAdapter: storage,
        renderPopover: TestPopover,
      }
    );

    // Popover MUST appear because 2.0.0 is a fresh version
    await waitFor(() => {
      expect(screen.getByText('Updated Feature')).toBeDefined();
    });
  });

  it('onDismiss callback is called on dismiss', async () => {
    const storage = new MockStorageAdapter();
    const onDismissSpy = vi.fn();

    renderWithProvider(
      <GlowTarget targetId="callback-btn">
        <button>Callback Target</button>
      </GlowTarget>,
      {
        features: [
          {
            id: 'callback-feat',
            version: '1.0.0',
            targetId: 'callback-btn',
            title: 'Callback Feature',
            onDismiss: onDismissSpy,
          },
        ],
        storageAdapter: storage,
        renderPopover: TestPopover,
      }
    );

    // Wait for popover
    await waitFor(() => {
      expect(screen.getByText('Callback Feature')).toBeDefined();
    });

    // Scope the dismiss click to the popover that contains "Callback Feature"
    // to avoid ambiguity if a portal from a prior test is still in the DOM.
    const popover = screen.getByText('Callback Feature').closest('[data-floating-ui-focusable]')!;
    fireEvent.click(within(popover).getByText('Got it!'));

    // onDismiss must have been called as part of the dismiss flow.
    // dismissFeature calls markExcluded first, then feature.onDismiss.
    await waitFor(() => {
      expect(onDismissSpy).toHaveBeenCalledWith('callback-feat');
      expect(onDismissSpy).toHaveBeenCalledTimes(1);
    });
  });
});

// ---------------------------------------------------------------------------
// LocalStorageAdapter direct tests
// ---------------------------------------------------------------------------
describe('LocalStorageAdapter direct', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('writes to localStorage', async () => {
    const adapter = new LocalStorageAdapter();

    await adapter.setItem('releaseglow:test-key@1.0', 'true');

    expect(localStorage.getItem('releaseglow:test-key@1.0')).toBe('true');
  });

  it('reads from localStorage', async () => {
    // Pre-populate via raw localStorage
    localStorage.setItem('releaseglow:pre-populated@2.0', 'true');

    const adapter = new LocalStorageAdapter();
    const value = await adapter.getItem('releaseglow:pre-populated@2.0');

    expect(value).toBe('true');
  });

  it('falls back to in-memory on QuotaExceededError', async () => {
    const onStorageError = vi.fn();
    const adapter = new LocalStorageAdapter(onStorageError);

    // jsdom's localStorage instance methods are non-configurable; spy on
    // Storage.prototype instead — that is the prototype localStorage dispatches through.
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('QuotaExceededError', 'QuotaExceededError');
    });

    // setItem should not throw — it falls back to in-memory
    await adapter.setItem('releaseglow:quota-key@1.0', 'stored');

    // onStorageError callback must have been called
    expect(onStorageError).toHaveBeenCalled();

    // Restore the real setItem before reading (getItem does not need the mock)
    spy.mockRestore();

    // getItem returns the value from the in-memory fallback (useFallback is now true)
    const value = await adapter.getItem('releaseglow:quota-key@1.0');
    expect(value).toBe('stored');
  });
});
