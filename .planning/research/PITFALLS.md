# Pitfalls Research: React Component Libraries & Feature Highlighting

**Domain:** React component library for feature highlighting/tours
**Researched:** 2026-02-02
**Confidence:** HIGH

## Critical Pitfalls

### Pitfall 1: Bundle Size Bloat from Incorrect Peer Dependencies

**What goes wrong:**
Library bundles React/React-DOM into the distributed package, causing multiple copies of React in consuming applications. This doubles the dependency size and violates React's single-version requirement, leading to "invalid hook call" errors.

**Why it happens:**
Developers list `react` and `react-dom` in the `dependencies` field instead of `peerDependencies` in package.json. Build tools (Rollup/Vite) don't externalize these packages, bundling them directly into the library output.

**How to avoid:**
1. List React/React-DOM only in `peerDependencies` and `devDependencies`
2. Configure Rollup/Vite to externalize peer dependencies:
```js
// rollup.config.js
external: ['react', 'react-dom', 'react/jsx-runtime']
```
3. Verify bundle doesn't contain React: `npm pack && tar -xf release-glow-*.tgz && grep -r "useState" package/dist`

**Warning signs:**
- Bundle size unexpectedly large (>50KB for simple libraries)
- Consumers report "invalid hook call" errors
- `npm ls react` shows multiple React versions in consumer apps

**Phase to address:**
Initial Setup (Phase 1) — build configuration must be correct from day one

