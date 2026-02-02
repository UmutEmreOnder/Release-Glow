# Phase 2: Core Provider & Target System - Research

**Researched:** 2026-02-02
**Domain:** React Context API, localStorage persistence, component lifecycle management
**Confidence:** HIGH

## Summary

This phase implements a provider-based architecture using React Context API for state management, localStorage for persistence with in-memory fallback, and useEffect lifecycle hooks for target registration. The standard approach separates state and dispatch into distinct contexts to minimize re-renders, uses Promise-based storage adapters for flexibility, and follows React's mount/unmount patterns for component registration.

The architecture must handle SSR hydration mismatches (localStorage only available client-side), QuotaExceededError gracefully (private browsing, storage quota), and React 18's automatic batching (already handles multiple state updates efficiently). TypeScript provides type-only validation without runtime overhead, meeting bundle size constraints.

**Primary recommendation:** Implement separate contexts for targets (high-frequency updates) and exclusions (low-frequency), provide custom hooks (useGlowTargets, useGlowExclusions) for clean consumption, and use localStorage wrapper with try-catch for QuotaExceededError fallback to in-memory storage.

## Standard Stack

The established libraries/tools for this domain:

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| React | 18.x+ | Component framework | Automatic batching, modern Context API, Strict Mode validation |
| TypeScript | 5.x+ | Type safety | Type-only validation (zero runtime cost), isolatedDeclarations support |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| N/A | - | No external dependencies needed | Built-in React APIs and Web Storage API sufficient |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Context API | Redux/Zustand | Overkill for this scope; Context + useReducer sufficient for provider-level state |
| localStorage | IndexedDB | More complex API; localStorage adequate for simple key-value exclusion storage |
| Custom hooks | Direct useContext | Possible but loses error checking and cleaner API |

**Installation:**
```bash
# No additional dependencies required
# React 18+ already in package.json from Phase 1
```

## Architecture Patterns

### Recommended Project Structure
```
packages/react/src/
├── contexts/
│   ├── TargetsContext.tsx      # Target registry state + custom hooks
│   ├── ExclusionsContext.tsx   # Exclusion state + custom hooks
│   └── types.ts                # Shared context types
├── components/
│   ├── ReleaseGlowProvider.tsx # Main provider component
│   └── GlowTarget.tsx          # Target registration wrapper
├── storage/
│   ├── StorageAdapter.ts       # Storage adapter interface
│   ├── LocalStorageAdapter.ts  # Default localStorage implementation
│   └── MemoryStorageAdapter.ts # Fallback in-memory storage
└── types.ts                    # Public API types
```

### Pattern 1: Split Context for Performance
**What:** Separate concerns into distinct contexts - targets (frequently updated) and exclusions (rarely updated)
**When to use:** When different parts of state update at different frequencies
**Example:**
```typescript
// Source: https://kentcdodds.com/blog/how-to-use-react-context-effectively
// Verified: https://react.dev/learn/scaling-up-with-reducer-and-context

// contexts/TargetsContext.tsx
import { createContext, useContext, useState, ReactNode } from 'react';

const TargetsContext = createContext<Set<string> | undefined>(undefined);
const TargetsDispatchContext = createContext<
  ((updater: (prev: Set<string>) => Set<string>) => void) | undefined
>(undefined);

export function TargetsProvider({ children }: { children: ReactNode }) {
  const [targets, setTargets] = useState<Set<string>>(new Set());

  return (
    <TargetsContext.Provider value={targets}>
      <TargetsDispatchContext.Provider value={setTargets}>
        {children}
      </TargetsDispatchContext.Provider>
    </TargetsContext.Provider>
  );
}

export function useGlowTargets() {
  const context = useContext(TargetsContext);
  if (context === undefined) {
    throw new Error('useGlowTargets must be used within ReleaseGlowProvider');
  }
  return context;
}

export function useTargetsDispatch() {
  const context = useContext(TargetsDispatchContext);
  if (context === undefined) {
    throw new Error('useTargetsDispatch must be used within ReleaseGlowProvider');
  }
  return context;
}
```

