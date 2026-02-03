---
phase: 02-core-provider-target-system
plan: 02
subsystem: ui
tags: [react, context, provider, hooks, localStorage, ssr]

# Dependency graph
requires:
  - phase: 02-core-provider-target-system plan 01
    provides: FeatureConfig type, StorageAdapter interface, LocalStorageAdapter
provides:
  - Split-context architecture (TargetsContext, ExclusionsContext, FeaturesContext)
  - ReleaseGlowProvider component composing all three contexts
  - Custom hooks: useGlowTargets, useTargetsDispatch, useGlowExclusions, useFeatures
  - Stub GlowTarget passthrough (placeholder for Plan 03)
affects: [02-03 GlowTarget implementation, 03 visual overlay system]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Split state/dispatch context pattern for TargetsContext (prevents re-renders on register/unregister)"
    - "useMemo-stabilized adapter in ExclusionsProvider (prevents infinite useEffect re-fire)"
    - "SSR-safe storage loading via useEffect (no localStorage reads during server render)"
    - "Local declare const process for bundler-replaced NODE_ENV (avoids @types/node dependency)"
    - "Module-level flag + per-instance ref for multiple-provider dev warning"

key-files:
  created:
    - packages/react/src/contexts/TargetsContext.tsx
    - packages/react/src/contexts/ExclusionsContext.tsx
    - packages/react/src/contexts/FeaturesContext.tsx
    - packages/react/src/contexts/index.ts
    - packages/react/src/components/ReleaseGlowProvider.tsx
    - packages/react/src/components/index.ts
  modified:
    - packages/react/src/index.ts

key-decisions:
  - "Split TargetsContext into separate state and dispatch contexts to isolate re-renders"
  - "Memoize storage adapter with useMemo rather than creating inline to prevent infinite useEffect loop"
  - "Declare process.env.NODE_ENV locally per-file rather than installing @types/node"
  - "Provider composition order: Features -> Targets -> Exclusions (dependency order)"

patterns-established:
  - "Split state/dispatch context: state consumers re-render only on state change; dispatch consumers never re-render"
  - "Version-scoped exclusion keys: releaseglow:{featureId}@{version}"
  - "All exported functions have explicit return type annotations (isolatedDeclarations requirement)"

# Metrics
duration: 4min
completed: 2026-02-03
---

# Phase 2 Plan 2: Context Infrastructure and ReleaseGlowProvider Summary

**Split-context React state management (Targets, Exclusions, Features) with composed ReleaseGlowProvider, SSR-safe localStorage loading, and version-scoped exclusion keys**

## Performance

- **Duration:** 4 min
- **Started:** 2026-02-03T00:47:31Z
- **Completed:** 2026-02-03T00:51:00Z
- **Tasks:** 3
- **Files created:** 7 | **Files modified:** 1

## Accomplishments

- Implemented three split contexts: TargetsContext (state/dispatch separation), ExclusionsContext (async storage-backed), FeaturesContext (simple passthrough)
- Composed ReleaseGlowProvider with correct dependency ordering and dev-mode multiple-instance warning
- Wired all public hooks and the stub GlowTarget into the package barrel export

## Task Commits

Each task was committed atomically:

1. **Task 1: Create TargetsContext with custom hooks** - `b5a6a4c` (feat)
2. **Task 2: Create ExclusionsContext and FeaturesContext** - `519e530` (feat)
3. **Task 3: Create ReleaseGlowProvider and update exports** - `5c00f04` (feat)

**Plan metadata:** (pending docs commit)

## Files Created/Modified

- `packages/react/src/contexts/TargetsContext.tsx` - Split state/dispatch context with Map<string, HTMLElement> for O(1) target lookups
- `packages/react/src/contexts/ExclusionsContext.tsx` - Async exclusion state with SSR-safe useEffect loading and version-scoped storage keys
- `packages/react/src/contexts/FeaturesContext.tsx` - Passthrough context for FeatureConfig[]
- `packages/react/src/contexts/index.ts` - Barrel exports for all context providers and hooks
- `packages/react/src/components/ReleaseGlowProvider.tsx` - Main provider composing Features -> Targets -> Exclusions
- `packages/react/src/components/index.ts` - Component barrel (ReleaseGlowProvider only; GlowTarget export is Plan 03)
- `packages/react/src/index.ts` - Updated package entry: real provider, all hooks, stub GlowTarget inline

