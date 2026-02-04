# Phase 7: Public API Documentation - Research

**Researched:** 2026-02-04
**Domain:** README API Reference completeness for a React library package; public export surface audit and disposition
**Confidence:** HIGH

## Summary

Phase 7 closes the single remaining tech-debt item: every symbol exported from `packages/react/src/index.ts` must either have a corresponding API Reference entry in the README or be explicitly removed from the public export because it is internal-only. This is a documentation-and-export-surface audit, not a feature build. No new code logic is required -- only README prose additions and, for symbols that are truly internal, a one-line deletion from `index.ts`.

The audit reveals three categories of work. First, `useGlowDismiss` is already demonstrated in the Advanced Examples section but lacks an API Reference table entry; it needs one. Second, four hooks (`useGlowTargets`, `useTargetsDispatch`, `useGlowExclusions`, `useFeatures`) are exported but expose internal plumbing with no documented consumer use case -- each should be removed from `index.ts`. Third, two exported types (`ReleaseGlowProviderProps`, `GlowTargetProps`) and one class (`LocalStorageAdapter`) are exported but have no dedicated API Reference entries; they each need a brief entry. All findings below are derived directly from reading the source and README -- no external library research was needed for this phase.

**Primary recommendation:** Audit index.ts against the README in a single plan. Remove the four internal hooks from the export. Add API Reference entries for `useGlowDismiss`, `LocalStorageAdapter`, `ReleaseGlowProviderProps`, and `GlowTargetProps`. Verify the test suite still passes after the export removal.

---

## Standard Stack

This phase does not introduce any new libraries or tools. The work is:
- Editing `packages/react/README.md` (Markdown prose)
- Editing `packages/react/src/index.ts` (removing export lines)
- Running the existing test suite (`pnpm run test` in `packages/react/`) to verify no consumer-facing breakage

### Core
| Tool | Version | Purpose | Why Standard |
|------|---------|---------|--------------|
| Markdown (README.md) | -- | API Reference documentation | Project convention established in Phase 4; section order locked (Mental Model, Quick Start, Customization, API Reference, Advanced Examples, Persistence Deep-Dive, Troubleshooting) |
| TypeScript source (index.ts) | -- | Public export surface | Single source of truth for what the package ships; audit target for this phase |
| Vitest | 4.x | Test runner to verify no regression after export removal | Already configured in `packages/react/vitest.config.ts` |

### Installation
No new installations. All tooling is already in place.

---

## Architecture Patterns

### Pattern 1: Export Surface Audit (index.ts as source of truth)

**What:** The public API is exactly the set of named exports in `packages/react/src/index.ts`. Every line there is a contract. The README API Reference section must cover every exported symbol, or the export must be removed.

**When to use:** This is the governing pattern for the entire phase. Every decision flows from this mapping.

**The current index.ts (verified from source, HIGH confidence):**
```typescript
// packages/react/src/index.ts
// Public types
export type {
  FeatureConfig,           // documented in README
  StorageAdapter,          // documented in README
  ReleaseGlowProviderProps,// NOT in README -- needs entry
  GlowTargetProps,         // NOT in README -- needs entry
  RenderPopoverProps,      // documented in README
  Placement,               // documented in README
} from './types';

// Storage adapters
export { LocalStorageAdapter } from './storage'; // NOT in README as its own entry -- needs entry

// Components
export { ReleaseGlowProvider } from './components/ReleaseGlowProvider'; // documented
export { GlowTarget } from './components/GlowTarget';                   // documented

// Hooks
export { useGlowTargets, useTargetsDispatch } from './contexts/TargetsContext';  // REMOVE -- internal
export { useGlowExclusions } from './contexts/ExclusionsContext';                // REMOVE -- internal
export { useFeatures } from './contexts/FeaturesContext';                        // REMOVE -- internal
export { useGlowDismiss } from './hooks/useGlowDismiss';                        // needs API Reference entry
```

### Pattern 2: README API Reference Entry Structure

**What:** The existing README uses a consistent entry structure for each symbol: a heading, a props/signature table (where applicable), and a code example. New entries must follow this exact pattern to maintain consistency.

**When to use:** Every new API Reference entry written in this phase.

**Template (derived from existing ReleaseGlowProvider and GlowTarget entries):**
```markdown
### SymbolName

[One-sentence description of what this is and when you need it.]

| Field/Param | Type | Required | Default | Description |
|-------------|------|----------|---------|-------------|
| ...         | ...  | ...      | ...     | ...         |

```typescript
// usage example
```
```

