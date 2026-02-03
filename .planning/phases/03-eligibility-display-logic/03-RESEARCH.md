# Phase 3: Eligibility & Display Logic - Research

**Researched:** 2026-02-03
**Domain:** React Portal rendering, popover positioning, click-outside/ESC dismiss, headless render prop conventions, eligibility state derivation
**Confidence:** HIGH

## Summary

Phase 3 builds on the provider/target/exclusions infrastructure from Phase 2 to derive which feature is eligible for display, render a positioned popover via a React Portal, apply an optional highlight border to the target element, and handle all dismiss triggers (ESC, click-outside, user-rendered close button). The library remains fully headless: no styles ship; the consuming app provides everything via `className`/`style` props and a `renderPopover` render prop.

The core technical challenges are: (1) deriving the single active feature from the intersection of features config, mounted targets, and exclusions without unnecessary re-renders; (2) positioning a popover relative to a target element that lives in an arbitrary DOM location, using a Portal to escape overflow/z-index traps; (3) auto-flipping the popover when the preferred placement would clip the viewport; and (4) wiring three dismiss triggers cleanly with proper event listener scoping and cleanup. All of these are well-solved problems with established patterns verified against official documentation below.

**Primary recommendation:** Use `@floating-ui/react` (v0.27.x) for popover positioning and auto-flip. It provides `useFloating` + `useDismiss` + `useInteractions` which cover positioning, ESC, and click-outside in a single composable API. Do not hand-roll any of these. Derive the active feature in a single custom hook (`useActiveFeature`) that reads from the three existing contexts. Wire the Portal via `ReactDOM.createPortal` to `document.body`.

---

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| React | 18.x (peer dep already set) | Framework | Already in package.json; `createPortal` is a first-class API |
| react-dom | 18.x (peer dep already set) | `createPortal` for Portal rendering | The only way to render into an arbitrary DOM node in React |
| @floating-ui/react | 0.27.x (current: 0.27.17) | Popover positioning + auto-flip + dismiss interactions | ~3 kB gzipped; primitives-only (no pre-built components); composable middleware architecture; actively maintained; used internally by Radix/shadcn |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| @floating-ui/react-dom | bundled with @floating-ui/react | Positioning-only subset | Only if you want to strip interaction hooks; not needed here since we use `useDismiss` |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| @floating-ui/react | Hand-rolled getBoundingClientRect + scroll offset | Floating UI handles scroll updates, resize observers, auto-flip, virtual elements. Hand-rolling misses edge cases (scrolling ancestors, dynamic viewport, touch devices). |
| @floating-ui/react | Popper.js / react-popper | Popper.js is the predecessor; Floating UI is the maintained successor by the same authors. Popper.js is in maintenance mode. |
| useDismiss from Floating UI | Custom mousedown + keydown listeners | Floating UI's `useDismiss` handles event type configuration, propagation scoping, and reason reporting (`'escape-key'` / `'outside-press'`). Custom code is error-prone (see Pitfalls). |

**Installation:**
```bash
pnpm add @floating-ui/react
# In packages/react/package.json — add as a regular dependency (not peer/dev)
# It ships its own types; no @types package needed.
```

---

## Architecture Patterns

### Recommended Project Structure (additions to Phase 2)
```
packages/react/src/
├── contexts/
│   ├── TargetsContext.tsx          # (Phase 2 — unchanged)
│   ├── ExclusionsContext.tsx       # (Phase 2 — unchanged)
│   ├── FeaturesContext.tsx         # (Phase 2 — unchanged)
│   └── ActiveFeatureContext.tsx    # NEW: derived active feature + dismiss dispatch
├── hooks/
│   ├── useActiveFeature.ts        # NEW: derives first eligible feature from contexts
│   └── useGlowDismiss.ts          # NEW: public hook — dismiss by featureId
├── components/
│   ├── ReleaseGlowProvider.tsx    # MODIFIED: adds renderPopover prop, wraps ActiveFeatureContext
│   ├── GlowTarget.tsx             # MODIFIED: adds showMessage, highlight, renderPopover props; renders highlight wrapper + popover portal
│   └── GlowPopover.tsx            # NEW: internal component — owns the Portal + Floating UI positioning
├── types.ts                       # MODIFIED: extend FeatureConfig with rules.isEligible; add RenderPopoverProps
└── index.ts                       # MODIFIED: export useGlowDismiss
```

