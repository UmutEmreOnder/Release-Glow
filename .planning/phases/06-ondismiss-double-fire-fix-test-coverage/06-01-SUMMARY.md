---
phase: 06-ondismiss-double-fire-fix-test-coverage
plan: 01
subsystem: testing
tags: [react, vitest, floating-ui, dismiss, onDismiss, useGlowDismiss]

# Dependency graph
requires:
  - phase: 05-critical-fix-dead-code-cleanup
    provides: cleaned codebase with useGlowDismiss as sole public dismiss API
  - phase: 04-documentation-testing
    provides: test infrastructure (vitest config, helpers, MockStorageAdapter, afterEach(cleanup) pattern)
  - phase: 03-eligibility-display-logic
    provides: GlowPopover with onOpenChange dismiss path, GlowTarget showMessage/highlight props
provides:
  - onDismiss double-fire bug fixed via unified dismiss path through context.onOpenChange
  - call-count regression assertion on onDismiss callback
  - useGlowDismiss programmatic dismiss test with exclusion persistence check
  - showMessage={false} and highlight={false} prop coverage tests
  - dynamic isEligible closure reactivity regression test
affects:
  - 07-milestone-sign-off (all dismiss paths verified; test coverage complete for sign-off)

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Unified dismiss path: all dismiss triggers (close button, ESC, click-outside) route through context.onOpenChange(false) rather than calling onDismiss directly"
    - "act() wrapping for programmatic hook-triggered state updates in tests"
    - "Render-own-provider pattern for dynamic closure tests (features array recreated on each render to capture fresh state)"

key-files:
  created: []
  modified:
    - packages/react/src/components/GlowPopover.tsx
    - packages/react/src/__tests__/exclusions.test.tsx
    - packages/react/src/__tests__/dismissPaths.test.tsx
    - packages/react/src/__tests__/targetMatching.test.tsx
    - packages/react/src/__tests__/eligibility.test.tsx

key-decisions:
  - "dismissCallback routes through context.onOpenChange(false) instead of calling setIsOpen(false) directly — setIsOpen alone does not trigger onOpenChange; only floating-ui interaction hooks (useDismiss) call onOpenChange. Routing through it unifies all three dismiss paths."
  - "Dynamic isEligible test renders its own ReleaseGlowProvider (not renderWithProvider) so the features array is recreated on each state change, capturing the fresh eligible closure value."

patterns-established:
  - "All dismiss callbacks in GlowPopover go through context.onOpenChange(false) — never call onDismiss() or setIsOpen() directly from user-facing callbacks"

# Metrics
duration: 3min
completed: 2026-02-04
---

# Phase 6 Plan 1: onDismiss Double-Fire Fix & Test Coverage Summary

**Eliminated onDismiss double-fire by routing close-button dismiss through floating-ui context.onOpenChange; added 4 tests covering programmatic dismiss, GlowTarget prop gating, and dynamic eligibility closures**

## Performance

- **Duration:** 3 min
- **Started:** 2026-02-04T15:00:40Z
- **Completed:** 2026-02-04T15:03:32Z
- **Tasks:** 2
- **Files modified:** 5

## Accomplishments
- Fixed onDismiss double-fire: close-button dismiss now routes through `context.onOpenChange(false)`, the same path ESC and click-outside use. Eliminated the direct `onDismiss()` call that was firing before `setIsOpen(false)` triggered a second call via `onOpenChange`.
- Added `toHaveBeenCalledTimes(1)` regression guard in exclusions.test.tsx to catch any future double-fire regressions.
- Added 4 new test cases: useGlowDismiss programmatic dismiss, showMessage={false} suppression, highlight={false} display:contents, and dynamic isEligible closure reactivity.
- All 25 tests pass; build passes across all workspace packages.

## Task Commits

Each task was committed atomically:

