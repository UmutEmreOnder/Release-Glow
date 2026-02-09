# @releaseglow/react

**Contextual feature highlighting for React apps.**

[![npm version](https://img.shields.io/npm/v/@releaseglow/react.svg?style=flat)](https://www.npmjs.com/package/@releaseglow/react)
[![bundle size](https://img.shields.io/npm/bundle-size/@releaseglow/react.svg?style=flat)](https://bundlephobia.com/result?p=@releaseglow/react)
[![license](https://img.shields.io/npm/l/@releaseglow/react.svg?style=flat)](https://github.com/UmutEmreOnder/Release-Glow/blob/main/LICENSE)

> **Experimental**
> 
> ReleaseGlow is implemented with Sonnet 4.5, without human testing, and with a limited set of features. It's a project to test GSD and Claude Code through a real use case. Expect breaking changes, and reach out if you're interested in trying it out or contributing.

When you ship a new feature, ReleaseGlow draws attention to it exactly where it lives in your UI -- no modal, no tour, no noise. Users see the highlight once, dismiss it, and never see it again until the feature actually changes.

---

## Mental Model

ReleaseGlow works in three steps. Understanding them makes every example below click immediately.

1. **Provider holds config.** You pass an array of feature definitions to `ReleaseGlowProvider`. Each definition says *what* to highlight, *where* to highlight it, and *what text* to show.

2. **Targets register in your UI.** You wrap existing UI elements with `GlowTarget` and give each one a `targetId`. The target registers itself with the provider when it mounts.

3. **Eligible features light up at their target.** When a feature's `targetId` matches a mounted target and the feature has not been dismissed for its current version, the highlight and popover appear automatically.

---

## Quick Start

```sh
npm install @releaseglow/react
```

```typescript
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

> Dismissals are version-scoped -- users will see the highlight again if you ship a new version of the feature.

---

## Customization

### Custom StorageAdapter

By default ReleaseGlow persists dismissals in `localStorage`. If your app already has a backend preferences store, you can swap it out by implementing the `StorageAdapter` interface:

```typescript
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
  renderPopover={renderPopover}
>
  {children}
</ReleaseGlowProvider>
```

### Eligibility Rules

Every feature in the config array can carry an optional `rules.isEligible` function. When provided, the feature is only eligible to highlight if the function returns `true` at the moment the target mounts.

```typescript
import type { FeatureConfig } from '@releaseglow/react';

const features: FeatureConfig[] = [
  {
    id: 'beta-dashboard',
    version: '2.1.0',
    targetId: 'dashboard-link',
    title: 'New Dashboard',
    description: 'Your dashboard has been redesigned.',
    rules: {
      isEligible: () => {
        // Only show the highlight to users who have the beta flag enabled
        return window.featureFlags?.betaDashboard === true;
      },
    },
  },
];
```

Use `isEligible` when the highlight should only appear for a subset of users -- for example, users on a beta plan, users in a specific region, or users who have completed onboarding.

---

## API Reference

### ReleaseGlowProvider

The top-level context provider. Wrap your application (or the subtree that contains `GlowTarget` elements) with this component.

| Prop | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| `features` | `FeatureConfig[]` | Yes | -- | Array of feature definitions. First eligible feature in array order wins. |
| `storageAdapter` | `StorageAdapter` | No | `LocalStorageAdapter` | Controls how dismissals are persisted. |
| `onStorageError` | `(error: Error) => void` | No | `undefined` | Called when a storage read or write fails. Useful for logging. |
| `renderPopover` | `(props: RenderPopoverProps) => ReactNode` | No | `undefined` | Render function for the dismissal popover. If omitted the highlight still appears but no popover is shown. |

```typescript
import { ReleaseGlowProvider } from '@releaseglow/react';

<ReleaseGlowProvider
  features={features}
  onStorageError={(err) => console.error('Storage failure:', err)}
  renderPopover={({ title, description, dismiss }) => (
    <div className="popover">
      <strong>{title}</strong>
      {description && <p>{description}</p>}
      <button onClick={dismiss}>Dismiss</button>
    </div>
  )}
>
  {children}
</ReleaseGlowProvider>
```

### ReleaseGlowProviderProps

The TypeScript type for the props accepted by `ReleaseGlowProvider`. Useful when wrapping the provider in your own component.

```typescript
import type { ReleaseGlowProviderProps } from '@releaseglow/react';

function MyProvider(props: ReleaseGlowProviderProps) {
  return <ReleaseGlowProvider {...props} />;
}
```

See [ReleaseGlowProvider](#releaseglowprovider) for the full props reference.

### FeatureConfig

Each object in the `features` array describes one highlightable feature.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | `string` | Yes | Unique identifier for the feature. Used as part of the persistence key. |
| `version` | `string` | Yes | Version string (any format). Changing this resets the dismissal for this feature. |
| `targetId` | `string` | Yes | Must match the `targetId` prop on a mounted `GlowTarget`. |
| `title` | `string` | Yes | Displayed in the popover as the feature name. |
| `description` | `string` | No | Optional longer description shown below the title. |
| `rules.isEligible` | `() => boolean` | No | If provided, the feature is only eligible when this returns `true`. |
| `onDismiss` | `(featureId: string) => void` | No | Callback fired when the user dismisses this feature's highlight. |

```typescript
import type { FeatureConfig } from '@releaseglow/react';

const feature: FeatureConfig = {
  id: 'csv-export',
  version: '1.2.0',
  targetId: 'export-btn',
  title: 'CSV Export',
  description: 'Download your data as a CSV file.',
  rules: {
    isEligible: () => currentUser.plan === 'pro',
  },
  onDismiss: (featureId) => {
    analytics.track('feature_highlight_dismissed', { featureId });
  },
};
```

### GlowTarget

Wraps a single UI element and registers it as a potential highlight target. Renders its children unchanged when no feature is active for this target.

| Prop | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| `targetId` | `string` | Yes | -- | Identifier that links this element to a `FeatureConfig`. |
| `children` | `ReactNode` | Yes | -- | The UI element to highlight. |
| `showMessage` | `boolean` | No | `true` | Whether to show the popover when this target is highlighted. |
| `highlight` | `boolean` | No | `true` | Whether to render the highlight ring around the target. |
| `placement` | `Placement` | No | `'bottom'` | Where the popover appears relative to the target. |
| `highlightClassName` | `string` | No | `undefined` | CSS class applied to the highlight wrapper when active. |
| `highlightStyle` | `CSSProperties` | No | `undefined` | Inline styles applied to the highlight wrapper when active. |
| `renderPopover` | `(props: RenderPopoverProps) => ReactNode` | No | `undefined` | Per-target popover override. Takes precedence over the provider-level `renderPopover`. |

```typescript
import { GlowTarget } from '@releaseglow/react';

<GlowTarget
  targetId="export-btn"
  placement="top"
  highlightStyle={{ boxShadow: '0 0 0 3px #6366f1', borderRadius: '6px' }}
  showMessage={true}
>
  <button>Export</button>
</GlowTarget>
```

### GlowTargetProps

The TypeScript type for the props accepted by `GlowTarget`. Useful when wrapping the target in your own component.

```typescript
import type { GlowTargetProps } from '@releaseglow/react';

function MyTarget(props: GlowTargetProps) {
  return <GlowTarget {...props} />;
}
```

See [GlowTarget](#glowtarget) for the full props reference.

### RenderPopoverProps

The props object passed to every `renderPopover` function, whether defined on the provider or on an individual `GlowTarget`.

| Prop | Type | Description |
|------|------|-------------|
| `title` | `string` | The feature's `title` from its `FeatureConfig`. |
| `description` | `string \| undefined` | The feature's `description`, if provided. |
| `dismiss` | `() => void` | Call this to dismiss the highlight and persist the exclusion. |

```typescript
const renderPopover = ({ title, description, dismiss }: RenderPopoverProps) => (
  <div role="dialog" aria-modal="true">
    <h4>{title}</h4>
    {description && <p>{description}</p>}
    <button onClick={dismiss}>Got it</button>
  </div>
);
```

### StorageAdapter

The interface you implement to replace the default `localStorage` persistence. All methods return Promises so that async backends (HTTP, IndexedDB, etc.) are first-class.

| Method | Signature | Description |
|--------|-----------|-------------|
| `getItem` | `(key: string) => Promise<string \| null>` | Read a value. Return `null` if the key does not exist. |
| `setItem` | `(key: string, value: string) => Promise<void>` | Write or overwrite a value. |
| `removeItem` | `(key: string) => Promise<void>` | Delete a value. No-op if the key does not exist. |

### LocalStorageAdapter

The built-in `StorageAdapter` that persists dismissals to `localStorage`. Used by default when no `storageAdapter` prop is passed to `ReleaseGlowProvider`. Falls back to in-memory storage if `localStorage` is unavailable or throws an error.

You do not need to instantiate or extend this class. To replace it entirely, implement the `StorageAdapter` interface and pass it to the provider.

```typescript
import { LocalStorageAdapter } from '@releaseglow/react';

// Typically you never need to reference this directly.
// It is shown here for completeness. The provider uses it automatically.
```

### Placement

Controls where the popover is positioned relative to its target element.

```typescript
type Placement = 'top' | 'bottom' | 'left' | 'right';
```

Default is `'bottom'`.

### useGlowDismiss

Returns a function that dismisses a specific feature by its `id`. The dismissal is persisted to storage and the next eligible feature becomes active.

If the specified feature is not currently the active feature, the returned function is a no-op.

| Parameter | Type | Description |
|-----------|------|-------------|
| `featureId` | `string` | The `id` of the feature to dismiss. |

**Returns:** `() => void` — a stable callback that dismisses the feature when called.

```typescript
import { useGlowDismiss } from '@releaseglow/react';

function SkipButton() {
  const dismiss = useGlowDismiss('new-export');
  return <button onClick={dismiss}>I already know about this</button>;
}
```

See [Programmatic Dismiss](#programmatic-dismiss) in Advanced Examples for a full usage scenario.

---

## Advanced Examples

### Multiple Features and Priority

ReleaseGlow operates in single-feature display mode: only one highlight is visible at a time. When multiple features are eligible simultaneously, **the first one in the `features` array wins**.

```typescript
import { ReleaseGlowProvider, GlowTarget } from '@releaseglow/react';
import type { FeatureConfig } from '@releaseglow/react';

const features: FeatureConfig[] = [
  {
    // This feature is checked first because it appears first in the array.
    id: 'new-filter',
    version: '1.0.0',
    targetId: 'filter-btn',
    title: 'Smarter Filters',
    description: 'You can now filter by custom attributes.',
  },
  {
    // This feature will only highlight after "new-filter" has been dismissed.
    id: 'bulk-actions',
    version: '1.0.0',
    targetId: 'select-all-checkbox',
    title: 'Bulk Actions',
    description: 'Select multiple rows and act on them at once.',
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
      <GlowTarget targetId="filter-btn">
        <button>Filter</button>
      </GlowTarget>

      <GlowTarget targetId="select-all-checkbox">
        <input type="checkbox" aria-label="Select all" />
      </GlowTarget>
    </ReleaseGlowProvider>
  );
}
```

Once the user dismisses "Smarter Filters", the next eligible feature ("Bulk Actions") becomes active on its next render cycle.

### Programmatic Dismiss

You do not have to dismiss a feature only from inside the popover. The `useGlowDismiss` hook returns a dismiss function tied to any feature by its `id`, so you can trigger it from anywhere in the tree.

```typescript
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

This is useful for "skip all highlights" buttons, onboarding completion flows, or any situation where the dismiss action lives outside the popover itself.

---

## Persistence Deep-Dive

### How Dismissals Are Stored

Every time a user dismisses a feature highlight, ReleaseGlow writes a single key to storage. The key format is:

```
releaseglow:<featureId>@<version>
```

For example, dismissing version `1.0.0` of a feature with id `new-export` writes:

```
releaseglow:new-export@1.0.0
```

### Why Keys Are Version-Scoped

Features evolve. A button that once exported to PDF might later also support CSV. That change is worth re-highlighting even though the user already dismissed the PDF-only version. By scoping the exclusion key to the version string, you get re-highlighting for free whenever you bump the version in the feature config -- no manual "reset dismissals" step required.

If you want a feature to **never** re-highlight after the first dismissal regardless of version changes, simply keep the `version` field constant across releases.

### The StorageAdapter Contract

The `StorageAdapter` interface is deliberately minimal and Promise-based:

- **`getItem(key)`** -- Called on mount to check whether each feature has already been dismissed. Must return `null` for unknown keys.
- **`setItem(key, value)`** -- Called immediately when the user dismisses. The value is always the string `"true"`.
- **`removeItem(key)`** -- Available for cases where you need to programmatically un-dismiss a feature (e.g. resetting state during development).

Because every method returns a Promise, you can back the adapter with an HTTP endpoint, IndexedDB, or any other async store without blocking the React render cycle.

### When localStorage Fails

`localStorage` can fail for several reasons: the browser is in private/incognito mode with a restrictive policy, the quota is exhausted, or the user has disabled storage entirely. When the default `LocalStorageAdapter` encounters such a failure:

1. The error is caught internally.
2. If you provided an `onStorageError` callback on `ReleaseGlowProvider`, it is called with the error.
3. ReleaseGlow falls back to in-memory state for the remainder of the session -- highlights still work correctly, but dismissals will not survive a page reload.

---

## Troubleshooting

### Feature highlight is not showing

Check the following in order:

1. **The feature is active.** Confirm that the `FeatureConfig` is present in the `features` array passed to `ReleaseGlowProvider` and that it has not been previously dismissed for its current `version`.
2. **The target is mounted.** The `GlowTarget` with the matching `targetId` must be rendered in the DOM at the same time as the provider. If it mounts conditionally (e.g. behind a route or a toggle), the highlight will not appear until it is present.
3. **The feature is not excluded.** If you previously dismissed this feature at the same version, the exclusion persists in storage. Clear your `localStorage` key (`releaseglow:<id>@<version>`) or bump the version in the config.
4. **Eligibility rules pass.** If the feature has a `rules.isEligible` function, log its return value to confirm it is returning `true`.

### Dismissal is not persisting across reloads

1. **Check for storage errors.** Add an `onStorageError` callback to the provider and log any errors. A failing `setItem` call means the dismissal was never written.
2. **Confirm the version matches.** Persistence is keyed on `featureId@version`. If you changed the `version` field between the dismiss and the reload, the old exclusion key no longer applies -- the feature will re-appear, which is the intended behavior.
3. **Check your StorageAdapter.** If you supplied a custom adapter, verify that `setItem` is actually writing to durable storage and that `getItem` reads it back correctly.

### Target ID mismatch

The `targetId` in your `FeatureConfig` must be an exact string match with the `targetId` prop on the corresponding `GlowTarget`. There is no fuzzy matching, CSS selector support, or automatic discovery.

- Double-check for typos, extra whitespace, or differing casing.
- Log the `targetId` values on both sides during development to spot mismatches quickly.
- If you are generating target IDs dynamically (e.g. from a list index), make sure the generation logic is identical in the config and in the component tree.

---

## License

MIT
