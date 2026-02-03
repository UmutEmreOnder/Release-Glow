---
phase: 04-documentation-testing
plan: 04
subsystem: unit-tests
tags: [vitest, exclusions, dismissal, LocalStorageAdapter, persistence, pointerdown, MockStorageAdapter]

dependency-graph:
  requires:
    - 04-02 (test infrastructure: renderWithProvider, MockStorageAdapter, vitest config)
    - 04-03 (established patterns: TestPopover, within scoping, afterEach cleanup)
    - 03-eligibility-display-logic (ExclusionsContext, ActiveFeatureContext, GlowPopover, GlowTarget, dismissFeature flow)
  provides:
    - Unit test coverage for exclusion persistence (version-scoped keys, version isolation, onDismiss ordering)
    - Direct unit tests for LocalStorageAdapter (read, write, QuotaExceededError fallback)
    - Integration tests for all three dismiss paths (close button, ESC, click-outside)
    - Remount guard test proving dismissed features do not reappear
  affects:
    - Future integration or E2E tests can rely on these as the canonical dismiss-path coverage

tech-stack:
  added: []
  patterns: [afterEach(cleanup) for portal leak isolation, Storage.prototype spy for jsdom localStorage mocking, pointerdown for floating-ui outsidePress]

key-files:
  created:
    - packages/react/src/__tests__/exclusions.test.tsx
    - packages/react/src/__tests__/dismissPaths.test.tsx
  modified:
    - packages/react/src/storage/LocalStorageAdapter.ts

decisions:
  - Storage.prototype.setItem spy used instead of Object.defineProperty on localStorage
  - DOMException normalised to Error in LocalStorageAdapter.setItem catch
  - fireEvent.pointerDown used for click-outside (floating-ui outsidePressEvent defaults to pointerdown)
  - afterEach(cleanup) added to integration describe blocks for portal leak isolation

metrics:
  duration: ~5min
  completed: 2026-02-04
---

# Phase 4 Plan 4: Exclusion Persistence and Dismiss Path Tests Summary

**Unit tests for version-scoped exclusion persistence (6 cases including LocalStorageAdapter QuotaExceededError fallback) and all three dismiss interactions (close button, ESC, click-outside, plus remount guard) with a bug fix normalising DOMException in the storage adapter.**

## What Was Built

Two test files that together validate the "never see again after dismissal" guarantee end-to-end.

`exclusions.test.tsx` has two sections. The integration section (3 tests, MockStorageAdapter) proves that dismissing a popover writes the version-scoped key `releaseglow:<id>@<version>` to storage, that a prior exclusion for version 1.0.0 does not suppress a 2.0.0 popover, and that the feature-level `onDismiss` callback fires during the dismiss flow. The direct section (3 tests, real LocalStorageAdapter) exercises read, write, and the QuotaExceededError fallback path that switches to in-memory storage and invokes `onStorageError`.

`dismissPaths.test.tsx` tests each dismiss mechanism independently: the explicit dismiss callback exposed by `renderPopover`, the Escape key (fired on `document.body` per floating-ui document-level listener), and a pointer-down outside both the target and the portal popover. A fourth test dismisses, unmounts the GlowTarget, remounts it, and asserts the popover does not reappear -- proving the exclusion Set survives the target lifecycle.

A bug was found and fixed in `LocalStorageAdapter`: the `onError` callback was gated on `error instanceof Error`, which is false for jsdom DOMException. The guard was replaced with a normalisation step that wraps non-Error values before forwarding.

## Tasks Executed

| # | Task | Commit | Files |
|---|------|--------|-------|
| 1 | Write exclusion and persistence tests | 6d96009 | packages/react/src/__tests__/exclusions.test.tsx, packages/react/src/storage/LocalStorageAdapter.ts |
| 2 | Write dismiss paths tests | d0b4149 | packages/react/src/__tests__/dismissPaths.test.tsx |

## Verification Results

- vitest run exclusions.test.tsx -- 6/6 passed
- vitest run dismissPaths.test.tsx -- 4/4 passed
- Full suite (vitest run) -- 21/21 passed across all 4 test files, zero cross-file interference

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Normalised DOMException to Error in LocalStorageAdapter.setItem**

- **Found during:** Task 1, test case 6 (QuotaExceededError fallback)
- **Issue:** LocalStorageAdapter.setItem catch block guarded onError with `error instanceof Error`. In jsdom, DOMException does not extend Error (prototype chain diverges). The onStorageError callback was silently skipped on every QuotaExceededError, meaning apps could not detect storage failures.
- **Fix:** Replaced the instanceof guard with normalisation. In production browsers DOMException IS an Error so no behavioural change; in jsdom the callback now fires correctly.
- **Files modified:** packages/react/src/storage/LocalStorageAdapter.ts
- **Verification:** QuotaExceededError test case passes; full suite green.
- **Committed in:** 6d96009 (Task 1 commit)

**2. [Rule 1 - Bug] Portal leak isolation via afterEach(cleanup)**

- **Found during:** Task 1, test case 3 (onDismiss callback)
- **Issue:** GlowPopover renders via createPortal into document.body. RTL automatic cleanup only removes the render container, not portal-appended siblings. Popovers from earlier tests remained in the DOM, producing duplicate buttons and a TestingLibraryElementError.
- **Fix:** Added explicit afterEach(cleanup) to the integration describe block and scoped the dismiss click using within on the popover container.
- **Files modified:** packages/react/src/__tests__/exclusions.test.tsx
- **Committed in:** 6d96009 (Task 1 commit)

**3. [Rule 1 - Bug] Used pointerdown instead of mousedown for click-outside dismiss**

- **Found during:** Task 2, test case 3 (click outside)
- **Issue:** Plan specified fireEvent.mouseDown(document.body). @floating-ui/react useDismiss defaults outsidePressEvent to pointerdown, not mousedown. The mouseDown event was ignored and the popover stayed open until waitFor timed out.
- **Fix:** Changed to fireEvent.pointerDown(document.body).
- **Files modified:** packages/react/src/__tests__/dismissPaths.test.tsx
- **Verification:** Click-outside test passes; popover removed and exclusion persisted.
- **Committed in:** d0b4149 (Task 2 commit)

---

**Total deviations:** 3 auto-fixed (2 test-setup bugs, 1 production bug in LocalStorageAdapter)
**Impact on plan:** All fixes required for correctness. The LocalStorageAdapter fix is the only production-code change; the other two are test-authoring corrections based on jsdom and floating-ui runtime behaviour that differed from plan assumptions.

## Issues Encountered

- vi.spyOn(localStorage, 'setItem') and Object.defineProperty both fail silently in jsdom -- the Storage instance does not honour property overrides. Resolved by spying on Storage.prototype.setItem instead.
- vi.stubGlobal('localStorage', ...) returns void in vitest 4 (no restore method). Confirmed non-functional for intercepting adapter calls.

## Next Plan Readiness

Phase 4 is now complete. All three dismiss paths are covered. Established patterns for future test work:

- afterEach(cleanup) in any describe block that renders popovers
- within + closest on the floating-ui container attribute to scope queries to a specific popover
- fireEvent.pointerDown(document.body) for outside-press, not mouseDown
- vi.spyOn(Storage.prototype, 'setItem') for mocking localStorage in jsdom
- MockStorageAdapter for all integration tests; real LocalStorageAdapter only for direct adapter unit tests

---
*Phase: 04-documentation-testing*
*Completed: 2026-02-04*
