import { describe, it, expect, afterEach } from 'vitest';
import { waitFor, screen, cleanup } from '@testing-library/react';
import { GlowTarget } from '../components/GlowTarget';
import { useGlowTargets } from '../contexts/TargetsContext';
import { renderWithProvider, MockStorageAdapter } from './helpers';
import type { RenderPopoverProps } from '../types';

function TestPopover({ title }: RenderPopoverProps) {
  return <div><span>{title}</span></div>;
}

// ---------------------------------------------------------------------------
// Test harness: a component that reads the targets Map and writes its current
// snapshot into a mutable ref so assertions can inspect it without needing to
// query the DOM.  Using a render-time side effect (assignment to the external
// object) avoids the stale-state pitfall of renderHook.
// ---------------------------------------------------------------------------
interface TargetsSnapshot {
  current: Map<string, HTMLElement>;
}

function TargetsReader({ snapshot }: { snapshot: TargetsSnapshot }) {
  snapshot.current = useGlowTargets();
  return null;
}

describe('GlowTarget registration lifecycle', () => {
  afterEach(cleanup);

  it('registers on mount', async () => {
    const snapshot: TargetsSnapshot = { current: new Map() };

    renderWithProvider(
      <>
        <TargetsReader snapshot={snapshot} />
        <GlowTarget targetId="btn-register">
          <button>Register Me</button>
        </GlowTarget>
      </>,
      { features: [] }
    );

    await waitFor(() => {
      expect(snapshot.current.has('btn-register')).toBe(true);
    });
  });

  it('unregisters on unmount', async () => {
    const snapshot: TargetsSnapshot = { current: new Map() };

    const { rerender } = renderWithProvider(
      <>
        <TargetsReader snapshot={snapshot} />
        <GlowTarget targetId="btn-unmount">
          <button>Unmount Me</button>
        </GlowTarget>
      </>,
      { features: [] }
    );

    // Confirm it is registered first
    await waitFor(() => {
      expect(snapshot.current.has('btn-unmount')).toBe(true);
    });

    // Rerender without the GlowTarget — triggers unmount cleanup
    rerender(
      <>
        <TargetsReader snapshot={snapshot} />
        <div>Placeholder after unmount</div>
      </>
    );

    await waitFor(() => {
      expect(snapshot.current.has('btn-unmount')).toBe(false);
    });
  });

  it('multiple targets register independently', async () => {
    const snapshot: TargetsSnapshot = { current: new Map() };

    renderWithProvider(
      <>
        <TargetsReader snapshot={snapshot} />
        <GlowTarget targetId="btn-alpha">
          <button>Alpha</button>
        </GlowTarget>
        <GlowTarget targetId="btn-beta">
          <button>Beta</button>
        </GlowTarget>
      </>,
      { features: [] }
    );

    await waitFor(() => {
      expect(snapshot.current.has('btn-alpha')).toBe(true);
      expect(snapshot.current.has('btn-beta')).toBe(true);
    });
  });

  it('unmounting one target does not affect others', async () => {
    const snapshot: TargetsSnapshot = { current: new Map() };

    const { rerender } = renderWithProvider(
      <>
        <TargetsReader snapshot={snapshot} />
        <GlowTarget targetId="btn-keep">
          <button>Keep</button>
        </GlowTarget>
        <GlowTarget targetId="btn-remove">
          <button>Remove</button>
        </GlowTarget>
      </>,
      { features: [] }
    );

    // Both present initially
    await waitFor(() => {
      expect(snapshot.current.has('btn-keep')).toBe(true);
      expect(snapshot.current.has('btn-remove')).toBe(true);
    });

    // Rerender with only btn-keep
    rerender(
      <>
        <TargetsReader snapshot={snapshot} />
        <GlowTarget targetId="btn-keep">
          <button>Keep</button>
        </GlowTarget>
      </>
    );

    await waitFor(() => {
      expect(snapshot.current.has('btn-keep')).toBe(true);
      expect(snapshot.current.has('btn-remove')).toBe(false);
    });
  });

  it('re-render with same targetId does not duplicate entry', async () => {
    const snapshot: TargetsSnapshot = { current: new Map() };

    const { rerender } = renderWithProvider(
      <>
        <TargetsReader snapshot={snapshot} />
        <GlowTarget targetId="btn-stable">
          <button>Stable</button>
        </GlowTarget>
      </>,
      { features: [] }
    );

    await waitFor(() => {
      expect(snapshot.current.has('btn-stable')).toBe(true);
    });

    // Force re-render with identical props
    rerender(
      <>
        <TargetsReader snapshot={snapshot} />
        <GlowTarget targetId="btn-stable">
          <button>Stable</button>
        </GlowTarget>
      </>
    );

    // Still exactly one entry — Map key semantics prevent duplicates, and
    // the re-render should not change Map size
    await waitFor(() => {
      expect(snapshot.current.has('btn-stable')).toBe(true);
      expect(snapshot.current.size).toBe(1);
    });
  });

  it('showMessage={false} suppresses popover while target is active', async () => {
    renderWithProvider(
      <GlowTarget targetId="btn-no-message" showMessage={false}>
        <button>No Message Target</button>
      </GlowTarget>,
      {
        features: [
          { id: 'feat-no-msg', version: '1.0.0', targetId: 'btn-no-message', title: 'Should Not Show' },
        ],
        renderPopover: TestPopover,
      }
    );

    // Target is present
    expect(screen.getByText('No Message Target')).toBeDefined();

    // Wait a tick for hydration, then assert no popover
    await waitFor(() => {
      expect(screen.queryByText('Should Not Show')).toBeNull();
    });
  });

  it('highlight={false} keeps popover but wrapper uses display:contents', async () => {
    const { container } = renderWithProvider(
      <GlowTarget targetId="btn-no-highlight" highlight={false}>
        <button>No Highlight Target</button>
      </GlowTarget>,
      {
        features: [
          { id: 'feat-no-hl', version: '1.0.0', targetId: 'btn-no-highlight', title: 'Highlight Off' },
        ],
        renderPopover: TestPopover,
      }
    );

    // Popover MUST appear (highlight only affects wrapper style, not popover)
    await waitFor(() => {
      expect(screen.getByText('Highlight Off')).toBeDefined();
    });

    // The wrapper div should have display:contents (no highlight box)
    const targetButton = screen.getByText('No Highlight Target');
    const wrapperDiv = targetButton.parentElement;
    expect(wrapperDiv?.style.display).toBe('contents');
  });
});
