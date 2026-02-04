# Phase 6: onDismiss Double-Fire Fix & Test Coverage - Research

**Researched:** 2026-02-04
**Domain:** React event-flow bug fix (GlowPopover dismiss paths) + unit test gap closure (useGlowDismiss, GlowTarget props, dynamic isEligible)
**Confidence:** HIGH

## Summary

Phase 6 has two workstreams that share a single plan (06-01). The first is a surgical one-line bug fix in `GlowPopover.tsx` that eliminates the double-fire of `onDismiss` on the close-button dismiss path. The second is four new test cases that cover gaps identified during Phase 4: a call-count assertion on `onDismiss`, a unit test for `useGlowDismiss` exercising programmatic dismiss, tests for the `showMessage={false}` and `highlight={false}` GlowTarget props, and a regression test for a dynamic `isEligible` closure that captures React state.

The double-fire bug is fully traced and the fix is unambiguous. The `dismissCallback` inside `GlowPopover` explicitly calls `onDismiss()` and then `setIsOpen(false)`. But `setIsOpen(false)` triggers `onOpenChange(false)`, which itself calls `onDismiss()`. Two calls, same dismiss event. The ESC and click-outside paths do NOT have this problem because they enter only through `onOpenChange` (triggered by `useDismiss`). The fix is to remove the explicit `onDismiss()` call from `dismissCallback`, leaving only `setIsOpen(false)`. This makes the close-button path flow through the same `onOpenChange` -> `onDismiss()` -> `setIsOpen()` sequence as ESC and click-outside. The ordering invariant from decision 03-05 (exclusion persists before UI closes) is already satisfied by `onOpenChange` because it calls `onDismiss()` before `setIsOpen(open)`.

**Primary recommendation:** Remove the `onDismiss()` call from `dismissCallback` in GlowPopover.tsx (line 83). The callback becomes a single statement: `setIsOpen(false)`. All three dismiss paths then unify through `onOpenChange`. Write the four new tests in a single new test file or append to existing files as appropriate -- see Architecture Patterns below for the recommended file placement for each test.

---

## Standard Stack

This phase introduces no new dependencies. All work uses the existing test stack established in Phase 4.

### Core (already installed, no changes needed)
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| vitest | 4.0.18 | Test runner + assertions | Per-package config; jsdom environment; Turborepo-compatible |
| @testing-library/react | 16.3.x | Component + hook rendering | `render`, `renderHook`, `screen`, `waitFor`, `fireEvent` |
| @testing-library/jest-dom | 6.9.x | DOM matchers | Extended via setup.ts; `toBeInTheDocument` etc available |
| jsdom | 25.0.1 | Browser DOM simulation | Required for createPortal, localStorage, DOM events |

### Supporting (already in helpers.tsx)
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| MockStorageAdapter | (project class) | Deterministic in-memory storage | Every test that involves persistence |
| renderWithProvider | (project helper) | Wraps render with full ReleaseGlowProvider | Every test that exercises context-dependent code |
| renderHookWithProvider | (project helper) | Wraps renderHook with full ReleaseGlowProvider | Hook-only tests (useGlowDismiss) |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Appending tests to existing files | New dedicated file | Existing files are domain-scoped (dismissPaths, eligibility, exclusions, targetMatching). The new tests map cleanly onto those domains. Append, do not create new files. |

**Installation:** None. All dependencies already present.

---

## Architecture Patterns

### Test Placement Map

Each new test belongs in an existing file based on its domain:

```
packages/react/src/__tests__/
├── dismissPaths.test.tsx      ← ADD: onDismiss call-count assertion (new test case)
├── eligibility.test.tsx       ← ADD: dynamic isEligible closure regression test
├── exclusions.test.tsx        ← MODIFY: upgrade existing onDismiss test to assert toHaveBeenCalledTimes(1)
└── targetMatching.test.tsx    ← ADD: showMessage={false} test, highlight={false} test
                                  (these are GlowTarget prop behaviors tied to target-level rendering)
```

Note: `useGlowDismiss` unit test does NOT have a natural home in the current four files. It tests programmatic dismiss, which is a dismiss path. Place it in `dismissPaths.test.tsx`.

### Pattern 1: Unified Dismiss Path (after the fix)

