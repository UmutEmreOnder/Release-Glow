---
phase: 06-ondismiss-double-fire-fix-test-coverage
verified: 2026-02-04T18:07:00Z
status: passed
score: 7/7
---

# Phase 6: onDismiss Double-Fire Fix & Test Coverage — Verification Report

**Phase Goal:** The observable onDismiss double-fire bug is fixed and all identified test gaps are covered.
**Verified:** 2026-02-04T18:07:00Z
**Status:** passed
**Re-verification:** No — initial verification

---

## Must-Haves Checked

| # | Must-Have | Status | Evidence |
|---|-----------|--------|----------|
| 1 | Close-button dismiss fires onDismiss exactly once | VERIFIED | GlowPopover.tsx:84-86 — `dismissCallback` calls only `context.onOpenChange(false)`. No direct `onDismiss()` call. `onOpenChange` handler (lines 50-55) is the sole site that calls `onDismiss()`, then `setIsOpen(open)`. Single invocation path for all dismiss triggers. |
| 2 | ESC dismiss fires onDismiss exactly once | VERIFIED | ESC flows through `useDismiss` -> `onOpenChange(false)` -> single `onDismiss()` call at line 52. No second call site exists. |
| 3 | Click-outside dismiss fires onDismiss exactly once | VERIFIED | Click-outside flows through `useDismiss` -> `onOpenChange(false)`, same single-fire path as ESC. |
| 4 | useGlowDismiss programmatically dismisses the active feature | VERIFIED | dismissPaths.test.tsx:148-182 — `DismissCaller` component captures `useGlowDismiss(FEATURE.id)`, test calls it inside `act()`, asserts popover disappears and exclusion key `releaseglow:dismiss-test@1.0.0` is written to MockStorageAdapter. useGlowDismiss.ts:24-27 confirms real implementation with active-feature guard and `dismissFeature` call. |
| 5 | showMessage={false} suppresses popover while target remains active | VERIFIED | targetMatching.test.tsx:174-194 — renders `GlowTarget` with `showMessage={false}` and a matching feature + `renderPopover`. Asserts target button present, popover title absent. GlowTarget.tsx:74 confirms: `showPopover = isActive && showMessage && ...` short-circuits on `showMessage={false}`. |
| 6 | highlight={false} renders display:contents while popover still appears | VERIFIED | targetMatching.test.tsx:196-218 — renders `GlowTarget` with `highlight={false}`. Asserts popover title IS present (popover unaffected by highlight prop). Asserts `wrapperDiv.style.display === 'contents'`. GlowTarget.tsx:81 confirms: inactive-style branch `{ display: 'contents' }` applies when `showHighlight` is false. |
| 7 | Dynamic isEligible closure reacts to state changes | VERIFIED | eligibility.test.tsx:186-227 — `TestHost` holds `useState(false)`, creates features array inline (new reference each render) with `isEligible: () => eligible`. Renders own `ReleaseGlowProvider`. Asserts no popover initially, clicks "Make Eligible", asserts popover appears. Pattern correctly triggers `useMemo` re-evaluation via array reference change. |

**Score:** 7/7 truths verified

---

## Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `packages/react/src/components/GlowPopover.tsx` | Single-path dismiss callback; no direct onDismiss in dismissCallback | VERIFIED | 99 lines. `dismissCallback` (line 84) calls `context.onOpenChange(false)` only. Plan regex `dismissCallback.*setIsOpen\(false\)` does NOT match — this is expected per the IMPORTANT NOTES: the executor auto-corrected to `context.onOpenChange(false)` because bare `setIsOpen(false)` does not trigger `onOpenChange` in floating-ui. The intent (unified dismiss path, single onDismiss fire) is correctly achieved. Exported, imported by GlowTarget.tsx. |
| `packages/react/src/__tests__/exclusions.test.tsx` | onDismiss call count assertion | VERIFIED | 173 lines. Line 119: `expect(onDismissSpy).toHaveBeenCalledTimes(1)` present inside the `'onDismiss callback is called on dismiss'` test, inside the same `waitFor` block as the existing `toHaveBeenCalledWith` assertion. |
| `packages/react/src/__tests__/dismissPaths.test.tsx` | useGlowDismiss programmatic dismiss test | VERIFIED | 183 lines. Line 4: `import { useGlowDismiss }`. Lines 148-182: full test — renders `DismissCaller` alongside `GlowTarget`, waits for popover, triggers dismiss via `act(() => { dismissFn(); })`, asserts popover gone and exclusion persisted. |
| `packages/react/src/__tests__/eligibility.test.tsx` | Dynamic isEligible closure regression test | VERIFIED | 228 lines. Line 199: `isEligible: () => eligible` (closure over state). Test renders its own `ReleaseGlowProvider` to ensure features array reference changes on re-render. `afterEach(cleanup)` present at line 22. |
| `packages/react/src/__tests__/targetMatching.test.tsx` | showMessage and highlight prop tests | VERIFIED | 219 lines. Line 176: `showMessage={false}`. Line 198: `highlight={false}`. Both tests present with correct assertions. `afterEach(cleanup)` present at line 28. |

---

## Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| GlowPopover.tsx `dismissCallback` | `onOpenChange` handler | `context.onOpenChange(false)` at line 85 | WIRED | `onOpenChange` (line 50) receives `false`, calls `onDismiss()` (line 52), then `setIsOpen(false)` (line 54). All three dismiss paths (close button, ESC, click-outside) terminate at this single handler. |
| exclusions.test.tsx onDismiss test | `onDismissSpy` | `toHaveBeenCalledTimes(1)` at line 119 | WIRED | Spy is created at line 84, passed as `onDismiss` in feature config at line 97, asserted at lines 118-119 inside `waitFor`. |

---

## Test Suite Results

```
Test Files  4 passed (4)
Tests       25 passed (25)
Duration    2.57s
Exit code   0
```

Breakdown by file:
- exclusions.test.tsx: 6 tests passed
- eligibility.test.tsx: 7 tests passed
- dismissPaths.test.tsx: 5 tests passed
- targetMatching.test.tsx: 7 tests passed

Total: 25 tests. Meets the "21+ tests pass" success criterion.

---

## Anti-Patterns Scan

No blockers or warnings found across any of the 5 modified files:
- Zero TODO/FIXME/XXX/HACK comments
- Zero placeholder text
- Zero stub patterns (empty handlers, console.log-only implementations)
- The `return null` in GlowPopover line 79 is an intentional early-exit guard (`if (!isOpen) return null`), not a stub
- The `DismissCaller` returning `null` in dismissPaths.test.tsx line 154 is the documented pattern for exposing hook state in tests (see decision 04-03)

---

## Deviation from Plan — Verified Correct

The plan specified `dismissCallback` should become `setIsOpen(false)` only. The executor changed it to `context.onOpenChange(false)` instead. Verification confirms this is correct:

- `setIsOpen` is a raw React state setter. It does NOT invoke `onOpenChange`. Only floating-ui interaction hooks (`useDismiss`) call `onOpenChange`.
- `context.onOpenChange(false)` routes through the same handler that ESC and click-outside use, achieving the unified-path intent.
- The comment at GlowPopover.tsx lines 81-83 documents the rationale inline.
- The test at exclusions.test.tsx line 119 (`toHaveBeenCalledTimes(1)`) passes, confirming single-fire behavior end-to-end.

This deviation is a correctness improvement, not a gap.

---

_Verified: 2026-02-04T18:07:00Z_
_Verifier: Claude (gsd-verifier)_
