# Project Research Summary

**Project:** ReleaseGlow
**Domain:** React Component Library (Feature Highlighting)
**Researched:** 2026-02-02
**Confidence:** HIGH

## Executive Summary

ReleaseGlow is a React component library for highlighting new features in web applications, designed as a lightweight, config-driven alternative to traditional product tour libraries. The product sits in a well-established market with competitors like Driver.js (~5KB, imperative API) and Intro.js (heavier, tour-focused), but differentiates through version-scoped dismissal tracking, headless UI primitives, and config-driven architecture.

The modern approach for building minimal-bundle React libraries in 2026 centers on **tsdown** (Rust-powered bundler, 10-100x faster than deprecated tsup), **Vitest** (10-20x faster than Jest), and **TypeScript 5.7+** with strict configuration. The critical constraint—minimal bundle size (<5KB gzipped target)—drives every architectural decision: React as peer dependency (not bundled), `sideEffects: false` for tree-shaking, ESM-first with CJS fallback, and zero runtime dependencies beyond React.

The architecture follows React's Provider pattern with component self-registration via Context, Portal-based overlay rendering to avoid z-index conflicts, and pure function eligibility checking for testability. Key risks include bundle size bloat from incorrect peer dependencies (breaks consuming apps), SSR hydration mismatches (Next.js/Remix compatibility), memory leaks from unreleased observers/listeners, and z-index stacking context issues. All eight critical pitfalls identified have proven mitigation strategies and must be addressed in Phase 1 (build setup) and Phase 2 (core features).

## Key Findings

### Recommended Stack

ReleaseGlow's minimal bundle size requirement dictates a zero-dependency approach with modern build tooling. The stack has converged around **tsdown** (replacing deprecated tsup) for ESM-first bundling with superior tree-shaking, **Vitest** for native TypeScript/JSX testing without configuration overhead, and **TypeScript 5.7+** for strict type safety that improves library DX.

**Core technologies:**
- **tsdown** (build): ESM-first, Rust-powered (Rolldown), 10-100x faster than tsup with superior tree-shaking for minimal bundles
- **Vitest** (testing): 10-20x faster than Jest, native ESM/TypeScript support, Jest-compatible API
- **TypeScript 5.7+** (types): Strict configuration with moduleResolution: Bundler, target ES2020 for minimal polyfills
- **React 16.8+ peer dependency** (runtime): Hooks introduced in 16.8, wide range (^16.8.0 || ^17 || ^18 || ^19) ensures compatibility
- **size-limit** (enforcement): PR comments for bundle size changes, --why flag for dependency auditing
- **changesets** (versioning): Automates semver bumps, changelogs, and npm publishing via GitHub Actions

**Critical configuration:**
- `sideEffects: false` in package.json (enables tree-shaking)
- React/React-DOM as peer dependencies ONLY (never dependencies — prevents duplicate React)
- ESM + CJS dual output with proper package.json exports field
- tsdown config: `external: ['react', 'react-dom']` to prevent bundling peer deps

### Expected Features

Feature highlighting libraries have established table stakes (users expect these) and opportunities for differentiation. ReleaseGlow targets the "announce single new feature" use case, not multi-step product tours (explicitly out of scope).

**Must have (table stakes):**
- Element targeting — ReleaseGlow uses target IDs (React-first) vs CSS selectors (fragile)
- Visual highlighting/overlay — dark overlay with spotlight cutout, requires z-index management via Portal
- Dismissal mechanism — click handler with persistence (localStorage default)
- Content display (tooltip/popover) — positioned relative to target (Popper.js pattern)
- Single-feature display — prevents overwhelming users
- Graceful fallback — "if target not rendered, nothing breaks" requirement
- Keyboard navigation — Escape to close, accessible controls

**Should have (competitive differentiators):**
- **Version-scoped exclusion** — re-highlight if feature evolves (key differentiator vs competitors)
- **Config-driven architecture** — define features in JSON, not imperative API calls
- **Headless UI primitives** — users control styling, no design conflicts
- **Storage-agnostic persistence** — configurable adapter (localStorage default, backend swap)
- **Custom eligibility rules** — conditional display beyond "not dismissed" (e.g., feature flags)
- **Lightweight (<5KB gzipped)** — Driver.js achieved this, ReleaseGlow targets same

**Defer (v2+):**
- Multi-feature simultaneous display — needs careful UX to avoid overwhelming users
- Automatic scrolling — scroll target into view if off-screen (Shepherd.js pattern)
- Custom render functions — override highlight/tooltip rendering entirely
- Hook-based targets — `useGlowTarget(id)` alternative to wrapper approach
- Framework-agnostic core — extract React bindings, support Vue/Svelte

### Architecture Approach