1. **Task 1: Fix double-fire bug and add call count assertion** - `fbc5020` (fix)
2. **Task 2: Add test coverage for useGlowDismiss, GlowTarget props, and dynamic isEligible** - `292f093` (test)

**Plan metadata:** (pending docs commit)

## Files Created/Modified
- `packages/react/src/components/GlowPopover.tsx` - Replaced dismissCallback body: removed direct `onDismiss()` + `setIsOpen(false)`, now calls `context.onOpenChange(false)` only
- `packages/react/src/__tests__/exclusions.test.tsx` - Added `toHaveBeenCalledTimes(1)` assertion to the onDismiss callback test
- `packages/react/src/__tests__/dismissPaths.test.tsx` - Added useGlowDismiss programmatic dismiss test; added `act` and `useGlowDismiss` imports
- `packages/react/src/__tests__/targetMatching.test.tsx` - Added showMessage={false} and highlight={false} tests; added afterEach(cleanup), screen, MockStorageAdapter, TestPopover
- `packages/react/src/__tests__/eligibility.test.tsx` - Added dynamic isEligible closure test with own provider; added afterEach(cleanup), useState, render, ReleaseGlowProvider imports

## Decisions Made
- `context.onOpenChange(false)` over `setIsOpen(false)` in dismissCallback: `setIsOpen` is a raw state setter that does not trigger `onOpenChange`. Only floating-ui interaction hooks (like useDismiss) call `onOpenChange`. Routing through it unifies all dismiss paths and ensures `onDismiss` fires exactly once via the existing `onOpenChange` handler.
- Dynamic isEligible test renders its own `<ReleaseGlowProvider>` rather than using `renderWithProvider`, so the features array is recreated on each state change, ensuring the `isEligible` closure captures the fresh `eligible` value.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] dismissCallback using setIsOpen(false) did not trigger onOpenChange**
- **Found during:** Task 1 (fix double-fire bug)
- **Issue:** The plan specified changing dismissCallback to `setIsOpen(false)` only, under the assumption that onOpenChange would fire. In practice, floating-ui's `onOpenChange` is only invoked by interaction hooks (useDismiss), not by direct state updates. Direct `setIsOpen(false)` left the dismiss path completely broken: onDismiss never fired, and exclusions were never persisted.
- **Fix:** Changed dismissCallback to call `context.onOpenChange(false)` instead of `setIsOpen(false)`. The `context` object from `useFloating` exposes `onOpenChange` as a callable method. This routes through the same handler that ESC and click-outside use.
- **Files modified:** `packages/react/src/components/GlowPopover.tsx`
- **Verification:** All 21 pre-existing tests pass; the new `toHaveBeenCalledTimes(1)` assertion confirms single-fire behavior.
- **Committed in:** `fbc5020` (Task 1 commit)

---

**Total deviations:** 1 auto-fixed (1 bug)
**Impact on plan:** The auto-fix was necessary for correctness. The plan's proposed fix (`setIsOpen(false)` only) was based on the assumption that floating-ui's `onOpenChange` fires on any state change -- it does not. The actual fix (`context.onOpenChange(false)`) achieves the same unified-path intent with correct floating-ui semantics. No scope creep.

## Issues Encountered
- floating-ui `onOpenChange` is not a React state effect -- it is a callback invoked explicitly by interaction hooks. Direct `setIsOpen(false)` bypasses it entirely. This is a common misconception with floating-ui; the context object's `onOpenChange` method is the correct entry point for programmatic open-state changes.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- All dismiss paths verified with explicit test assertions. onDismiss fires exactly once across close-button, ESC, and click-outside.
- 25 tests passing across 4 test files. Zero warnings, zero timeouts.
- Build passes across all workspace packages (core, react, demo-app).
- Phase 7 (milestone sign-off) is unblocked. All tech-debt items from Phase 6 are closed.

---
*Phase: 06-ondismiss-double-fire-fix-test-coverage*
*Completed: 2026-02-04*
