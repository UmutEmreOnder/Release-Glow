# Phase 2: Core Provider & Target System - Context

**Gathered:** 2026-02-02
**Status:** Ready for planning

<domain>
## Phase Boundary

Provider-based architecture that manages feature configuration, tracks mounted UI targets, and persists user dismissals with localStorage fallback. This phase delivers the foundational components (ReleaseGlowProvider, GlowTarget) and state management infrastructure. Visual overlay rendering and eligibility logic are separate phases.

</domain>

<decisions>
## Implementation Decisions

### Provider API design
- TypeScript types only for config validation - no runtime validation (bundle size priority)
- Standard children prop pattern - `<ReleaseGlowProvider>{children}</ReleaseGlowProvider>`
- Accept custom storage adapter via `storageAdapter` prop - supports backend persistence beyond localStorage
- Storage adapter follows Promise-based API - `async getItem(key)`, `async setItem(key, value)`, `async removeItem(key)` for async backend support
- Expose `onStorageError` callback prop - allows developers to handle/log storage failures custom way

### Claude's Discretion
- Feature config structure (array vs object keyed by ID)
- Multiple provider handling (warn, silent, or throw)
- Initial exclusions for SSR/hydration (prop vs storage adapter only)
- Config memoization sensitivity (require stable ref vs graceful change handling)

### Target registration
- GlowTarget identifies via `targetId` prop - `<GlowTarget targetId="new-button">`
- Standard children pattern - `<GlowTarget>{children}</GlowTarget>`, not render prop
- Wrap child in div to capture DOM ref - adds one DOM node but always works (headless UI compatible)
- Register/unregister on mount/unmount - standard React useEffect lifecycle

### Persistence strategy
- Default: key-per-exclusion with localStorage - `releaseglow:feature@1.0 = true` for each dismissed feature
- Custom storage via adapter prop - developers can override with database, cookies, etc.
- onStorageError callback for failure handling - dev gets notified when storage fails
- Exact version match for exclusions - `feature@1.0` !== `feature@1.0.1`, new version = new highlight

### Claude's Discretion
- Storage read timing (synchronous vs useEffect for SSR safety)

### State management
- Split contexts by concern - separate contexts for targets vs exclusions to minimize re-renders
- Rely on React 18 automatic batching for target registration updates - no manual batching needed

### Claude's Discretion
- Internal mounted targets data structure (Map, Set, Array)
- Custom hooks vs Context directly (useGlowTargets() vs useContext)

</decisions>

<specifics>
## Specific Ideas

- Storage adapter must support custom backends - users may want database persistence, not just localStorage
- Default to key-per-exclusion for faster reads and easier debugging

</specifics>

<deferred>
## Deferred Ideas

None - discussion stayed within phase scope

</deferred>

---

*Phase: 02-core-provider-target-system*
*Context gathered: 2026-02-02*