React Provider pattern with component self-registration via Context, avoiding fragile DOM queries and CSS selector dependencies. Core business logic (eligibility checking, exclusion tracking) is framework-agnostic pure functions, enabling future Vue/Svelte bindings without duplication.

**Major components:**
1. **ReleaseGlowProvider** — accepts config (features, storage adapter), manages mounted target registry via Set, runs eligibility checks (memoized pure function), provides context with stable callbacks (useCallback)
2. **GlowTarget** — wrapper component that registers with provider on mount (useLayoutEffect), unregisters on unmount, exposes ref for positioning, non-intrusive integration
3. **Eligibility Engine** — pure function checking: feature active, target mounted, not dismissed (version-scoped storage key: `featureId@version`), custom rules pass
4. **Exclusion Store** — interface with localStorage default adapter, async-capable for backend swaps, wrapped in try-catch for QuotaExceededError/disabled storage
5. **Overlay Renderer** — Portal-based rendering to document.body (avoids z-index stacking contexts), positioning via getBoundingClientRect in useLayoutEffect, headless primitives (users provide CSS)

**Data flow:**
- **Initialization:** Provider wraps app → GlowTargets mount → registerTarget(id) → provider updates mountedTargets Set → eligibility check → render overlay if eligible
- **Dismissal:** User clicks dismiss → onDismiss callback → write to ExclusionStore (version-scoped key) → overlay unmounts → future checks respect dismissal
- **Target lifecycle:** Mount triggers registration → eligibility check → unmount triggers unregistration → overlay auto-hides

**Patterns used:**
- Component self-registration (targets call registerTarget via Context, not DOM queries)
- Kent C. Dodds custom provider + consumer hook pattern (throw error if used outside provider)
- Portal + getBoundingClientRect for positioning (avoid z-index wars)
- Pure function eligibility checking wrapped in useMemo (testable, performant)
- Version-scoped storage keys (`featureId@version` instead of `featureId`)

### Critical Pitfalls

Eight critical pitfalls identified from established React library patterns, all with proven mitigation strategies.

1. **Bundle size bloat from React bundled as dependency** — List React/React-DOM ONLY in peerDependencies, configure tsdown `external: ['react', 'react-dom']`, verify with `npm pack && grep "useState" package/dist` (should be empty)

2. **SSR hydration mismatches from localStorage during render** — Access browser APIs ONLY in useEffect (never during render), provide SSR-safe defaults (assume features not dismissed on server), test with Next.js

3. **Memory leaks from unreleased event listeners/observers** — ALWAYS return cleanup function from useEffect, disconnect IntersectionObserver on unmount, use useCallback to avoid creating new handlers on every render

4. **Race conditions on async state updates** — Use isMounted flag pattern for async operations, check `if (isMounted)` before setState after async work completes

5. **Z-index wars from stacking contexts** — Use React Portal to render overlay at document.body level (NOT in-place), avoids parent stacking context traps

6. **Positioning bugs when target unmounts** — Use IntersectionObserver to detect target removal, validate `targetRef.current?.isConnected` before positioning updates, auto-dismiss overlay if target unmounts

7. **localStorage QuotaExceededError crashes** — Wrap ALL localStorage access in try-catch, detect quota errors and storage disabled, implement in-memory fallback for session-only persistence

8. **Missing TypeScript types from build** — Configure TypeScript `declaration: true`, use rollup-plugin-dts or vite-plugin-dts, add `types` field to package.json, verify with `npm pack && ls package/dist/*.d.ts`

## Implications for Roadmap

Based on dependency analysis and pitfall prevention, recommended three-phase structure:

### Phase 1: Foundation & Build Setup
**Rationale:** Build tooling, TypeScript configuration, and architectural decisions (Portal rendering) must be correct from day one — fixing later requires breaking changes.

**Delivers:**
- Project scaffolding with tsdown, TypeScript 5.7+, proper package.json structure
- Core type definitions (Feature, Config, ExclusionStore interfaces)
- localStorage adapter with try-catch error handling
- Build verification (bundle size <20KB uncompressed, React not included, types exported)

**Addresses:**
- Pitfall #1 (bundle bloat) — peer dependencies configured correctly
- Pitfall #8 (missing types) — TypeScript declaration generation working
- Foundation for Pitfall #5 (z-index) — Portal architecture decision made

**Stack elements:**
- tsdown with ESM+CJS dual output
- TypeScript strict mode with moduleResolution: Bundler
- size-limit for bundle size enforcement

**Critical setup:**
- `sideEffects: false` in package.json
- React/React-DOM as peer dependencies ONLY
- Package exports field for ESM/CJS

### Phase 2: Core Features & Component Logic
**Rationale:** With build foundation solid, implement business logic (eligibility, exclusion) as pure functions before adding React complexity. Provider pattern requires eligibility engine and storage to be functional.

