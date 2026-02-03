# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-02-02)

**Core value:** Users discover new features exactly where they appear in the UI, see them once, and never see them again after dismissal - no noise, no missed releases.
**Current focus:** Phase 2 - Core Provider & Target System

## Current Position

Phase: 2 of 4 (Core Provider & Target System)
Plan: 1 of 3 complete
Status: In progress
Last activity: 2026-02-03 — Completed 02-01-PLAN.md (types + storage adapter)

Progress: [███░░░░░░░] Phase 1 100% | Phase 2 33% | Overall: ~33% complete

## Performance Metrics

**Velocity:**
- Total plans completed: 4
- Average duration: 3.0 min
- Total execution time: 0.20 hours

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 01-foundation-build-infrastructure | 3 | 10min | 3.3min |
| 02-core-provider-target-system | 1 | 3min | 3.0min |

**Recent Trend:**
- Last 5 plans: 01-01 (3min), 01-02 (4min), 01-03 (3min), 02-01 (3min)
- Trend: Consistent ~3min velocity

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

### Pending Todos

None yet.

### Blockers/Concerns

**Phase 2 In Progress:**
- Plan 02 (ReleaseGlowProvider): Must wire onStorageError prop to LocalStorageAdapter constructor
- Plan 02 (ReleaseGlowProvider): Must defer localStorage reads to useEffect for SSR safety
- Memory leak prevention — all useEffect cleanup functions must disconnect observers and remove listeners
- Stub components in index.ts (ReleaseGlowProvider, GlowTarget) must be replaced in Plans 02 and 03

**Phase 3 Visual Complexity:**
- Portal-based positioning edge cases — getBoundingClientRect may need additional handling for iframes, CSS transforms
- Z-index stacking contexts — Portal to document.body avoids most issues but test thoroughly

## Session Continuity

Last session: 2026-02-03 (phase execution)
Stopped at: Completed 02-01-PLAN.md (types + storage adapter)
Resume file: None
Next: Execute 02-02-PLAN.md (ReleaseGlowProvider implementation)