**What:** All three dismiss paths (close button, ESC, click-outside) flow through the same code path after the fix.
**Flow after fix:**
```
Close button click  →  dismissCallback()  →  setIsOpen(false)  →  onOpenChange(false)  →  onDismiss()  →  setIsOpen(false)
ESC key             →  useDismiss         →  onOpenChange(false)  →  onDismiss()  →  setIsOpen(false)
Click outside       →  useDismiss         →  onOpenChange(false)  →  onDismiss()  →  setIsOpen(false)
```

**Before fix (close-button path only):**
```
Close button click  →  dismissCallback()  →  onDismiss() [FIRST]  →  setIsOpen(false)  →  onOpenChange(false)  →  onDismiss() [SECOND, duplicate]
```

### Pattern 2: onDismiss Call-Count Test

**What:** The existing test in `exclusions.test.tsx` ("onDismiss callback is called on dismiss") asserts `toHaveBeenCalledWith` but not `toHaveBeenCalledTimes(1)`. Add the call-count assertion to that existing test -- do not write a duplicate test. This single assertion addition is what closes the "onDismiss fires exactly once" success criterion.

**Why upgrade the existing test rather than add a new one:** The existing test already sets up a `vi.fn()` spy, renders the feature, waits for the popover, and dismisses via the close button. Adding `toHaveBeenCalledTimes(1)` requires zero additional setup.

### Pattern 3: useGlowDismiss Unit Test via renderHookWithProvider

**What:** Test that `useGlowDismiss` triggers a dismiss when the target feature is active, and is a no-op when it is not.
**When to use:** This is the only hook unit test in this phase. Use `renderHookWithProvider` (already in helpers.tsx) with a `GlowTarget` rendered alongside so the feature becomes active, then call the dismiss function from `result.current`.

**Key detail:** `renderHook` does not trigger target registration on its own. The test must render a `GlowTarget` in the same tree to mount a target and make the feature active. The cleanest approach is to use `render` with a test component that calls `useGlowDismiss` and exposes the dismiss function, rather than `renderHook`. This avoids the stale-state pitfall documented in decision 04-03.

### Pattern 4: GlowTarget Props Tests (showMessage, highlight)

**What:** Two tests that verify `showMessage={false}` suppresses the popover while the target remains active, and `highlight={false}` suppresses the highlight wrapper while the popover still renders.
**Where:** `targetMatching.test.tsx` -- these are target-level rendering behaviors.
**How:** Render a `GlowTarget` with the prop set to `false`, provide a `renderPopover`, wait for hydration, then assert presence/absence of popover content and/or highlight styles.

**For `showMessage={false}`:** The popover must NOT appear even though the feature is active and the target is mounted. Assert `screen.queryByText(title)` is null after hydration.

**For `highlight={false}`:** The popover MUST appear (showMessage defaults to true). But the wrapper div must have `display: contents` style (the inactive state), NOT the `highlightClassName` or `highlightStyle`. Assert popover presence and wrapper style simultaneously.

### Pattern 5: Dynamic isEligible Regression Test

**What:** A test where `isEligible` is a closure that reads React state, and that state changes after initial render. The feature should become eligible only after the state flips.
**Where:** `eligibility.test.tsx` -- this is an eligibility logic test.
**How:** Use a test component that holds `useState` and passes a dynamic `isEligible: () => stateValue` into the features array. Render with `stateValue = false`, assert no popover. Trigger a state change (via a button click in the test component) to set `stateValue = true`. Assert the popover appears.

**Critical constraint:** The `features` array reference must NOT change when state changes (or if it does, `isEligible` must still be evaluated fresh). The actual implementation in `useActiveFeature` calls `feature.rules?.isEligible?.()` inside a `useMemo` that depends on `[features, targets, isExcluded, isLoaded]`. If the `features` array reference changes (because it is created inline inside the component), `useMemo` re-runs and re-evaluates `isEligible`. If it does NOT change, `useMemo` returns the stale result. The test must ensure the features array reference changes when state changes -- the simplest way is to create features inside the render function of a component that holds the state, so each re-render produces a new array reference.

