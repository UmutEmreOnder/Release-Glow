---
phase: 05-critical-fix-dead-code-cleanup
plan: 01
subsystem: ui
tags: [readme, dead-code, cleanup, storage-adapter]

# Dependency graph
requires:
  - phase: 04-documentation-testing
    provides: README written with StorageAdapter contract section; test suite covering exclusion persistence
  - phase: 02-core-provider-target-system
    provides: ExclusionsContext sentinel implementation using 'true'; FeatureConfig in react/types.ts
provides:
  - Corrected StorageAdapter sentinel documentation (README says "true", matches code)
  - Clean @releaseglow/core public API (VERSION only)
  - Clean @releaseglow/react public API (no VERSION re-export)
  - No orphaned files in demo-app
affects: [06-bundlesize-ci, 07-release-checklist]

# Tech tracking
tech-stack:
  added: []
  patterns: []

key-files:
  created: []
  modified:
    - packages/react/README.md
    - packages/core/src/index.ts
    - packages/react/src/index.ts
  deleted:
    - examples/demo-app/src/features.ts

key-decisions:
  - "No new decisions - plan executed exactly as specified"

patterns-established: []

# Metrics
duration: 2min
completed: 2026-02-04
---

# Phase 5 Plan 01: Critical Fix & Dead Code Cleanup Summary

**README sentinel corrected from "1" to "true" to match ExclusionsContext; Phase 1 scaffolding stubs and orphaned demo-app file removed**

## Performance

- **Duration:** 2 min
- **Started:** 2026-02-04T14:11:56Z
- **Completed:** 2026-02-04T14:13:44Z
- **Tasks:** 3
- **Files modified:** 3 (1 deleted, 2 edited)

## Accomplishments

- Fixed release-blocker: StorageAdapter contract in README now documents sentinel value as `"true"`, matching the actual writes in `ExclusionsContext.tsx` (lines 57 and 85). Custom StorageAdapter implementations can now follow the documented contract correctly.
- Removed Phase 1 scaffolding from `@releaseglow/core`: `FeatureConfig` interface, `ReleaseGlowConfig` interface, and `createConfig` function were never consumed. Core now exports only `VERSION`.
- Removed `VERSION` re-export from `@releaseglow/react`: the re-export had zero consumers in the react public API. React owns its own `FeatureConfig` via `types.ts`.
- Deleted `examples/demo-app/src/features.ts`: the file defined a features array that was never imported; `App.tsx` defines features inline.

## Task Commits

Each task was committed atomically:

1. **Task 1: Fix README storage sentinel documentation** - `1a042b2` (fix)
2. **Task 2: Remove dead exports from core and react packages** - `825377e` (feat)
3. **Task 3: Delete orphaned features.ts from demo-app** - `bb8c418` (feat)

**Plan metadata:** (pending docs commit)

## Files Created/Modified

- `packages/react/README.md` - Line 381: sentinel value corrected from `"1"` to `"true"`
- `packages/core/src/index.ts` - Stripped to VERSION-only export (removed 19 lines of scaffolding)
- `packages/react/src/index.ts` - Removed VERSION import and re-export (4 lines removed)
- `examples/demo-app/src/features.ts` - Deleted (orphaned 18-line file)

## Decisions Made

None - followed plan as specified. All three tasks executed exactly as written with no deviations needed.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None. All builds and tests passed on first attempt after each change.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Phase 5 release-blocker is resolved. The README StorageAdapter contract is now accurate.
- Phase 6 (bundle-size CI) and Phase 7 (release checklist) can proceed.
- All 21 tests passing across 4 test files. Full workspace build clean.

---
*Phase: 05-critical-fix-dead-code-cleanup*
*Completed: 2026-02-04*