**Delivers:**
- Eligibility engine (pure function: feature active, target mounted, not dismissed, custom rules pass)
- ReleaseGlowProvider with Context (custom hook pattern, useReducer for state management)
- Target registry via useLayoutEffect (component self-registration)
- GlowTarget wrapper component
- Version-scoped dismissal tracking (storage key: `featureId@version`)

**Addresses:**
- Pitfall #2 (SSR hydration) — localStorage reads deferred to useEffect
- Pitfall #3 (memory leaks) — cleanup functions for registration lifecycle
- Pitfall #4 (race conditions) — isMounted flag for async storage operations
- Pitfall #6 (target unmounting) — registry tracks mounted state

**Features implemented:**
- Element targeting via target IDs (table stakes)
- Dismissal with persistence (table stakes)
- Version-scoped exclusion (differentiator)
- Config-driven architecture (differentiator)
- Single-feature display (table stakes)
- Graceful fallback (table stakes)
- Custom eligibility rules (differentiator)

**Testing:**
- Vitest setup with @testing-library/react
- Unit tests for pure functions (eligibility, storage)
- Integration tests for provider state management
- Test SSR compatibility with suppressHydrationWarning where needed

### Phase 3: Overlay Rendering & Polish
**Rationale:** Overlay is most complex visual logic, depends on targets existing and being registered. Build after core provider/target infrastructure works.

**Delivers:**
- Portal-based overlay rendering to document.body
- Positioning logic via getBoundingClientRect (useLayoutEffect for pre-paint measurement)
- Headless overlay primitives (GlowOverlay, GlowContent, GlowDismiss)
- Keyboard navigation (Escape to close, focus management)
- IntersectionObserver for target visibility detection

**Addresses:**
- Pitfall #5 (z-index) — Portal rendering avoids stacking context issues
- Pitfall #6 (positioning bugs) — IntersectionObserver detects unmounting
- Keyboard navigation (table stakes for accessibility)

**Features implemented:**
- Visual highlighting/overlay (table stakes)
- Content display/positioning (table stakes)
- Keyboard navigation (table stakes)

**Polish:**
- Debounced resize/scroll listeners (prevent performance trap)
- TypeScript generic config types for extensibility
- Demo implementation in README
- Size-limit enforcement in CI

### Phase Ordering Rationale

1. **Foundation first (Phase 1)** — Build configuration errors require breaking changes to fix. Bundle size, peer dependencies, and TypeScript types must be correct from start. Catching "React bundled in dist" in Phase 3 means republishing major version with migration guide.

2. **Pure logic before React (Phase 2)** — Eligibility engine and exclusion store are framework-agnostic pure functions. Testing pure functions is easier (no React setup, no hooks limitations). Provider depends on these working, so build bottom-up.

3. **Visual last (Phase 3)** — Overlay rendering is most complex and depends on provider + targets working. Portal positioning requires target refs to exist (Phase 2 registration). Deferring visual polish prevents rework if core logic changes.

4. **Pitfall prevention mapped to phases:**
   - **Phase 1 pitfalls** (bundle, types, architecture) = breaking changes if wrong
   - **Phase 2 pitfalls** (memory, SSR, race conditions) = functional correctness
   - **Phase 3 pitfalls** (positioning, z-index) = visual/UX polish

5. **Dependency flow:** types → storage → eligibility → provider → targets → overlay
   Each phase builds on previous, minimizing rework.

### Research Flags

**Phases needing deeper research during planning:**
- **Phase 3 (Overlay):** Positioning edge cases (viewport boundaries, scrollable containers, fixed position elements) may need additional research. Popper.js positioning strategies provide reference but ReleaseGlow targets headless approach.

**Phases with standard patterns (skip research-phase):**
- **Phase 1 (Foundation):** Well-documented patterns for React library builds. tsdown docs, TypeScript library config, package.json best practices all established.
- **Phase 2 (Core Features):** React Provider pattern is standard (documented by Kent C. Dodds, used by TanStack, Material UI). Component self-registration via Context is proven pattern.

**Overall:** Research is comprehensive enough to proceed directly to roadmap creation. All critical pitfalls have documented solutions. Stack choices are based on high-confidence sources (official docs, verified benchmarks).

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | **HIGH** | tsdown (official docs + migration guide), Vitest (official site + integration guides), TypeScript (official release notes). Peer dependency patterns verified with React team discussions. All recommendations from HIGH confidence sources. |
| Features | **HIGH** | Competitor analysis of 5 established libraries (Driver.js, Intro.js, Shepherd.js, react-joyride, Boarding.js). Table stakes identified from multiple sources agreeing. Differentiators validated against market gaps. |
| Architecture | **HIGH** | Provider pattern from Kent C. Dodds (authoritative source), Portal rendering from React official docs, component self-registration from established libraries (Headless UI, React Aria). All patterns production-proven. |
| Pitfalls | **HIGH** | All 8 critical pitfalls sourced from multiple verified incidents (GitHub issues, Stack Overflow, official docs). Mitigation strategies tested in production by other libraries. Recovery strategies documented. |