### Anti-Patterns to Avoid
- **Adding `onDismiss()` back into `dismissCallback` for "safety":** The entire point of the fix is that `onOpenChange` is the single source of truth for the dismiss callback. Do not add guards or conditionals to `dismissCallback`.
- **Writing a separate "onDismiss fires once" test instead of upgrading the existing one:** The existing test in exclusions.test.tsx already does the full setup. A parallel test would be redundant.
- **Using `renderHook` for useGlowDismiss without co-rendering a GlowTarget:** The hook is a no-op if no feature is active. The test must mount a target to activate a feature.
- **Forgetting `afterEach(cleanup)` in any test file that renders popovers:** Portal leaks are the #1 source of flaky tests in this codebase. Every describe block that renders a popover needs it. `dismissPaths.test.tsx` and `exclusions.test.tsx` already have it. New tests added to those files inherit it. Tests added to `eligibility.test.tsx` and `targetMatching.test.tsx` may need it added if the new tests render popovers (they do).

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Double-fire guard in dismissCallback | `if (!alreadyDismissed) { onDismiss(); }` flag | Remove the explicit `onDismiss()` call entirely | A boolean flag is fragile and masks the architectural issue. The correct fix is structural: route all dismiss paths through `onOpenChange`. |
| Separate dismiss-path integration test | A test that renders three separate features and dismisses each via a different path | Upgrade the existing onDismiss test + the existing dismiss path tests | The three dismiss paths are already tested individually in dismissPaths.test.tsx. The bug is specifically in the close-button path. One call-count assertion closes the gap. |
| Custom wrapper for hook tests | A `TestComponent` that wires up all contexts manually | `renderHookWithProvider` or `render` with the standard `createWrapper` | The helper already exists and handles the full provider tree. |

**Key insight:** The double-fire bug is a single structural issue (two call sites for the same callback on one path), not a symptom of missing validation or missing state. The fix is deletion, not addition.

---

## Common Pitfalls

### Pitfall 1: Removing onDismiss from dismissCallback breaks the ordering invariant
**What goes wrong:** Developer removes `onDismiss()` from `dismissCallback` but also moves `setIsOpen(open)` before `onDismiss()` in `onOpenChange`, breaking the "exclusion persists before UI closes" invariant.
**Why it happens:** The developer sees the fix is "just remove one line" but then refactors `onOpenChange` thinking order does not matter.
**How to avoid:** Do NOT touch `onOpenChange`. The current order (`onDismiss()` first, then `setIsOpen(open)`) is correct and locked by decision 03-05. The fix is only in `dismissCallback`.
**Warning signs:** Popover disappears before exclusion is written; re-mount shows the feature again briefly.

### Pitfall 2: useGlowDismiss test passes with no feature active (no-op case only)
**What goes wrong:** Test renders `useGlowDismiss('some-id')`, calls the returned function, asserts "no error thrown", and considers it covered.
**Why it happens:** The no-op guard (`if (activeFeature?.id !== featureId) return`) silently succeeds when no feature is active. The test never exercises the actual dismiss logic.
**How to avoid:** The test MUST render a `GlowTarget` with a matching feature config so the feature becomes active. Then call dismiss. Then assert the feature is gone (popover disappears, exclusion persisted).
**Warning signs:** Test passes but `dismissFeature` is never called (verify with a spy or by asserting storage state).

### Pitfall 3: Dynamic isEligible test does not trigger useMemo re-evaluation
**What goes wrong:** Test changes state but the popover never appears because `useMemo` in `useActiveFeature` does not re-run (features array reference is stable).
**Why it happens:** `useActiveFeature` uses `useMemo([features, targets, isExcluded, isLoaded])`. If `features` is the same array reference across renders, the memo is not recomputed, and the stale `isEligible` result persists.
**How to avoid:** Ensure the `features` array is recreated on each render when state changes. The simplest pattern: create the array inside a component that holds the state variable, so every state update produces a new array.
**Warning signs:** `waitFor` times out waiting for popover to appear after the state flip.

### Pitfall 4: Tests run from monorepo root fail with "document is not defined"
**What goes wrong:** Running `npx vitest run` from the repo root does not pick up the per-package `vitest.config.ts` that sets `environment: 'jsdom'`.
**Why it happens:** Vitest resolves config relative to CWD. The root has no vitest.config.ts. The per-package config at `packages/react/vitest.config.ts` is only found when CWD is `packages/react/`.
**How to avoid:** Always run tests from the package directory: `cd packages/react && npx vitest run`. Or use `pnpm --filter @releaseglow/react test` from the root.
**Warning signs:** All 21 tests fail simultaneously with `ReferenceError: document is not defined`.

