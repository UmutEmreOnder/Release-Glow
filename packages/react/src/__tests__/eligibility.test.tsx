import { describe, it, expect } from 'vitest';
import { screen, waitFor, fireEvent, within } from '@testing-library/react';
import { GlowTarget } from '../components/GlowTarget';
import { renderWithProvider, MockStorageAdapter } from './helpers';
import type { RenderPopoverProps } from '../types';

// Minimal renderPopover used across all tests.
// Renders title text and a dismiss button so tests can assert popover presence
// and trigger dismissal.
function TestPopover({ title, dismiss }: RenderPopoverProps) {
  return (
    <div>
      <span>{title}</span>
      <button onClick={dismiss}>Close</button>
    </div>
  );
}

describe('Eligibility logic (useActiveFeature)', () => {
  it('feature active + target mounted = popover appears', async () => {
    const storage = new MockStorageAdapter();

    renderWithProvider(
      <GlowTarget targetId="btn-new">
        <button>New Feature</button>
      </GlowTarget>,
      {
        features: [
          { id: 'feat-1', version: '1.0', targetId: 'btn-new', title: 'Welcome to New Feature' },
        ],
        storageAdapter: storage,
        renderPopover: TestPopover,
      }
    );

    // Popover title must appear after async exclusion hydration completes
    await waitFor(() => {
      expect(screen.getByText('Welcome to New Feature')).toBeDefined();
    });
  });

  it('feature excluded = no popover', async () => {
    const storage = new MockStorageAdapter();
    // Pre-populate exclusion using the exact key format: releaseglow:<id>@<version>
    storage.store.set('releaseglow:feat-excluded@2.0', 'true');

    renderWithProvider(
      <GlowTarget targetId="btn-excluded">
        <button>Excluded Button</button>
      </GlowTarget>,
      {
        features: [
          { id: 'feat-excluded', version: '2.0', targetId: 'btn-excluded', title: 'Should Not Appear' },
        ],
        storageAdapter: storage,
        renderPopover: TestPopover,
      }
    );

    // Wait long enough for hydration to complete, then assert absence
    await waitFor(() => {
      expect(screen.queryByText('Should Not Appear')).toBeNull();
    });
  });

  it('target not mounted = no popover', async () => {
    const storage = new MockStorageAdapter();

    // Render provider with a feature but NO matching GlowTarget
    renderWithProvider(
      <div>
        <p>Just a placeholder — no GlowTarget here</p>
      </div>,
      {
        features: [
          { id: 'feat-no-target', version: '1.0', targetId: 'btn-missing', title: 'Orphan Feature' },
        ],
        storageAdapter: storage,
        renderPopover: TestPopover,
      }
    );

    await waitFor(() => {
      expect(screen.queryByText('Orphan Feature')).toBeNull();
    });
  });

  it('custom rules.isEligible = false = no popover', async () => {
    const storage = new MockStorageAdapter();

    renderWithProvider(
      <GlowTarget targetId="btn-ineligible">
        <button>Ineligible Button</button>
      </GlowTarget>,
      {
        features: [
          {
            id: 'feat-ineligible',
            version: '1.0',
            targetId: 'btn-ineligible',
            title: 'Blocked by Rule',
            rules: { isEligible: () => false },
          },
        ],
        storageAdapter: storage,
        renderPopover: TestPopover,
      }
    );

    await waitFor(() => {
      expect(screen.queryByText('Blocked by Rule')).toBeNull();
    });
  });

  it('custom rules.isEligible = true = popover appears', async () => {
    const storage = new MockStorageAdapter();

    renderWithProvider(
      <GlowTarget targetId="btn-eligible">
        <button>Eligible Button</button>
      </GlowTarget>,
      {
        features: [
          {
            id: 'feat-eligible',
            version: '1.0',
            targetId: 'btn-eligible',
            title: 'Passed Custom Rule',
            rules: { isEligible: () => true },
          },
        ],
        storageAdapter: storage,
        renderPopover: TestPopover,
      }
    );

    await waitFor(() => {
      expect(screen.getByText('Passed Custom Rule')).toBeDefined();
    });
  });

  it('priority: dismiss A, B appears (validates array-order priority)', async () => {
    const storage = new MockStorageAdapter();

    renderWithProvider(
      <>
        <GlowTarget targetId="btn-a">
          <button>Button A</button>
        </GlowTarget>
        <GlowTarget targetId="btn-b">
          <button>Button B</button>
        </GlowTarget>
      </>,
      {
        features: [
          { id: 'feat-a', version: '1.0', targetId: 'btn-a', title: 'Feature A' },
          { id: 'feat-b', version: '1.0', targetId: 'btn-b', title: 'Feature B' },
        ],
        storageAdapter: storage,
        renderPopover: TestPopover,
      }
    );

    // A is first in array and both targets are mounted — A wins
    await waitFor(() => {
      expect(screen.getByText('Feature A')).toBeDefined();
    });
    expect(screen.queryByText('Feature B')).toBeNull();

    // Dismiss A: scope the Close button query to the popover containing "Feature A".
    // TestPopover renders <div><span>{title}</span><button>Close</button></div>,
    // so the span's parentElement is the same div that contains the Close button.
    const popoverA = screen.getByText('Feature A').parentElement!;
    fireEvent.click(within(popoverA).getByText('Close'));

    // After A is excluded, B becomes the active feature
    await waitFor(() => {
      expect(screen.getByText('Feature B')).toBeDefined();
    });
  });
});
