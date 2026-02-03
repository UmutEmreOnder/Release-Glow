---
phase: 03-eligibility-display-logic
plan: 01
subsystem: ui
tags: [react, typescript, floating-ui, types]

# Dependency graph
requires:
  - phase: 02-core-provider-target-system
    provides: FeatureConfig, GlowTargetProps, ReleaseGlowProviderProps base types; StorageAdapter; provider/target infrastructure
provides:
  - "@floating-ui/react dependency installed in packages/react"
  - "FeatureConfig extended with rules.isEligible and onDismiss"
  - "RenderPopoverProps and Placement types defined and exported"
  - "GlowTargetProps extended with showMessage, highlight, placement, highlightClassName, highlightStyle, renderPopover"
  - "ReleaseGlowProviderProps extended with global renderPopover"
affects:
  - 03-02 (useActiveFeature reads rules.isEligible from FeatureConfig)
  - 03-03 (GlowPopover imports from @floating-ui/react; uses Placement and RenderPopoverProps)
  - 03-04 (GlowTarget consumes new GlowTargetProps fields)
  - 03-05 (public API surface includes all new exports)

# Tech tracking
tech-stack:
  added: ["@floating-ui/react ^0.27.17"]
  patterns: ["Named type imports from react (CSSProperties, ReactNode) — avoids React namespace with esModuleInterop: false"]

key-files:
  created: []
  modified:
    - "packages/react/package.json — added @floating-ui/react to dependencies"
    - "packages/react/src/types.ts — extended FeatureConfig, added RenderPopoverProps, Placement; extended GlowTargetProps and ReleaseGlowProviderProps"
    - "packages/react/src/index.ts — exported RenderPopoverProps and Placement"

key-decisions:
  - "CSSProperties imported as named import rather than React.CSSProperties namespace access — consistent with esModuleInterop: false project convention"

patterns-established:
  - "Phase 3 types live alongside Phase 2 types in the single types.ts file — no splitting; keeps all public interfaces co-located"

# Metrics
duration: 2min
completed: 2026-02-03
---

# Phase 3 Plan 01: Types and Dependency Setup Summary

**@floating-ui/react added as dependency; FeatureConfig extended with rules.isEligible gate; RenderPopoverProps and Placement types defined; GlowTargetProps and ReleaseGlowProviderProps extended for popover and highlight support**

## Performance

- **Duration:** 2 min
- **Started:** 2026-02-03T12:00:09Z
- **Completed:** 2026-02-03T12:02:05Z
- **Tasks:** 3
- **Files modified:** 3

## Accomplishments
- Installed @floating-ui/react 0.27.17 as a regular dependency (not peer/dev) -- the positioning library for Phase 3 popovers
- Extended FeatureConfig with optional `rules.isEligible` function gate and `onDismiss` callback, establishing the eligibility and dismiss hooks that later plans consume
- Defined RenderPopoverProps (title, description, dismiss) and Placement (top/bottom/left/right) types; extended GlowTargetProps with per-target popover and highlight control; added global renderPopover to ReleaseGlowProviderProps

## Task Commits

Each task was committed atomically:

1. **Task 1: Add @floating-ui/react dependency** - `91c3864` (feat)
2. **Task 2: Extend TypeScript types for Phase 3** - `2385333` (feat)
3. **Task 3: Update index.ts exports** - `1e2a263` (feat)

**Plan metadata:** pending (docs commit below)

## Files Created/Modified
- `packages/react/package.json` - Added @floating-ui/react ^0.27.17 to dependencies
- `packages/react/src/types.ts` - Extended FeatureConfig with rules/onDismiss; added RenderPopoverProps and Placement; extended GlowTargetProps and ReleaseGlowProviderProps
- `packages/react/src/index.ts` - Added RenderPopoverProps and Placement to public type exports

## Decisions Made
- CSSProperties imported as a named import (`import type { CSSProperties, ReactNode } from 'react'`) rather than accessed via `React.CSSProperties` -- consistent with the project-wide `esModuleInterop: false` convention established in 01-01.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- All type foundations are in place for 03-02 (useActiveFeature hook reads `rules.isEligible` from FeatureConfig)
- @floating-ui/react is installed and ready for import in 03-03 (GlowPopover)
- GlowTargetProps fields are defined; 03-04 will wire them into the GlowTarget component implementation
- No blockers identified

---
*Phase: 03-eligibility-display-logic*
*Completed: 2026-02-03*
