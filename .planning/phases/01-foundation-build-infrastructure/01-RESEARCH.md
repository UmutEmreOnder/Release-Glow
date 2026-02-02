# Phase 1: Foundation & Build Infrastructure - Research

**Researched:** 2026-02-02
**Domain:** TypeScript library build toolchain and monorepo infrastructure
**Confidence:** HIGH

## Summary

Phase 1 establishes a modern React library build pipeline using tsdown (Rolldown-powered bundler), pnpm workspaces for monorepo management, and Turborepo for build orchestration. The user has decided on a specific stack: tsdown for bundling, size-limit for CI enforcement, pnpm workspaces + Turborepo for monorepo management, and changesets for versioning.

The standard approach is to use tsdown's automatic dual format output (ESM/CJS) with TypeScript declaration generation, configure React as peer dependency to prevent bundling, set sideEffects: false for tree-shaking, and use Turborepo's pipeline to coordinate builds across @releaseglow/core and @releaseglow/react packages. Vite provides the fastest hot reload for the example app with zero configuration.

Key success factors: proper package.json exports field configuration for dual format support, size-limit integration in CI to fail builds exceeding 5KB gzipped, and prepublishOnly scripts to enforce type checks and successful builds before publishing.

**Primary recommendation:** Use tsdown's automatic dual format output with platform: 'neutral', enable strict TypeScript with isolatedDeclarations for fast type generation, configure package.json exports field correctly for both formats, and integrate size-limit in CI with threshold enforcement.

## Standard Stack

The established libraries/tools for this domain:

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| tsdown | Latest | Library bundler | Built on Rolldown (Rust-powered), automatic dual format, native JSX/TSX support, zero-config for React |
| pnpm | Latest | Package manager | Content-addressable storage, built-in workspaces, strict node_modules prevents phantom deps |
| Turborepo | Latest | Build orchestrator | Caching, parallelization, task dependencies, designed for monorepos |
| changesets | Latest | Versioning/changelog | Industry standard for monorepo versioning, coordinates multi-package releases |
| size-limit | Latest | Bundle size enforcement | Gzip size checking, CI integration, fails builds when exceeded |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| Vite | Latest | Dev server for example app | Fast HMR, zero-config React support, works well in monorepos |
| TypeScript | 5.x+ | Type system | strict mode + isolatedDeclarations for fast declaration generation |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| tsdown | tsup (esbuild) | tsup is more mature but tsdown is newer, faster (Rolldown/Rust), user decided on tsdown |
| pnpm | npm/yarn workspaces | pnpm has better disk efficiency and prevents phantom dependencies |
| Turborepo | Nx | Nx has more features but heavier; Turborepo simpler, lighter for library focus |

**Installation:**
```bash
# Root dependencies
pnpm add -D tsdown turborepo @changesets/cli size-limit @size-limit/preset-small-lib

# Per-package dependencies
pnpm add -D typescript @types/react @types/react-dom

# Example app
pnpm add -D vite @vitejs/plugin-react
```

## Architecture Patterns

### Recommended Project Structure
```
ReleaseGlow/
├── packages/
│   ├── core/                    # @releaseglow/core
│   │   ├── src/
│   │   │   ├── index.ts        # Public API exports
│   │   │   ├── eligibility/    # Feature eligibility logic
│   │   │   └── storage/        # localStorage abstraction
│   │   ├── package.json
│   │   └── tsdown.config.ts
│   │
│   └── react/                   # @releaseglow/react
│       ├── src/
│       │   ├── index.ts        # Public API exports
│       │   └── components/     # React components
│       ├── package.json
│       └── tsdown.config.ts
│
├── examples/
│   └── demo-app/               # Test React app
│       ├── src/
│       ├── package.json
│       └── vite.config.ts
│
├── .changeset/
│   └── config.json
├── pnpm-workspace.yaml
├── turbo.json
└── package.json                # Root package
```

