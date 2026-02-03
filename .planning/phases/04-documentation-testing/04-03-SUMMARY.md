---
phase: 04-documentation-testing
plan: 03
subsystem: unit-tests
tags: [vitest, eligibility, target-matching, useActiveFeature, GlowTarget, lifecycle]

dependency-graph:
  requires:
    - 04-02 (test infrastructure: renderWithProvider, MockStorageAdapter, vitest config)
    - 03-eligibility-display-logic (useActiveFeature, ExclusionsContext, TargetsContext, GlowTarget, GlowPopover)
  provides:
    - Unit test coverage for eligibility decision logic (useActiveFeature)
    - Unit test coverage for GlowTarget mount/unmount registration lifecycle
  affects:
    - 04-04 (integration/dismiss tests can reference these patterns for consistency)

tech-stack:
  added: []
  patterns: [TargetsReader snapshot harness for stale-state-safe Map observation, scoped dismiss via parentElement + within]

key-files:
  created:
    - packages/react/src/__tests__/eligibility.test.tsx
    - packages/react/src/__tests__/targetMatching.test.tsx
  modified: []

decisions:
  - TargetsReader component writes useGlowTargets() into a mutable snapshot object at render time — avoids renderHook stale-state pitfall documented in RESEARCH.md
  - Dismiss button in priority test scoped via parentElement + within — portal-rendered popovers from prior tests persist in document.body across test boundaries; getByText('Close') is ambiguous without scoping
  - TestPopover render prop renders title as <span> and a Close button that calls dismiss() — minimal surface for popover-presence assertions and dismiss-trigger without coupling tests to any specific UI library

metrics:
  duration: ~3min
  completed: 2026-02-04
---

# Phase 4 Plan 3: Eligibility and Target Matching Tests Summary

**One-liner:** Unit tests for useActiveFeature eligibility rules (6 cases) and GlowTarget registration lifecycle (5 cases) using provider-wrapped rendering and a snapshot harness.

## What Was Built

Two test files that cover the two halves of the feature-discovery loop.

`eligibility.test.tsx` validates useActiveFeature's decision logic end-to-end through rendered output: a feature's popover appears only when its target is mounted, the feature is not excluded in storage, and any custom `rules.isEligible` function returns true. A sixth case validates array-order priority by dismissing the first feature and asserting the second becomes active.

`targetMatching.test.tsx` validates GlowTarget's registration contract: targets appear in the Map on mount, disappear on unmount, coexist independently, survive partial unmounts, and never duplicate on re-render. All assertions use a `TargetsReader` test component that reads `useGlowTargets()` at render time into a mutable snapshot, sidestepping the stale-state problem inherent to `renderHook` with async context updates.

## Tasks Executed

| # | Task | Commit | Files |
|---|------|--------|-------|
| 1 | Write eligibility logic tests | 90a6c74 | packages/react/src/__tests__/eligibility.test.tsx |
| 2 | Write target matching lifecycle tests | 24d5010 | packages/react/src/__tests__/targetMatching.test.tsx |

## Verification Results

- `vitest run eligibility.test.tsx` — 6/6 passed
- `vitest run targetMatching.test.tsx` — 5/5 passed
- Both files run together — 11/11 passed, no cross-file interference
- All assertions use `waitFor` or are inside `waitFor` callbacks, honoring the async exclusion hydration timing requirement from RESEARCH.md

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Scoped dismiss button query to avoid portal DOM pollution**

- **Found during:** Task 1, test case 6 (priority dismiss)
- **Issue:** GlowPopover renders into `document.body` via `createPortal`. Popovers from earlier test cases in the same file are not removed from `document.body` before the priority test runs, leaving multiple "Close" buttons visible. `screen.getByText('Close')` threw `TestingLibraryElementError: Found multiple elements`.
- **Fix:** Locate the Close button relative to the active popover's title text: `screen.getByText('Feature A').parentElement` gives the inner div rendered by TestPopover (which contains both the title span and the Close button). `within(...)` scopes the query to that subtree.
- **Files modified:** `packages/react/src/__tests__/eligibility.test.tsx`
- **Commit:** 90a6c74

## Next Plan Readiness

Plan 04-04 can use the same TestPopover pattern and TargetsReader harness. The portal-DOM-pollution fix (scoping queries via `within` on a known ancestor) is the established pattern for any future test that needs to interact with a specific popover when multiple may be present in `document.body`.