### Pattern 3: Placement of New Entries in the API Reference

**What:** The existing API Reference section has an established ordering. New entries must slot into a logical position within that order, not be appended at the end.

**Current order in README API Reference:**
1. ReleaseGlowProvider
2. FeatureConfig
3. GlowTarget
4. RenderPopoverProps
5. StorageAdapter
6. Placement

**Recommended insertion points:**
- `useGlowDismiss` -- after Placement (end of API Reference, before Advanced Examples). It is the only public hook; placing it last keeps the component-first, type-second, hook-third logical flow.
- `LocalStorageAdapter` -- immediately after StorageAdapter. It is the concrete implementation of that interface; grouping them together makes the relationship clear.
- `ReleaseGlowProviderProps` -- immediately after ReleaseGlowProvider. It is the props type for that component; consumers who want to type a wrapper function need to find it next to the component.
- `GlowTargetProps` -- immediately after GlowTarget. Same rationale.

### Anti-Patterns to Avoid
- **Documenting removed hooks:** If a hook is removed from index.ts, it must not appear in the README. The README documents the public API, not the internals.
- **Adding "internal" comments in the README:** The README is a consumer-facing document. Internal-only decisions are recorded in STATE.md, not the README.
- **Duplicating information between the props table and the component description:** The ReleaseGlowProvider entry already documents all its props in a table. ReleaseGlowProviderProps does not need to repeat every field -- it just needs to say "this is the type of the props object passed to ReleaseGlowProvider" with a link-style reference.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| A new "internal hooks" re-export file | A separate `internal.ts` barrel that re-exports the four hooks for internal consumption | Just remove them from `index.ts`; internal files already import directly from source paths (e.g. `'../contexts/TargetsContext'`) | The hooks are consumed internally via direct path imports, not via the barrel. Removing them from `index.ts` has zero effect on internal wiring. |
| A deprecation warning or runtime guard for removed hooks | `console.warn` when someone imports a removed hook | Simply remove the export line | This is a pre-1.0 library (v0.1 milestone). No semver deprecation cycle is needed. The hooks were never documented, so no consumer can be relying on them. |
| A separate "hooks" section in the README | A new top-level section called "Hooks" | Place `useGlowDismiss` in the existing API Reference section | The README already has a single API Reference section. One hook does not warrant a new section. The Advanced Examples section already shows usage; the API Reference entry adds the formal signature. |

**Key insight:** This phase is surgery, not construction. The codebase is complete. The only artifacts that change are: (a) four lines deleted from index.ts, and (b) four new entries added to the README API Reference. Every other file stays untouched.

---

## Common Pitfalls

### Pitfall 1: Removing an Export That Is Actually Consumed Internally via the Barrel
**What goes wrong:** A hook is removed from `index.ts` and a build error appears because some internal file was importing it via `'@releaseglow/react'` instead of the direct path.
**Why it happens:** If any internal file does `import { useGlowTargets } from '../index'` or the package name, removing the export breaks that import.
**How to avoid:** Before removing each hook export, grep for any import of that symbol that goes through `index.ts` or the package name. The four hooks are currently imported via direct context paths in the source (verified: `GlowTarget.tsx` imports `useTargetsDispatch` from `'../contexts/TargetsContext'`, `useGlowDismiss` imports from `'../contexts/ActiveFeatureContext'`, etc.). Confirm this holds before deleting.
**Warning signs:** Build failure or test failure immediately after removing an export line.

### Pitfall 2: Breaking the test suite by removing a hook that a test imports from the barrel
**What goes wrong:** A test file does `import { useGlowExclusions } from '../index'` (or equivalent barrel path) and the export removal breaks the test.
**Why it happens:** Test helpers or test files sometimes import from the barrel for convenience.
**How to avoid:** Check `packages/react/src/__tests__/*.tsx` for any import of the four hooks being removed. If found, rewrite the test import to use the direct source path (e.g., `'../contexts/ExclusionsContext'`). Tests are allowed to import internals -- they are not consumers.
**Warning signs:** Test compilation error after export removal.