### Pattern 1: Deriving the Active Feature (useActiveFeature)
**What:** A custom hook that reads `features[]` (order defines priority), `targets` Map, and `exclusions` Set, and returns the first feature that passes all eligibility checks. This is the single source of truth for "what is showing right now."
**When to use:** Called once, at the provider level or in a context that all GlowTargets can read.
**Key details:**
- Iterates `features[]` in array order (first eligible wins — DISPLAY-01).
- A feature is eligible when: (a) its `targetId` exists in the `targets` Map (ELIG-02), (b) it is not excluded via `isExcluded(id, version)` (ELIG-03), and (c) if `rules.isEligible` is defined in config, it returns `true` (ELIG-04).
- ELIG-01 (active for current release) is already handled upstream: only features in the `features[]` array are considered active. The provider consumer controls which features are passed.
- Must guard on `isLoaded` from ExclusionsContext — do not derive an active feature until exclusions have finished loading from storage. Otherwise the first render will flash a feature that was previously dismissed.

```typescript
// hooks/useActiveFeature.ts
import { useMemo } from 'react';
import { useFeatures } from '../contexts/FeaturesContext';
import { useGlowTargets } from '../contexts/TargetsContext';
import { useGlowExclusions } from '../contexts/ExclusionsContext';
import type { FeatureConfig } from '../types';

export function useActiveFeature(): FeatureConfig | null {
  const features = useFeatures();
  const targets = useGlowTargets();
  const { isExcluded, isLoaded } = useGlowExclusions();

  return useMemo(() => {
    // Do not select a feature until exclusions are hydrated from storage
    if (!isLoaded) return null;

    for (const feature of features) {
      const isMounted = targets.has(feature.targetId);
      const excluded = isExcluded(feature.id, feature.version);
      const customCheck = feature.rules?.isEligible?.() ?? true;

      if (isMounted && !excluded && customCheck) {
        return feature;
      }
    }
    return null;
  }, [features, targets, isExcluded, isLoaded]);
}
```

### Pattern 2: Portal + Floating UI Popover (GlowPopover)
**What:** An internal component that renders the popover into a Portal via `ReactDOM.createPortal(_, document.body)` and positions it using `useFloating` from `@floating-ui/react`. Owns the auto-flip logic and the `useDismiss` integration.
**When to use:** Rendered conditionally by GlowTarget only when `showMessage === true` and this target's feature is the active feature.
**Key details:**
- Uses `useFloating` with `middleware: [offset(8), flip(), shift()]` — offset for gap, flip for auto-flip on viewport clip, shift to nudge along axis if still overflowing after flip.
- Strategy should be `'fixed'` when rendering into `document.body` via portal (avoids mismatch between absolute positioning context and viewport-relative portal container).
- Uses `useDismiss(context, { escapeKey: true, outsidePress: true })` for ESC + click-outside.
- Uses `useInteractions([dismiss])` to get `getReferenceProps` and `getFloatingProps` — spread these onto the target element and the popover container respectively.
- The `onOpenChange` callback (set to `false` on dismiss) is where `markExcluded` and `onDismiss` get called.
- Placement is passed as a prop from GlowTarget (user-configurable per target: top/bottom/left/right).