**Sources:**
- [React Library and Peer Dependency Woes](https://gaiety.life/posts/react-peer-dependencies/)
- [Addressing the shortcomings of peer dependencies](https://hackmd.io/@dzearing/BJifNnpsq)

---

### Pitfall 2: SSR Hydration Mismatches from Browser-Only APIs

**What goes wrong:**
Component uses `window`, `localStorage`, or `document` during render, causing server-rendered HTML to mismatch client hydration. React throws hydration errors and re-renders the entire component tree, breaking SSR benefits.

**Why it happens:**
Developers check `typeof window !== 'undefined'` in render logic or access localStorage during initial render before hydration completes. Feature highlighting reads dismissal state from localStorage synchronously during render.

**How to avoid:**
1. Only access browser APIs in `useEffect`, never during render:
```tsx
// BAD: Causes hydration mismatch
const isDismissed = typeof window !== 'undefined'
  ? localStorage.getItem('dismissed')
  : null;

// GOOD: Deferred to useEffect
const [isDismissed, setIsDismissed] = useState(false);
useEffect(() => {
  setIsDismissed(localStorage.getItem('dismissed') === 'true');
}, []);
```
2. Provide SSR-safe defaults: assume features are NOT dismissed on server
3. Use `useEffect` for all localStorage reads/writes
4. Consider `suppressHydrationWarning` only for specific unavoidable cases (timestamps)

**Warning signs:**
- Console warnings: "Text content does not match server-rendered HTML"
- Component flashes or re-renders on first load
- SSR-rendered pages show different content before hydration completes

**Phase to address:**
Core Features (Phase 2) — state management design must be SSR-compatible

**Sources:**
- [The Perils of Hydration](https://www.joshwcomeau.com/react/the-perils-of-rehydration/)
- [Next.js Hydration Error docs](https://nextjs.org/docs/messages/react-hydration-error)
- [Understanding Hydration Errors](https://www.propelauth.com/post/understanding-hydration-errors)

---

### Pitfall 3: Memory Leaks from Unreleased Event Listeners and Observers

**What goes wrong:**
Global event listeners (`window.addEventListener`) and IntersectionObserver instances persist after component unmounts, preventing garbage collection. Memory usage grows unbounded as components mount/unmount repeatedly.

**Why it happens:**
`useEffect` lacks cleanup functions to remove listeners and disconnect observers. Feature highlighting attaches resize/scroll listeners to `window` for positioning updates but never removes them.

**How to avoid:**
1. Always return cleanup function from `useEffect`:
```tsx
useEffect(() => {
  const handleResize = () => updatePosition();
  window.addEventListener('resize', handleResize);

  // CRITICAL: Cleanup with exact same reference
  return () => window.removeEventListener('resize', handleResize);
}, []);
```
2. Disconnect IntersectionObserver on unmount:
```tsx
useEffect(() => {
  const observer = new IntersectionObserver(callback);
  observer.observe(targetElement);

  return () => observer.disconnect();
}, []);
```
3. Avoid creating new handler functions on every render (use `useCallback`)
4. Test with React DevTools Profiler: mount/unmount 100x and check memory doesn't grow

**Warning signs:**
- Memory usage increases steadily in Chrome DevTools Memory profiler
- Multiple listeners for same event in DevTools Event Listeners panel
- React warning: "Can't perform state update on unmounted component"

**Phase to address:**
Core Features (Phase 2) — every feature that adds listeners must have cleanup

**Sources:**
- [Preventing Memory Leaks in React with useEffect](https://www.c-sharpcorner.com/article/preventing-memory-leaks-in-react-with-useeffect-hooks/)
- [How to Fix Memory Leaks in React Applications](https://www.freecodecamp.org/news/fix-memory-leaks-in-react-apps/)
- [Clean up of IntersectionObserver on Component Did Unmount](https://github.com/thebuilder/react-intersection-observer/discussions/569)

---

### Pitfall 4: Race Conditions on Async State Updates for Unmounted Components

**What goes wrong:**
Component fetches dismissal state asynchronously (localStorage, API), but updates state after component has unmounted. React throws warnings and state updates are lost.

**Why it happens:**
Feature eligibility checks are async (check localStorage, validate target exists, compute positioning). Component unmounts before async work completes, but setState still attempts to fire.

**How to avoid:**
1. Use cleanup flag pattern:
```tsx
useEffect(() => {
  let isMounted = true;

  async function loadDismissalState() {
    const dismissed = await checkLocalStorage();
    if (isMounted) {
      setDismissed(dismissed);
    }
  }

  loadDismissalState();
  return () => { isMounted = false; };
}, []);
```
2. Use AbortController for cancellable async operations
3. Consider data fetching libraries (TanStack Query) that handle cleanup automatically

**Warning signs:**
- Console warning: "Can't perform state update on unmounted component"
- Intermittent bugs where state doesn't update
- Race conditions when multiple features mount/unmount rapidly

**Phase to address:**
Core Features (Phase 2) — async dismissal state handling

**Sources:**
- [Handling API request race conditions in React](https://sebastienlorber.com/handling-api-request-race-conditions-in-react)
- [Avoiding race conditions and memory leaks in React useEffect](https://dev.to/saranshk/avoiding-race-conditions-and-memory-leaks-in-react-useeffect-3mme)

---

### Pitfall 5: Z-Index Wars and Broken Stacking Contexts

**What goes wrong:**
Overlay renders inside a parent with `position: relative; z-index: 10`, creating a new stacking context. Even with `z-index: 9999`, overlay appears behind sibling elements with higher stacking contexts.

**Why it happens:**
Overlay is rendered in-place within React tree, inheriting parent stacking contexts. CSS `position` + `z-index` combination creates isolated stacking contexts that trap child elements.

**How to avoid:**
1. Use React Portal to render overlay at document body level:
```tsx
import { createPortal } from 'react-dom';

const FeatureOverlay = ({ children }) => {
  return createPortal(
    <div style={{ position: 'fixed', zIndex: 9999 }}>
      {children}
    </div>,
    document.body
  );
};
```
2. Create dedicated portal container: `<div id="releaseglow-portal"></div>`
3. Add `isolation: isolate` to React root and portal container (CSS)
4. Avoid relying on z-index alone — portals are the correct solution

**Warning signs:**
- Overlays appear behind modals, dropdowns, or navigation
- Increasing z-index doesn't fix the issue
- Overlays work in some contexts but not others

**Phase to address:**
Initial Setup (Phase 1) — architecture decision for overlay rendering

**Sources:**
- [Managing stacking context and z-index for React component library](https://medium.com/@honmavmahesh/managing-stacking-context-and-z-index-for-component-library-1baabaeda7c6)
- [z-index not working? Use React.createPortal](https://medium.com/@sheidasepehri01/z-index-not-working-use-react-createportal-to-solve-overlapping-issues-4a57112a4dd1)
- [Teleportation in React: Positioning, Stacking Context, and Portals](https://www.developerway.com/posts/positioning-and-portals-in-react)

---

### Pitfall 6: Positioning Bugs When Target Component Unmounts

**What goes wrong:**
Feature highlights a target element that unmounts (modal closes, tab switches, conditional render). Overlay orphaned with stale positioning, crashes when calling `getBoundingClientRect()` on null reference.

**Why it happens:**
ReleaseGlow stores reference to target DOM node, but doesn't detect when target is removed from DOM. Positioning updates attempt to access removed element.

**How to avoid:**
1. Use IntersectionObserver to detect target removal:
```tsx
useEffect(() => {
  if (!targetElement) return;

  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting && entry.intersectionRatio === 0) {
      // Target removed from DOM
      hideOverlay();
    }
  });

  observer.observe(targetElement);
  return () => observer.disconnect();
}, [targetElement]);
```
2. Use MutationObserver to watch for DOM removal
3. Validate target exists before every positioning update:
```tsx
const updatePosition = () => {
  if (!targetRef.current?.isConnected) {
    hideOverlay();
    return;
  }
  const rect = targetRef.current.getBoundingClientRect();
  // ...
};
```
4. Document behavior: "If target unmounts, overlay auto-dismisses"

**Warning signs:**
- Uncaught TypeError: Cannot read property 'getBoundingClientRect' of null
- Overlays persist after target disappears
- Positioning becomes stuck or offset

**Phase to address:**
Core Features (Phase 2) — target lifecycle detection is critical

**Sources:**
- [Intersection Observer API: A guide to modern web performance](https://medium.com/@sanjivjangid/intersection-observer-api-a-guide-to-modern-web-performance-db5acfdfdda5)

---

### Pitfall 7: localStorage QuotaExceededError Crashes Application

**What goes wrong:**
`localStorage.setItem()` throws `QuotaExceededError` when storage quota exceeded (5MB limit) or localStorage is disabled (private browsing, enterprise policy). Unhandled exception crashes feature highlighting entirely.

**Why it happens:**
Code assumes localStorage is always available and writable. Doesn't handle quota limits or disabled storage. Feature dismissal state writes without try-catch.

**How to avoid:**
1. Wrap ALL localStorage access in try-catch:
```tsx
function saveDismissalState(featureId: string) {
  try {
    localStorage.setItem(`releaseglow-${featureId}`, 'dismissed');
  } catch (err) {
    // QuotaExceededError detection
    const isQuotaError =
      err.code === 22 ||
      err.code === 1014 ||
      err.name === 'QuotaExceededError' ||
      err.name === 'NS_ERROR_DOM_QUOTA_REACHED';

    if (isQuotaError) {
      console.warn('ReleaseGlow: localStorage full, using memory fallback');
      useMemoryFallback(featureId);
    } else {
      // localStorage disabled
      console.warn('ReleaseGlow: localStorage unavailable');
    }
  }
}
```
2. Provide in-memory fallback for dismissal state (session-only persistence)
3. Detect localStorage availability on initialization:
```tsx
function isStorageAvailable() {
  try {
    const test = '__releaseglow_test__';
    localStorage.setItem(test, test);
    localStorage.removeItem(test);
    return true;
  } catch {
    return false;
  }
}
```
4. Document storage limitations in README

**Warning signs:**
- Crash reports with QuotaExceededError
- Feature highlighting stops working in private browsing
- State persistence fails silently

**Phase to address:**
Core Features (Phase 2) — storage layer must be resilient

**Sources:**
- [How to fix Failed to execute 'setItem' on 'Storage'](https://trackjs.com/javascript-errors/failed-to-execute-setitem-on-storage/)
- [Handling localStorage errors (such as quota exceeded errors)](https://mmazzarolo.com/blog/2022-06-25-local-storage-status/)
- [Always catch LocalStorage security and quota exceeded errors](http://crocodillon.com/blog/always-catch-localstorage-security-and-quota-exceeded-errors)

---

### Pitfall 8: TypeScript Type Exports Missing from Build Output

**What goes wrong:**
Library builds JavaScript correctly, but TypeScript type definitions (.d.ts files) are missing or incorrectly exported. Consumers get "Could not find declaration file" errors or lose type safety.

**Why it happens:**
Build tool (Rollup/Vite) not configured to emit TypeScript declarations. `package.json` missing `types` field pointing to entry .d.ts file. Types generated but not included in published package.

**How to avoid:**
1. Configure TypeScript to emit declarations:
```json
// tsconfig.json
{
  "compilerOptions": {
    "declaration": true,
    "declarationDir": "./dist",
    "emitDeclarationOnly": false
  }
}
```
2. Use `rollup-plugin-dts` or `vite-plugin-dts` to bundle type definitions
3. Add `types` field to package.json:
```json
{
  "main": "./dist/index.js",
  "module": "./dist/index.mjs",
  "types": "./dist/index.d.ts"
}
```
4. Verify before publishing: `npm pack && tar -xf *.tgz && ls package/dist/*.d.ts`
5. Test in consuming project: `import { ReleaseGlow } from 'release-glow'` should have IntelliSense

**Warning signs:**
- Consumers report missing type definitions
- IntelliSense doesn't work in consuming projects
- `@types/release-glow` doesn't exist but consumers need types

**Phase to address:**
Initial Setup (Phase 1) — TypeScript configuration must be correct from start

**Sources:**
- [How to build a React library using TypeScript](https://prateeksurana.me/blog/react-library-with-typescript/)
- [Vite lib mode doesn't export types](https://github.com/vitejs/vite/issues/2989)
- [Streamlining Component Library Publishing with Vite and tsup](https://leapcell.io/blog/streamlining-component-library-publishing-with-vite-and-tsup)

---

## Technical Debt Patterns

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Skip tree-shaking optimizations (single bundle) | Faster initial setup | 3-5x larger bundle size, all code imported even if unused | **Never** — critical for library adoption |
| Inline scroll/resize handlers without debounce | Simple implementation | 60+ handler calls per second, janky scrolling performance | **Only for MVP demos** — add debounce in Phase 2 |
| Use `z-index: 9999` without Portal | Avoids Portal complexity | Breaks in stacking contexts, unpredictable layering | **Never** — Portals are standard practice |
| Store dismissed state only in memory | No localStorage complexity | State resets on page refresh, poor UX | **Only if localStorage completely unavailable** |
| Use `any` types instead of proper TypeScript | Faster prototyping | Loss of type safety, harder to maintain, poor DX | **Only in Phase 1 prototypes** — fix before Phase 2 |
| Bundle React as dependency | Avoids peer dependency setup | 2x bundle size, breaks consuming apps | **Never** — violates React single-version rule |

---

## Integration Gotchas

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| Next.js SSR | Using `localStorage` during render | Read localStorage only in `useEffect`, provide SSR-safe defaults |
| React 18 StrictMode | Not handling double-mount in development | Ensure cleanup functions are idempotent, test with StrictMode enabled |
| CSS-in-JS libraries (Emotion, styled-components) | Overlay inherits consumer styles unintentionally | Use CSS reset on Portal container, scope all styles |
| React Portals with synthetic events | Assuming event bubbling follows DOM tree | Events bubble through React tree, not DOM tree — use `event.stopPropagation()` carefully |
| TypeScript strict mode | Exporting types with `any` or missing null checks | Enable `strict: true` in library tsconfig, export all public types |
| React 16.8 compatibility | Using React 18-only hooks (useId, useTransition) | Stick to React 16.8 hooks: useState, useEffect, useRef, useCallback, useMemo |

---

## Performance Traps

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| Attaching listeners to every target element | Hundreds of event listeners on window/document | Use single shared IntersectionObserver for all targets | >10 simultaneous features |
| Re-calculating positioning on every scroll event | Janky scrolling, dropped frames | Throttle scroll handler to 16ms (60fps) or use IntersectionObserver | Always — unbounded event firing |
| Inline style objects in render | React re-creates style object every render | Use `useMemo` for style objects or CSS classes | >5 overlays rendered simultaneously |
| Not cleaning up observers/listeners | Memory growth over time, slower performance | Always call `disconnect()` and `removeEventListener` in cleanup | After 50+ mount/unmount cycles |
| Bundling all positioning strategies upfront | 20KB+ bundle for unused features | Code-split positioning strategies with dynamic imports | Not urgent unless bundle >50KB |
| Synchronous localStorage reads during render | Blocks main thread, delays hydration | Defer to `useEffect`, assume defaults during SSR | SSR apps or slow devices |

---

## Security Mistakes

| Mistake | Risk | Prevention |
|---------|------|------------|
| Storing sensitive data in localStorage | XSS attacks can read all localStorage | Never store tokens, PII, or secrets — only feature IDs and dismissal state |
| Using `dangerouslySetInnerHTML` for content | XSS vulnerability if content user-controlled | Sanitize HTML with DOMPurify or avoid innerHTML entirely |
| Missing CSP compatibility | Breaks in strict Content Security Policy environments | Avoid inline styles/scripts, use CSS classes, document CSP requirements |
| Not validating target element selectors | CSS injection if selectors user-controlled | Validate selectors, prefer data-attributes over arbitrary selectors |

---

## UX Pitfalls

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| No keyboard navigation for dismissal | Inaccessible to keyboard users | Add `onKeyDown` handler, support Escape key, ensure focus management |
| Overlay blocks critical UI with no escape | Users stuck, can't access features | Always provide visible dismiss button, support Escape key |
| Multiple features shown simultaneously | Overwhelming, confusing | Queue features, show one at a time, respect user's pace |
| Re-showing dismissed features on every page load | Annoying, users lose trust | Persist dismissal state reliably, respect user choices |
| No animation/transition | Jarring appearance | Add smooth fade-in with CSS transitions (200-300ms) |
| Positioning fails on mobile/small screens | Overlay off-screen or overlapping target | Detect viewport size, fall back to center-screen positioning |
| Overlay doesn't reposition on window resize | Misaligned overlay after resize | Debounced resize listener or ResizeObserver on target |

---

## "Looks Done But Isn't" Checklist

Feature highlighting seems complete but often missing critical pieces:

- [ ] **Dismissal state persistence:** Verify localStorage survives page refresh — test in incognito mode (should use memory fallback)
- [ ] **Target unmounting:** Verify overlay dismisses when target unmounts — test with conditional rendering
- [ ] **Memory leak prevention:** Mount/unmount component 100x — memory should not grow (Chrome DevTools Memory profiler)
- [ ] **SSR compatibility:** Verify no hydration errors — test with Next.js or Remix SSR
- [ ] **Keyboard navigation:** Verify Escape key dismisses, focus trapped/restored — test without mouse
- [ ] **TypeScript types:** Verify consuming TypeScript project has IntelliSense — test with `npm link`
- [ ] **Bundle size:** Verify React not bundled — `npm pack && tar -xf *.tgz && grep "useState" package/dist` should be empty
- [ ] **Z-index stacking:** Verify overlay appears above modals — test with existing modal in consuming app
- [ ] **Multiple instances:** Verify multiple features can exist simultaneously — test with 3+ features
- [ ] **Positioning edge cases:** Verify overlay repositions on scroll/resize — test with target near viewport edges
- [ ] **localStorage errors:** Verify graceful degradation when storage full/disabled — test in private browsing
- [ ] **Race conditions:** Verify no state updates after unmount — test rapid mount/unmount cycles

---

## Recovery Strategies

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| Bundle includes React | **HIGH** (breaking change) | 1. Move React to peerDeps 2. Reconfigure externals 3. Publish major version bump 4. Communicate breaking change |
| Memory leaks from missing cleanup | **MEDIUM** | 1. Add cleanup functions to all useEffects 2. Audit event listeners 3. Test mount/unmount cycles 4. Patch release |
| Missing TypeScript types | **LOW** | 1. Add declaration generation 2. Update package.json types field 3. Patch release |
| SSR hydration mismatches | **MEDIUM** | 1. Move browser API calls to useEffect 2. Add SSR-safe defaults 3. Test with SSR framework 4. Patch release |
| Z-index stacking issues | **MEDIUM** (architecture change) | 1. Refactor to use Portal 2. Test in multiple contexts 3. May require minor version bump |
| localStorage crashes | **LOW** | 1. Add try-catch to all storage calls 2. Implement memory fallback 3. Patch release |
| Positioning bugs on unmount | **MEDIUM** | 1. Add IntersectionObserver/MutationObserver 2. Add null checks 3. Test with dynamic targets 4. Patch release |
| Race conditions on async state | **LOW** | 1. Add isMounted flag pattern 2. Add AbortController 3. Patch release |

---

## Pitfall-to-Phase Mapping

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| Bundle size bloat (React bundled) | **Phase 1: Initial Setup** | `npm pack` shows <20KB, grep for React code finds nothing |
| Missing TypeScript types | **Phase 1: Initial Setup** | Consuming TS project has IntelliSense, no type errors |
| Z-index stacking context issues | **Phase 1: Initial Setup** | Overlay renders via Portal, appears above test modal |
| Memory leaks (listeners, observers) | **Phase 2: Core Features** | Mount/unmount 100x, memory stable in Chrome DevTools |
| SSR hydration mismatches | **Phase 2: Core Features** | Next.js test app shows no hydration warnings in console |
| localStorage QuotaExceededError | **Phase 2: Core Features** | Test in private mode, storage full, feature still functions |
| Target unmounting crashes | **Phase 2: Core Features** | Toggle target visibility, no errors in console |
| Race conditions on async state | **Phase 2: Core Features** | Rapid mount/unmount shows no "update unmounted component" warnings |
| No keyboard navigation | **Phase 3: Polish** | Escape key dismisses, focus management works, WCAG 2.1 AA compliant |
| Performance issues (unbounded events) | **Phase 3: Polish** | Scrolling at 60fps with DevTools Performance panel, no frame drops |
| Multiple features shown at once | **Phase 3: Polish** | Queue implementation prevents overwhelming users |

---

## Sources

**Bundle Size & Peer Dependencies:**
- [React Library and Peer Dependency Woes](https://gaiety.life/posts/react-peer-dependencies/)
- [Addressing the shortcomings of peer dependencies](https://hackmd.io/@dzearing/BJifNnpsq)
- [Vite Library Mode external dependencies](https://github.com/vitejs/vite/discussions/6198)

**SSR & Hydration:**
- [The Perils of Hydration](https://www.joshwcomeau.com/react/the-perils-of-rehydration/)
- [Next.js Hydration Error docs](https://nextjs.org/docs/messages/react-hydration-error)
- [Understanding Hydration Errors](https://www.propelauth.com/post/understanding-hydration-errors)
- [The Dark Side of React SSR: Hydration](https://medium.com/@gabunia.nick/the-dark-side-of-react-ssr-hydration-e061a63ee475)

**Memory Leaks:**
- [Preventing Memory Leaks in React with useEffect](https://www.c-sharpcorner.com/article/preventing-memory-leaks-in-react-with-useeffect-hooks/)
- [How to Fix Memory Leaks in React Applications](https://www.freecodecamp.org/news/fix-memory-leaks-in-react-apps/)
- [How to Cleanup Event Listeners in React](https://www.pluralsight.com/guides/how-to-cleanup-event-listeners-react)
- [Clean up of IntersectionObserver on Component Did Unmount](https://github.com/thebuilder/react-intersection-observer/discussions/569)

**Race Conditions:**
- [Handling API request race conditions in React](https://sebastienlorber.com/handling-api-request-race-conditions-in-react)
- [Avoiding race conditions and memory leaks in React useEffect](https://dev.to/saranshk/avoiding-race-conditions-and-memory-leaks-in-react-useeffect-3mme)

**Positioning & Z-Index:**
- [Managing stacking context and z-index for React component library](https://medium.com/@honmavmahesh/managing-stacking-context-and-z-index-for-component-library-1baabaeda7c6)
- [z-index not working? Use React.createPortal](https://medium.com/@sheidasepehri01/z-index-not-working-use-react-createportal-to-solve-overlapping-issues-4a57112a4dd1)
- [Teleportation in React: Positioning, Stacking Context, and Portals](https://www.developerway.com/posts/positioning-and-portals-in-react)
- [React-Bootstrap Overlay positioning issues](https://github.com/react-bootstrap/react-bootstrap/issues/5166)

**localStorage:**
- [How to fix Failed to execute 'setItem' on 'Storage'](https://trackjs.com/javascript-errors/failed-to-execute-setitem-on-storage/)
- [Handling localStorage errors (quota exceeded)](https://mmazzarolo.com/blog/2022-06-25-local-storage-status/)
- [Always catch LocalStorage security and quota exceeded errors](http://crocodillon.com/blog/always-catch-localstorage-security-and-quota-exceeded-errors)
- [Understanding and Resolving LocalStorage Quota Exceeded Errors](https://medium.com/@zahidbashirkhan/understanding-and-resolving-localstorage-quota-exceeded-errors-5ce72b1d577a)

**TypeScript & Publishing:**
- [How to build a React library using TypeScript](https://prateeksurana.me/blog/react-library-with-typescript/)
- [Vite lib mode doesn't export types](https://github.com/vitejs/vite/issues/2989)
- [Streamlining Component Library Publishing with Vite and tsup](https://leapcell.io/blog/streamlining-component-library-publishing-with-vite-and-tsup)

**Tree-Shaking & Build:**
- [Tree-Shaking a React Component Library in Rollup](https://www.codefeetime.com/post/tree-shaking-a-react-component-library-in-rollup/)
- [How to Make Your React Component Library Tree Shakeable](https://carlrippon.com/how-to-make-your-react-component-library-tree-shakeable/)
- [Building a Tree-shakable Library with Rollup](https://kettanaito.com/blog/building-a-treeshakable-library-with-rollup)

**Performance:**
- [Debouncing and Throttling in React for Performance Optimization](https://medium.com/@sonilamohanty26/debouncing-and-throttling-in-react-for-performance-optimization-22471ca3c3e7)
- [How to Use Throttle and Debounce in React to Increase Performance](https://dev.to/andreyen/how-to-use-throttle-and-debounce-in-react-app-13af)
- [Intersection Observer API: A guide to modern web performance](https://medium.com/@sanjivjangid/intersection-observer-api-a-guide-to-modern-web-performance-db5acfdfdda5)

**React Compatibility:**
- [React v16.8: The One With Hooks](https://legacy.reactjs.org/blog/2019/02/06/react-v16.8.0.html)
- [Introducing Hooks – React](https://legacy.reactjs.org/docs/hooks-intro.html)

---

*Pitfalls research for: ReleaseGlow React Feature Highlighting Library*
*Researched: 2026-02-02*
*Confidence: HIGH — based on established React library patterns and extensive source verification*