### Pitfall 5: showMessage={false} test forgets to pass renderPopover
**What goes wrong:** Test renders `<GlowTarget showMessage={false}>` without a `renderPopover` in the provider options. Popover never appears regardless of `showMessage` value, so the test is vacuously true.
**Why it happens:** Without `renderPopover`, `showPopover` in GlowTarget is always falsy (the `renderPopoverFn` check fails). The `showMessage={false}` prop has no observable effect.
**How to avoid:** Always pass `renderPopover: TestPopover` in the provider options for any test that needs to distinguish between "popover suppressed by showMessage" and "popover would have appeared".
**Warning signs:** Both `showMessage={true}` and `showMessage={false}` render identically in the test.

### Pitfall 6: highlight={false} test confuses style assertions with popover assertions
**What goes wrong:** Test asserts `queryByText(title)` is null to "prove" highlight is off. But `queryByText(title)` tests popover content, not highlight styling. The highlight is a CSS class/style on the wrapper div, not popover content.
**Why it happens:** Highlight and popover are independent rendering paths in GlowTarget. `highlight` controls the wrapper div's className/style. `showMessage` controls popover rendering.
**How to avoid:** For `highlight={false}`, assert that the wrapper div has `style="display: contents"` (the inactive style). The popover should still be present (assert title text IS in the document). For `highlight={true}`, assert the wrapper has the highlight style/class AND the popover is present.
**Warning signs:** Test "passes" but does not actually verify the highlight prop's effect.

---

## Code Examples

Verified patterns from direct source inspection:

### The Bug: Current dismissCallback (GlowPopover.tsx lines 82-85)
```typescript
// Source: packages/react/src/components/GlowPopover.tsx
// This is the BUGGY code. dismissCallback calls onDismiss() explicitly,
// then setIsOpen(false) triggers onOpenChange which calls onDismiss() again.
const dismissCallback = () => {
  onDismiss();        // FIRST call -- remove this line
  setIsOpen(false);   // triggers onOpenChange → onDismiss() SECOND call
};
```

### The Fix: Single-statement dismissCallback
```typescript
// Source: packages/react/src/components/GlowPopover.tsx (after fix)
// dismissCallback only closes. onOpenChange handles onDismiss.
const dismissCallback = () => {
  setIsOpen(false);
};
```

### The Unified Flow (onOpenChange -- DO NOT MODIFY)
```typescript
// Source: packages/react/src/components/GlowPopover.tsx lines 50-55
// This is the single entry point for all dismiss callbacks after the fix.
// Order is intentional: onDismiss() persists exclusion BEFORE UI closes.
onOpenChange: (open) => {
  if (!open) {
    onDismiss();      // persist exclusion first (decision 03-05)
  }
  setIsOpen(open);    // then close UI
},
```

### Test: Upgrade existing onDismiss assertion (exclusions.test.tsx)
```typescript
// Source: packages/react/src/__tests__/exclusions.test.tsx (lines 116-119)
// ADD toHaveBeenCalledTimes(1) to the existing assertion block:
await waitFor(() => {
  expect(onDismissSpy).toHaveBeenCalledWith('callback-feat');
  expect(onDismissSpy).toHaveBeenCalledTimes(1);  // closes double-fire success criterion
});
```

### Test: useGlowDismiss programmatic dismiss
```typescript
// packages/react/src/__tests__/dismissPaths.test.tsx (new test)
// Pattern: render a component that calls useGlowDismiss and exposes it,
// alongside a GlowTarget that makes the feature active.
import { useGlowDismiss } from '../hooks/useGlowDismiss';

let dismissFn: () => void;

function DismissCaller({ featureId }: { featureId: string }) {
  dismissFn = useGlowDismiss(featureId);
  return null;
}

it('useGlowDismiss programmatic dismiss persists exclusion', async () => {
  const storage = new MockStorageAdapter();

  renderWithProvider(
    <>
      <DismissCaller featureId="programmatic-feat" />
      <GlowTarget targetId="prog-target">
        <button>Target</button>
      </GlowTarget>
    </>,
    {
      features: [{ id: 'programmatic-feat', version: '1.0.0', targetId: 'prog-target', title: 'Programmatic' }],
      storageAdapter: storage,
      renderPopover: TestPopover,
    }
  );

  // Wait for popover (feature is active)
  await waitFor(() => {
    expect(screen.getByText('Programmatic')).toBeDefined();
  });

  // Call dismiss programmatically
  dismissFn();

  // Popover disappears and exclusion is persisted
  await waitFor(() => {
    expect(screen.queryByText('Programmatic')).toBeNull();
  });
  expect(storage.store.get('releaseglow:programmatic-feat@1.0.0')).toBe('true');
});
```

