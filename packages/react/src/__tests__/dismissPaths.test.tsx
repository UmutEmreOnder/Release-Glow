import { describe, it, expect, afterEach } from 'vitest';
import { screen, waitFor, fireEvent, cleanup, within, act } from '@testing-library/react';
import { GlowTarget } from '../components/GlowTarget';
import { useGlowDismiss } from '../hooks/useGlowDismiss';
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

// Shared feature config used by every test in this file.
const FEATURE = { id: 'dismiss-test', version: '1.0.0', targetId: 'dismiss-target', title: 'Dismiss Me' } as const;

describe('Dismiss paths', () => {
  // Portal-rendered popovers attach to document.body outside the render
  // container.  Explicit cleanup between tests prevents stale popovers
  // from leaking into subsequent assertions.
  afterEach(cleanup);

  it('close button dismisses popover and persists exclusion', async () => {
    const storage = new MockStorageAdapter();

    renderWithProvider(
      <GlowTarget targetId={FEATURE.targetId}>
        <button>Target</button>
      </GlowTarget>,
      { features: [FEATURE], storageAdapter: storage, renderPopover: TestPopover }
    );

    // Wait for popover (async exclusion hydration must complete first)
    await waitFor(() => {
      expect(screen.getByText(FEATURE.title)).toBeDefined();
    });

    // Click the dismiss button scoped to the popover
    const popover = screen.getByText(FEATURE.title).closest('[data-floating-ui-focusable]')!;
    fireEvent.click(within(popover).getByText('Got it!'));

    // Popover must disappear
    await waitFor(() => {
      expect(screen.queryByText(FEATURE.title)).toBeNull();
    });

    // Exclusion must be persisted
    expect(storage.store.get('releaseglow:dismiss-test@1.0.0')).toBe('true');
  });

  it('ESC key dismisses popover and persists exclusion', async () => {
    const storage = new MockStorageAdapter();

    renderWithProvider(
      <GlowTarget targetId={FEATURE.targetId}>
        <button>Target</button>
      </GlowTarget>,
      { features: [FEATURE], storageAdapter: storage, renderPopover: TestPopover }
    );

    await waitFor(() => {
      expect(screen.getByText(FEATURE.title)).toBeDefined();
    });

    // Fire ESC on document.body — @floating-ui useDismiss listens at document level
    fireEvent.keyDown(document.body, { key: 'Escape' });

    // Popover must disappear
    await waitFor(() => {
      expect(screen.queryByText(FEATURE.title)).toBeNull();
    });

    // Exclusion must be persisted
    expect(storage.store.get('releaseglow:dismiss-test@1.0.0')).toBe('true');
  });

  it('click outside dismisses popover and persists exclusion', async () => {
    const storage = new MockStorageAdapter();

    renderWithProvider(
      <GlowTarget targetId={FEATURE.targetId}>
        <button>Target</button>
      </GlowTarget>,
      { features: [FEATURE], storageAdapter: storage, renderPopover: TestPopover }
    );

    await waitFor(() => {
      expect(screen.getByText(FEATURE.title)).toBeDefined();
    });

    // pointerDown on document.body — @floating-ui useDismiss default
    // outsidePressEvent is 'pointerdown' (not 'mousedown').
    // body is outside both the GlowTarget wrapper and the portal popover.
    fireEvent.pointerDown(document.body);

    // Popover must disappear
    await waitFor(() => {
      expect(screen.queryByText(FEATURE.title)).toBeNull();
    });

    // Exclusion must be persisted
    expect(storage.store.get('releaseglow:dismiss-test@1.0.0')).toBe('true');
  });

  it('after dismiss, feature does not reappear on remount', async () => {
    const storage = new MockStorageAdapter();

    const { rerender } = renderWithProvider(
      <GlowTarget targetId={FEATURE.targetId}>
        <button>Target</button>
      </GlowTarget>,
      { features: [FEATURE], storageAdapter: storage, renderPopover: TestPopover }
    );

    // Wait for initial popover
    await waitFor(() => {
      expect(screen.getByText(FEATURE.title)).toBeDefined();
    });

    // Dismiss via close button
    const popover = screen.getByText(FEATURE.title).closest('[data-floating-ui-focusable]')!;
    fireEvent.click(within(popover).getByText('Got it!'));

    await waitFor(() => {
      expect(screen.queryByText(FEATURE.title)).toBeNull();
    });

    // Unmount the GlowTarget by rerendering without it — target unregisters
    rerender(<div>no target</div>);

    // Remount the GlowTarget — target re-registers, but feature is excluded
    rerender(
      <GlowTarget targetId={FEATURE.targetId}>
        <button>Target</button>
      </GlowTarget>
    );

    // Popover must NOT reappear — exclusion is persisted in MockStorageAdapter
    await waitFor(() => {
      expect(screen.queryByText(FEATURE.title)).toBeNull();
    });
  });

  it('useGlowDismiss programmatically dismisses active feature', async () => {
    const storage = new MockStorageAdapter();
    let dismissFn: () => void = () => {};

    function DismissCaller() {
      dismissFn = useGlowDismiss(FEATURE.id);
      return null;
    }

    renderWithProvider(
      <>
        <GlowTarget targetId={FEATURE.targetId}>
          <button>Target</button>
        </GlowTarget>
        <DismissCaller />
      </>,
      { features: [FEATURE], storageAdapter: storage, renderPopover: TestPopover }
    );

    // Wait for popover
    await waitFor(() => {
      expect(screen.getByText(FEATURE.title)).toBeDefined();
    });

    // Trigger programmatic dismiss
    act(() => { dismissFn(); });

    // Popover must disappear
    await waitFor(() => {
      expect(screen.queryByText(FEATURE.title)).toBeNull();
    });

    // Exclusion must be persisted
    expect(storage.store.get('releaseglow:dismiss-test@1.0.0')).toBe('true');
  });
});
