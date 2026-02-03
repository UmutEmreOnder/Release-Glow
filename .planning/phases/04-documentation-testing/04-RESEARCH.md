# Phase 4: Documentation & Testing - Research

**Researched:** 2026-02-03
**Domain:** README documentation for npm library + unit/behavior testing with Vitest in a pnpm + Turborepo monorepo
**Confidence:** HIGH

## Summary

Phase 4 splits into two distinct workstreams that share no tooling overlap: writing README documentation for `@releaseglow/react` that teaches a three-part mental model and covers quickstart through persistence deep-dive, and writing unit and behavior tests for every mapped scenario in the eligibility-display-dismiss loop.

The documentation workstream is pure prose and TypeScript code snippets. The key constraint is the ordered onboarding flow locked in CONTEXT.md: mental model first, then minimal quickstart, then customization, then API reference, then persistence deep-dive, then FAQ. All code examples are TypeScript-only and self-contained. The persistence section is the deepest piece -- it must explain the `releaseglow:<featureId>@<version>` key format, how the `StorageAdapter` interface works (Promise-based for async backends), and include a complete custom adapter example. Shields.io badge URLs for npm version, bundle size, and license are verified and can be generated directly from the package name `@releaseglow/react`.

The testing workstream lives in `packages/react/` and uses Vitest 4.x (current stable major) with `@testing-library/react` 16.x and `@testing-library/jest-dom` 6.9.x. Vitest is the correct choice: it is native to the Vite ecosystem, runs source files directly through Vite's pipeline (no babel/transform config), and integrates cleanly with Turborepo via a per-package `vitest.config.ts` + `"test": "vitest run"` script. The monorepo already has a `test` task wired in `turbo.json`. No test files exist yet anywhere in the repo -- this phase creates them from scratch. The test environment must be `jsdom` (components use `document.body` via `createPortal`, `localStorage`, and DOM events). Tests are organized by domain: eligibility logic, exclusion/persistence, target matching, and dismiss paths (close button, ESC, click-outside). The `renderHook` API from RTL 16.x with a `wrapper` option is the correct pattern for testing hooks that depend on the provider context tree.

**Primary recommendation:** Add Vitest 4.x + RTL 16.x + jest-dom 6.9.x as devDependencies in `packages/react/package.json`. Create `packages/react/vitest.config.ts` with `environment: 'jsdom'` and a setup file that imports `@testing-library/jest-dom/vitest`. Place test files in `packages/react/src/__tests__/` co-located with the source. Use `render` with a custom `wrapper` that mounts the full `ReleaseGlowProvider` for behavior tests; use isolated unit tests for `LocalStorageAdapter` and `makeStorageKey`-equivalent logic. Use `fireEvent` (not `userEvent`) for ESC and click-outside because these dismiss paths go through `@floating-ui/react`'s `useDismiss` which attaches its own DOM event listeners -- `fireEvent` fires real DOM events that those listeners catch, whereas `userEvent.keyboard('{Escape}')` has a known v14 regression.

