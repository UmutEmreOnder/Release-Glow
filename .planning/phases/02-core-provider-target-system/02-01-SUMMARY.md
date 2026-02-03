---
phase: 02-core-provider-target-system
plan: 01
subsystem: ui
tags: [react, typescript, localstorage, storage-adapter, provider]

# Dependency graph
requires:
  - phase: 01-foundation-build-infrastructure
    provides: "Monorepo setup, tsdown build pipeline, @releaseglow/core and @releaseglow/react packages, size-limit enforcement"
provides:
  - "FeatureConfig, StorageAdapter, ReleaseGlowProviderProps, GlowTargetProps public types"
  - "StorageAdapter Promise-based interface for pluggable persistence backends"
  - "LocalStorageAdapter with QuotaExceededError/SecurityError fallback to in-memory Map"
  - "Stub ReleaseGlowProvider and GlowTarget components (shells for Plan 02/03)"
affects:
  - "02-02: ReleaseGlowProvider implementation (consumes types and LocalStorageAdapter)"
  - "02-03: GlowTarget implementation (consumes GlowTargetProps)"
  - "03-overlay-rendering: Will consume exclusion state from provider"

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "StorageAdapter interface pattern: Promise-based abstraction over sync localStorage enabling async backend swap-in"
    - "Permanent fallback flag: Single useFallback boolean switches LocalStorageAdapter to in-memory Map on first error, never retries localStorage"
    - "Barrel exports via storage/index.ts: Re-exports from sub-modules for clean import paths"

key-files:
  created:
    - "packages/react/src/types.ts"
    - "packages/react/src/storage/StorageAdapter.ts"
    - "packages/react/src/storage/LocalStorageAdapter.ts"
    - "packages/react/src/storage/index.ts"
  modified:
    - "packages/react/src/index.ts"
    - "examples/demo-app/src/App.tsx"

key-decisions:
  - "React package owns its own FeatureConfig (with targetId) separate from core's FeatureConfig -- react types are richer and provider-specific"
  - "Removed wildcard re-export of @releaseglow/core from react index -- react package exports only what it owns, plus VERSION"
  - "Provider accepts features[] array directly rather than config object -- simpler API per CONTEXT.md array preference"

patterns-established:
  - "StorageAdapter interface: Promise-based getItem/setItem/removeItem for async backend support"
  - "LocalStorageAdapter fallback: try-catch on every operation, permanent switch to Map on first error"
  - "Type-only exports: Internal types (TargetsContextValue, ExclusionsContextValue) live in types.ts but are not exported from index.ts"

# Metrics
duration: 3min
completed: 2026-02-03
---

# Phase 2 Plan 01: Types and Storage Adapter Summary

**Promise-based StorageAdapter interface with LocalStorageAdapter implementing try-catch fallback to in-memory Map, plus public FeatureConfig/Provider/Target types for the react package**

## Performance

- **Duration:** 3 min
- **Started:** 2026-02-03T00:41:47Z
- **Completed:** 2026-02-03T00:44:26Z
- **Tasks:** 3
- **Files modified:** 6 (4 created, 2 modified)

## Accomplishments

- Established all public API types: FeatureConfig (with targetId), StorageAdapter, ReleaseGlowProviderProps, GlowTargetProps
- Implemented LocalStorageAdapter with try-catch on every localStorage operation and permanent in-memory fallback on QuotaExceededError or SecurityError
- Updated package exports to surface types and LocalStorageAdapter; aligned demo-app to new provider API shape

## Task Commits

Each task was committed atomically:

1. **Task 1: Create public types** - `3fae81c` (feat)
2. **Task 2: Create StorageAdapter interface and LocalStorageAdapter** - `b1405ca` (feat)
3. **Task 3: Update package exports** - `bf56748` (feat)

**Plan metadata:** (pending -- committed below)

## Files Created/Modified

- `packages/react/src/types.ts` - All public and internal types: FeatureConfig, StorageAdapter, ReleaseGlowProviderProps, GlowTargetProps, TargetsContextValue, ExclusionsContextValue
- `packages/react/src/storage/StorageAdapter.ts` - Re-exports StorageAdapter interface from types for standalone import path
- `packages/react/src/storage/LocalStorageAdapter.ts` - localStorage wrapper with in-memory fallback; onError callback for consumer notification
- `packages/react/src/storage/index.ts` - Barrel export for storage sub-module
- `packages/react/src/index.ts` - Updated to export Phase 2 types and LocalStorageAdapter; stub provider/target components
- `examples/demo-app/src/App.tsx` - Aligned to new features[] prop and FeatureConfig type (deviation fix)

## Decisions Made

- React package defines its own FeatureConfig with `targetId` field, separate from core's FeatureConfig. The react-layer types are provider-specific and richer; core's stub types remain for Phase 1 build verification.
- Removed `export * from '@releaseglow/core'` from react index. The react package now explicitly exports only what it owns (types, LocalStorageAdapter, VERSION, stub components). This prevents leaking core internals and makes the public API explicit.
- Provider accepts `features: FeatureConfig[]` directly rather than a nested config object. Simpler consumer API; aligns with CONTEXT.md array preference and RESEARCH.md recommendation for <100 features.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Updated demo-app App.tsx to match new provider API**

- **Found during:** Task 3 (Update package exports)
- **Issue:** Plan's new index.ts removed `export * from '@releaseglow/core'` (which provided `ReleaseGlowConfig`) and changed the provider signature from `config: ReleaseGlowConfig` to `features: FeatureConfig[]`. The demo-app still used the old API and would fail type-check and build.
- **Fix:** Replaced `ReleaseGlowConfig` import with `FeatureConfig`, changed `config` prop to `features` prop, added `targetId` to the feature definition in App.tsx.
- **Files modified:** `examples/demo-app/src/App.tsx`
- **Verification:** `pnpm turbo build` passes for all packages including demo-app
- **Committed in:** `bf56748` (Task 3 commit)

---

**Total deviations:** 1 auto-fixed (1 blocking)
**Impact on plan:** Necessary consequence of the provider API change specified in the plan. Demo-app must consume the new API to build.

## Issues Encountered

None -- all tasks executed smoothly. Size-limit check showed react package grew from 71B to 272B (LocalStorageAdapter class) but remains far under the 4.5KB limit.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Types and storage infrastructure are in place for Plan 02 (ReleaseGlowProvider implementation) and Plan 03 (GlowTarget)
- Stub components in index.ts will be replaced with real implementations in Plans 02 and 03
- SSR hydration concern from STATE.md still applies: Plan 02 must defer localStorage reads to useEffect
- LocalStorageAdapter's onError callback should be wired to ReleaseGlowProviderProps.onStorageError in Plan 02

---
*Phase: 02-core-provider-target-system*
*Completed: 2026-02-03*
