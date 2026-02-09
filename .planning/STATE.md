# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-02-02)

**Core value:** Users discover new features exactly where they appear in the UI, see them once, and never see them again after dismissal - no noise, no missed releases.
**Current focus:** Phase 7 - Public API Documentation — Complete

## Current Position

Phase: 7 of 7 (Public API Documentation) — Complete
Plan: 1 of 1
Status: Phase 7 complete - milestone ready for sign-off
Last activity: 2026-02-09 — Completed 07-01 (clean public API surface and complete API Reference)

Progress: [██████████████████████] Phase 1 100% | Phase 2 100% | Phase 3 100% | Phase 4 100% | Phase 5 100% | Phase 6 100% | Phase 7 100% | Overall: 100% complete

## Performance Metrics

**Velocity:**
- Total plans completed: 19
- Average duration: 3.0 min
- Total execution time: 0.97 hours

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 01-foundation-build-infrastructure | 3 | 10min | 3.3min |
| 02-core-provider-target-system | 4 | 19min | 4.8min |
| 03-eligibility-display-logic | 5 | 12min | 2.4min |
| 04-documentation-testing | 4 | 14min | 3.5min |
| 05-critical-fix-dead-code-cleanup | 1 | 2min | 2min |
| 06-ondismiss-double-fire-fix-test-coverage | 1 | 3min | 3min |
| 07-public-api-documentation | 1 | 2min | 2min |

**Recent Trend:**
- Last 5 plans: 04-04 (5min), 05-01 (2min), 06-01 (3min), 07-01 (2min)
- Trend: Documentation and fix plans consistently under 3min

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
- GlowPopover dismiss flows through context.onOpenChange(false) → onDismiss → setIsOpen(false) (03-03, corrected 06-01) — single dismiss path for ESC, click-outside, and user close button; setIsOpen alone does not trigger onOpenChange
- strategy: 'fixed' required for portal-rendered popover (03-03) — document.body has no positioned ancestor
- RenderPopoverProvider nested inside ActiveFeatureProvider (03-04) — matches data-flow direction; GlowTarget reads both contexts independently
- GlowTarget highlight wrapper shares the ref div with target registration (03-04) — single DOM node toggles between display:contents (inactive) and real box (active + highlight)
- showPopover gates on ref.current (03-04) — prevents positioning against null on first render; re-render after useEffect populates ref
- useGlowDismiss is the sole public dismiss API (03-05) — useActiveFeature and useActiveFeatureContext remain internal; shields consumers from context shape
- dismissCallback calls onDismiss() before setIsOpen(false) (03-05) — exclusion must persist before UI closes; ESC/click-outside already had correct ordering via onOpenChange
- README section order locked per CONTEXT.md (04-01) — Mental Model before code, Customization before API Reference, Persistence Deep-Dive before FAQ
- All README examples TypeScript-only (04-01) — no JS variants; consistent with library target audience
- Per-package vitest.config.ts not root projects config (04-02) — preserves Turborepo task caching for test runs
- globals: false in vitest config (04-02) — explicit imports align with esModuleInterop: false; consistent with rest of codebase
- Explicit return types on renderWithProvider/renderHookWithProvider (04-02) — isolatedDeclarations requires all exported declarations to have portable types
- TargetsReader snapshot harness over renderHook (04-03) — renderHook stale state after async context updates; render-time assignment to mutable object gives assertions the live Map
- Dismiss button scoped via parentElement + within (04-03) — portal popovers from prior tests persist in document.body; getByText is ambiguous without subtree scoping
- afterEach(cleanup) required for portal leak isolation (04-04) — createPortal appends outside render container; RTL auto-cleanup misses portal siblings
- Storage.prototype.setItem spy over localStorage instance override (04-04) — jsdom Storage does not honour Object.defineProperty or vi.spyOn on the instance; prototype is the dispatch target
- DOMException normalised to Error in LocalStorageAdapter (04-04) — jsdom DOMException does not extend Error; onError callback was silently dropped; production browsers unaffected
- fireEvent.pointerDown for floating-ui outsidePress (04-04) — useDismiss defaults outsidePressEvent to pointerdown, not mousedown
- core exports VERSION only (05-01) — Phase 1 scaffolding (createConfig, ReleaseGlowConfig, FeatureConfig) removed; react owns its own FeatureConfig
- VERSION not re-exported from react (05-01) — zero consumers in public API; core VERSION still available via direct @releaseglow/core import
- dismissCallback routes through context.onOpenChange(false) not setIsOpen(false) (06-01) — floating-ui onOpenChange is only invoked by interaction hooks, not raw state updates; context.onOpenChange(false) is the correct entry point for programmatic dismiss, unifying all three paths
- Dynamic isEligible test renders own ReleaseGlowProvider (06-01) — features array must be recreated on each state change to capture fresh closure; renderWithProvider wraps once and does not re-create the provider
- Removed internal hooks from public API (07-01) — useGlowTargets, useTargetsDispatch, useGlowExclusions, useFeatures now internal-only; prevents consumers from depending on implementation details
- Type props reference their components (07-01) — ReleaseGlowProviderProps and GlowTargetProps entries are minimal references pointing to component sections, avoiding props table duplication
- 1:1 export-to-documentation mapping (07-01) — every named export in index.ts has a corresponding ### heading in README API Reference

### Pending Todos

None yet.

### Blockers/Concerns

None - all phases complete.

### Quick Tasks Completed

| # | Description | Date | Commit | Directory |
|---|-------------|------|--------|-----------|
| 1 | Add experimental project warning to README | 2026-02-09 | 1ff1225 | [1-add-experimental-project-warning-to-read](./quick/1-add-experimental-project-warning-to-read/) |

## Session Continuity

Last session: 2026-02-09T20:33:52Z
Stopped at: Completed quick task 1: Add experimental project warning to README
Resume file: None
Next: Milestone complete - ready for v0.1 sign-off (`/gsd:complete-milestone`)