### Pitfall 3: Documenting useGlowDismiss with the wrong no-op semantics
**What goes wrong:** The API Reference entry says "dismisses any feature by ID" but the hook actually no-ops if the specified feature is not currently active.
**Why it happens:** The function signature `(featureId: string) => () => void` looks like a general-purpose dismiss, but the implementation (verified from source) checks `activeFeature?.id !== featureId` and returns early if the feature is not the currently active one.
**How to avoid:** The API Reference entry must state the no-op condition explicitly. The Advanced Examples section already shows the correct usage pattern (dismiss a specific feature), but the formal entry must document the constraint: "If the specified feature is not currently active, the returned function is a no-op."
**Warning signs:** A consumer files a bug saying "I called dismiss but nothing happened" because the feature was not active at call time.

### Pitfall 4: Documenting LocalStorageAdapter as a class consumers should extend
**What goes wrong:** The entry implies consumers should subclass LocalStorageAdapter to customize storage behavior.
**Why it happens:** It is a class, and classes invite subclassing.
**How to avoid:** The documented pattern in the codebase is to implement the `StorageAdapter` interface directly (see the BackendStorageAdapter example already in the README). LocalStorageAdapter is the default that "just works" -- consumers either use it as-is or replace it entirely. The entry should say: "The default adapter. You do not need to instantiate or extend it -- it is used automatically unless you pass a custom `storageAdapter` to the provider."
**Warning signs:** A consumer writes `class MyAdapter extends LocalStorageAdapter` and hits the private `fallbackStorage`/`useFallback` fields.

---

## Code Examples

All examples below are derived directly from reading the source code. No external libraries are involved in this phase.

### useGlowDismiss: Full Signature and Behavior (for the new API Reference entry)
```typescript
// Source: packages/react/src/hooks/useGlowDismiss.ts
// Signature:
import { useGlowDismiss } from '@releaseglow/react';

// Inside a component that is a descendant of ReleaseGlowProvider:
const dismiss = useGlowDismiss('new-export'); // featureId: string

// dismiss is () => void.
// Calling dismiss() marks the feature as excluded (persisted) and triggers
// the next eligible feature to become active.
// If 'new-export' is not the currently active feature, dismiss() is a no-op.

// Real use case (already in README Advanced Examples -- API Reference entry should reference this):
function SkipButton() {
  const dismiss = useGlowDismiss('new-export');
  return <button onClick={dismiss}>I already know about this feature</button>;
}
```

### LocalStorageAdapter: What Consumers Actually Need to Know
```typescript
// Source: packages/react/src/storage/LocalStorageAdapter.ts
// Consumers do NOT need to instantiate this. It is the default.
// The only reason a consumer would reference it is to pass an onError callback,
// but that is done via ReleaseGlowProvider's onStorageError prop, not by
// constructing the adapter directly.
//
// API Reference entry should be minimal:
// "The built-in StorageAdapter that persists dismissals to localStorage.
//  Used by default when no storageAdapter prop is passed to ReleaseGlowProvider.
//  Falls back to in-memory storage if localStorage is unavailable."
```

### ReleaseGlowProviderProps and GlowTargetProps: The Typing Use Case
```typescript
// Source: packages/react/src/types.ts
// These types are useful when a consumer wraps ReleaseGlowProvider in their own component:

import type { ReleaseGlowProviderProps } from '@releaseglow/react';

// A consumer might do:
function MyProvider(props: ReleaseGlowProviderProps) {
  // add analytics, theming, etc.
  return <ReleaseGlowProvider {...props} />;
}

// Same pattern for GlowTargetProps:
import type { GlowTargetProps } from '@releaseglow/react';

function MyTarget(props: GlowTargetProps) {
  return <GlowTarget {...props} />;
}
```