### Pattern 2: useEffect Registration Lifecycle
**What:** Register/unregister targets on mount/unmount using useEffect cleanup
**When to use:** Standard pattern for managing external system subscriptions
**Example:**
```typescript
// Source: https://react.dev/reference/react/useEffect

// components/GlowTarget.tsx
import { useEffect, useRef } from 'react';
import { useTargetsDispatch } from '../contexts/TargetsContext';

export function GlowTarget({
  targetId,
  children
}: {
  targetId: string;
  children: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null);
  const dispatch = useTargetsDispatch();

  useEffect(() => {
    // Setup: Register target on mount
    dispatch(prev => new Set(prev).add(targetId));

    // Cleanup: Unregister target on unmount
    return () => {
      dispatch(prev => {
        const next = new Set(prev);
        next.delete(targetId);
        return next;
      });
    };
  }, [targetId, dispatch]);

  return <div ref={ref}>{children}</div>;
}
```

### Pattern 3: localStorage with QuotaExceededError Handling
**What:** Try-catch wrapper for localStorage operations with automatic fallback to in-memory storage
**When to use:** Always when using localStorage in production (private browsing throws exceptions)
**Example:**
```typescript
// Source: https://mmazzarolo.com/blog/2022-06-25-local-storage-status/
// Verified: https://developer.mozilla.org/en-US/docs/Web/API/Storage/setItem

// storage/LocalStorageAdapter.ts
export class LocalStorageAdapter implements StorageAdapter {
  private fallbackStorage = new Map<string, string>();
  private useFallback = false;

  async getItem(key: string): Promise<string | null> {
    if (this.useFallback) {
      return this.fallbackStorage.get(key) ?? null;
    }

    try {
      return localStorage.getItem(key);
    } catch (error) {
      this.useFallback = true;
      return this.fallbackStorage.get(key) ?? null;
    }
  }

  async setItem(key: string, value: string): Promise<void> {
    if (this.useFallback) {
      this.fallbackStorage.set(key, value);
      return;
    }

    try {
      localStorage.setItem(key, value);
    } catch (error) {
      // QuotaExceededError or SecurityError
      this.useFallback = true;
      this.fallbackStorage.set(key, value);

      // Notify developer via callback if provided
      if (this.onError) {
        this.onError(error as Error);
      }
    }
  }

  async removeItem(key: string): Promise<void> {
    if (this.useFallback) {
      this.fallbackStorage.delete(key);
      return;
    }

    try {
      localStorage.removeItem(key);
    } catch (error) {
      this.useFallback = true;
      this.fallbackStorage.delete(key);
    }
  }
}
```

### Pattern 4: SSR-Safe Storage Reading
**What:** Use useEffect to read from localStorage after hydration completes
**When to use:** Always with SSR frameworks (Next.js, Remix) to avoid hydration mismatches
**Example:**
```typescript
// Source: https://react.dev/reference/react/useEffect#displaying-different-content-on-the-client-and-the-server

// contexts/ExclusionsContext.tsx
export function ExclusionsProvider({
  children,
  storageAdapter
}: ExclusionsProviderProps) {
  const [exclusions, setExclusions] = useState<Set<string>>(new Set());

  useEffect(() => {
    // Only runs on client after hydration
    async function loadExclusions() {
      const keys = await storageAdapter.getAllKeys?.() ?? [];
      const excluded = new Set<string>();

      for (const key of keys) {
        if (key.startsWith('releaseglow:')) {
          const featureVersion = key.replace('releaseglow:', '');
          excluded.add(featureVersion);
        }
      }

      setExclusions(excluded);
    }

    loadExclusions();
  }, [storageAdapter]);

  return (
    <ExclusionsContext.Provider value={exclusions}>
      <ExclusionsDispatchContext.Provider value={setExclusions}>
        {children}
      </ExclusionsDispatchContext.Provider>
    </ExclusionsContext.Provider>
  );
}
```

