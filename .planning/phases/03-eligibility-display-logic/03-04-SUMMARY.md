---
phase: 03-eligibility-display-logic
plan: 04
subsystem: ui
tags: [react, context, render-prop, portal, floating-ui, highlight]

# Dependency graph
requires:
  - phase: 03-eligibility-display-logic plan 01
    provides: types (GlowTargetProps, RenderPopoverProps, Placement), @floating-ui/react dependency
  - phase: 03-eligibility-display-logic plan 02
    provides: useActiveFeature hook, ActiveFeatureContext with activeFeature + dismissFeature
  - phase: 03-eligibility-display-logic plan 03
    provides: GlowPopover portal component with floating-ui positioning and useDismiss
provides:
  - RenderPopoverContext: global renderPopover function passed from Provider to all GlowTargets
  - Enhanced GlowTarget: conditional highlight wrapper (visible box when active, display:contents when not) and conditional GlowPopover rendering
  - Per-target renderPopover override of global default
affects:
  - 03-05 (useGlowDismiss hook — reads from ActiveFeatureContext, same dismiss path GlowTarget uses)
  - Phase 4 (integration/demo — GlowTarget is now fully wired for display)

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Context override pattern: per-component prop ?? global context value (renderPopover)"
    - "Conditional display mode: display:contents when inactive, real box when highlighted"
    - "Fragment-based sibling rendering: highlight wrapper and portal popover as JSX siblings"

key-files:
  created:
    - packages/react/src/contexts/RenderPopoverContext.tsx
  modified:
    - packages/react/src/components/GlowTarget.tsx
    - packages/react/src/components/ReleaseGlowProvider.tsx
    - packages/react/src/contexts/index.ts

key-decisions:
  - "RenderPopoverProvider nested innermost (inside ActiveFeatureProvider) — GlowTarget reads both contexts; ordering does not affect reads but matches data-flow direction"
  - "Highlight wrapper shares the ref div with target registration — single DOM node captures ref, conditionally styled as box or display:contents"
  - "showPopover gates on ref.current existence — prevents positioning errors on first render before useEffect registers the element"

patterns-established:
  - "Per-target override of global context: renderPopoverProp ?? globalRenderPopover"
  - "display:contents toggle: style prop swaps between { display: 'contents' } and user highlightStyle based on isActive && highlight"

# Metrics
duration: 2min
completed: 2026-02-03
---

# Phase 3 Plan 04: GlowTarget Enhancement Summary

**GlowTarget wired to ActiveFeatureContext for conditional highlight border and GlowPopover rendering, with RenderPopoverContext enabling global/per-target renderPopover override**

## Performance

- **Duration:** 2 min
- **Started:** 2026-02-03T12:14:38Z
- **Completed:** 2026-02-03T12:16:44Z
- **Tasks:** 3
- **Files modified:** 4 (1 created, 3 modified)

## Accomplishments

- Created RenderPopoverContext: passes global renderPopover from Provider to all GlowTargets via context, with a non-throwing hook for graceful undefined handling
- Wired RenderPopoverProvider into ReleaseGlowProvider, replacing the unused `_renderPopover` placeholder from Plan 03-02
- Enhanced GlowTarget: reads activeFeature from context, conditionally renders a visible highlight wrapper (real box with user styles) when active, and conditionally renders GlowPopover as a portal sibling when active and showMessage is true

## Task Commits

Each task was committed atomically:

1. **Task 1: Create RenderPopoverContext** - `1b604e2` (feat)
2. **Task 2: Wire RenderPopoverContext into ReleaseGlowProvider** - `6d0f51e` (feat)
3. **Task 3: Enhance GlowTarget with highlight and popover** - `bbb636a` (feat)

**Plan metadata:** (pending — docs commit below)

## Files Created/Modified

- `packages/react/src/contexts/RenderPopoverContext.tsx` - Global renderPopover context provider and useRenderPopover hook
- `packages/react/src/contexts/index.ts` - Added export for RenderPopoverProvider and useRenderPopover
- `packages/react/src/components/ReleaseGlowProvider.tsx` - Imported and nested RenderPopoverProvider, wired renderPopover prop (was previously an unused placeholder)
- `packages/react/src/components/GlowTarget.tsx` - Full enhancement: target registration preserved, added highlight wrapper toggle, GlowPopover conditional render, per-target renderPopover override

## Decisions Made

- RenderPopoverProvider is nested inside ActiveFeatureProvider. GlowTarget reads both contexts independently; nesting order matches the data-flow direction (Provider produces renderPopover, ActiveFeature produces the active feature).
- The highlight wrapper and the ref-capturing div are the same element. When active with highlight=true, it renders as a real box with user-provided className/style. When not highlighted, it falls back to `display: contents` for layout neutrality. This avoids adding an extra DOM node.
- `showPopover` gates on `ref.current` existing. On the initial render before useEffect runs, ref.current is null. The popover must not attempt to position against a null element. React will re-render after the effect registers the target, at which point ref.current is populated and the popover renders.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## Next Phase Readiness

- GlowTarget is fully wired: highlight and popover render when a feature is active
- dismissFeature is called through GlowPopover's onDismiss callback, which flows through markExcluded + onDismiss (established in 03-02)
- Plan 03-05 (useGlowDismiss hook) can proceed: it reads from the same ActiveFeatureContext.dismissFeature that GlowTarget uses
- No blockers

---
*Phase: 03-eligibility-display-logic*
*Completed: 2026-02-03*