### The Four Hooks Being Removed: Why Each Is Internal
```typescript
// Source: packages/react/src/index.ts + source files

// useGlowTargets -- returns Map<string, HTMLElement> of registered DOM nodes.
// This is the target registry that GlowTarget writes to on mount.
// No consumer use case: consumers don't manage target registration manually.
// Internal consumers: useActiveFeature.ts (imports from '../contexts/TargetsContext')

// useTargetsDispatch -- returns { registerTarget, unregisterTarget }.
// These are the functions GlowTarget calls in its useEffect.
// No consumer use case: GlowTarget handles registration automatically.
// Internal consumers: GlowTarget.tsx (imports from '../contexts/TargetsContext')

// useGlowExclusions -- returns { exclusions, isExcluded, markExcluded, isLoaded }.
// markExcluded is what the dismiss flow calls to persist a dismissal.
// But useGlowDismiss is the public dismiss API (decision 03-05).
// No consumer use case beyond what useGlowDismiss already provides.
// Internal consumers: ActiveFeatureContext.tsx, useActiveFeature.ts

// useFeatures -- returns FeatureConfig[].
// This is the array the consumer already has -- they passed it to the provider.
// No consumer use case: they already hold this data.
// Internal consumers: useActiveFeature.ts
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Export everything, document later | Audit exports against docs before release | Pre-1.0 best practice | Prevents API surface creep; every export is a contract |
| Separate "internal" and "public" barrel files | Single index.ts; internal files import via direct paths | This codebase convention (established Phase 2) | Simple. No indirection. Internal imports are path-based; public API is the single barrel. |

**Deprecated/outdated:**
- The four hooks (`useGlowTargets`, `useTargetsDispatch`, `useGlowExclusions`, `useFeatures`) as public exports: they were added in Phase 2 when the export surface was being established and the internal/public boundary had not yet been drawn. They are now confirmed internal-only (useGlowDismiss is the sole public dismiss API per decision 03-05; the other hooks expose registration and feature-config plumbing that no consumer needs).

---

## Open Questions

1. **Should ReleaseGlowProviderProps and GlowTargetProps get full props tables in their API Reference entries, or just a reference to the component entry?**
   - What we know: The props are already documented in the component entries (ReleaseGlowProvider table, GlowTarget table). Repeating them would be redundant.
   - What's unclear: Whether a consumer looking at the type directly (e.g. in their IDE autocomplete) expects to find the fields documented at the type's entry or is satisfied to be pointed to the component.
   - Recommendation: Keep entries minimal. One sentence describing the type's purpose, and a note like "See [ReleaseGlowProvider](#releaseglowprovider) for the full props reference." This avoids duplication and keeps the README DRY.

2. **Should the four removed hooks generate a CHANGELOG entry or any consumer-facing notice?**
   - What we know: The package is at v0.1 (pre-semver-stability). The hooks were never documented. The STATE.md records the internal-only decisions.
   - What's unclear: Whether the project has a CHANGELOG file that tracks removals.
   - Recommendation: Check for a CHANGELOG.md or changeset files. If one exists, add a note. If not, the STATE.md decision log is sufficient. This does not block the phase.

---

## Sources

### Primary (HIGH confidence)
- `packages/react/src/index.ts` -- the export surface; read directly
- `packages/react/README.md` -- the current documentation; read directly; every "documented" / "not documented" claim above is a direct comparison against this file
- `packages/react/src/hooks/useGlowDismiss.ts` -- useGlowDismiss implementation; the no-op guard on line 26 is the source of the documented constraint
- `packages/react/src/contexts/TargetsContext.tsx` -- useGlowTargets and useTargetsDispatch implementations; confirms they expose internal registration plumbing
- `packages/react/src/contexts/ExclusionsContext.tsx` -- useGlowExclusions implementation; confirms it exposes internal persistence plumbing
- `packages/react/src/contexts/FeaturesContext.tsx` -- useFeatures implementation; confirms it returns the same array the consumer already holds
- `packages/react/src/storage/LocalStorageAdapter.ts` -- confirms the class is the default adapter with in-memory fallback; not documented as a standalone entry
- `packages/react/src/types.ts` -- confirms ReleaseGlowProviderProps and GlowTargetProps are exported types with no dedicated README entry
- `.planning/STATE.md` -- confirms decision 03-05 (useGlowDismiss is the sole public dismiss API) and decision 03-02 (useActiveFeatureContext is internal-only)
- `.planning/phases/04-documentation-testing/04-RESEARCH.md` -- confirms README section ordering convention and documentation patterns established in Phase 4

### Secondary (MEDIUM confidence)
- Internal import paths verified by reading GlowTarget.tsx, ActiveFeatureContext.tsx, and useActiveFeature.ts: all four hooks-to-be-removed are consumed internally via direct path imports, not via the barrel. This means removing them from index.ts will not break internal wiring.

### Tertiary (LOW confidence)
- None. This phase is a closed-system audit. All findings are derived from direct source reading.

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- no new libraries; all tooling already in place and verified
- Architecture: HIGH -- export surface and README structure read directly from source; no inference required
- Pitfalls: HIGH -- each pitfall is grounded in a specific source file and verified import path

**Research date:** 2026-02-04
**Valid until:** 2026-03-04 (stable; only invalidated if index.ts or README changes before this phase executes)
