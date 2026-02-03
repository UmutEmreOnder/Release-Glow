# @releaseglow/react

**Contextual feature highlighting for React apps.**

[![npm version](https://img.shields.io/npm/v/@releaseglow/react.svg?style=flat)](https://www.npmjs.com/package/@releaseglow/react)
[![bundle size](https://img.shields.io/npm/bundle-size/@releaseglow/react.svg?style=flat)](https://bundlephobia.com/result?p=@releaseglow/react)
[![license](https://img.shields.io/npm/l/@releaseglow/react.svg?style=flat)](https://github.com/releaseglow/releaseglow/blob/main/LICENSE)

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