### Pattern 5: Custom Provider Component
**What:** Single provider component that composes multiple context providers
**When to use:** Always - simplifies consumer API and encapsulates complexity
**Example:**
```typescript
// Source: https://react.dev/learn/scaling-up-with-reducer-and-context

// components/ReleaseGlowProvider.tsx
import { TargetsProvider } from '../contexts/TargetsContext';
import { ExclusionsProvider } from '../contexts/ExclusionsContext';

export interface ReleaseGlowProviderProps {
  children: ReactNode;
  features: FeatureItem[];
  storageAdapter?: StorageAdapter;
  onStorageError?: (error: Error) => void;
}

export function ReleaseGlowProvider({
  children,
  features,
  storageAdapter = new LocalStorageAdapter(),
  onStorageError
}: ReleaseGlowProviderProps) {
  return (
    <TargetsProvider>
      <ExclusionsProvider
        storageAdapter={storageAdapter}
        onStorageError={onStorageError}
      >
        {children}
      </ExclusionsProvider>
    </TargetsProvider>
  );
}
```

### Anti-Patterns to Avoid

- **Single monolithic context:** Don't put targets and exclusions in one context - causes unnecessary re-renders when targets register/unregister
- **Direct context export:** Don't export raw contexts - always use custom hooks with error checking for cleaner API and better DX
- **Synchronous localStorage reads in render:** Don't read localStorage during SSR render - causes hydration mismatches; use useEffect
- **Missing cleanup functions:** Don't forget cleanup in useEffect - React Strict Mode will expose registration leaks
- **Creating new Set/Object every render:** Don't create new Set() outside useMemo/useState - causes infinite re-render loops
- **Runtime validation libraries:** Don't use Zod/Yup for config validation - TypeScript-only validation maintains zero-bundle-size for types

## Don't Hand-Roll

Problems that look simple but have existing solutions:

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| localStorage error handling | Custom wrapper checking availability | Try-catch around each operation | Private browsing mode storage exists but throws; need per-operation handling |
| Context consumer validation | Manual undefined checks | Custom hooks with error throwing | Provides helpful error messages, prevents silent failures |
| Set immutability | Custom Set wrapper class | `new Set(prev)` in state updater | React requires new reference for re-render; built-in Set constructor sufficient |
| Multiple provider instances | Custom singleton pattern | Warning via useEffect + ref | React doesn't prevent multiple providers; developer education via console.warn sufficient |

**Key insight:** React's built-in patterns (useEffect cleanup, state updater functions, Context + custom hooks) already solve most architectural challenges. External libraries add bundle size without benefit for this scope.

## Common Pitfalls

### Pitfall 1: QuotaExceededError Crashes App
**What goes wrong:** localStorage.setItem() throws exception in private browsing or when quota exceeded, crashing the app
**Why it happens:** Browsers throw QuotaExceededError (code 22), NS_ERROR_DOM_QUOTA_REACHED (Firefox), or SecurityError depending on browser/mode
**How to avoid:** Wrap every localStorage operation in try-catch, immediately fall back to in-memory storage on first error
**Warning signs:** User reports app crashes in private/incognito mode, error logs showing "QuotaExceededError"

### Pitfall 2: SSR Hydration Mismatch
**What goes wrong:** Server renders with default state, client reads localStorage and re-renders, causing "Text content did not match" warning
**Why it happens:** localStorage is window-only API, unavailable during SSR; reading in render causes server/client mismatch
**How to avoid:** Only read localStorage in useEffect (client-only), accept the initial render shows loading/default state
**Warning signs:** Console warnings about hydration mismatches, brief flash of wrong state on page load

### Pitfall 3: StrictMode Double Registration
**What goes wrong:** In development, targets register twice because StrictMode runs mount-unmount-mount cycle
**Why it happens:** React 18 StrictMode intentionally double-mounts components to validate cleanup logic
**How to avoid:** Ensure cleanup function in useEffect properly mirrors setup (Set.delete mirrors Set.add)
**Warning signs:** Target count is double expected in development, but correct in production

### Pitfall 4: Context Re-render Cascade
**What goes wrong:** Every target registration triggers re-render of all components consuming the targets context
**Why it happens:** Context value change notifies all consumers; single context for targets and exclusions causes both to re-render
**How to avoid:** Split contexts by concern (separate targets from exclusions), separate state from dispatch
**Warning signs:** React DevTools Profiler shows excessive re-renders on GlowTarget mount, sluggish UI with many targets