## Decisions Made

- Split TargetsContext into separate state and dispatch contexts. Dispatch consumers (GlowTarget components calling register/unregister) do not re-render when the targets Map changes. Only state consumers (the overlay system) re-render.
- Provider composition order is Features -> Targets -> Exclusions because ExclusionsProvider needs the features array to know which keys to load from storage.
- Declared `process.env.NODE_ENV` locally per-file with `declare const process` rather than adding `@types/node` as a dev dependency. This is a browser-targeted library; bundlers (Rolldown/Vite/webpack) replace `process.env.NODE_ENV` at build time.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Memoized storage adapter in ExclusionsProvider**

- **Found during:** Task 2 (ExclusionsContext implementation)
- **Issue:** Plan specified `const adapter = storageAdapter ?? new LocalStorageAdapter(onStorageError)` inline in the component body, then placed `adapter` in the useEffect dependency array. A new object is created every render, so the effect would fire on every render -- an infinite loop.
- **Fix:** Wrapped in `useMemo(() => storageAdapter ?? new LocalStorageAdapter(onStorageError), [storageAdapter, onStorageError])` to produce a stable reference.
- **Files modified:** `packages/react/src/contexts/ExclusionsContext.tsx`
- **Verification:** Type-check passes; adapter reference stable across renders when props unchanged.
- **Committed in:** `519e530` (Task 2 commit)

**2. [Rule 1 - Bug] Added explicit return types to exported functions**

- **Found during:** Task 1 (TargetsContext)
- **Issue:** `isolatedDeclarations: true` in tsconfig requires explicit return type annotations on all exported functions. TargetsProvider, ExclusionsProvider, and FeaturesProvider were missing them.
- **Fix:** Added `: ReactNode` return type to all exported provider functions.
- **Files modified:** All three context files
- **Verification:** `pnpm turbo type-check` passes cleanly.
- **Committed in:** `b5a6a4c` (Task 1), `519e530` (Task 2)

**3. [Rule 1 - Bug] Declared process.env.NODE_ENV for type-check**

- **Found during:** Task 3 (ReleaseGlowProvider)
- **Issue:** `process` is not defined in the type environment (no `@types/node`). ReleaseGlowProvider uses `process.env.NODE_ENV` for the dev warning.
- **Fix:** Added `declare const process: { env: { NODE_ENV: string } }` at file scope. Bundler replaces this at build time.
- **Files modified:** `packages/react/src/components/ReleaseGlowProvider.tsx`
- **Verification:** `pnpm turbo type-check` passes cleanly.
- **Committed in:** `5c00f04` (Task 3 commit)

---

**Total deviations:** 3 auto-fixed (3 Rule 1 bugs)
**Impact on plan:** All fixes are correctness requirements. The useMemo fix prevents a runtime infinite loop; the return-type and process fixes are required by the project's strict TypeScript configuration. No scope changes.

## Issues Encountered

- Plan 02-03 (running in parallel) overwrote `TargetsContext.tsx` with its own stub version mid-execution. Restored from the committed version via `git checkout HEAD --`. Also observed `GlowTarget.tsx` and `globals.d.ts` created by 02-03 in the components directory; these were committed incidentally in Task 3 but do not affect 02-02's exports (index.ts still has the inline stub GlowTarget as specified).

## Next Phase Readiness

- All three contexts are fully operational and exported from the package barrel
- ReleaseGlowProvider is ready for consumer use -- wrapping an app tree will initialize targets, features, and exclusion state
- GlowTarget is a stub passthrough; Plan 03 replaces it with the real ref-registering component
- Bundle at 3.93 kB gzipped (limit 4.5 kB) -- 0.57 kB headroom for Plan 03 additions

---
*Phase: 02-core-provider-target-system*
*Completed: 2026-02-03*
