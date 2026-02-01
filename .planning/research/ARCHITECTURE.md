# Architecture Research

**Domain:** React Component Libraries with Provider Patterns (Feature Highlighting)
**Researched:** 2026-02-02
**Confidence:** HIGH

## Standard Architecture

### System Overview

```
┌─────────────────────────────────────────────────────────────┐
│                     Application Root                         │
│  ┌──────────────────────────────────────────────────────┐   │
│  │            ReleaseGlowProvider                        │   │
│  │  - Reads config (features, storage adapter)          │   │
│  │  - Manages active feature state                      │   │
│  │  - Exposes registration API via Context              │   │
│  └──────┬──────────────────────────────────────────┬────┘   │
│         │                                           │        │
│         ↓                                           ↓        │
├─────────────────────────────────────────────────────────────┤
│                    Component Layer                           │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │  GlowTarget  │  │  GlowTarget  │  │  GlowTarget  │      │
│  │  id="feat-1" │  │  id="feat-2" │  │  id="feat-3" │      │
│  │              │  │              │  │              │      │
│  │ - Register   │  │ - Register   │  │ - Register   │      │
│  │ - Measure    │  │ - Measure    │  │ - Measure    │      │
│  │ - Ref        │  │ - Ref        │  │ - Ref        │      │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘      │
│         │                  │                  │              │
│         ↓                  ↓                  ↓              │
│  Provider tracks: {feat-1: mounted, feat-2: mounted, ...}   │
│                           │                                  │
├───────────────────────────┼──────────────────────────────────┤
│                           ↓                                  │
│                   Eligibility Engine                         │
│  1. Feature active in config?                                │
│  2. Target mounted?                                          │
│  3. Already dismissed? (check Exclusion Store)               │
│  4. Custom rules pass?                                       │
│  → Result: [eligible_feature_id] or null                     │
│                           │                                  │
├───────────────────────────┼──────────────────────────────────┤
│                           ↓                                  │
│                    Overlay Renderer                          │
│  (Portal-based, positioned via getBoundingClientRect)        │
│  ┌────────────────────────────────────────────────┐         │
│  │  Headless Primitives:                          │         │
│  │  - GlowOverlay (positioning logic)             │         │
│  │  - GlowContent (unstyled container)            │         │
│  │  - GlowDismiss (dismissal handler)             │         │
│  └────────────────────────────────────────────────┘         │
│                           │                                  │
│                           ↓                                  │
│                  Dismissal → Exclusion Store                 │
│                  (localStorage default, customizable)        │
└─────────────────────────────────────────────────────────────┘
```

### Component Responsibilities

| Component | Responsibility | Typical Implementation |
|-----------|----------------|------------------------|
| ReleaseGlowProvider | - Accept config (features, storage)<br/>- Manage mounted target registry<br/>- Run eligibility checks<br/>- Provide context to children | Custom Provider component with useReducer for state, custom hook for consumption |
| GlowTarget | - Register with provider on mount<br/>- Unregister on unmount<br/>- Expose ref for positioning<br/>- Wrap target UI component | Wrapper component using useLayoutEffect for registration, React.cloneElement or children pattern |
| Eligibility Engine | - Check feature active state<br/>- Verify target mounted<br/>- Query exclusion store<br/>- Evaluate custom rules<br/>- Return single eligible feature | Pure function or hook, called on state changes (memoized to prevent re-render storms) |
| Exclusion Store | - Check if feature dismissed<br/>- Record dismissals (version-scoped)<br/>- Support custom adapters | Interface with localStorage default, async-capable for backend adapters |
| Overlay Renderer | - Position overlay at target<br/>- Render headless primitives<br/>- Handle dismissal clicks<br/>- Update on scroll/resize | Portal component using getBoundingClientRect + useLayoutEffect for positioning |

## Recommended Project Structure