### Pitfall 5: Missing Custom Hook Error Messages
**What goes wrong:** Components using useContext directly outside provider get undefined, causing cryptic "Cannot read property X of undefined" errors
**Why it happens:** Context default value is undefined when no provider exists in tree
**How to avoid:** Never export raw contexts; always use custom hooks that validate context !== undefined and throw helpful error
**Warning signs:** Runtime errors mentioning undefined when using context, difficult to debug which provider is missing

### Pitfall 6: Non-Stable Storage Adapter Reference
**What goes wrong:** Passing new storage adapter instance on every parent render causes useEffect to re-run, re-loading exclusions repeatedly
**Why it happens:** `storageAdapter={new LocalStorageAdapter()}` creates new object every render, triggering useEffect dependency
**How to avoid:** Create storage adapter instance in parent component state/useMemo, or use default parameter value
**Warning signs:** Excessive storage reads in React DevTools, performance degradation with rapid parent re-renders

## Code Examples

Verified patterns from official sources:

### Custom Hook with Error Boundary
```typescript
// Source: https://kentcdodds.com/blog/how-to-use-react-context-effectively

function useGlowTargets() {
  const context = useContext(TargetsContext);
  if (context === undefined) {
    throw new Error(
      'useGlowTargets must be used within a ReleaseGlowProvider. ' +
      'Wrap your app or component tree with <ReleaseGlowProvider>.'
    );
  }
  return context;
}
```

### State Updater Pattern for Set
```typescript
// Source: https://react.dev/reference/react/useState

// Register target - creates new Set reference for React to detect change
setTargets(prev => {
  const next = new Set(prev); // Copy previous Set
  next.add(targetId);          // Mutate copy
  return next;                 // Return new reference
});

// Unregister target
setTargets(prev => {
  const next = new Set(prev);
  next.delete(targetId);
  return next;
});
```

### Version-Scoped Storage Key Pattern
```typescript
// Key format: releaseglow:<featureId>@<version>
const storageKey = `releaseglow:${featureId}@${version}`;

// Example keys:
// releaseglow:new-editor@1.0.0
// releaseglow:new-editor@1.0.1  // Different key - user sees highlight again
// releaseglow:dark-mode@2.0.0
```

### Promise-Based Storage Adapter Interface
```typescript
// Source: Adapter pattern best practices
// Verified: https://blog.logrocket.com/design-patterns-in-node-js-2/

export interface StorageAdapter {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

// Example backend adapter
export class DatabaseStorageAdapter implements StorageAdapter {
  constructor(private userId: string, private apiClient: ApiClient) {}

  async getItem(key: string): Promise<string | null> {
    const response = await this.apiClient.get(`/user-preferences/${this.userId}/${key}`);
    return response.value ?? null;
  }

  async setItem(key: string, value: string): Promise<void> {
    await this.apiClient.post(`/user-preferences/${this.userId}/${key}`, { value });
  }

  async removeItem(key: string): Promise<void> {
    await this.apiClient.delete(`/user-preferences/${this.userId}/${key}`);
  }
}
```

