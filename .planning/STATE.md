# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-02-02)

**Core value:** Users discover new features exactly where they appear in the UI, see them once, and never see them again after dismissal - no noise, no missed releases.
**Current focus:** Phase 3 - Eligibility & Display Logic

## Current Position

Phase: 3 of 4 (Eligibility & Display Logic) — In progress
Plan: 4 of 5 complete
Status: In progress
Last activity: 2026-02-03 — Completed 03-04-PLAN.md (GlowTarget enhancement)

Progress: [████████░░] Phase 1 100% | Phase 2 100% | Phase 3 80% | Overall: ~75% complete

## Performance Metrics

**Velocity:**
- Total plans completed: 11
- Average duration: 3.2 min
- Total execution time: 0.58 hours

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 01-foundation-build-infrastructure | 3 | 10min | 3.3min |
| 02-core-provider-target-system | 4 | 19min | 4.8min |
| 03-eligibility-display-logic | 4 | 8min | 2.0min |

**Recent Trend:**
- Last 5 plans: 02-04 (8min), 03-01 (2min), 03-02 (2min), 03-03 (2min), 03-04 (2min)
- Trend: Phase 3 pure-auto tasks consistently 2min; 02-04 included human-verify pause

*Updated after each plan completion*

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

- Headless UI (no default styles) — users have design systems; built-in styles create conflicts
- Single package for v0.1 — simpler DX and faster shipping; can extract core later if needed
- Version-scoped exclusion — features evolve; users should see major changes even if dismissed earlier
- localStorage default — works immediately without setup; overrideable for backend persistence
- Target IDs not selectors — React controls component identity; CSS selectors are fragile
- pnpm workspaces over npm/yarn (01-01) — efficient node_modules linking and strict peer dependency handling
- isolatedDeclarations enabled (01-01) — fast .d.ts generation critical for library packages
- esModuleInterop: false (01-01) — library best practice, no synthetic default imports
- Example app uses workspace:* (01-03) — enables hot reload development feedback with local packages
- Changesets public access (01-03) — required for publishing scoped @releaseglow/* packages to npm
- Size-limit per-package (01-03) — core 2KB + react 4.5KB enforces <5KB total constraint with headroom
- React package owns its own FeatureConfig (02-01) — adds targetId; separate from core's stub FeatureConfig
- Removed wildcard re-export of @releaseglow/core (02-01) — react index exports only what it owns
- Provider accepts features[] array (02-01) — simpler DX than nested config object for <100 features
- Split state/dispatch context for Targets (02-02) — dispatch consumers never re-render on target Map changes
- useMemo-stabilized adapter in ExclusionsProvider (02-02) — inline creation causes infinite useEffect loop
- Declare process.env.NODE_ENV locally per-file (02-02) — avoids @types/node in browser library
- GlowTarget uses display:contents wrapper div (02-03) — captures ref without affecting flex/grid layouts
- index.ts exports components via direct paths not barrel (02-03) — explicit origins, avoids parallel-edit ambiguity
- Demo app removes SVG/CSS imports, uses styled span for vite-logo target (02-04) — assets absent from demo; keeps app self-contained and build-passing
- CSSProperties as named import not React.CSSProperties (03-01) — consistent with esModuleInterop: false convention
- renderPopover accepted as _renderPopover in ReleaseGlowProvider (03-02) — not wired until Plan 04 creates RenderPopoverContext
- useActiveFeatureContext internal-only, not in public index.ts (03-02) — public dismiss API is useGlowDismiss in Plan 05
- GlowPopover internal-only, not in public index.ts (03-03) — consumed by GlowTarget via direct import in Plan 04
- GlowPopover dismiss flows through setIsOpen(false) → onOpenChange → onDismiss (03-03) — single dismiss path for ESC, click-outside, and user close button
- strategy: 'fixed' required for portal-rendered popover (03-03) — document.body has no positioned ancestor
- RenderPopoverProvider nested inside ActiveFeatureProvider (03-04) — matches data-flow direction; GlowTarget reads both contexts independently
- GlowTarget highlight wrapper shares the ref div with target registration (03-04) — single DOM node toggles between display:contents (inactive) and real box (active + highlight)
- showPopover gates on ref.current (03-04) — prevents positioning against null on first render; re-render after useEffect populates ref

### Pending Todos

None yet.

### Blockers/Concerns

**Phase 2 Complete — no open blockers.**

**Phase 3 Visual Complexity:**
- Portal-based positioning edge cases — getBoundingClientRect may need additional handling for iframes, CSS transforms
- Z-index stacking contexts — Portal to document.body avoids most issues but test thoroughly
- Target registry is populated; useGlowTargets() returns live Map<string, HTMLElement> for overlay positioning

## Session Continuity

Last session: 2026-02-03T12:16:44Z (phase execution)
Stopped at: Completed 03-04-PLAN.md (GlowTarget enhancement) — Phase 3 in progress (4/5 plans)
Resume file: None
Next: 03-05-PLAN.md (useGlowDismiss hook — public dismiss API)