```typescript
// components/GlowPopover.tsx (simplified structure)
import { createPortal } from 'react-dom';
import { useFloating, autoUpdate, offset, flip, shift, useDismiss, useInteractions } from '@floating-ui/react';

interface GlowPopoverProps {
  targetElement: HTMLElement;      // from targets Map
  placement: 'top' | 'bottom' | 'left' | 'right';
  onDismiss: () => void;           // calls markExcluded + config onDismiss
  renderPopover: RenderPopoverProps => ReactNode;
  title: string;
  description?: string;
}

export function GlowPopover({ targetElement, placement, onDismiss, renderPopover, title, description }: GlowPopoverProps) {
  const [isOpen, setIsOpen] = useState(true);

  const { refs, floatingStyles, context } = useFloating({
    open: isOpen,
    onOpenChange: (open) => {
      if (!open) onDismiss();
      setIsOpen(open);
    },
    placement,
    strategy: 'fixed',
    middleware: [offset(8), flip(), shift()],
    whileElementsMounted: autoUpdate,
  });

  // Set the reference element to the GlowTarget's registered DOM node
  // useEffect to call refs.setReference(targetElement) on mount

  const dismiss = useDismiss(context, {
    escapeKey: true,
    outsidePress: true,
  });

  const { getReferenceProps, getFloatingProps } = useInteractions([dismiss]);

  if (!isOpen) return null;

  return createPortal(
    <div ref={refs.setFloating} style={floatingStyles} {...getFloatingProps()}>
      {renderPopover({ title, description, dismiss: () => setIsOpen(false) })}
    </div>,
    document.body
  );
}
```

