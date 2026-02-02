---
phase: 01-foundation-build-infrastructure
plan: 02
subsystem: packages
tags: [typescript, tsdown, react, build, dual-format, workspace]

# Dependency graph
requires:
  - phase: 01-foundation-build-infrastructure
    plan: 01
    provides: Monorepo foundation with pnpm workspaces and Turborepo
provides:
  - "@releaseglow/core package with dual format (ESM + CJS) output and TypeScript declarations"
  - "@releaseglow/react package with peer dependencies and workspace linking"
  - "Verified build pipeline with peer dependency exclusion (React not bundled)"
affects: [all-future-phases, package-implementation, bundle-size]

# Tech tracking
tech-stack:
  added: [tsdown@0.3.1, @types/react@18.3.18, @types/react-dom@18.3.5, react@18.3.1, react-dom@18.3.1]
  patterns: [dual-format-bundles, workspace-linking, peer-dependency-exclusion, stub-exports]

key-files:
  created:
    - packages/core/package.json
    - packages/core/tsconfig.json
    - packages/core/tsdown.config.ts
    - packages/core/src/index.ts
    - packages/react/package.json
    - packages/react/tsconfig.json
    - packages/react/tsdown.config.ts
    - packages/react/src/index.ts
  modified:
    - pnpm-lock.yaml

key-decisions:
  - "tsdown format array syntax (not nested objects) for ESM + CJS output"
  - "tsdown outputs index.js for ESM (not index.mjs) - package.json exports must match"
  - "React as peerDependency in @releaseglow/react to avoid bundling (critical for <5KB constraint)"
  - "workspace:* protocol for @releaseglow/core dependency enables local development with published package fallback"

patterns-established:
  - "Stub exports pattern: Minimal typed exports for build verification before implementation"
  - "Per-package build verification: Build and inspect output after each package creation"
  - "Atomic deviation commits: Bug fixes get separate commits with fix() type"

# Metrics
duration: 4min
completed: 2026-02-02
---

# Phase 01 Plan 02: Package Structure Setup Summary

**Dual-format publishable packages (@releaseglow/core and @releaseglow/react) with TypeScript declarations, workspace linking, and verified peer dependency exclusion**

## Performance

- **Duration:** 4 min
- **Started:** 2026-02-02T09:52:14Z
- **Completed:** 2026-02-02T09:56:35Z
- **Tasks:** 3
- **Files created:** 8
- **Deviation fixes:** 1 (tsdown output filename mismatch)

## Accomplishments
- Created @releaseglow/core package with dual format output (ESM + CJS + .d.ts)
- Created @releaseglow/react package with peerDependencies and workspace linking
- Verified React NOT bundled in output (peer dependency exclusion working)
- Verified Turborepo task orchestration (core builds before react)
- Fixed package.json exports to match actual tsdown output filenames

## Task Commits

Each task was committed atomically:

1. **Task 1: Create @releaseglow/core package** - `ed24499` (chore)
2. **Task 2: Create @releaseglow/react package** - `5c41900` (chore)
3. **Deviation: Fix package.json module exports paths** - `9837999` (fix)

## Files Created/Modified

**@releaseglow/core:**
- `packages/core/package.json` - Package definition with dual format exports, build scripts
- `packages/core/tsconfig.json` - Extends base config, outputs to dist/
- `packages/core/tsdown.config.ts` - Build config for ESM + CJS with declarations
- `packages/core/src/index.ts` - Stub exports (VERSION, FeatureConfig, ReleaseGlowConfig, createConfig)
- `packages/core/dist/` - Built outputs: index.js (ESM), index.cjs, index.d.ts, index.d.cts

**@releaseglow/react:**
- `packages/react/package.json` - Package definition with peerDependencies (react, react-dom), workspace dependency on @releaseglow/core
- `packages/react/tsconfig.json` - Extends base config, outputs to dist/
- `packages/react/tsdown.config.ts` - Build config for ESM + CJS with declarations
- `packages/react/src/index.ts` - Stub exports re-exporting core types and placeholder components (ReleaseGlowProvider, GlowTarget)
- `packages/react/dist/` - Built outputs: index.js (ESM), index.cjs, index.d.ts, index.d.cts

**Modified:**
- `pnpm-lock.yaml` - Added React types and dependencies

## Decisions Made

**tsdown config format:** Used array syntax `format: ['esm', 'cjs']` instead of nested objects. Early documentation showed nested format but current version requires array.

**tsdown output naming:** tsdown outputs `index.js` for ESM format (not `index.mjs`). Updated package.json module and exports fields to match actual output. This is important for correct module resolution.

**Peer dependency pattern:** React and react-dom specified as peerDependencies ensures they're not bundled. Critical for bundle size constraint (<5KB). Verified by checking dist output contains no "useState", "useEffect", or "React.createElement" strings.

**Workspace linking:** @releaseglow/react depends on @releaseglow/core via `workspace:*` protocol. During local development, resolves to local package. When published, automatically converts to proper version range.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] tsdown config format incorrect**
- **Found during:** Task 1 build
- **Issue:** tsdown v0.3.1 doesn't support nested format object `{ esm: { target: [...] } }`, threw validation error
- **Fix:** Changed to array format `format: ['esm', 'cjs']` (target configuration not needed for basic build)
- **Files modified:** packages/core/tsdown.config.ts, packages/react/tsdown.config.ts
- **Resolution:** Build succeeded after format fix

**2. [Rule 1 - Bug] package.json exports pointing to non-existent files**
- **Found during:** Task 3 verification
- **Issue:** package.json referenced index.mjs for ESM but tsdown outputs index.js
- **Fix:** Updated module field and exports.import.default to use index.js
- **Files modified:** packages/core/package.json, packages/react/package.json
- **Commit:** 9837999

## Issues Encountered

**tsdown output naming convention:** tsdown uses `.js` extension for ESM format (not `.mjs`). This differs from some bundlers (like tsup) that use `.mjs` for ESM. Package.json exports must be carefully matched to actual output files or module resolution fails.

## User Setup Required

None - all configuration complete and builds working.

## Next Phase Readiness

**Ready for core implementation (Phase 2):**
- Both packages build successfully with dual format output
- TypeScript declarations generated
- React peer dependency exclusion verified
- Workspace linking functional
- Stub exports provide type scaffolding for implementation

**No blockers** - Phase 02 (Core Logic Implementation) can begin immediately.

---
*Phase: 01-foundation-build-infrastructure*
*Completed: 2026-02-02*