### Test: showMessage={false} suppresses popover
```typescript
// packages/react/src/__tests__/targetMatching.test.tsx (new test)
it('showMessage={false} suppresses popover while target is active', async () => {
  const storage = new MockStorageAdapter();

  renderWithProvider(
    <GlowTarget targetId="silent-target" showMessage={false}>
      <button>Silent</button>
    </GlowTarget>,
    {
      features: [{ id: 'silent-feat', version: '1.0.0', targetId: 'silent-target', title: 'Should Not Show' }],
      storageAdapter: storage,
      renderPopover: TestPopover,
    }
  );

  // Hydration must complete, then assert absence
  await waitFor(() => {
    expect(screen.queryByText('Should Not Show')).toBeNull();
  });
});
```

### Test: highlight={false} suppresses highlight wrapper but keeps popover
```typescript
// packages/react/src/__tests__/targetMatching.test.tsx (new test)
it('highlight={false} keeps popover but removes highlight wrapper styling', async () => {
  const storage = new MockStorageAdapter();

  const { container } = renderWithProvider(
    <GlowTarget targetId="no-hl-target" highlight={false} highlightStyle={{ boxShadow: '0 0 0 3px hotpink' }}>
      <button>No Highlight</button>
    </GlowTarget>,
    {
      features: [{ id: 'no-hl-feat', version: '1.0.0', targetId: 'no-hl-target', title: 'Popover Present' }],
      storageAdapter: storage,
      renderPopover: TestPopover,
    }
  );

  // Popover MUST appear (showMessage defaults to true)
  await waitFor(() => {
    expect(screen.getByText('Popover Present')).toBeDefined();
  });

  // Wrapper div must have display:contents (highlight is off)
  const wrapper = container.querySelector('div[style]');
  expect(wrapper?.getAttribute('style')).toContain('display: contents');
});
```

### Test: Dynamic isEligible closure responds to state change
```typescript
// packages/react/src/__tests__/eligibility.test.tsx (new test)
import { useState } from 'react';

it('dynamic isEligible closure gates feature on state change', async () => {
  const storage = new MockStorageAdapter();
  let setEligible: (v: boolean) => void;

  function TestHost() {
    const [eligible, setElig] = useState(false);
    setEligible = setElig;

    // features array is recreated each render so useMemo re-evaluates
    const features = [
      {
        id: 'dynamic-feat',
        version: '1.0.0',
        targetId: 'dynamic-target',
        title: 'Dynamic Eligible',
        rules: { isEligible: () => eligible },
      },
    ];

    return (
      <ReleaseGlowProvider features={features} storageAdapter={storage} renderPopover={TestPopover}>
        <GlowTarget targetId="dynamic-target">
          <button onClick={() => setEligible(true)}>Flip</button>
        </GlowTarget>
      </ReleaseGlowProvider>
    );
  }

  render(<TestHost />);

  // Feature is NOT eligible initially
  await waitFor(() => {
    expect(screen.queryByText('Dynamic Eligible')).toBeNull();
  });

  // Flip eligibility
  fireEvent.click(screen.getByText('Flip'));

  // Feature IS eligible now
  await waitFor(() => {
    expect(screen.getByText('Dynamic Eligible')).toBeDefined();
  });
});
```

**Note on the dynamic isEligible test:** This test renders its own `ReleaseGlowProvider` directly (not via `renderWithProvider`) because the features array must be created inside the stateful component to ensure a new array reference on each re-render. Using `renderWithProvider` would freeze the features array at the wrapper level.

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Separate onDismiss call in dismissCallback + onOpenChange | Single onDismiss call in onOpenChange only | Phase 6 (this phase) | Eliminates double-fire; unifies all dismiss paths through one code path |
| onDismiss assertion checks only argument | onDismiss assertion checks argument AND call count | Phase 6 (this phase) | Regression guard: any future code that adds a second dismiss path will fail the call-count assertion |