### Pattern 1: Dual Format Output with TypeScript
**What:** Generate ESM and CJS with separate type definitions for each
**When to use:** Publishing to npm for maximum compatibility
**Example:**
```typescript
// packages/core/tsdown.config.ts
// Source: https://tsdown.dev/options/output-format
import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: ['./src/index.ts'],
  format: {
    esm: {
      target: ['es2015'],
    },
    cjs: {
      target: ['node20'],
    },
  },
  platform: 'neutral',  // Maximum compatibility
  dts: true,           // Auto-generate .d.ts files
})
```

```json
// packages/core/package.json
{
  "name": "@releaseglow/core",
  "version": "0.1.0",
  "type": "module",
  "main": "./dist/index.cjs",
  "module": "./dist/index.mjs",
  "types": "./dist/index.d.ts",
  "exports": {
    ".": {
      "import": {
        "types": "./dist/index.d.ts",
        "default": "./dist/index.mjs"
      },
      "require": {
        "types": "./dist/index.d.cts",
        "default": "./dist/index.cjs"
      }
    }
  },
  "sideEffects": false
}
```

### Pattern 2: React Library with Peer Dependencies
**What:** Bundle library code but exclude React/react-dom
**When to use:** Building React component libraries
**Example:**
```typescript
// packages/react/tsdown.config.ts
// Source: https://tsdown.dev/recipes/react-support
import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: ['./src/index.ts'],
  format: {
    esm: {},
    cjs: {},
  },
  platform: 'neutral',
  dts: true,
  // React is peer dependency - tsdown excludes peerDeps by default
})
```

```json
// packages/react/package.json
{
  "name": "@releaseglow/react",
  "peerDependencies": {
    "react": ">=18.0.0",
    "react-dom": ">=18.0.0"
  },
  "dependencies": {
    "@releaseglow/core": "workspace:*"
  }
}
```

### Pattern 3: Turborepo Build Pipeline
**What:** Coordinate builds with caching and dependency order
**When to use:** Monorepo with multiple packages
**Example:**
```json
// turbo.json
// Source: https://turborepo.dev/docs/reference/configuration
{
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["dist/**"]
    },
    "dev": {
      "cache": false,
      "persistent": true
    },
    "lint": {},
    "type-check": {}
  }
}
```

### Pattern 4: pnpm Workspace Configuration
**What:** Link packages together in monorepo
**When to use:** Always, for monorepo management
**Example:**
```yaml
# pnpm-workspace.yaml
# Source: https://pnpm.io/workspaces
packages:
  - 'packages/*'
  - 'examples/*'
```

### Pattern 5: Size Limit Enforcement
**What:** Fail CI builds when bundle exceeds size threshold
**When to use:** Enforcing bundle size requirements
**Example:**
```json
// package.json
// Source: https://github.com/ai/size-limit
{
  "size-limit": [
    {
      "path": "packages/react/dist/index.mjs",
      "limit": "5 KB",
      "gzip": true
    }
  ],
  "scripts": {
    "size": "pnpm build && size-limit",
    "test": "pnpm type-check && pnpm lint && pnpm size"
  }
}
```

### Pattern 6: Changesets Workflow
**What:** Coordinate versioning and publishing across packages
**When to use:** Managing releases in monorepo
**Example:**
```json
// .changeset/config.json
// Source: https://changesets-docs.vercel.app/
{
  "commit": true,
  "access": "public",
  "baseBranch": "master"
}
```

```json
// package.json (root)
{
  "scripts": {
    "changeset": "changeset",
    "version": "changeset version",
    "publish-packages": "turbo run build lint type-check test && changeset version && changeset publish"
  }
}
```

### Pattern 7: Pre-publish Checks
**What:** Enforce type checks and build success before publishing
**When to use:** Preventing broken packages on npm
**Example:**
```json
// packages/react/package.json
// Source: https://docs.npmjs.com/misc/scripts
{
  "scripts": {
    "build": "tsdown",
    "type-check": "tsc --noEmit",
    "prepublishOnly": "pnpm type-check && pnpm build"
  }
}
```

### Pattern 8: Vite Example App
**What:** Fast dev server with HMR for testing library locally
**When to use:** Development workflow
**Example:**
```typescript
// examples/demo-app/vite.config.ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
})
```

