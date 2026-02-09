# Roadmap: ReleaseGlow

## Overview

ReleaseGlow v0.1 delivers a production-ready React library for contextual feature highlighting in four phases. Starting with build infrastructure that ensures minimal bundle size and correct TypeScript types, we progress through provider-based architecture with target registration, add eligibility checking and overlay rendering, then complete with documentation and comprehensive testing. Each phase delivers a verifiable capability that builds toward the core value: users discover new features exactly where they appear in the UI.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: Foundation & Build Infrastructure** - Project scaffolding, build tooling, and distribution setup
- [x] **Phase 2: Core Provider & Target System** - Provider-based architecture with target registration and persistence
- [x] **Phase 3: Eligibility & Display Logic** - Feature eligibility checking and overlay rendering
- [x] **Phase 4: Documentation & Testing** - README, unit tests, and examples
- [x] **Phase 5: Critical Fix & Dead Code Cleanup** - README sentinel fix, orphaned exports and dead file removal
- [x] **Phase 6: onDismiss Double-Fire Fix & Test Coverage** - Bug fix and missing test coverage for dismiss path and GlowTarget props
- [x] **Phase 7: Public API Documentation** - Document all public hooks in README API Reference

## Phase Details

### Phase 1: Foundation & Build Infrastructure
**Goal**: Project can be built, type-checked, bundled under 5KB gzipped, and published to npm
**Depends on**: Nothing (first phase)
**Requirements**: ARCH-03, ARCH-04, DIST-01, DIST-02, DIST-03, DIST-04
**Success Criteria** (what must be TRUE):
  1. Developer can run build and produce ESM + CJS bundles with TypeScript declarations
  2. React and react-dom are NOT bundled in dist output (peer dependencies only)
  3. Package can be installed via npm and TypeScript types are automatically available
  4. Build output is under 5KB gzipped (verified via size-limit)
**Plans**: 3 plans

Plans:
- [x] 01-01-PLAN.md — Monorepo root setup (pnpm workspaces, Turborepo, base TypeScript)
- [x] 01-02-PLAN.md — Package scaffolding (@releaseglow/core + @releaseglow/react with dual format builds)
- [x] 01-03-PLAN.md — Development environment (example app, changesets, size-limit enforcement)

### Phase 2: Core Provider & Target System
**Goal**: Features can be defined in config and UI targets can register/unregister with the provider
**Depends on**: Phase 1
**Requirements**: ARCH-01, ARCH-02, TARGET-01, TARGET-02, TARGET-03, TARGET-04, PERSIST-01, PERSIST-02, PERSIST-03, PERSIST-04, PERSIST-05
**Success Criteria** (what must be TRUE):
  1. Developer can wrap app root with ReleaseGlowProvider and pass features config
  2. Developer can wrap UI components with GlowTarget using target IDs
  3. Provider tracks which targets are currently mounted (registry updates on mount/unmount)
  4. User dismissals are persisted to localStorage with version-scoped keys (featureId@version)
  5. If localStorage fails (QuotaExceededError), fallback to in-memory storage works without errors
**Plans**: 4 plans

Plans:
- [x] 02-01-PLAN.md — Types and storage adapter (StorageAdapter interface, LocalStorageAdapter with fallback)
- [x] 02-02-PLAN.md — Contexts and provider (TargetsContext, ExclusionsContext, ReleaseGlowProvider)
- [x] 02-03-PLAN.md — GlowTarget component (target registration wrapper with useEffect lifecycle)
- [x] 02-04-PLAN.md — Example integration (demo app with provider and verification)

### Phase 3: Eligibility & Display Logic
**Goal**: Eligible features are highlighted with dismissible overlays at target locations
**Depends on**: Phase 2
**Requirements**: ELIG-01, ELIG-02, ELIG-03, ELIG-04, ELIG-05, PERSIST-06, DISPLAY-01, DISPLAY-02, DISPLAY-03, DISPLAY-04, DISPLAY-05, DISPLAY-06
**Success Criteria** (what must be TRUE):
  1. User sees visual highlight overlay for features that are active, have mounted targets, and haven't been dismissed
  2. User can see feature title and description in overlay positioned near target
  3. User can dismiss overlay via close button or ESC key
  4. After dismissal, feature never appears again (exclusion persisted)
  5. Only one feature highlights at a time (single-feature display mode)
  6. If custom eligibility rules are provided in config, they gate feature display correctly
**Plans**: 5 plans

Plans:
- [x] 03-01-PLAN.md — Types and dependency setup (@floating-ui/react, extended FeatureConfig, new props)
- [x] 03-02-PLAN.md — Active feature derivation (useActiveFeature hook, ActiveFeatureContext)
- [x] 03-03-PLAN.md — GlowPopover component (Portal rendering, Floating UI positioning, dismiss interactions)
- [x] 03-04-PLAN.md — GlowTarget enhancement (highlight wrapper, popover integration, renderPopover)
- [x] 03-05-PLAN.md — Public API and verification (useGlowDismiss hook, demo integration, human-verify)