**Deprecated/outdated:**
- The explicit `onDismiss()` call in `dismissCallback`: Remove it. `onOpenChange` is the sole dismiss callback entry point after this fix.

---

## Open Questions

1. **Should the call-count assertion be added to the existing exclusions.test.tsx test or to a new test in dismissPaths.test.tsx?**
   - What we know: The existing test in exclusions.test.tsx already sets up the spy, renders, and dismisses via close button. Adding `toHaveBeenCalledTimes(1)` there is the minimal change.
   - What's unclear: The roadmap success criterion says "Test asserts onDismiss call count is 1" without specifying location.
   - Recommendation: Add it to the existing test in exclusions.test.tsx. It is one additional assertion line. No new test needed for this criterion. This is distinct from adding a NEW test in dismissPaths.test.tsx that exercises all three dismiss paths and asserts call count for each -- that would be more thorough but is not required by the success criteria.

2. **afterEach(cleanup) needed in eligibility.test.tsx and targetMatching.test.tsx?**
   - What we know: The new tests being added to both files render popovers (via portal). `dismissPaths.test.tsx` and `exclusions.test.tsx` already have `afterEach(cleanup)`. `eligibility.test.tsx` and `targetMatching.test.tsx` currently do NOT.
   - What's unclear: Whether the existing tests in those files already work without cleanup (they do -- they don't render popovers that persist, or the assertions pass before cleanup matters).
   - Recommendation: Add `afterEach(cleanup)` to both `eligibility.test.tsx` and `targetMatching.test.tsx` when adding the new tests. The new tests render popovers, and the portal leak pattern is well-documented (decision 04-04). Defensive, zero cost.

---

## Sources

### Primary (HIGH confidence)
- `packages/react/src/components/GlowPopover.tsx` -- direct source inspection; double-fire traced line by line
- `packages/react/src/components/GlowTarget.tsx` -- showMessage/highlight prop logic read directly
- `packages/react/src/hooks/useGlowDismiss.ts` -- no-op guard and dismissFeature call path read directly
- `packages/react/src/hooks/useActiveFeature.ts` -- useMemo dependency array and isEligible evaluation read directly
- `packages/react/src/contexts/ActiveFeatureContext.tsx` -- dismissFeature implementation (markExcluded + onDismiss callback) read directly
- `packages/react/src/__tests__/exclusions.test.tsx` -- existing onDismiss test (lines 82-119) read directly; confirmed no call-count assertion
- `packages/react/src/__tests__/dismissPaths.test.tsx` -- existing dismiss path tests read directly
- `packages/react/src/__tests__/helpers.tsx` -- renderWithProvider and MockStorageAdapter signatures confirmed
- `.planning/STATE.md` -- decision 03-05 (dismissCallback ordering), 04-03 (renderHook stale state), 04-04 (cleanup, pointerDown, prototype spy) read directly
- Test baseline: 21 tests, 4 files, all passing from `packages/react/` CWD (confirmed via `vitest run`)

### Secondary (MEDIUM confidence)
- `.planning/phases/04-documentation-testing/04-RESEARCH.md` -- Phase 4 testing patterns and pitfalls cross-referenced

### Tertiary (LOW confidence)
- None. All findings derive from direct source inspection of the repository. No external sources were needed.

---

## Metadata

**Confidence breakdown:**
- Bug diagnosis: HIGH -- traced line by line through GlowPopover.tsx; the two call sites for onDismiss on the close-button path are lines 52 and 83; confirmed by reading onOpenChange and dismissCallback in the same file
- Fix prescription: HIGH -- the fix (remove line 83) is structural, not speculative; verified that onOpenChange already provides the correct ordering (onDismiss before setIsOpen)
- Test gap identification: HIGH -- gaps identified by comparing success criteria against existing test assertions; confirmed by grep that no `toHaveBeenCalledTimes` exists; confirmed by reading GlowTarget.tsx that showMessage/highlight have no test coverage; confirmed by reading useGlowDismiss.ts that it has no dedicated test
- Test implementation patterns: HIGH -- derived from existing test files in the same codebase; all helpers, imports, and patterns are live code verified by running the test suite

**Research date:** 2026-02-04
**Valid until:** 2026-03-04 (codebase is stable; no external dependencies change)

---

## RESEARCH COMPLETE