### React 18 Automatic Batching (No Manual Batching Needed)
```typescript
// Source: https://react.dev/blog/2022/03/29/react-v18

// Multiple state updates in async callback
async function handleDismiss(featureId: string, version: string) {
  await storageAdapter.setItem(`releaseglow:${featureId}@${version}`, 'true');

  // Both state updates batched automatically in React 18
  setExclusions(prev => new Set(prev).add(`${featureId}@${version}`));
  setLastDismissed(featureId);

  // Only ONE re-render occurs, not two
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Single context with combined state | Split contexts by update frequency | React 16.8+ (Hooks era) | Massive performance improvement - components only re-render when their specific context updates |
| Class components with lifecycle methods | Function components with useEffect | React 16.8 (Feb 2019) | Simpler registration logic, better cleanup patterns with useEffect return |
| Manual batching with unstable_batchedUpdates | Automatic batching everywhere | React 18 (Mar 2022) | No manual optimization needed for multiple setState calls |
| forwardRef for every wrapper | Direct ref on div wrapper | React 19+ (forwardRef deprecated for functions) | Simpler GlowTarget implementation without forwardRef complexity |
| Multiple npm packages for context | Built-in Context API sufficient | React 16.3+ | No external state management needed for provider-level state |

**Deprecated/outdated:**
- **Context.Consumer render props**: Legacy pattern; use useContext hook instead
- **componentDidMount/componentWillUnmount**: Class component lifecycle; use useEffect with cleanup
- **unstable_batchedUpdates**: Manual batching API; React 18+ batches automatically
- **defaultProps**: Being deprecated in favor of ES6 default parameters

## Open Questions

Things that couldn't be fully resolved:

1. **Multiple Provider Detection Strategy**
   - What we know: React logs warning "Detected multiple renderers concurrently rendering the same context provider" but doesn't prevent multiple instances
   - What's unclear: Whether library should throw error, log warning, or silently allow multiple providers (last one wins)
   - Recommendation: Use useEffect + ref to detect and console.warn in development mode; throwing breaks valid use cases (multiple apps on page)

2. **Feature Config Structure: Array vs Keyed Object**
   - What we know: Array is simpler API (`features={[...]}`), object is faster lookup by ID
   - What's unclear: Whether lookup performance matters for typical feature counts (5-20 features)
   - Recommendation: Start with array for simpler DX; can optimize to object if profiling shows issue (unlikely with <100 features)

3. **Initial Exclusions During SSR**
   - What we know: Can pass `initialExclusions` prop to avoid useEffect delay, but breaks typical storage adapter pattern
   - What's unclear: Whether SSR use case (eliminate flash) is common enough to warrant API complexity
   - Recommendation: Defer to Phase 3+ based on user feedback; most apps can accept brief loading state

4. **React 19 forwardRef Deprecation Impact**
   - What we know: forwardRef deprecated for function components in React 19, GlowTarget uses simple div wrapper (no forwarding needed)
   - What's unclear: Whether future React changes affect ref usage in wrapper components
   - Recommendation: Current div wrapper pattern doesn't use forwardRef, so unaffected; monitor React 19 stable release

## Sources

### Primary (HIGH confidence)
- React Official Docs - useEffect: https://react.dev/reference/react/useEffect
- React Official Docs - createContext: https://react.dev/reference/react/createContext
- React Blog - React v18 Automatic Batching: https://react.dev/blog/2022/03/29/react-v18
- React Official Docs - Scaling Up with Reducer and Context: https://react.dev/learn/scaling-up-with-reducer-and-context
- Kent C. Dodds - How to use React Context effectively: https://kentcdodds.com/blog/how-to-use-react-context-effectively
- MDN Web Docs - Storage.setItem(): https://developer.mozilla.org/en-US/docs/Web/API/Storage/setItem

### Secondary (MEDIUM confidence)
- Developer Way - Performant React apps with Context: https://www.developerway.com/posts/how-to-write-performant-react-apps-with-context
- Matteo Mazzarolo - Handling localStorage errors: https://mmazzarolo.com/blog/2022-06-25-local-storage-status/
- GitHub React Working Group - Automatic batching discussion: https://github.com/reactwg/react-18/discussions/21
- LogRocket - Design patterns in Node.js (Adapter pattern): https://blog.logrocket.com/design-patterns-in-node-js-2/
- Nucamp - State Management in 2026: https://www.nucamp.co/blog/state-management-in-2026-redux-context-api-and-modern-patterns

### Tertiary (LOW confidence)
- Multiple sources on React hooks naming conventions (use- prefix required)
- Community discussions on forwardRef patterns with Headless UI
- WebSearch results on version-based cache invalidation (semantic versioning patterns)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - React 18 Context API and localStorage are established, stable technologies with extensive official documentation
- Architecture patterns: HIGH - All patterns verified against official React docs and authoritative community sources (Kent C. Dodds, React core team)
- Pitfalls: HIGH - QuotaExceededError, SSR hydration, StrictMode behaviors all documented in official sources and MDN

**Research date:** 2026-02-02
**Valid until:** 2026-03-02 (30 days - stable domain, React 18 patterns unlikely to change)