**Overall confidence:** **HIGH**

Research is production-ready. Stack choices are current (2026), feature set is validated against competitors, architecture follows proven React patterns, and pitfalls have documented solutions. No speculative recommendations.

### Gaps to Address

**Minor gaps (validate during implementation, not blockers):**

1. **IntersectionObserver browser support** — Validated that React 16.8+ targets match IntersectionObserver support (97%+ browsers per caniuse). No gap for modern apps. If legacy browser support needed (IE11), add polyfill note to docs.

2. **tsdown early version stability** — tsdown is v0.x (early version). If breaking bugs encountered, fallback to tsup v8.5.1 (stable, 125k+ dependents). Migration path exists. Monitor tsdown issues during Phase 1.

3. **React 19 specific testing** — React 19 is newest major version. Ensure library tested against React 19 in CI (not just React 18). Peer dependency range includes React 19, but actual testing needed.

4. **Positioning edge cases** — getBoundingClientRect works for standard cases. Edge cases (iframe boundaries, CSS transforms, 3D transforms) may need additional handling. Defer to Phase 3 testing, document limitations if needed.

**Handling strategy:**
- Monitor during Phase 1 implementation
- Document in library README if limitations discovered
- None are blockers to roadmap creation or Phase 1 start

## Sources

### Primary (HIGH confidence)

**Stack:**
- [tsdown official docs](https://tsdown.dev/guide/) — Bundler documentation
- [Vitest official site](https://vitest.dev/) — Test runner documentation
- [TypeScript 5.8 release notes](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-8.html) — Official release
- [React useLayoutEffect docs](https://react.dev/reference/react/useLayoutEffect) — Official pattern for pre-paint measurement
- [size-limit GitHub](https://github.com/ai/size-limit) — Bundle size enforcement
- [changesets official docs](https://changesets-docs.vercel.app/) — Versioning automation

**Features:**
- [Driver.js official site](https://driverjs.com) — Primary competitor analysis
- [Shepherd.js official site](https://shepherdjs.dev) — Accessibility patterns
- [Intro.js official site](https://introjs.com) — Features comparison
- [react-joyride documentation](https://docs.react-joyride.com) — React integration patterns

**Architecture:**
- [Kent C. Dodds: How to use React Context effectively](https://kentcdodds.com/blog/how-to-use-react-context-effectively) — Provider pattern
- [Martin Fowler: Headless Component Pattern](https://martinfowler.com/articles/headless-component.html) — Separation of logic and presentation
- [Headless UI v2.0 docs](https://headlessui.com/v1/react/popover) — Anchor positioning patterns

**Pitfalls:**
- [React Library and Peer Dependency Woes](https://gaiety.life/posts/react-peer-dependencies/) — Bundle size pitfall
- [The Perils of Hydration](https://www.joshwcomeau.com/react/the-perils-of-rehydration/) — SSR hydration
- [Next.js Hydration Error docs](https://nextjs.org/docs/messages/react-hydration-error) — Official guidance
- [How to Fix Memory Leaks in React](https://www.freecodecamp.org/news/fix-memory-leaks-in-react-apps/) — Cleanup patterns
- [z-index not working? Use React.createPortal](https://medium.com/@sheidasepehri01/z-index-not-working-use-react-createportal-to-solve-overlapping-issues-4a57112a4dd1) — Portal pattern

### Secondary (MEDIUM confidence)

- [5 Best React Onboarding Libraries 2026](https://onboardjs.com/blog/5-best-react-onboarding-libraries-in-2025-compared) — Feature comparison
- [tsdown vs tsup comparison](https://alan.norbauer.com/articles/tsdown-bundler/) — Performance benchmarks (blog post but detailed)
- [React Architecture Patterns 2026](https://www.bacancytechnology.com/blog/react-architecture-patterns-and-best-practices) — Community practices
- [Bundle Size Guide 2025](https://www.frontendtools.tech/blog/reduce-javascript-bundle-size-2025) — Optimization techniques

### Tertiary (LOW confidence, not used in core recommendations)

None — all key decisions backed by HIGH or MEDIUM confidence sources.

---

**Research completed:** 2026-02-02
**Ready for roadmap:** Yes

**Next step:** Proceed to roadmap creation with suggested three-phase structure (Foundation → Core Features → Overlay & Polish). All critical decisions validated, pitfalls documented, stack proven.