### Phase 4: Documentation & Testing
**Goal**: Library is documented, tested, and ready for external developers to integrate
**Depends on**: Phase 3
**Requirements**: DX-01, DX-02, DX-03, DX-04, DX-05, DX-06
**Success Criteria** (what must be TRUE):
  1. Developer can read README quick start and integrate library in under 5 minutes
  2. Developer can reference README API documentation to understand all config options
  3. Developer can run example code from README and see working feature highlight
  4. Eligibility logic unit tests pass (feature active, target mounted, not dismissed, custom rules)
  5. Exclusion/persistence unit tests pass (localStorage write, version-scoped keys, fallback)
  6. Target matching unit tests pass (registration, unregistration, lifecycle)
**Plans**: 4 plans

Plans:
- [x] 04-01-PLAN.md — README documentation (badges, mental model, quickstart, API reference, FAQ)
- [x] 04-02-PLAN.md — Test infrastructure setup (Vitest, jest-dom, helpers)
- [x] 04-03-PLAN.md — Eligibility and target matching tests
- [x] 04-04-PLAN.md — Exclusions and dismiss paths tests

### Phase 5: Critical Fix & Dead Code Cleanup
**Goal**: Release-blocker README bug is fixed and all orphaned/dead code is removed
**Depends on**: Phase 4
**Gap Closure**: Closes integration gap (storage sentinel mismatch); closes 3 tech-debt cleanup items
**Success Criteria** (what must be TRUE):
  1. README storage sentinel documents the value `"true"` — matches what ExclusionsContext writes and checks
  2. `createConfig` and `ReleaseGlowConfig` are removed from `@releaseglow/core` exports (and source if unused internally)
  3. `VERSION` re-export is removed from `packages/react/src/index.ts`
  4. `examples/demo-app/src/features.ts` is deleted
  5. Build and tests still pass after all removals
**Plans**: 1 plan

Plans:
- [x] 05-01-PLAN.md — README sentinel fix, dead export removal, orphaned file deletion

### Phase 6: onDismiss Double-Fire Fix & Test Coverage
**Goal**: The observable onDismiss double-fire bug is fixed and all identified test gaps are covered
**Depends on**: Phase 5
**Gap Closure**: Closes 5 tech-debt items (double-fire bug + 4 test coverage gaps)
**Success Criteria** (what must be TRUE):
  1. Close-button dismiss fires `onDismiss` exactly once (same as ESC and click-outside paths)
  2. Test asserts `onDismiss` call count is 1
  3. `useGlowDismiss` has its own unit test exercising programmatic dismiss
  4. `showMessage={false}` and `highlight={false}` GlowTarget props are covered by tests
  5. Dynamic `isEligible` closure (state-dependent without features re-reference) has a regression test
  6. All 21+ tests pass
**Plans**: 1 plan

Plans:
- [x] 06-01-PLAN.md — GlowPopover dismissCallback fix, onDismiss assert, useGlowDismiss test, prop and isEligible tests

### Phase 7: Public API Documentation
**Goal**: Every symbol in the public index.ts has a corresponding entry in the README API Reference
**Depends on**: Phase 6
**Gap Closure**: Closes 1 tech-debt item (undocumented public hooks)
**Success Criteria** (what must be TRUE):
  1. `useGlowDismiss` has an API Reference table entry in README
  2. Each of `useGlowTargets`, `useTargetsDispatch`, `useGlowExclusions`, `useFeatures` is either documented in the API Reference table or explicitly removed from the public export if truly internal-only
  3. No exported symbol in `packages/react/src/index.ts` lacks documentation or an explicit internal-only decision
**Plans**: 1 plan

Plans:
- [x] 07-01-PLAN.md — Audit index.ts exports, document or remove each public hook in README

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3 → 4 → 5 → 6 → 7

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Foundation & Build Infrastructure | 3/3 | ✓ Complete | 2026-02-02 |
| 2. Core Provider & Target System | 4/4 | ✓ Complete | 2026-02-03 |
| 3. Eligibility & Display Logic | 5/5 | ✓ Complete | 2026-02-03 |
| 4. Documentation & Testing | 4/4 | ✓ Complete | 2026-02-04 |
| 5. Critical Fix & Dead Code Cleanup | 1/1 | ✓ Complete | 2026-02-04 |
| 6. onDismiss Double-Fire Fix & Test Coverage | 1/1 | ✓ Complete | 2026-02-04 |
| 7. Public API Documentation | 1/1 | ✓ Complete | 2026-02-09 |