---

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| vitest | 4.x (current: ~4.0.18) | Test runner + assertions | Native to Vite ecosystem; runs source through Vite's pipeline; zero transform config; Turborepo-compatible per-package scripts; current stable major |
| @testing-library/react | 16.x (current: 16.3.1) | React component rendering in tests | Official React-team-recommended testing utility; `render`, `screen`, `renderHook` all in one package; React 18 concurrent mode support |
| @testing-library/jest-dom | 6.x (current: 6.9.1) | Custom DOM matchers | Adds `toBeInTheDocument`, `toHaveTextContent`, `toBeVisible` etc; ships Vitest-specific entry at `@testing-library/jest-dom/vitest` |
| jsdom | (peer dep of vitest environment) | Browser DOM simulation | Required: the library uses `document.body` (createPortal), `localStorage`, and DOM events; no SSR testing needed |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| @testing-library/user-event | 14.x | Realistic user interaction simulation | Prefer over fireEvent for click interactions. Do NOT use for Escape key in this codebase -- see Pitfalls. |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| vitest | jest | Jest requires babel transform config for ESM, separate from Vite pipeline. Vitest shares Vite config. Monorepo already uses Vite for the demo app. |
| vitest | @vitest/coverage-v8 | Coverage is Claude's discretion (no numeric gate). Add only if obvious gaps surface. Not in initial install. |
| fireEvent (for ESC/click-outside) | userEvent.keyboard / userEvent.pointer | `userEvent.keyboard('{Escape}')` has a known regression in v14 (GitHub issue #969). `fireEvent.keyDown` is the reliable path for ESC. Click-outside is tested via `fireEvent.mouseDown` on `document.body`. |

**Installation:**
```bash
# In packages/react/package.json -- add to devDependencies:
pnpm add -D vitest jsdom @testing-library/react @testing-library/jest-dom
```

---

## Architecture Patterns

### Recommended Test File Layout
```
packages/react/
├── src/
│   ├── __tests__/
│   │   ├── setup.ts                  # imports @testing-library/jest-dom/vitest
│   │   ├── eligibility.test.ts       # useActiveFeature logic: active, mounted, excluded, custom rules
│   │   ├── exclusions.test.ts        # LocalStorageAdapter + ExclusionsProvider: write, version keys, fallback
│   │   ├── targetMatching.test.tsx   # GlowTarget registration/unregistration lifecycle
│   │   └── dismissPaths.test.tsx     # close button, ESC key, click-outside -- each independently
│   ├── components/
│   ├── contexts/
│   ├── hooks/
│   └── storage/
├── vitest.config.ts                  # test environment + setup file pointer
└── package.json                      # "test": "vitest run" script
```

### Pattern 1: Vitest Config (per-package, Turborepo-compatible)
**What:** Each package that has tests owns its own `vitest.config.ts`. This is the "hybrid" Turborepo pattern: `turbo run test` caches per-package, and developers can also run `vitest run` locally inside the package.
**When to use:** Always. Do not use a root-level `projects` config -- it sacrifices Turborepo caching.

```typescript
// packages/react/vitest.config.ts
// Source: https://vitest.dev/guide/ + https://turborepo.dev/docs/guides/tools/vitest
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/__tests__/setup.ts'],
    globals: false,  // explicit imports preferred; matches esModuleInterop: false convention
  },
});
```

### Pattern 2: Setup File for jest-dom Matchers
**What:** A single file imported before every test suite that extends Vitest's `expect` with DOM matchers.
**When to use:** Always. Without this, `toBeInTheDocument()` etc are unavailable.

```typescript
// packages/react/src/__tests__/setup.ts
// Source: https://github.com/testing-library/jest-dom -- Vitest integration section
import '@testing-library/jest-dom/vitest';
```

### Pattern 3: Custom Wrapper for Provider-Dependent Tests
**What:** A reusable `renderWithProvider` helper that wraps `render` from RTL with a `ReleaseGlowProvider` pre-configured for each test scenario. Also a `renderHookWithProvider` for hook-only tests.
**When to use:** Any test that exercises code relying on contexts (eligibility, exclusions, targets, active feature, dismiss). This is the majority of tests in this phase.

```typescript
// packages/react/src/__tests__/helpers.tsx
import { render, renderHook, type RenderOptions } from '@testing-library/react';
import { type ReactNode } from 'react';
import { ReleaseGlowProvider } from '../components/ReleaseGlowProvider';
import type { FeatureConfig, StorageAdapter } from '../types';

interface WrapperOptions {
  features: FeatureConfig[];
  storageAdapter?: StorageAdapter;
  renderPopover?: (props: { title: string; description?: string; dismiss: () => void }) => ReactNode;
}

function createWrapper({ features, storageAdapter, renderPopover }: WrapperOptions) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <ReleaseGlowProvider features={features} storageAdapter={storageAdapter} renderPopover={renderPopover}>
        {children}
      </ReleaseGlowProvider>
    );
  };
}

export function renderWithProvider(ui: React.ReactElement, options: WrapperOptions & Omit<RenderOptions, 'wrapper'> = { features: [] }) {
  const { features, storageAdapter, renderPopover, ...renderOptions } = options;
  return render(ui, {
    wrapper: createWrapper({ features, storageAdapter, renderPopover }),
    ...renderOptions,
  });
}

export function renderHookWithProvider<Result>(hook: () => Result, options: WrapperOptions) {
  return renderHook(hook, {
    wrapper: createWrapper(options),
  });
}
```

### Pattern 4: Mock StorageAdapter for Deterministic Tests
**What:** A simple in-memory `StorageAdapter` implementation for tests. Avoids real `localStorage` (which leaks state between tests in jsdom) and makes assertions against stored keys trivial.
**When to use:** Every test that involves persistence. Pass as `storageAdapter` prop to the wrapper.

```typescript
// packages/react/src/__tests__/helpers.tsx (addition)
export class MockStorageAdapter implements StorageAdapter {
  readonly store = new Map<string, string>();

  async getItem(key: string): Promise<string | null> {
    return this.store.get(key) ?? null;
  }
  async setItem(key: string, value: string): Promise<void> {
    this.store.set(key, value);
  }
  async removeItem(key: string): Promise<void> {
    this.store.delete(key);
  }
}
```

### Pattern 5: Testing Dismiss Paths via fireEvent on Portal Content
**What:** The popover renders into `document.body` via `createPortal`. To test ESC and click-outside, fire events at the correct target: `fireEvent.keyDown(document.body, { key: 'Escape' })` for ESC, and `fireEvent.mouseDown(document.body)` for click-outside. The close button is found via `screen.getByText(...)` and clicked directly.
**When to use:** All three dismiss path tests. Each test is a separate `it()` block with an isolated render.

```typescript
// ESC dismiss
fireEvent.keyDown(document.body, { key: 'Escape' });

// Click-outside dismiss (fires on body, outside both the target and the floating popover)
fireEvent.mouseDown(document.body);

// Close button dismiss (inside renderPopover)
const gotIt = screen.getByText('Got it!');
fireEvent.click(gotIt);
```

### Pattern 6: Waiting for Async Exclusion Hydration
**What:** `ExclusionsProvider` loads exclusions from storage asynchronously. The active feature is `null` until `isLoaded` flips to `true`. Tests must use `waitFor` or `findBy*` queries to avoid assertions against the pre-hydration state.
**When to use:** Any test that pre-populates the mock storage with an exclusion and expects a feature to NOT appear.

```typescript
import { waitFor, screen } from '@testing-library/react';

// After render, wait for the provider to finish loading exclusions
await waitFor(() => {
  // assertion that depends on hydration being complete
});
```

### Anti-Patterns to Avoid
- **Using `userEvent.keyboard('{Escape}')` for ESC dismiss tests:** Known regression in v14. Use `fireEvent.keyDown` instead.
- **Sharing `localStorage` state between tests:** jsdom's `localStorage` persists across tests in the same file. Either clear it in `beforeEach` or, better, always pass a `MockStorageAdapter` to the wrapper.
- **Testing internal context hooks directly without the full provider tree:** Hooks like `useGlowDismiss` depend on `ActiveFeatureContext` which depends on `ExclusionsContext` which depends on `FeaturesContext`. Test them via `renderHook` with the full `ReleaseGlowProvider` wrapper, not by mocking individual contexts.
- **Asserting on intermediate render states before hydration:** The `isLoaded` guard in `useActiveFeature` means the first render returns `null`. Always use `waitFor` or `findBy*` for assertions that require hydration.
- **Writing a root-level vitest `projects` config:** This breaks Turborepo per-package caching. Use per-package `vitest.config.ts` files.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| DOM assertions in tests | Custom `expect(el).toBeTruthy()` chains | `@testing-library/jest-dom` matchers | `toBeInTheDocument`, `toBeVisible`, `toHaveTextContent` are semantic, produce readable failure messages, and handle null elements gracefully |
| React component rendering in tests | `ReactDOM.render` or `react-test-renderer` | `@testing-library/react` `render` | Handles React 18 `createRoot`, automatic cleanup, returns `screen` queries bound to the container |
| Hook testing with context | Custom test component + `act()` wiring | `renderHook` from `@testing-library/react` with `wrapper` | Handles act batching, re-render triggering, and context injection through the wrapper pattern |
| Per-package test config shared across monorepo | Duplicated config in each package | A single `vitest.config.ts` per package (small -- 8 lines) | The config is tiny. A shared config package adds a workspace dependency and breaks Turborepo caching if not wired correctly. Not worth the indirection for two packages. |
| Escape key event simulation | Custom `KeyboardEvent` constructor + dispatch | `fireEvent.keyDown(element, { key: 'Escape' })` | RTL's `fireEvent` constructs and dispatches the correct event type. Manual dispatch requires setting `bubbles: true` and other properties correctly. |

**Key insight:** The testing surface of this library is narrow -- it is a set of React contexts, one derivation hook, one storage class, and three dismiss event paths. Standard RTL patterns cover every scenario. No custom test utilities beyond the wrapper helper and mock adapter are needed.

---

## Common Pitfalls

### Pitfall 1: Popover Not Found Because Exclusion Hydration Hasn't Finished
**What goes wrong:** Test renders a feature, immediately queries for popover content, gets nothing. The feature IS eligible but `isLoaded` is still `false` so `useActiveFeature` returns `null`.
**Why it happens:** `ExclusionsProvider` runs an async loop over `features[]` calling `adapter.getItem` for each. Even with a synchronous mock adapter, the `async` function body executes after the initial render commit.
**How to avoid:** Use `findByText` (returns a promise that waits) or wrap assertions in `waitFor`. Always wait before asserting popover presence.
**Warning signs:** Test fails with "Unable to find an element" on the very first assertion, but passes if you add a manual `await new Promise(r => setTimeout(r, 0))`.

### Pitfall 2: ESC Key Test Fails Because Event Target Is Wrong
**What goes wrong:** `fireEvent.keyDown(popoverElement, { key: 'Escape' })` does nothing. The popover does not dismiss.
**Why it happens:** `@floating-ui/react`'s `useDismiss` listens for `keydown` on `document`, not on the floating element. The event must bubble from a node that is in the document, or be fired directly on `document`/`document.body`.
**How to avoid:** Fire on `document.body`: `fireEvent.keyDown(document.body, { key: 'Escape' })`. This matches how a real keyboard event propagates.
**Warning signs:** ESC test passes when fired on `document` but fails when fired on a specific element found via `screen.getBy*`.

### Pitfall 3: Click-Outside Test Dismisses Nothing Because the Click Lands Inside the Floating Element
**What goes wrong:** `fireEvent.mouseDown(someElement)` does not trigger click-outside because `someElement` is actually inside the portal-rendered popover, or is the target element itself.
**Why it happens:** Floating UI's `useDismiss` checks whether the mousedown target is inside either the reference element or the floating element. If it is inside either, it is not "outside."
**How to avoid:** Fire on an element that is neither the GlowTarget wrapper nor the popover. `document.body` works as long as the event target resolves to body itself (not a child). Create a sibling element outside the target tree and fire on it, or use `fireEvent.mouseDown(document.body)` directly.
**Warning signs:** Click-outside test passes in isolation but fails when the test DOM has additional elements from other renders (leftover from missing cleanup).

### Pitfall 4: localStorage Leaks State Between Test Files
**What goes wrong:** Test A dismisses a feature (writes to localStorage). Test B in the same file (or a later file) sees the dismissal already persisted and the feature does not appear.
**Why it happens:** jsdom provides a single `localStorage` instance that persists for the lifetime of the test worker. Vitest does not reset it between tests by default.
**How to avoid:** Always pass a `MockStorageAdapter` to the provider wrapper in tests. Never rely on the default `LocalStorageAdapter` in test code. If you must test `LocalStorageAdapter` directly (for the fallback behavior), call `localStorage.clear()` in `beforeEach`.
**Warning signs:** Tests pass individually (`vitest run --reporter=verbose`) but fail when run together.

### Pitfall 5: Version-Scoped Key Format Mismatch in Persistence Tests
**What goes wrong:** Test pre-populates storage with key `featureId@version` but the provider looks up `releaseglow:featureId@version`. The exclusion is never found, the feature appears when it should not.
**Why it happens:** The storage key format is `releaseglow:<featureId>@<version>` (see `ExclusionsContext.tsx` line 22: `makeStorageKey`). Tests that manually set keys must use the exact prefix.
**How to avoid:** Pre-populate the mock storage using the exact key format: `mockAdapter.store.set('releaseglow:new-export@1.0.0', 'true')`. Or better: render the provider, dismiss the feature via the UI, then assert the key that was written -- this tests the format itself.
**Warning signs:** "Feature should be excluded but is showing" in persistence tests despite storage being pre-populated.

### Pitfall 6: renderHook Wrapper Does Not Re-render on State Change
**What goes wrong:** `renderHook(() => useGlowDismiss('x'), { wrapper })` returns a stale dismiss function after the active feature changes.
**Why it happens:** `renderHook` does not automatically re-render when context state changes. You must call `result.rerender()` or trigger a state change that causes the wrapper to re-render.
**How to avoid:** After triggering a state change (e.g., mounting a GlowTarget that makes a feature active), wrap the assertion in `waitFor` which polls until the assertion passes. Alternatively, use `render` with a test component instead of `renderHook` -- it is more natural for testing hooks that react to context state.
**Warning signs:** `result.current` returns the initial value forever, even after an action that should have changed it.

---

## Code Examples

Verified patterns from official sources and codebase internals:

### README Badge Row (Shields.io)
```markdown
<!-- Source: https://shields.io/badges/npm-version, https://shields.io/badges/npm-bundle-size, https://shields.io/badges/npm-license -->
[![npm version](https://img.shields.io/npm/v/@releaseglow/react.svg?style=flat)](https://www.npmjs.com/package/@releaseglow/react)
[![bundle size](https://img.shields.io/npm/bundle-size/@releaseglow/react.svg?style=flat)](https://bundlephobia.com/result?p=@releaseglow/react)
[![license](https://img.shields.io/npm/l/@releaseglow/react.svg?style=flat)](https://github.com/releaseglow/releaseglow/blob/main/LICENSE)
```

### README Quickstart (Minimum Viable Example)
```typescript
// Source: derived from packages/react/src/index.ts public API + demo-app/src/App.tsx
import { ReleaseGlowProvider, GlowTarget } from '@releaseglow/react';
import type { FeatureConfig } from '@releaseglow/react';

const features: FeatureConfig[] = [
  {
    id: 'new-export',
    version: '1.0.0',
    targetId: 'export-btn',
    title: 'New Export Feature',
    description: 'Export your data in CSV or JSON format.',
  },
];

function App() {
  return (
    <ReleaseGlowProvider
      features={features}
      renderPopover={({ title, description, dismiss }) => (
        <div>
          <h3>{title}</h3>
          <p>{description}</p>
          <button onClick={dismiss}>Got it!</button>
        </div>
      )}
    >
      <GlowTarget
        targetId="export-btn"
        highlightStyle={{ boxShadow: '0 0 0 3px hotpink' }}
      >
        <button>Export</button>
      </GlowTarget>
    </ReleaseGlowProvider>
  );
}
```

### README Custom StorageAdapter Example
```typescript
// Source: derived from packages/react/src/types.ts StorageAdapter interface
import type { StorageAdapter } from '@releaseglow/react';

class BackendStorageAdapter implements StorageAdapter {
  private baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  async getItem(key: string): Promise<string | null> {
    const res = await fetch(`${this.baseUrl}/preferences/${key}`);
    if (!res.ok) return null;
    return res.text();
  }

  async setItem(key: string, value: string): Promise<void> {
    await fetch(`${this.baseUrl}/preferences/${key}`, {
      method: 'PUT',
      body: value,
    });
  }

  async removeItem(key: string): Promise<void> {
    await fetch(`${this.baseUrl}/preferences/${key}`, { method: 'DELETE' });
  }
}

// Usage:
<ReleaseGlowProvider
  features={features}
  storageAdapter={new BackendStorageAdapter('https://api.example.com')}
  renderPopover={...}
>
```

### README Programmatic Dismiss Example
```typescript
// Source: packages/react/src/hooks/useGlowDismiss.ts + demo-app/src/App.tsx DeepNestedDismiss
import { useGlowDismiss } from '@releaseglow/react';

function MyComponent() {
  const dismissExport = useGlowDismiss('new-export');

  return (
    <button onClick={dismissExport}>
      I already know about this feature
    </button>
  );
}
```

### Test: Eligibility Logic (feature active + target mounted = popover appears)
```typescript
// packages/react/src/__tests__/eligibility.test.tsx
import { describe, it, expect } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { GlowTarget } from '../components/GlowTarget';
import { renderWithProvider, MockStorageAdapter } from './helpers';

describe('eligibility', () => {
  it('shows popover when feature is active and target is mounted', async () => {
    const storage = new MockStorageAdapter();
    renderWithProvider(
      <GlowTarget targetId="export-btn">
        <button>Export</button>
      </GlowTarget>,
      {
        features: [{ id: 'new-export', version: '1.0.0', targetId: 'export-btn', title: 'New Export' }],
        storageAdapter: storage,
        renderPopover: ({ title, dismiss }) => <div><span>{title}</span><button onClick={dismiss}>Got it!</button></div>,
      }
    );

    await waitFor(() => {
      expect(screen.getByText('New Export')).toBeInTheDocument();
    });
  });
});
```

### Test: Dismiss via ESC Key
```typescript
// packages/react/src/__tests__/dismissPaths.test.tsx (excerpt)
import { fireEvent, waitFor, screen } from '@testing-library/react';

it('dismisses popover on ESC key', async () => {
  // ... render with provider (feature active, popover visible)
  await waitFor(() => expect(screen.getByText('New Export')).toBeInTheDocument());

  fireEvent.keyDown(document.body, { key: 'Escape' });

  await waitFor(() => {
    expect(screen.queryByText('New Export')).not.toBeInTheDocument();
  });
});
```

### Test: Persistence Write (version-scoped key)
```typescript
// packages/react/src/__tests__/exclusions.test.tsx (excerpt)
it('writes exclusion with version-scoped key on dismiss', async () => {
  const storage = new MockStorageAdapter();
  // ... render, wait for popover, dismiss via close button

  await waitFor(() => {
    expect(storage.store.get('releaseglow:new-export@1.0.0')).toBe('true');
  });
});
```

### Test: LocalStorageAdapter Fallback to In-Memory
```typescript
// packages/react/src/__tests__/exclusions.test.tsx (excerpt)
import { describe, it, expect, beforeEach } from 'vitest';
import { LocalStorageAdapter } from '../storage/LocalStorageAdapter';

describe('LocalStorageAdapter', () => {
  beforeEach(() => localStorage.clear());

  it('falls back to in-memory when localStorage throws', async () => {
    const errors: Error[] = [];
    const adapter = new LocalStorageAdapter((e) => errors.push(e));

    // Force localStorage to throw on setItem
    const originalSetItem = localStorage.setItem;
    localStorage.setItem = () => { throw new DOMException('QuotaExceededError'); };

    await adapter.setItem('test-key', 'test-value');

    // Restore
    localStorage.setItem = originalSetItem;

    // Value is in fallback, not localStorage
    expect(await adapter.getItem('test-key')).toBe('test-value');
    expect(localStorage.getItem('test-key')).toBeNull();
    expect(errors).toHaveLength(1);
  });
});
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Jest as default React test runner | Vitest for Vite projects | 2023-2024 | Jest requires babel transform for ESM; Vitest uses Vite's native pipeline |
| `react-test-renderer` | `@testing-library/react` | 2024 (React 19 deprecates renderer) | React officially recommends RTL; renderer is deprecated |
| Separate `@testing-library/react-hooks` package | `renderHook` built into `@testing-library/react` | RTL v13+ (2022) | No separate package needed; `renderHook` is a first-class export |
| Vitest `workspace` config file | Vitest `projects` option in root config | Vitest 3.2 (June 2025), removed naming conflict with pnpm | `workspace` is deprecated; `projects` is the current API. For Turborepo, per-package configs remain preferred. |
| `extend-expect` import for jest-dom | Direct import `@testing-library/jest-dom/vitest` | jest-dom v6.0 | `extend-expect` removed; use the framework-specific entry point |

**Deprecated/outdated:**
- `@testing-library/react-hooks`: Merged into `@testing-library/react`. Do not install separately.
- `react-test-renderer`: Deprecated in React 19. Do not use.
- `vitest.workspace` file: Deprecated in Vitest 3.2. Use `projects` in config or per-package configs for Turborepo.
- `jest-dom/extend-expect`: Removed in v6. Use `@testing-library/jest-dom/vitest` for Vitest.

---

## Open Questions

1. **Coverage reporting configuration**
   - What we know: CONTEXT.md marks coverage config as Claude's discretion. No numeric gate is required -- tests pass if all mapped scenarios pass.
   - What's unclear: Whether to enable coverage at all in the initial setup (adds runtime overhead) or only add it on demand.
   - Recommendation: Do not add `@vitest/coverage-v8` or coverage config in this phase. The success criterion is scenario coverage, not percentage coverage. A developer can add coverage later with `vitest run --coverage` without any config changes (Vitest supports it out of the box once the plugin is installed).

2. **Additional tests beyond mapped scenarios**
   - What we know: CONTEXT.md gives Claude discretion to add tests if gaps are obvious during implementation.
   - What's unclear: Whether the `onDismiss` callback firing order (before `setIsOpen(false)`) deserves its own test.
   - Recommendation: Yes, add one test that asserts `onDismiss` is called before the popover disappears from the DOM. This is a documented invariant from Phase 3 (03-05) and a likely regression point. It is a single test, directly tied to a locked decision.

3. **Multiple features + priority behavior in tests**
   - What we know: `useActiveFeature` iterates `features[]` in array order; first eligible wins (DISPLAY-01). This is tested implicitly by the eligibility tests.
   - What's unclear: Whether a dedicated test for "feature A dismissed, feature B appears next" is in scope.
   - Recommendation: Yes, include it in the eligibility test file. It maps directly to the "Multiple features + priority" advanced example in the README and validates the sequential onboarding flow end-to-end. One test: dismiss feature A, assert feature B popover appears.

---

## Sources

### Primary (HIGH confidence)
- Vitest official docs: https://vitest.dev/guide/ -- getting started, environment config
- Vitest projects config: https://vitest.dev/guide/projects -- replaces deprecated workspace
- Vitest 4.0 blog: https://vitest.dev/blog/vitest-4 -- current major release features
- Vitest 4.0 migration: https://vitest.dev/guide/migration.html -- breaking changes from 3.x
- Turborepo + Vitest integration: https://turborepo.dev/docs/guides/tools/vitest -- per-package hybrid pattern
- @testing-library/react API: https://testing-library.com/docs/react-testing-library/api/ -- render, renderHook, screen, wrapper option
- @testing-library/jest-dom GitHub: https://github.com/testing-library/jest-dom -- Vitest setup, v6 migration
- Shields.io badge docs: https://shields.io/badges/npm-version, https://shields.io/badges/npm-bundle-size, https://shields.io/badges/npm-license

### Secondary (MEDIUM confidence)
- Vitest 3.2 blog (workspace deprecation): https://vitest.dev/blog/vitest-3-2.html -- workspace -> projects rename rationale
- Kent C. Dodds common mistakes: https://kentcdodds.com/blog/common-mistakes-with-react-testing-library -- screen usage, act wrapping
- user-event Escape key regression: https://github.com/testing-library/user-event/issues/969 -- known issue in v14, justifies fireEvent fallback
- Vitest cleanup isolation issue: https://github.com/vitest-dev/vitest/issues/1430 -- auto-cleanup edge case with isolate: false

### Tertiary (LOW confidence)
- Multiple blog posts on Vitest + RTL setup (dev.to, Medium) -- cross-referenced against official docs; config patterns confirmed

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- Vitest 4.x version confirmed via official blog; RTL 16.3.1 and jest-dom 6.9.1 confirmed via npm registry search results; Turborepo integration pattern confirmed via official Turborepo docs
- Architecture: HIGH -- Test file layout and wrapper patterns derived directly from the existing source code structure and verified RTL API docs; mock adapter pattern is a textbook RTL practice
- Pitfalls: HIGH -- Hydration timing issue is a direct consequence of ExclusionsContext async load (read from source); version-scoped key format verified from ExclusionsContext.tsx line 22; ESC event target issue confirmed via Floating UI useDismiss behavior; user-event Escape regression confirmed via GitHub issue

**Research date:** 2026-02-03
**Valid until:** 2026-03-03 (Vitest 4.x is current stable major; RTL 16.x is actively maintained; 30 days conservative)