### Pattern 3: Highlight Wrapper on GlowTarget
**What:** When `highlight === true` and this target's feature is active, GlowTarget wraps its children in an additional div (or applies styles to its existing `display: contents` wrapper) that the user styles via `className`/`style` props. The library applies no default styles — fully headless.
**When to use:** Controlled by the `highlight` boolean prop on GlowTarget.
**Key details:**
- The existing GlowTarget wrapper div uses `style={{ display: 'contents' }}`. When highlight is active, this div needs `display` changed (e.g., to `block` or the user's choice) so that border/box-shadow styles can actually render. `display: contents` removes the box entirely.
- Best approach: keep the `display: contents` wrapper for layout neutrality when not highlighted. When `highlight` is active, swap to a second wrapper div (or conditionally change the style) that accepts the user's `highlightClassName`/`highlightStyle` props.
- Both `highlightClassName` and `highlightStyle` are passed through directly — zero opinion from the library.

### Pattern 4: Dual-Access Dismiss (renderPopover + useGlowDismiss)
**What:** The dismiss function is reachable two ways: (a) as the `dismiss` argument in the `renderPopover` render prop, and (b) via the exported `useGlowDismiss(featureId)` hook for use in deeply nested components.
**When to use:** Always expose both. The render prop covers the common case (close button inside the popover). The hook covers the case where a nested child component needs to trigger dismiss.
**Key details:**
- `useGlowDismiss` must be able to call dismiss for a feature even if it is not currently showing (no-op in that case). It reads the active feature from context and calls `markExcluded` only if the given featureId matches.
- The dismiss function itself must: (1) call `markExcluded(featureId, version)` on ExclusionsContext, (2) call the optional `onDismiss(featureId)` from the feature config, and (3) trigger the popover/highlight to disappear.

### Pattern 5: Post-Dismiss Re-evaluation (Claude's Discretion Decision)
**What:** After a feature is dismissed, should the next eligible feature appear immediately or wait?
**Recommendation: Immediate re-evaluation.** The `useActiveFeature` hook already re-runs when `exclusions` changes (it is in the `useMemo` deps via `isExcluded`). When `markExcluded` adds to the exclusions Set, React re-renders, `useMemo` re-derives, and the next eligible feature (if any) becomes active in the same render cycle. No explicit "trigger" mechanism is needed. This is the simplest, most predictable behavior and matches what users expect from sequential onboarding flows. Deferring re-evaluation would require an explicit opt-in mechanism and added complexity with no clear benefit for v0.1.

### Anti-Patterns to Avoid
- **Deriving active feature inside each GlowTarget:** Each target would race to claim "active" status. Derive once at provider level, expose via context.
- **Using `position: absolute` for the Portal popover:** The popover renders into `document.body` which has no positioned ancestor. Use `strategy: 'fixed'` in `useFloating` to match the coordinate system.
- **Attaching ESC listener globally without scoping:** If no popover is visible, the listener is wasted and may interfere with other ESC handlers. Floating UI's `useDismiss` handles this automatically — it only fires when `open === true`.
- **Calling `markExcluded` before the UI updates:** `markExcluded` is async (writes to storage). The exclusion Set update and the UI disappearance should be triggered together. Call `markExcluded` and update local state in the same `onOpenChange(false)` callback; React 18 automatic batching ensures both state updates commit in one render.
- **Changing the `display: contents` wrapper to a block element unconditionally:** This breaks flex/grid layouts for non-highlighted targets. Only change display when highlight is active.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Popover positioning with auto-flip | Custom getBoundingClientRect + viewport math | `@floating-ui/react`: `useFloating` + `flip()` + `shift()` middleware | Handles scrolling ancestors, resize, dynamic viewport, virtual elements. Manual math misses scroll offset edge cases and doesn't update on scroll/resize without ResizeObserver + scroll listener wiring. |
| Click-outside detection | `document.addEventListener('mousedown', ...)` custom hook | `@floating-ui/react`: `useDismiss({ outsidePress: true })` | Handles portal event bubbling edge cases, supports configurable event types (`pointerdown`/`mousedown`/`click`), provides dismiss reason in `onOpenChange`. Custom implementations routinely fail on portal-rendered content (click inside portal registers as "outside" in DOM tree). |
| ESC key dismiss | `document.addEventListener('keydown', ...)` in useEffect | `@floating-ui/react`: `useDismiss({ escapeKey: true })` | Automatically scoped to when `open === true`. Integrated with the same `onOpenChange` as click-outside — single dismiss path, single reason reporting. |
| Scroll/resize position updates | Manual ResizeObserver + scroll listener | `@floating-ui/react`: `whileElementsMounted: autoUpdate` | `autoUpdate` internally wires ResizeObserver on both reference and floating elements, plus scroll listeners on all scrollable ancestors. No manual setup. |

**Key insight:** Floating UI is a primitives library — it ships no components, no styles, no opinions about markup. It is purpose-built for headless libraries exactly like ReleaseGlow. Using it does not conflict with the headless philosophy; it is the mechanism that makes headless positioning possible without reinventing solved problems.

---

## Common Pitfalls

### Pitfall 1: Flash of Dismissed Feature Before Storage Loads
**What goes wrong:** On first render, `exclusions` is an empty Set (before `loadExclusions` resolves). A previously dismissed feature appears briefly, then disappears once storage hydrates.
**Why it happens:** `ExclusionsContext` has an async load step. If `useActiveFeature` runs before `isLoaded === true`, it sees no exclusions and selects a dismissed feature.
**How to avoid:** Gate feature selection on `isLoaded`. Return `null` from `useActiveFeature` until `isLoaded` is true. GlowTarget renders nothing when active feature is null.
**Warning signs:** In development, a popover flickers on mount then vanishes. Test with a pre-dismissed feature in localStorage.

### Pitfall 2: Portal Click-Outside Fires Incorrectly
**What goes wrong:** A click inside the popover (which is in `document.body` via Portal) is detected as "outside" by a naive `document.mousedown` handler that checks `ref.current.contains(event.target)` against the GlowTarget wrapper.
**Why it happens:** The popover's DOM node is a child of `document.body`, not the GlowTarget. A contains-check on the GlowTarget element returns false for clicks inside the popover.
**How to avoid:** Do not write custom click-outside logic. Floating UI's `useDismiss` is portal-aware: it checks against both the reference element and the floating element. This is exactly the problem it was designed to solve.
**Warning signs:** Popover closes immediately on any click, including clicks on its own content.

### Pitfall 3: `display: contents` Breaks Highlight Styling
**What goes wrong:** The GlowTarget wrapper div has `style={{ display: 'contents' }}` for layout neutrality. When the user passes a `highlightClassName` with `border` or `box-shadow`, nothing renders visually — `display: contents` removes the element's box entirely.
**Why it happens:** CSS box model properties (border, padding, background, box-shadow) have no effect on elements with `display: contents`.
**How to avoid:** When `highlight` is active, do not render into the `display: contents` div. Wrap children in a second div with user-provided `highlightClassName`/`highlightStyle`. The outer `display: contents` div can remain for the ref capture; the inner highlighted div is the visible box.
**Warning signs:** User reports "highlight isn't showing" despite passing className with border styles. Inspect element — the div has `display: contents`.

### Pitfall 4: Stale Closure in Dismiss Callback
**What goes wrong:** The `onDismiss` callback or `markExcluded` call captures a stale `featureId` or `version` from an earlier render.
**Why it happens:** If the dismiss handler is defined outside of `useEffect` or `useCallback` without proper deps, it closes over initial values.
**How to avoid:** Define dismiss handlers inside `useCallback` with `[featureId, version]` deps, or derive them fresh inside the render function. Floating UI's `onOpenChange` receives the current state on each call — ensure the feature reference is current at that point.
**Warning signs:** Wrong feature gets marked as excluded. Dismissing feature B actually excludes feature A.

### Pitfall 5: Multiple Popovers Render Simultaneously
**What goes wrong:** More than one GlowTarget renders a popover at the same time, violating DISPLAY-01 (single-feature display mode).
**Why it happens:** Each GlowTarget independently checks "am I the active feature?" but the active feature context hasn't propagated yet, or two targets read stale state.
**How to avoid:** Derive the active feature ID once in a shared context (via `useActiveFeature` at provider level). Each GlowTarget compares its own `targetId` against the single active feature's `targetId`. Only one will ever match.
**Warning signs:** Two popovers visible on screen simultaneously.

### Pitfall 6: Target Unmount Does Not Dismiss But Hides Correctly
**What goes wrong:** When a GlowTarget unmounts while its popover is showing, the feature gets marked as excluded (persisted to storage), so it never re-shows even when the target remounts.
**Why it happens:** The unmount cleanup calls the same dismiss path as user-initiated dismiss, which includes `markExcluded`.
**How to avoid:** Distinguish between "user dismissed" and "target unmounted." Only call `markExcluded` on user-initiated dismiss. On target unmount, the popover disappears automatically because `useActiveFeature` will return a different feature (or null) when the target leaves the `targets` Map. No explicit dismiss action is needed — the re-derivation handles it.
**Warning signs:** Feature was showing, component navigates away and back, feature never reappears.

---

## Code Examples

Verified patterns from official sources:

### createPortal to document.body
```typescript
// Source: https://react.dev/reference/react-dom/createPortal
import { createPortal } from 'react-dom';

function GlowPopover({ children }: { children: ReactNode }) {
  return createPortal(children, document.body);
}
```

### useFloating with flip + shift middleware
```typescript
// Source: https://floating-ui.com/docs/useFloating + https://floating-ui.com/docs/flip
import { useFloating, autoUpdate, offset, flip, shift } from '@floating-ui/react';

const { refs, floatingStyles, context } = useFloating({
  open: isOpen,
  onOpenChange: setIsOpen,
  placement: 'bottom',          // user-configurable: top | bottom | left | right
  strategy: 'fixed',            // required when portal renders into document.body
  middleware: [
    offset(8),                  // gap between target and popover
    flip(),                     // auto-flip to opposite side on viewport clip
    shift(),                    // nudge along axis if still overflowing after flip
  ],
  whileElementsMounted: autoUpdate,  // updates position on scroll/resize
});
```

### useDismiss with useInteractions
```typescript
// Source: https://floating-ui.com/docs/useDismiss + https://floating-ui.com/docs/useInteractions
import { useDismiss, useInteractions } from '@floating-ui/react';

const dismiss = useDismiss(context, {
  escapeKey: true,       // ESC key closes popover
  outsidePress: true,    // click outside closes popover (portal-aware)
});

const { getReferenceProps, getFloatingProps } = useInteractions([dismiss]);

// Usage:
<div ref={refs.setReference} {...getReferenceProps()} />          // target element
<div ref={refs.setFloating} style={floatingStyles} {...getFloatingProps()} />  // popover
```

### Scoped ESC listener (fallback if not using Floating UI's useDismiss)
```typescript
// Source: verified pattern from https://react.dev/reference/react/useEffect
// Only needed if useDismiss is NOT used. Included for reference.
useEffect(() => {
  if (!isOpen) return;                          // scoped: only active while visible

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') onDismiss();
  };

  document.addEventListener('keydown', handleKeyDown);
  return () => document.removeEventListener('keydown', handleKeyDown);
}, [isOpen, onDismiss]);                        // re-runs when open state changes
```

### Render prop pattern for headless popover content
```typescript
// Pattern: mirrors Base UI / Radix conventions for headless render props
// The library passes data + actions; the consumer renders all markup.

type RenderPopoverProps = {
  title: string;
  description?: string;
  dismiss: () => void;
};

// On ReleaseGlowProvider (global default):
<ReleaseGlowProvider
  features={features}
  renderPopover={({ title, description, dismiss }) => (
    <div className="my-popover">
      <h3>{title}</h3>
      <p>{description}</p>
      <button onClick={dismiss}>Got it</button>
    </div>
  )}
/>

// On individual GlowTarget (per-target override):
<GlowTarget
  targetId="export-btn"
  showMessage={true}
  highlight={true}
  placement="top"
  renderPopover={({ title, description, dismiss }) => (
    <div className="custom-popover">
      <span>{title}</span>
      <button onClick={dismiss}>X</button>
    </div>
  )}
>
  <button>Export</button>
</GlowTarget>
```

### useGlowDismiss hook (public API)
```typescript
// hooks/useGlowDismiss.ts
// Exported for use in deeply nested components that need to trigger dismiss
// without access to the renderPopover render prop.

import { useCallback } from 'react';
import { useActiveFeatureContext } from '../contexts/ActiveFeatureContext';
import { useGlowExclusions } from '../contexts/ExclusionsContext';

export function useGlowDismiss(featureId: string) {
  const { activeFeature, dismissFeature } = useActiveFeatureContext();

  return useCallback(() => {
    // No-op if the requested feature is not currently active
    if (activeFeature?.id !== featureId) return;
    dismissFeature(featureId);
  }, [activeFeature?.id, featureId, dismissFeature]);
}
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Popper.js for positioning | Floating UI | 2022 (Floating UI v0.x) | Same authors; Floating UI is the maintained successor. Popper.js is in maintenance mode only. |
| `asChild` prop (Radix) for headless composition | `render` prop pattern (Base UI, Dec 2025 v1.0) | Late 2025 | Render props are more explicit. ReleaseGlow's `renderPopover` aligns with this direction. |
| Manual ResizeObserver + scroll listeners for position updates | `autoUpdate` from Floating UI | 2022+ | Single function call replaces 20+ lines of manual wiring. |
| `keypress` event for Escape detection | `keydown` event | Always correct; `keypress` is deprecated | `keypress` does not fire for Escape. Use `keydown`. |

**Deprecated/outdated:**
- Popper.js (`popperjs/popper.js`): In maintenance mode. Do not use for new code. Floating UI is the replacement.
- `keypress` event: Does not fire for non-character keys (Escape, Enter, Arrow keys). Always use `keydown`.
- Dedicated portal root divs in `index.html` (`<div id="tooltip-root">`): Not necessary. `document.body` is the standard target for `createPortal` in library code. Dedicated roots are a consumer-app concern if needed.

---

## Open Questions

1. **FeatureConfig type extension for `rules.isEligible`**
   - What we know: ELIG-04 requires an optional `rules.isEligible` function in config. The current `FeatureConfig` type in `types.ts` has no `rules` field.
   - What's unclear: Whether `rules` should be a nested object (`{ rules?: { isEligible?: () => boolean } }`) or a flat optional prop (`isEligible?: () => boolean`). The nested object pattern is more extensible if future rules are added.
   - Recommendation: Use nested `rules?: { isEligible?: () => boolean }` — mirrors common config object patterns and leaves room for future rule types without breaking the flat interface.

2. **GlowTarget props expansion — which props are new vs. modified**
   - What we know: Current `GlowTargetProps` has only `targetId` and `children`. Phase 3 adds `showMessage`, `highlight`, `placement`, `highlightClassName`, `highlightStyle`, and optionally `renderPopover`.
   - What's unclear: Whether `showMessage` and `highlight` should default to `true` (both on by default) or require explicit opt-in.
   - Recommendation: Default both to `true`. The common case is "show everything for this target." Users who want only one or the other opt out explicitly. This matches the mental model of "wrap it with GlowTarget and it just works."

3. **ActiveFeatureContext shape and export surface**
   - What we know: We need a context that holds the active feature and a dismiss function. It is read by GlowTarget (to know if it should render) and by useGlowDismiss (to trigger dismiss).
   - What's unclear: Whether to export this context's hook publicly or keep it internal-only.
   - Recommendation: Keep internal. The public API is `useGlowDismiss(featureId)`. Exposing the active feature context would let consumers depend on internal state shape.

---

## Sources

### Primary (HIGH confidence)
- https://floating-ui.com/docs/useFloating — `useFloating` hook API, placement, strategy, middleware, return values
- https://floating-ui.com/docs/useDismiss — `useDismiss` hook: ESC key, outside press, event types, reason reporting
- https://floating-ui.com/docs/useInteractions — `useInteractions` composition, prop getters
- https://floating-ui.com/docs/flip — `flip()` middleware: auto-flip, fallbackPlacements, viewport boundary handling
- https://floating-ui.com/docs/react — Package names, install commands
- https://react.dev/reference/react-dom/createPortal — `createPortal` API, event bubbling through React tree, caveats
- npm registry: `@floating-ui/react` current version confirmed as 0.27.17

### Secondary (MEDIUM confidence)
- https://dev.to/hexshift/rendering-tooltips-with-react-portals-without-breaking-layout-2970 — Portal positioning pattern with getBoundingClientRect + scroll offsets (cross-referenced with React docs)
- Multiple sources on click-outside pattern: mousedown on document, ref.contains check, cleanup in useEffect return. Cross-referenced with Floating UI's useDismiss which supersedes manual implementation.
- ESC keydown scoped listener pattern: verified across react.dev useEffect docs and multiple community sources. Handler defined inside useEffect, cleanup in return, `keydown` not `keypress`.

### Tertiary (LOW confidence)
- Base UI render prop pattern emergence (Dec 2025): reported by WebSearch results referencing shadcn/ui update. Not directly verified against Base UI official docs, but aligns with the direction ReleaseGlow's `renderPopover` already follows.

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — @floating-ui/react version confirmed via npm registry; API verified against official floating-ui.com docs; createPortal verified against react.dev
- Architecture: HIGH — Patterns derived from verified library APIs and cross-referenced with existing Phase 2 codebase conventions
- Pitfalls: HIGH — Portal click-outside and display:contents issues are well-documented; exclusion hydration flash is a direct consequence of the async load pattern already in ExclusionsContext

**Research date:** 2026-02-03
**Valid until:** 2026-03-03 (Floating UI is actively maintained but API is stable; 30 days is conservative)