```json
// examples/demo-app/package.json
{
  "dependencies": {
    "@releaseglow/react": "workspace:*",
    "react": "^18.3.0",
    "react-dom": "^18.3.0"
  }
}
```

### Anti-Patterns to Avoid
- **Bundling peer dependencies:** React should NEVER be bundled in library output (increases size, causes "multiple React copies" errors)
- **Missing sideEffects: false:** Without this, tree-shaking won't work properly and consumers bundle unused code
- **Wrong exports field order:** "import" must come before "require" in exports field for proper resolution
- **Using esModuleInterop in library:** Forces downstream consumers to enable it; turn it off for libraries
- **Skipping type checks before publish:** prepublishOnly prevents publishing broken types

## Don't Hand-Roll

Problems that look simple but have existing solutions:

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Bundle size tracking | Custom build size checker | size-limit | Handles gzip/brotli compression, CI integration, historical tracking, automatic PR comments |
| Dual format bundling | Manual tsc + rollup config | tsdown | Automatic dual format, declaration generation, React support built-in |
| Monorepo task orchestration | Custom bash scripts | Turborepo | Incremental caching, parallelization, dependency graph analysis |
| Versioning coordination | Manual version bumps | changesets | Coordinates versions across packages, updates inter-package deps, generates changelogs |
| Module format detection | Custom package.json logic | exports field | Node.js native, bundler-aware, handles conditional exports |
| Tree-shaking hints | Custom bundler config | sideEffects: false | Standard signal for all bundlers (webpack, rollup, esbuild) |

**Key insight:** Modern library tooling has solved dual format publishing. The main complexity is in package.json exports field configuration, not the bundler. Get the exports field right (proper order, both type definitions, correct paths) and bundlers handle the rest.

## Common Pitfalls

### Pitfall 1: Multiple React Copies in Bundle
**What goes wrong:** React and react-dom get bundled into library output, causing "Hooks can only be called inside the body of a function component" errors and bundle bloat (React is ~140KB, exceeds 5KB limit immediately).
**Why it happens:** Peer dependencies not configured correctly, or bundler isn't excluding them.
**How to avoid:**
- Declare React as peerDependency (NOT dependency)
- tsdown excludes peerDependencies by default (verify in build output)
- Add external check in tsdown.config.ts if needed: `external: ['react', 'react-dom']`
- Verify with: `pnpm build && grep -r "useState" dist/` (should find nothing)
**Warning signs:**
- Bundle size suddenly >100KB
- "Invalid hook call" errors when testing
- Seeing React source in dist/ output

