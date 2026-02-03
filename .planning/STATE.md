# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-02-02)

**Core value:** Users discover new features exactly where they appear in the UI, see them once, and never see them again after dismissal - no noise, no missed releases.
**Current focus:** Phase 2 - Core Provider & Target System

## Current Position

Phase: 2 of 4 (Core Provider & Target System) — COMPLETE
Plan: 3 of 3 complete
Status: Phase 2 complete
Last activity: 2026-02-03 — Completed 02-03-PLAN.md (GlowTarget component)

Progress: [██████░░░░] Phase 1 100% | Phase 2 100% | Overall: ~50% complete

## Performance Metrics

**Velocity:**
- Total plans completed: 6
- Average duration: 3.3 min
- Total execution time: 0.33 hours

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 01-foundation-build-infrastructure | 3 | 10min | 3.3min |
| 02-core-provider-target-system | 3 | 11min | 3.7min |

**Recent Trend:**
- Last 5 plans: 01-03 (3min), 02-01 (3min), 02-02 (4min), 02-03 (4min)
- Trend: Consistent ~3-4min velocity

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

### Pending Todos

None yet.

### Blockers/Concerns

**Phase 2 Complete — no open blockers.**

**Phase 3 Visual Complexity:**
- Portal-based positioning edge cases — getBoundingClientRect may need additional handling for iframes, CSS transforms
- Z-index stacking contexts — Portal to document.body avoids most issues but test thoroughly
- Target registry is populated; useGlowTargets() returns live Map<string, HTMLElement> for overlay positioning

## Session Continuity

Last session: 2026-02-03 (phase execution)
Stopped at: Completed 02-03-PLAN.md (GlowTarget component) — Phase 2 complete
Resume file: None
Next: Phase 3 (overlay positioning and visual layer)
