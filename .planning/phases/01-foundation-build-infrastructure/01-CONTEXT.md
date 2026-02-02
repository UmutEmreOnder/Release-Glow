# Phase 1: Foundation & Build Infrastructure - Context

**Gathered:** 2026-02-02
**Status:** Ready for planning

<domain>
## Phase Boundary

Set up build toolchain, package configuration, and distribution pipeline for a React library that ships under 5KB gzipped with TypeScript support and dual format exports (ESM/CJS).

</domain>

<decisions>
## Implementation Decisions

### Build tooling approach
- Use **tsdown** as the bundler (newer, faster, designed for libraries)
- Enforce 5KB gzipped limit via **size-limit in CI** (fail builds if exceeded)
- Set up **tree-shaking verification** in this phase (catch bundling issues before writing real code)
- Support **React 18+ only** as peer dependency (focus on modern React, simpler compatibility)

### Package structure
- **Monorepo** with pnpm workspaces (multiple packages managed together)
- Package split: **@releaseglow/core** (eligibility, storage logic) + **@releaseglow/react** (React components)
- Use **Turborepo** for build orchestration (caching, parallelization, task dependencies)
- Dual format output: ESM + CJS with TypeScript declarations for both packages

### Development workflow
- Include **inline example app** (examples/ directory with test React app for fast feedback)
- Pre-publish checks: **Type check passes** + **Build succeeds** (automated before npm publish)
- Use **changesets** for versioning and changelog generation (industry standard for monorepos)

### Claude's Discretion
- Hot reload setup for example app (whatever's fastest and reliable - likely Vite)
- Exact tsdown configuration options
- Source directory structure within packages (src/ layout, file organization)
- TypeScript strictness level and target version (use modern best practices)
- Size-limit specific threshold configuration (as long as under 5KB gzipped)

</decisions>

<specifics>
## Specific Ideas

No specific requirements — open to standard approaches for:
- tsdown bundler configuration
- Turborepo pipeline setup
- pnpm workspace structure
- changesets workflow

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 01-foundation-build-infrastructure*
*Context gathered: 2026-02-02*
