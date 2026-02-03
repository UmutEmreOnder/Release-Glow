---
phase: 03-eligibility-display-logic
plan: 02
subsystem: ui
tags: [react, context, hooks, eligibility, active-feature]

# Dependency graph
requires:
  - phase: 03-eligibility-display-logic plan 01
    provides: Extended types (rules.isEligible, onDismiss, RenderPopoverProps, Placement) and @floating-ui/react dependency
  - phase: 02-core-provider-target-system
    provides: FeaturesContext, TargetsContext, ExclusionsContext with isLoaded, markExcluded
provides:
  - useActiveFeature hook: derives single active feature from features/targets/exclusions intersection
  - ActiveFeatureContext: exposes activeFeature and dismissFeature to the tree
  - ActiveFeatureProvider wired into ReleaseGlowProvider nesting
affects: [03-03 GlowPopover, 03-04 GlowTarget updates, 03-05 useGlowDismiss]

# Tech tracking
tech-stack:
  added: []
  patterns: [useMemo-based derivation from multiple contexts, context-guarded dismiss dispatch, underscore-prefix for accepted-but-not-yet-wired props]

key-files:
  created:
    - packages/react/src/hooks/useActiveFeature.ts
    - packages/react/src/contexts/ActiveFeatureContext.tsx
  modified:
    - packages/react/src/components/ReleaseGlowProvider.tsx
    - packages/react/src/contexts/index.ts

key-decisions:
  - "renderPopover destructured with _renderPopover prefix — accepted by ReleaseGlowProvider but not wired until Plan 04 creates RenderPopoverContext"
  - "useActiveFeatureContext kept internal-only (not in public index.ts) — public dismiss API is useGlowDismiss in Plan 05"

patterns-established:
  - "Active feature derivation in a single hook (useActiveFeature) consumed by one context provider — prevents per-target race conditions (anti-pattern from RESEARCH)"
  - "isLoaded gate before any feature selection — prevents flash of previously dismissed feature on storage hydration"
  - "dismissFeature guards on activeFeature?.id match — no-op for stale or non-active feature IDs"

# Metrics
duration: 2min
completed: 2026-02-03
---

# Phase 3 Plan 02: Active Feature Derivation Summary

**useActiveFeature hook and ActiveFeatureContext deliver single-source-of-truth active feature derivation with isLoaded flash guard and markExcluded + onDismiss dismiss dispatch**

## Performance

- **Duration:** 2 min
- **Started:** 2026-02-03T12:04:58Z
- **Completed:** 2026-02-03T12:07:05Z
- **Tasks:** 3
- **Files modified:** 4

## Accomplishments

- useActiveFeature hook iterates features[] in priority order, applying ELIG-02 (target mounted), ELIG-03 (not excluded), ELIG-04 (custom rules.isEligible), with isLoaded guard preventing flash of dismissed features
- ActiveFeatureContext exposes the derived active feature and a dismissFeature function that calls both markExcluded (persistence) and onDismiss (app callback), guarded to only act on the currently active feature
- ActiveFeatureProvider correctly nested inside ExclusionsProvider in ReleaseGlowProvider, establishing the required context dependency chain (Features > Targets > Exclusions > ActiveFeature)

## Task Commits

Each task was committed atomically:

1. **Task 1: Create useActiveFeature hook** - `dce6cbd` (feat)
2. **Task 2: Create ActiveFeatureContext** - `eec2a25` (feat)
3. **Task 3: Wire ActiveFeatureProvider into ReleaseGlowProvider** - `4662d30` (feat)

**Plan metadata:** (pending)

## Files Created/Modified

- `packages/react/src/hooks/useActiveFeature.ts` - Hook that derives first eligible feature via useMemo over features, targets, exclusions; returns null until isLoaded
- `packages/react/src/contexts/ActiveFeatureContext.tsx` - Context provider with activeFeature value and dismissFeature dispatch; useActiveFeatureContext hook for consumers
- `packages/react/src/components/ReleaseGlowProvider.tsx` - Added ActiveFeatureProvider wrapping, imported from contexts; accepts renderPopover prop (stored for Plan 04)
- `packages/react/src/contexts/index.ts` - Added export of ActiveFeatureProvider and useActiveFeatureContext

## Decisions Made

- `renderPopover` is destructured as `_renderPopover` in ReleaseGlowProvider to signal it is accepted but not yet consumed. Plan 04 will create RenderPopoverContext to thread it down to GlowTarget.
- `useActiveFeatureContext` is exported from `contexts/index.ts` for internal consumption (Plan 03-03, 03-05) but is NOT re-exported from the package's public `index.ts`. The public dismiss surface is `useGlowDismiss` (Plan 05).

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Active feature derivation is complete and type-checked. Plan 03-03 (GlowPopover) can read the active feature and target element from context to begin Portal-based rendering.
- Plan 03-04 (GlowTarget updates) will compare its targetId against activeFeature.targetId to conditionally render popover and highlight.
- Plan 03-05 (useGlowDismiss) will consume useActiveFeatureContext to expose the public dismiss hook.
- No blockers. All three upstream contexts (Features, Targets, Exclusions) are stable and unchanged.

---
*Phase: 03-eligibility-display-logic*
*Completed: 2026-02-03*