```
src/
├── core/                  # Framework-agnostic logic
│   ├── eligibility.ts     # Feature eligibility checking
│   ├── exclusion.ts       # Dismissal tracking interface
│   └── types.ts           # Core type definitions
├── react/                 # React-specific implementation
│   ├── provider/
│   │   ├── ReleaseGlowProvider.tsx  # Main provider component
│   │   ├── context.ts               # Context definition + custom hook
│   │   └── useTargetRegistry.ts     # Hook managing mounted targets
│   ├── components/
│   │   ├── GlowTarget.tsx           # Target wrapper component
│   │   └── GlowOverlay.tsx          # Overlay primitives
│   └── hooks/
│       ├── useGlowContext.ts        # Consumer hook (fails fast if no provider)
│       └── useGlowPosition.ts       # Positioning logic with getBoundingClientRect
├── storage/
│   ├── localStorage.ts    # Default localStorage adapter
│   └── types.ts           # Storage adapter interface
├── index.ts               # Public API exports
└── __tests__/
    ├── eligibility.test.ts
    ├── exclusion.test.ts
    └── integration.test.tsx
```

### Structure Rationale

- **core/**: Framework-agnostic business logic enables future Vue/Svelte bindings without duplication. Pure functions are easier to test and reason about.
- **react/**: React-specific bindings isolated from core logic. This separation follows the headless component pattern seen in libraries like Radix UI and React Aria.
- **provider/**: Provider logic separated into context definition, registry management, and the provider component itself. This follows Kent C. Dodds' pattern of custom provider + custom consumer hook.
- **storage/**: Adapter pattern for storage enables users to swap localStorage for backend persistence without touching core library code.

## Architectural Patterns

### Pattern 1: Component Self-Registration via Context

**What:** Components register themselves with the provider when mounted, enabling the provider to track "what's currently on screen" without DOM queries.

**When to use:** When the library needs to know which components exist dynamically (not known at config time). Essential for ReleaseGlow since targets only exist when their parent components render.

**Trade-offs:**
- **Pro:** Reactive - automatically tracks mount/unmount
- **Pro:** No fragile CSS selectors or DOM traversal
- **Con:** Requires Context re-renders when registry changes
- **Mitigation:** Separate registry state from other provider state to limit re-render scope

**Example:**
```typescript
// In ReleaseGlowProvider
const [mountedTargets, setMountedTargets] = useState<Set<string>>(new Set());

const registerTarget = useCallback((targetId: string) => {
  setMountedTargets(prev => new Set(prev).add(targetId));
}, []);

const unregisterTarget = useCallback((targetId: string) => {
  setMountedTargets(prev => {
    const next = new Set(prev);
    next.delete(targetId);
    return next;
  });
}, []);

// In GlowTarget
useLayoutEffect(() => {
  registerTarget(id);
  return () => unregisterTarget(id);
}, [id, registerTarget, unregisterTarget]);
```

### Pattern 2: Custom Provider + Consumer Hook (Kent C. Dodds Pattern)

**What:** Don't export raw Context. Export only a custom Provider component and a custom consumer hook (`useGlowContext`). The hook throws if used outside the provider.

**When to use:** Always for library Context APIs. Prevents misuse and provides better error messages.

**Trade-offs:**
- **Pro:** Fails fast with clear error message
- **Pro:** Encapsulates implementation details
- **Pro:** Future-proof - can change Context structure without breaking consumers
- **Con:** None - this is best practice

**Example:**
```typescript
// context.ts
const GlowContext = createContext<GlowContextValue | undefined>(undefined);

export function useGlowContext() {
  const context = useContext(GlowContext);
  if (context === undefined) {
    throw new Error('useGlowContext must be used within ReleaseGlowProvider');
  }
  return context;
}

// Don't export GlowContext directly
```

### Pattern 3: Headless Overlay with Portal + getBoundingClientRect

**What:** Render overlay content via React Portal to avoid z-index issues. Position using `getBoundingClientRect()` called in `useLayoutEffect` to measure target location before paint.

**When to use:** When overlays must position relative to arbitrary DOM elements. Standard for tooltips, popovers, highlights.

**Trade-offs:**
- **Pro:** Avoids z-index stacking context issues
- **Pro:** Works with scrollable containers
- **Con:** Requires measuring on every render if target moves
- **Mitigation:** Throttle resize/scroll listeners

**Example:**
```typescript
function GlowOverlay({ targetRef, children }) {
  const [position, setPosition] = useState({ top: 0, left: 0 });

  useLayoutEffect(() => {
    if (!targetRef.current) return;

    const rect = targetRef.current.getBoundingClientRect();
    setPosition({
      top: rect.top + window.scrollY,
      left: rect.left + window.scrollX,
    });
  }, [targetRef]);

  return createPortal(
    <div style={{ position: 'absolute', top: position.top, left: position.left }}>
      {children}
    </div>,
    document.body
  );
}
```

### Pattern 4: Eligibility as Pure Function (Performance Pattern)

**What:** Separate eligibility checking into a pure function that takes all inputs explicitly. Wrap in `useMemo` to prevent unnecessary re-computation.

**When to use:** When state updates are frequent but eligibility doesn't change often.

**Trade-offs:**
- **Pro:** Easy to test (no React required)
- **Pro:** Prevents cascading re-renders
- **Con:** Requires careful dependency tracking
- **Mitigation:** Use exhaustive deps linter rules

**Example:**
```typescript
// Pure function in core/eligibility.ts
export function checkEligibility(
  features: Feature[],
  mountedTargets: Set<string>,
  exclusions: ExclusionStore,
  customRules?: CustomRuleFn
): string | null {
  // Logic here - no hooks, no side effects
}

// In provider
const eligibleFeatureId = useMemo(
  () => checkEligibility(config.features, mountedTargets, exclusionStore),
  [config.features, mountedTargets, exclusionStore]
);
```

### Pattern 5: Version-Scoped Storage Keys

**What:** Store dismissals keyed by `{featureId}@{version}` instead of just `{featureId}`. Allows re-highlighting when features change significantly.

**When to use:** When features evolve over time and users should see updates even if dismissed earlier.

**Trade-offs:**
- **Pro:** Re-engagement when features improve
- **Con:** Requires version management in config
- **Mitigation:** Semantic versioning or changelog-based versioning

**Example:**
```typescript
// Storage key format
const storageKey = `releaseglow:dismissed:${featureId}@${version}`;

// Checking dismissal
function isDismissed(featureId: string, version: string): boolean {
  return localStorage.getItem(`releaseglow:dismissed:${featureId}@${version}`) !== null;
}
```

## Data Flow

### Initialization Flow

```
User wraps app with <ReleaseGlowProvider config={config}>
    ↓
Provider initializes:
  - Empty mountedTargets: Set<string>
  - ExclusionStore (localStorage or custom)
  - Context value: { registerTarget, unregisterTarget, mountedTargets, config }
    ↓
Provider renders children
    ↓
Child components render, GlowTargets mount
    ↓
Each GlowTarget calls registerTarget(id) in useLayoutEffect
    ↓
Provider updates mountedTargets state
    ↓
Provider re-runs eligibility check
    ↓
If eligible feature found → render overlay at target position
```

### Dismissal Flow

```
User clicks dismiss button in overlay
    ↓
Overlay calls onDismiss callback from context
    ↓
Provider writes to ExclusionStore: store.markDismissed(featureId, version)
    ↓
Provider updates internal state (removes from active highlights)
    ↓
Overlay unmounts
    ↓
Future eligibility checks return null for dismissed features
```

### Target Mount/Unmount Flow

```
Target component mounts
    ↓
GlowTarget's useLayoutEffect runs
    ↓
Calls registerTarget(id)
    ↓
Provider adds id to mountedTargets Set
    ↓
Eligibility check re-runs (target now eligible)
    ↓ (user navigates away)
Target component unmounts
    ↓
GlowTarget cleanup function runs
    ↓
Calls unregisterTarget(id)
    ↓
Provider removes id from mountedTargets Set
    ↓
Eligibility check re-runs (target no longer eligible, overlay hides)
```

### Key Data Flows

1. **Config → Provider → Targets:** Features defined in config, provider makes them available, targets check if they match any active feature.

2. **Target Registration → Eligibility → Display:** Targets register dynamically, provider checks eligibility, overlay renders for eligible features.

3. **Dismissal → Storage → Future Checks:** User dismisses, stored permanently (version-scoped), future eligibility checks respect dismissal.

## Build Order Recommendations

Based on dependency analysis, recommended implementation order:

### Phase 1: Core Types & Interfaces (No Dependencies)
- `core/types.ts` - Feature, Config, ExclusionStore interfaces
- `storage/types.ts` - Storage adapter interface

**Rationale:** Everything depends on types. Define contracts first.

### Phase 2: Storage Implementation (Depends: types)
- `storage/localStorage.ts` - Default localStorage adapter
- Tests for storage

**Rationale:** Exclusion store is needed by eligibility engine. Simple to implement, unblocks other work.

### Phase 3: Eligibility Engine (Depends: types, storage)
- `core/eligibility.ts` - Pure function eligibility checking
- Tests for eligibility logic

**Rationale:** Business logic should be framework-agnostic. Test thoroughly before adding React complexity.

### Phase 4: React Context & Provider (Depends: types, eligibility, storage)
- `react/provider/context.ts` - Context definition + useGlowContext hook
- `react/provider/useTargetRegistry.ts` - Target tracking hook
- `react/provider/ReleaseGlowProvider.tsx` - Main provider component
- Tests for provider state management

**Rationale:** Provider orchestrates everything. Needs eligibility and storage to be functional.

### Phase 5: Target Component (Depends: provider)
- `react/components/GlowTarget.tsx` - Wrapper component
- Tests for registration lifecycle

**Rationale:** Targets register with provider. Provider must exist first.

### Phase 6: Overlay & Positioning (Depends: provider, targets)
- `react/hooks/useGlowPosition.ts` - Positioning logic
- `react/components/GlowOverlay.tsx` - Headless overlay primitives
- Tests for positioning calculations

**Rationale:** Overlay needs targets to exist and be registered. Most complex visual logic, build last.

### Dependency Diagram

```
types.ts
    ↓
storage/localStorage.ts
    ↓
core/eligibility.ts
    ↓
react/provider/ (context, registry, provider component)
    ↓
react/components/GlowTarget.tsx
    ↓
react/components/GlowOverlay.tsx
```

## State Management Approach

### Recommendation: React Context + useReducer

**Why useReducer over useState:**
- Multiple related state updates (mountedTargets, activeFeature, dismissedFeatures)
- Complex state transitions (dismissal affects multiple fields)
- Easier to test reducers than stateful components

**Why Context:**
- Provider pattern is standard for React libraries
- Target components need access to registration functions
- No need for external state library (Zustand/Redux) - adds bundle size
- Context re-render performance is acceptable for this use case (small state, infrequent updates)

**Context Value Structure:**
```typescript
interface GlowContextValue {
  // Functions (stable via useCallback)
  registerTarget: (id: string, ref: RefObject<HTMLElement>) => void;
  unregisterTarget: (id: string) => void;
  dismissFeature: (featureId: string) => void;

  // State (updated via reducer)
  mountedTargets: Map<string, RefObject<HTMLElement>>;
  activeFeatureId: string | null;

  // Config (stable reference)
  config: ReleaseGlowConfig;
}
```

**Avoiding Re-render Performance Issues:**

1. **Separate registration context from display context** - Targets only subscribe to registration functions (stable), not to active feature changes.

2. **Memoize eligibility computation** - Wrap `checkEligibility` in `useMemo` with proper dependencies.

3. **Use refs for positioning** - Store target DOM refs, not trigger re-renders when measuring.

## Scaling Considerations

| Scale | Architecture Adjustments |
|-------|--------------------------|
| 1-10 features, 1-5 targets | Standard architecture works perfectly. No special considerations. |
| 10-50 features, 5-20 targets | Monitor Context re-renders. Consider splitting Context if performance degrades. |
| 50+ features, 20+ targets | Unlikely use case (too many highlights = noise), but if needed: Consider moving to lightweight store (Zustand) or implementing subscription-based updates instead of Context. |

### Scaling Priorities

1. **First bottleneck: Context re-renders when mountedTargets changes**
   - **Detection:** Many targets mounting simultaneously on page load
   - **Fix:** Batch target registrations using unstable_batchedUpdates or transition to subscription model
   - **Likelihood:** Low - most apps have 2-5 targets max per page

2. **Second bottleneck: Overlay position recalculation on scroll/resize**
   - **Detection:** Janky scrolling when overlay visible
   - **Fix:** Throttle position updates (100-200ms), use IntersectionObserver for scroll
   - **Likelihood:** Medium - depends on user's scroll behavior

3. **Third bottleneck: localStorage synchronous I/O**
   - **Detection:** Dismissal action feels sluggish
   - **Fix:** Move to async storage adapter (IndexedDB), queue writes
   - **Likelihood:** Very low - localStorage is fast enough for this use case

## Anti-Patterns

### Anti-Pattern 1: Querying DOM for Target Elements

**What people do:** Use `document.querySelector` or React refs traversal to find target elements.

**Why it's wrong:**
- Fragile - breaks if DOM structure changes
- Doesn't respect React component lifecycle
- Can query before target renders
- CSS selectors are user-controlled, not library-controlled

**Do this instead:** Component self-registration pattern. Targets explicitly register via Context on mount.

### Anti-Pattern 2: Global Singleton State Outside React

**What people do:** Create a global registry object outside React tree, update it imperatively.

**Why it's wrong:**
- Breaks React's reactivity model
- Doesn't trigger re-renders
- Hard to test
- Doesn't clean up on unmount

**Do this instead:** State lives in React Provider, updates flow through Context, cleanup happens in useEffect return.

### Anti-Pattern 3: Storing DOM Measurements in State

**What people do:** Store `getBoundingClientRect()` result in useState, re-measure on every render.

**Why it's wrong:**
- Causes layout thrashing (read → write → read cycles)
- Unnecessary re-renders
- Stale measurements if element moves

**Do this instead:** Measure in `useLayoutEffect`, store refs not measurements, calculate position on-demand during render.

### Anti-Pattern 4: Rendering All Overlays, Hiding with CSS

**What people do:** Render overlay component for every feature, use `display: none` to hide inactive ones.

**Why it's wrong:**
- Unnecessary React tree size
- All overlays in DOM even if dismissed
- Accessibility issues (hidden overlays still in tab order)

**Do this instead:** Conditionally render only the active overlay. `{activeFeatureId && <GlowOverlay />}`

### Anti-Pattern 5: Prop Drilling Through Multiple Layers

**What people do:** Pass config and callbacks through every intermediate component to reach targets.

**Why it's wrong:**
- Couples unrelated components to ReleaseGlow
- Refactoring nightmare
- Defeats purpose of library (minimal integration)

**Do this instead:** Context provides config/callbacks directly to GlowTarget, skipping intermediate components.

## Integration Points

### External Services (None Required)

ReleaseGlow is client-only by design. No external service integrations required.

### Internal Boundaries

| Boundary | Communication | Notes |
|----------|---------------|-------|
| Core ↔ React | Import/export | Core is pure TypeScript, React bindings import and use. One-way dependency: React → Core (never Core → React). |
| Provider ↔ Target | Context API | Provider exposes registration functions via Context, Targets consume via custom hook. |
| Provider ↔ Overlay | Context + Props | Provider determines what to show (via Context), Overlay component receives specific feature data via props. |
| Provider ↔ Storage | Adapter interface | Provider calls methods on ExclusionStore interface, doesn't know implementation details. Enables user customization. |

## React-Specific Patterns

### Hooks Usage Strategy

**useLayoutEffect for Registration:**
- Target registration must happen before paint to avoid flicker
- Ensures targets are registered before eligibility check runs

**useEffect for Non-Critical Updates:**
- Scroll/resize listeners can use `useEffect` (after paint)
- Storage writes can use `useEffect` (doesn't affect visual output)

**useCallback for Context Functions:**
- Registration/dismissal functions must have stable references
- Prevents downstream components from re-rendering unnecessarily

**useMemo for Expensive Computations:**
- Eligibility checking (if features array is large)
- Position calculations (if complex logic)

### Ref Management

**Target Refs:** Each GlowTarget exposes a ref to its wrapped DOM element. Provider stores these refs in a Map for positioning lookups.

**Overlay Ref:** Overlay measures itself in useLayoutEffect to calculate optimal position (above vs below target).

**Pattern:**
```typescript
// In GlowTarget
const targetRef = useRef<HTMLElement>(null);

useLayoutEffect(() => {
  registerTarget(id, targetRef);
  return () => unregisterTarget(id);
}, [id, registerTarget, unregisterTarget]);

// In Provider
const targetRefs = useRef<Map<string, RefObject<HTMLElement>>>(new Map());

// In Overlay
const targetRef = targetRefs.current.get(activeFeatureId);
const rect = targetRef?.current?.getBoundingClientRect();
```

## TypeScript Considerations

**Generic Config Types:** Allow users to extend config with custom properties:

```typescript
interface ReleaseGlowConfig<TCustom = unknown> {
  features: Feature<TCustom>[];
  storage?: ExclusionStore;
  customRules?: (feature: Feature<TCustom>) => boolean;
}
```

**Exported Types:** Export all interfaces for user extensibility (custom storage adapters, custom rules).

**Strict Null Checks:** Use strict TypeScript - Context value can be undefined, forcing proper error handling.

## Sources

### HIGH Confidence (Official Documentation & Verified Sources)
- [React useLayoutEffect Official Docs](https://react.dev/reference/react/useLayoutEffect) - Official pattern for measuring before paint
- [Kent C. Dodds: How to use React Context effectively](https://kentcdodds.com/blog/how-to-use-react-context-effectively) - Custom provider + consumer hook pattern
- [Martin Fowler: Headless Component Pattern](https://martinfowler.com/articles/headless-component.html) - Separation of logic and presentation
- [Headless UI v2.0 Official Docs](https://headlessui.com/v1/react/popover) - Anchor positioning patterns
- [TanStack Query Official Docs](https://tanstack.com/query/latest/docs/framework/react/overview) - Provider pattern reference

### MEDIUM Confidence (Community Best Practices)
- [React Context Provider Patterns 2026](https://www.patterns.dev/react/react-2026/)
- [React Architecture Patterns 2026](https://www.bacancytechnology.com/blog/react-architecture-patterns-and-best-practices)
- [Building a Component Registry in React (Medium)](https://medium.com/front-end-weekly/building-a-component-registry-in-react-4504ca271e56)
- [Material UI Theming](https://mui.com/material-ui/customization/theming/) - Provider structure examples
- [React Portals LogRocket Guide](https://blog.logrocket.com/learn-react-portals-example/)

### LOW Confidence (WebSearch Only)
- [React Onboarding Libraries Comparison 2026](https://onboardjs.com/blog/5-best-react-onboarding-libraries-in-2025-compared) - Similar domain patterns
- [Feature Flags in React 2026](https://docs.getunleash.io/feature-flag-tutorials/react) - Config-driven patterns

---
*Architecture research for: ReleaseGlow (React Feature Highlighting Library)*
*Researched: 2026-02-02*