### Pitfall 2: Incorrect package.json exports Field
**What goes wrong:** TypeScript can't find types, or wrong format loads (ESM package tries to load CJS, or vice versa).
**Why it happens:** exports field order matters, paths must be exact, types must be specified per format.
**How to avoid:**
- Order: "import" before "require" (Node resolution order)
- Include types for BOTH formats (`.d.ts` for ESM, `.d.cts` for CJS)
- Use exact paths (don't rely on extension resolution)
- Validate with: `npx @arethetypeswrong/cli --pack .`
**Warning signs:**
- "Cannot find module" errors in TypeScript projects
- Types work in some projects but not others
- ESM projects getting CJS bundle

### Pitfall 3: TypeScript Compilation Without isolatedDeclarations
**What goes wrong:** Declaration file generation is very slow (10-50x slower), CI builds take minutes instead of seconds.
**Why it happens:** Without isolatedDeclarations, tsdown falls back to full TypeScript compiler instead of fast oxc-transform.
**How to avoid:**
- Enable in tsconfig.json: `"isolatedDeclarations": true`
- Requires explicit return types on exported functions
- TypeScript 5.5+ required
**Warning signs:**
- Build times >30 seconds for small library
- "Generating declarations..." step takes longest
- CI builds timing out

### Pitfall 4: Missing sideEffects Configuration
**What goes wrong:** Consumers can't tree-shake library code, entire library gets bundled even if only one component used.
**Why it happens:** Bundlers assume code has side effects (global mutations) unless explicitly told otherwise.
**How to avoid:**
- Set `"sideEffects": false` in package.json (if no side effects)
- Or specify side effect files: `"sideEffects": ["*.css"]`
- Verify with webpack-bundle-analyzer in consumer app
**Warning signs:**
- Consumer reports large bundle size
- Unused exports appear in consumer's bundle
- Tree-shaking not working

### Pitfall 5: Turborepo Cache Invalidation Issues
**What goes wrong:** Changes don't rebuild, or stale builds are used, causing mysterious bugs.
**Why it happens:** Cache keys don't account for all inputs (env vars, config files, dependencies).
**How to avoid:**
- List all outputs in `outputs: ["dist/**"]`
- Use `dependsOn: ["^build"]` for inter-package dependencies
- Add `globalDependencies: ["tsconfig.json"]` for shared config
- Use `turbo run build --force` to bypass cache when debugging
**Warning signs:**
- Changes not reflected in build output
- "It works after clean install" syndrome
- Different behavior in CI vs local

### Pitfall 6: pnpm Workspace Protocol Misunderstanding
**What goes wrong:** Published package has `"workspace:*"` instead of version number, or local changes don't reflect immediately.
**Why it happens:** pnpm auto-transforms workspace: protocol at publish time, but this can fail.
**How to avoid:**
- Use `"workspace:*"` for local development (always latest)
- changesets handles transformation at publish time
- Verify published package.json has real versions
- Use `pnpm --filter <package> publish --dry-run` to test
**Warning signs:**
- Published package has "workspace:*" in dependencies
- npm install fails for published package
- Consumers can't resolve dependencies

### Pitfall 7: Size Limit Configuration Errors
**What goes wrong:** Size check passes locally but fails in CI, or wrong files are measured.
**Why it happens:** Different compression (brotli vs gzip), wrong path, or including development code.
**How to avoid:**
- Explicitly set `"gzip": true` (size-limit defaults to brotli)
- Use production build paths: `packages/react/dist/index.mjs`
- Run `pnpm build` before size-limit (not dev builds)
- Set limit 20% below target (buffer for future growth)
**Warning signs:**
- Local size check passes, CI fails
- Size suddenly jumps after minor change
- Different size reported by different tools

### Pitfall 8: React 18+ JSX Transform Misconfiguration
**What goes wrong:** Build output includes `React.createElement` instead of `_jsx`, increasing bundle size and breaking when React not imported.
**Why it happens:** tsdown defaults to automatic JSX transform but TypeScript or consumer's bundler may not.
**How to avoid:**
- tsdown uses automatic by default (no action needed)
- Verify output doesn't contain `React.createElement`
- Don't override with `jsx: 'react'` unless necessary
**Warning signs:**
- Bundle size larger than expected
- Consumer errors: "React is not defined"
- Seeing `React.createElement` in dist/ files

## Code Examples

Verified patterns from official sources:

### Complete tsdown Configuration for React Library
```typescript
// packages/react/tsdown.config.ts
// Source: https://tsdown.dev/recipes/react-support
import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: ['./src/index.ts'],

  // Dual format output
  format: {
    esm: {
      target: ['es2015'],
    },
    cjs: {
      target: ['node20'],
    },
  },

  // Maximum compatibility
  platform: 'neutral',

  // Auto-generate TypeScript declarations
  dts: true,

  // React/react-dom excluded as peerDependencies (automatic)
})
```

### Complete package.json for React Library Package
```json
// packages/react/package.json
{
  "name": "@releaseglow/react",
  "version": "0.1.0",
  "type": "module",
  "description": "React components for ReleaseGlow",

  "main": "./dist/index.cjs",
  "module": "./dist/index.mjs",
  "types": "./dist/index.d.ts",

  "exports": {
    ".": {
      "import": {
        "types": "./dist/index.d.ts",
        "default": "./dist/index.mjs"
      },
      "require": {
        "types": "./dist/index.d.cts",
        "default": "./dist/index.cjs"
      }
    }
  },

  "sideEffects": false,

  "files": [
    "dist"
  ],

  "scripts": {
    "build": "tsdown",
    "dev": "tsdown --watch",
    "type-check": "tsc --noEmit",
    "prepublishOnly": "pnpm type-check && pnpm build"
  },

  "peerDependencies": {
    "react": ">=18.0.0",
    "react-dom": ">=18.0.0"
  },

  "dependencies": {
    "@releaseglow/core": "workspace:*"
  },

  "devDependencies": {
    "@types/react": "^18.3.0",
    "@types/react-dom": "^18.3.0",
    "tsdown": "latest",
    "typescript": "^5.5.0"
  }
}
```

### TypeScript Configuration with isolatedDeclarations
```json
// packages/react/tsconfig.json
{
  "compilerOptions": {
    // Strict mode (recommended for libraries)
    "strict": true,
    "strictNullChecks": true,
    "noImplicitAny": true,
    "noUncheckedIndexedAccess": true,

    // Fast declaration generation
    "isolatedDeclarations": true,

    // Module settings
    "target": "ES2015",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "esModuleInterop": false,  // Important: false for libraries

    // React
    "jsx": "react-jsx",
    "jsxImportSource": "react",

    // Type checking
    "skipLibCheck": true,
    "declaration": true,
    "declarationMap": true
  },
  "include": ["src"],
  "exclude": ["node_modules", "dist"]
}
```

### Turborepo Configuration
```json
// turbo.json
// Source: https://turborepo.dev/docs/reference/configuration
{
  "$schema": "https://turbo.build/schema.json",
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["dist/**"],
      "cache": true
    },
    "dev": {
      "cache": false,
      "persistent": true
    },
    "lint": {
      "cache": true
    },
    "type-check": {
      "cache": true
    },
    "test": {
      "dependsOn": ["build"],
      "cache": true
    }
  },
  "globalDependencies": [
    "tsconfig.json",
    "turbo.json"
  ]
}
```

### Size Limit Configuration with CI
```json
// package.json (root)
// Source: https://github.com/ai/size-limit
{
  "size-limit": [
    {
      "name": "@releaseglow/react",
      "path": "packages/react/dist/index.mjs",
      "limit": "5 KB",
      "gzip": true
    }
  ],
  "scripts": {
    "size": "pnpm build && size-limit",
    "test": "turbo run type-check lint && pnpm size"
  }
}
```

```yaml
# .github/workflows/size-limit.yml
name: Size Limit Check
on: [pull_request]
jobs:
  size:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'pnpm'
      - run: pnpm install
      - uses: andresz1/size-limit-action@v1
        with:
          github_token: ${{ secrets.GITHUB_TOKEN }}
```

### Changesets Configuration
```json
// .changeset/config.json
// Source: https://changesets-docs.vercel.app/
{
  "$schema": "https://unpkg.com/@changesets/config@3.0.0/schema.json",
  "changelog": "@changesets/cli/changelog",
  "commit": true,
  "fixed": [],
  "linked": [],
  "access": "public",
  "baseBranch": "master",
  "updateInternalDependencies": "patch",
  "ignore": []
}
```

### Publishing Workflow
```json
// package.json (root)
{
  "scripts": {
    "changeset": "changeset",
    "version": "changeset version",
    "publish-packages": "turbo run build lint type-check test && changeset version && changeset publish"
  }
}
```

**Workflow:**
1. `pnpm changeset` - Add changeset describing changes
2. `pnpm version` - Bump versions, update changelogs
3. `pnpm publish-packages` - Build, test, and publish to npm

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| tsc for builds | tsdown/tsup | 2024-2025 | Faster builds, automatic dual format, better DX |
| Separate ESM/CJS builds | Single build with format: ['esm', 'cjs'] | 2024 | Simpler config, guaranteed consistency |
| TypeScript compiler for .d.ts | isolatedDeclarations + oxc | 2024 (TS 5.5) | 10-50x faster declaration generation |
| Manual peer dep externals | Automatic peerDep exclusion | 2023+ | Less config, fewer mistakes |
| Lerna | Turborepo + changesets | 2022-2023 | Better caching, simpler versioning |
| yarn/npm workspaces | pnpm workspaces | 2021-2022 | Disk efficiency, phantom dep prevention |

**Deprecated/outdated:**
- **Lerna:** Maintenance mode; Turborepo + changesets is modern standard
- **rollup with manual config:** tsdown abstracts this with better defaults
- **babel for JSX transform:** Modern bundlers handle JSX natively
- **Separate .d.ts generation:** isolatedDeclarations makes TypeScript compiler optional

## Open Questions

Things that couldn't be fully resolved:

1. **Tree-shaking verification tooling**
   - What we know: webpack-bundle-analyzer is standard for webpack users, Vite has built-in visualizer
   - What's unclear: Best approach for verifying tree-shaking works in CI (automated verification)
   - Recommendation: Create test consumer app in examples/, build it, check bundle size includes only used exports. Manual verification in this phase, automated later if needed.

2. **tsdown stability for production**
   - What we know: tsdown is newer (2024), built on Rolldown (Rust), official docs exist, has React starter template
   - What's unclear: Production usage at scale, long-term maintenance commitment, breaking change frequency
   - Recommendation: User has decided on tsdown; it's well-documented and active. Monitor GitHub issues, have migration path to tsup (similar API) if needed.

3. **Size limit threshold tuning**
   - What we know: User wants <5KB gzipped, size-limit recommends 25% buffer for growth
   - What's unclear: Exact threshold to set (4KB? 4.5KB?) to allow minor additions without CI failures
   - Recommendation: Start with 4.5KB (90% of 5KB), adjust based on first phase implementation. Re-tighten in later phase if too loose.

## Sources

### Primary (HIGH confidence)
- tsdown official documentation: https://tsdown.dev/
  - Getting started: https://tsdown.dev/guide/getting-started
  - React support: https://tsdown.dev/recipes/react-support
  - Dependencies: https://tsdown.dev/options/dependencies
  - Output format: https://tsdown.dev/options/output-format
  - Declaration files: https://tsdown.dev/options/dts
- pnpm workspaces: https://pnpm.io/workspaces
- Turborepo configuration: https://turborepo.dev/docs/reference/configuration
- Turborepo publishing: https://turborepo.dev/docs/guides/publishing-libraries
- size-limit GitHub: https://github.com/ai/size-limit
- changesets documentation: https://changesets-docs.vercel.app/

### Secondary (MEDIUM confidence)
- Complete Monorepo Guide: pnpm + Workspace + Changesets (2025): https://jsdev.space/complete-monorepo-guide/
- Dual Publishing ESM and CJS: https://johnnyreilly.com/dual-publishing-esm-cjs-modules-with-tsup-and-are-the-types-wrong
- TypeScript Strict Mode guide: https://typescriptworld.com/the-ultimate-guide-to-typescript-strict-mode-elevating-code-quality-and-safety
- React tree-shaking best practices: https://carlrippon.com/how-to-make-your-react-component-library-tree-shakeable/
- Building npm package compatible with ESM and CJS (2024): https://snyk.io/blog/building-npm-package-compatible-with-esm-and-cjs-2024/

### Tertiary (LOW confidence)
- npm prepublishOnly script patterns (various blog posts, pre-2024)
- Monorepo setup tutorials (multiple sources, 2023-2025)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - All tools have official documentation, active maintenance, clear recommended patterns
- Architecture: HIGH - Official docs provide explicit configuration examples, tsdown has React starter template
- Pitfalls: MEDIUM-HIGH - Common pitfalls documented in multiple sources, some inferred from issue trackers

**Research date:** 2026-02-02
**Valid until:** ~60 days (stable domain - build tooling changes slower than app frameworks)

**Key validation points for planning:**
- tsdown React library configuration verified via official recipe docs
- Dual format exports field structure verified via multiple authoritative sources
- Turborepo + changesets integration verified via official Turborepo publishing guide
- size-limit CI integration verified via official GitHub repository examples
