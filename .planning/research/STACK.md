# Technology Stack Research

**Project:** ReleaseGlow
**Domain:** React Component Library (Headless UI)
**Researched:** 2026-02-02
**Confidence:** HIGH

## Executive Summary

For building a minimal-bundle-size, TypeScript-first React component library in 2026, the modern stack has converged around **tsdown** (or tsup as fallback) for bundling, **Vitest** for testing, and **TypeScript 5.7+** with strict configuration. The critical constraint for ReleaseGlow—minimal bundle size—drives every technology choice in this stack.

## Recommended Stack

### Core Build Tooling

| Technology | Version | Purpose | Why Recommended | Confidence |
|------------|---------|---------|-----------------|------------|
| **tsdown** | ^0.x (latest) | Library bundler | ESM-first, Rust-powered (Rolldown), 10-100x faster than tsup, superior tree-shaking for minimal bundles. tsup is deprecated (maintainer recommends migration). | **HIGH** |
| **TypeScript** | ^5.7.3 or ^5.8.0 | Type system & compilation | Current stable. 5.8 adds `--module node18` and `--erasableSyntaxOnly` for cleaner library builds. Use latest for best tooling support. | **HIGH** |
| **React** | peerDependency: `^16.8.0 \|\| ^17.0.0 \|\| ^18.0.0 \|\| ^19.0.0` | UI library (peer) | Hooks introduced in 16.8. Wide range ensures compatibility with older codebases while supporting latest React 19. | **HIGH** |
| **React DOM** | peerDependency: `^16.8.0 \|\| ^17.0.0 \|\| ^18.0.0 \|\| ^19.0.0` | React renderer (peer) | Must match React version range. Listed as peer dependency to avoid duplicate React in user bundles (critical for bundle size). | **HIGH** |

### Testing

| Technology | Version | Purpose | Why Recommended | Confidence |
|------------|---------|---------|-----------------|------------|
| **Vitest** | ^4.0.17+ | Test runner | 10-20x faster than Jest, native ESM/TypeScript support, Jest-compatible API. Standard for Vite-era projects. Zero config for TS/JSX. | **HIGH** |
| **@testing-library/react** | ^16.3.1+ | Component testing | Encourages user-focused testing. v16+ requires explicit `@testing-library/dom` peer dependency. Industry standard for React testing. | **HIGH** |
| **@testing-library/dom** | ^10.0.0+ | DOM testing utilities | Required peer dependency for @testing-library/react v16+. Provides core query and interaction utilities. | **HIGH** |
| **@testing-library/user-event** | ^14.0.0+ | User interaction simulation | Simulates real user behavior (clicks, typing, etc.). More realistic than fireEvent. | **MEDIUM** |
| **happy-dom** or **jsdom** | ^15.0.0+ or ^25.0.0+ | DOM environment | happy-dom is 2-3x faster than jsdom. Use happy-dom unless compatibility issues arise. | **MEDIUM** |

### Bundle Size Analysis

| Technology | Version | Purpose | Why Recommended | Confidence |
|------------|---------|---------|-----------------|------------|
| **size-limit** | ^11.0.0+ | Bundle size enforcement | Posts bundle size changes in PR comments via GitHub Actions. `--why` flag shows dependency costs. Critical for bundle-size-focused libraries. | **HIGH** |

### Code Quality

| Technology | Version | Purpose | Why Recommended | Confidence |
|------------|---------|---------|-----------------|------------|
| **typescript-eslint** | ^8.0.0+ | TypeScript linting | Flat config format (ESLint 9+). Replaces deprecated @typescript-eslint/* packages. | **HIGH** |
| **eslint** | ^9.0.0+ | JavaScript linting | Flat config is now standard. Version 9+ required for typescript-eslint v8. | **HIGH** |
| **prettier** | ^3.0.0+ | Code formatting | Standard formatter. Integrates with ESLint via eslint-plugin-prettier. | **HIGH** |
| **eslint-config-prettier** | ^9.0.0+ | Prettier/ESLint integration | Disables ESLint rules that conflict with Prettier. | **MEDIUM** |

### Publishing & Versioning

| Technology | Version | Purpose | Why Recommended | Confidence |
|------------|---------|---------|-----------------|------------|
| **changesets** | ^2.27.0+ | Version management | Automates versioning, changelogs, and npm publishing. Standard for monorepos and multi-package projects. GitHub Actions integration. | **HIGH** |

### Development Tools

| Technology | Version | Purpose | Why Recommended | Confidence |
|------------|---------|---------|-----------------|------------|
| **Storybook** | ^8.0.0+ (optional) | Component development | Visual development environment. Useful for headless UI to test different style implementations. Defer to post-v0.1. | **MEDIUM** |

## Detailed Rationale

### Bundler: tsdown (Primary) / tsup (Fallback)

**Decision: Use tsdown**

**Why:**
- **tsup is deprecated**: Maintainer (egoist) recommends migrating to tsdown. v8.5.1 (Nov 2025) was likely final release.
- **Performance**: tsdown is built on Rolldown (Rust), delivering 10-100x faster builds than tsup (esbuild). Users report "minutes to milliseconds" improvements.
- **ESM-first**: tsdown is ESM-native, critical for modern libraries. tsup is CJS-first with ESM support bolted on.
- **Tree-shaking**: Superior tree-shaking via Rolldown reduces final bundle size (key requirement for ReleaseGlow).
- **Migration path**: tsdown provides `migrate` command for tsup users. API is largely compatible.

**Alternative (if tsdown issues arise):**
- **tsup v8.5.1**: Stable, 125k+ dependent packages. Stick with this if tsdown has breaking bugs in early versions.

**Why NOT:**
- **Vite**: Designed for app development, not library builds. Bundles more than needed for libraries.
- **Rollup directly**: Requires manual plugin configuration. tsdown provides zero-config experience with Rollup/Rolldown power.
- **Webpack**: Slow, complex config. Not optimized for library bundle size.

**Configuration for minimal bundle size:**

```json
// package.json
{
  "type": "module",
  "main": "./dist/index.cjs",
  "module": "./dist/index.js",
  "types": "./dist/index.d.ts",
  "exports": {
    ".": {
      "import": "./dist/index.js",
      "require": "./dist/index.cjs",
      "types": "./dist/index.d.ts"
    }
  },
  "files": ["dist"],
  "sideEffects": false
}
```

**`sideEffects: false`** is critical—tells bundlers entire package is tree-shakeable.

**tsdown.config.ts:**
```typescript
import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm', 'cjs'],
  dts: true, // Generate .d.ts files
  clean: true,
  minify: true, // Minify for production
  external: ['react', 'react-dom'], // Don't bundle peer dependencies
});
```

**Bundle size impact:** ESM + tree-shaking can reduce final user bundle by 40-60% vs CJS-only libraries.

### Testing: Vitest + React Testing Library

**Decision: Use Vitest**

**Why:**
- **Performance**: 10-20x faster than Jest on large codebases. Runs tests in parallel worker threads.
- **Native ESM/TypeScript**: Zero configuration for TS/JSX. Jest requires Babel transforms or ts-jest.
- **Vite integration**: If ReleaseGlow adds Storybook (Vite-based) later, Vitest shares config.
- **Jest-compatible API**: Migration from Jest is trivial. Same `describe`, `it`, `expect` syntax.
- **Active development**: Vitest v4.0.17 (current). Jest 30 (mid-2025) improved performance but still slower.

**When to use Jest instead:**
- Legacy enterprise codebases with extensive Jest infrastructure.
- React Native (Jest has better RN support).

**React Testing Library:**
- **Why**: Industry standard. "Test how users interact, not implementation details."
- **v16+ change**: Now requires explicit `@testing-library/dom` peer dependency (previously bundled). This reduces conflicts with `@testing-library/user-event`.

**happy-dom vs jsdom:**
- **happy-dom**: 2-3x faster, lighter weight. Use this unless compatibility issues arise.
- **jsdom**: More complete DOM implementation. Fallback if happy-dom has bugs.

**Configuration:**

```typescript
// vitest.config.ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'happy-dom',
    globals: true,
    setupFiles: './src/test-setup.ts',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: ['node_modules/', 'src/test-setup.ts'],
    },
  },
});
```

### TypeScript Configuration

**Decision: TypeScript 5.7.3+ (or 5.8.0+ when stable)**

**Why 5.8:**
- `--module node18`: Stable flag for Node.js 18+ targeting.
- `--erasableSyntaxOnly`: Errors on TypeScript constructs with runtime behavior (cleaner library output).
- Performance optimizations for incremental builds.

**Why strict mode:**
- Catches bugs at compile-time.
- Better DX for library consumers (strict types improve autocomplete).
- Industry standard for modern TypeScript libraries.

**tsconfig.json for libraries:**

```json
{
  "compilerOptions": {
    // Strict type checking
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true,

    // Module resolution
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "target": "ES2020",
    "lib": ["ES2020", "DOM", "DOM.Iterable"],

    // Library-specific
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "outDir": "./dist",

    // React
    "jsx": "react-jsx",
    "jsxImportSource": "react",

    // Interop
    "esModuleInterop": true,
    "allowSyntheticDefaultImports": true,
    "resolveJsonModule": true,
    "isolatedModules": true,

    // Quality
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true
  },
  "include": ["src"],
  "exclude": ["node_modules", "dist", "**/*.test.ts", "**/*.test.tsx"]
}
```

**Key settings for bundle size:**
- `"moduleResolution": "Bundler"`: Optimized for modern bundlers (tsdown, Vite, etc.).
- `"target": "ES2020"`: Modern target reduces polyfill needs. React 16.8+ supports ES2015+.

### Peer Dependencies: React & React DOM

**Decision: `^16.8.0 || ^17.0.0 || ^18.0.0 || ^19.0.0`**

**Why:**
- React 16.8 introduced hooks (ReleaseGlow's minimum requirement).
- Wide range ensures compatibility with enterprise codebases (often stuck on older React) and cutting-edge projects (React 19).
- **Multiple majors syntax** (`||`) is recommended over `>=16.8.0`:
  - Explicit about tested versions.
  - Prevents accidental breakage if React 20 introduces breaking changes.
  - React doesn't release majors frequently, so listing them is maintainable.

**Critical: React must be a peer dependency, NOT a dependency**
- If React is in `dependencies`, users will have two React copies (yours + theirs) in their bundle.
- Duplicate React breaks hooks, context, and adds ~50-100KB to user bundles.

**Add to devDependencies for development:**
```json
{
  "peerDependencies": {
    "react": "^16.8.0 || ^17.0.0 || ^18.0.0 || ^19.0.0",
    "react-dom": "^16.8.0 || ^17.0.0 || ^18.0.0 || ^19.0.0"
  },
  "devDependencies": {
    "react": "^18.0.0",
    "react-dom": "^18.0.0",
    "@types/react": "^18.0.0",
    "@types/react-dom": "^18.0.0"
  }
}
```

Use React 18 in devDependencies (most common version in 2026).

### Bundle Size Enforcement: size-limit

**Decision: Use size-limit**

**Why:**
- **PR integration**: Posts bundle size changes as PR comments via GitHub Actions.
- **Real cost calculation**: Measures execution time, not just file size.
- **`--why` flag**: Shows which dependencies contribute to bundle size.
- **Plugin presets**: `small-lib` preset is perfect for React libraries.

**Configuration:**

```json
// package.json
{
  "size-limit": [
    {
      "path": "dist/index.js",
      "limit": "5 KB",
      "gzip": true
    },
    {
      "path": "dist/index.cjs",
      "limit": "5 KB",
      "gzip": true
    }
  ]
}
```

**5KB gzipped** is an aggressive target for a feature-highlighting library. Adjust based on actual needs.

**GitHub Actions:**
```yaml
# .github/workflows/size-limit.yml
name: Bundle Size
on: [pull_request]
jobs:
  size:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: andresz1/size-limit-action@v1
        with:
          github_token: ${{ secrets.GITHUB_TOKEN }}
```

### Code Quality: typescript-eslint + Prettier

**Decision: typescript-eslint v8+ (flat config)**

**Why:**
- **Flat config**: ESLint 9+ standard. Old `.eslintrc` format is deprecated.
- **typescript-eslint v8**: Replaces deprecated `@typescript-eslint/eslint-plugin` and `@typescript-eslint/parser` packages.
- **Prettier integration**: `eslint-config-prettier` disables conflicting rules.

**eslint.config.mjs (flat config):**

```javascript
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import prettier from 'eslint-plugin-prettier/recommended';
import react from 'eslint-plugin-react';

export default tseslint.config(
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  prettier,
  {
    files: ['**/*.{ts,tsx}'],
    plugins: {
      react,
    },
    languageOptions: {
      parserOptions: {
        project: './tsconfig.json',
        ecmaFeatures: {
          jsx: true,
        },
      },
    },
    rules: {
      'react/react-in-jsx-scope': 'off', // Not needed with React 17+ JSX transform
      '@typescript-eslint/explicit-module-boundary-types': 'off',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  {
    ignores: ['dist', 'node_modules', 'coverage'],
  }
);
```

**.prettierrc:**
```json
{
  "semi": true,
  "singleQuote": true,
  "trailingComma": "es5",
  "printWidth": 100,
  "tabWidth": 2
}
```

### Versioning & Publishing: Changesets

**Decision: Use changesets**

**Why:**
- **Semver automation**: Developers declare change type (major/minor/patch) in changeset files.
- **Changelog generation**: Auto-generates CHANGELOG.md from changesets.
- **Monorepo support**: If ReleaseGlow adds more packages later (`@releaseglow/vue`, etc.), changesets handles inter-package dependencies.
- **GitHub Actions**: Automated PR creation for version bumps + automated npm publishing.

**Workflow:**
1. Developer runs `npx changeset add` → creates `.changeset/random-name.md` describing change.
2. On merge to main, GitHub Action creates "Version Packages" PR with bumped versions + changelog.
3. Merge Version Packages PR → GitHub Action publishes to npm.

**Installation:**
```bash
npm install -D @changesets/cli
npx changeset init
```

**GitHub Actions workflow:**
```yaml
# .github/workflows/release.yml
name: Release
on:
  push:
    branches: [main]
jobs:
  release:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm ci
      - run: npm run build
      - uses: changesets/action@v1
        with:
          publish: npm run release
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          NPM_TOKEN: ${{ secrets.NPM_TOKEN }}
```

## Alternatives Considered

| Category | Recommended | Alternative | When to Use Alternative | Confidence |
|----------|-------------|-------------|-------------------------|------------|
| **Bundler** | tsdown | tsup v8.5.1 | If tsdown has early-version bugs. tsup is stable with 125k+ dependents. | HIGH |
| **Bundler** | tsdown | Rollup | If you need custom plugins (e.g., processing Markdown files). tsdown doesn't support all Rollup plugins yet. | MEDIUM |
| **Bundler** | tsdown | Vite (library mode) | If you're already using Vite for Storybook and want unified config. Adds overhead for library builds. | LOW |
| **Test runner** | Vitest | Jest 30 | If migrating from existing Jest setup with extensive custom config/plugins. | MEDIUM |
| **DOM environment** | happy-dom | jsdom | If happy-dom has compatibility issues with specific libraries. jsdom is more complete. | MEDIUM |
| **Versioning** | changesets | semantic-release | If you prefer automated versioning based on commit messages (vs explicit changesets). | LOW |

## What NOT to Use

| Avoid | Why | Use Instead | Confidence |
|-------|-----|-------------|------------|
| **Create React App (CRA)** | Not designed for libraries. Bundles app-level code. Deprecated by React team in favor of Vite/Next.js. | tsdown for library builds. | HIGH |
| **Webpack** | Slow build times, complex config. Not optimized for library tree-shaking. | tsdown (Rolldown-powered). | HIGH |
| **Babel** | TypeScript handles transpilation. Babel adds complexity + build time. | TypeScript's built-in transpiler. | HIGH |
| **ts-jest** | Slower than Vitest's native TypeScript support. Requires additional config. | Vitest (native TS/JSX support). | HIGH |
| **moment.js** (if date handling needed) | 66KB gzipped. Bloats bundle. | date-fns (modular, tree-shakeable) or native Intl API. | HIGH |
| **@typescript-eslint/eslint-plugin** (old package) | Deprecated. Use typescript-eslint v8+. | typescript-eslint v8+ (flat config). | HIGH |
| **tsup** (long-term) | Deprecated by maintainer. | tsdown (recommended by tsup maintainer). | MEDIUM |

## Installation

```bash
# Core dependencies (none - React is peer dependency)
# (Libraries should have minimal runtime dependencies)

# Peer dependencies (for users)
# Listed in package.json, not installed by library

# Build tools
npm install -D tsdown typescript

# Testing
npm install -D vitest @vitest/ui happy-dom
npm install -D @testing-library/react @testing-library/dom @testing-library/user-event

# React (dev only - for development/testing)
npm install -D react react-dom @types/react @types/react-dom

# Code quality
npm install -D eslint typescript-eslint @eslint/js
npm install -D prettier eslint-plugin-prettier eslint-config-prettier
npm install -D eslint-plugin-react

# Bundle size
npm install -D size-limit @size-limit/preset-small-lib

# Publishing
npm install -D @changesets/cli
```

## Stack Patterns by Project Variant

**If client-side only (v0.1 - current scope):**
- Use recommended stack as-is.
- No database, no server-side rendering concerns.

**If adding SSR support (future):**
- Ensure tsdown build outputs work with Next.js/Remix (test with `"use client"` directive).
- Add SSR-specific tests (hydration, server-side rendering).

**If adding monorepo (e.g., `@releaseglow/vue`, `@releaseglow/svelte`):**
- Use pnpm workspaces or npm workspaces.
- Changesets handles inter-package versioning.
- Consider Turborepo for build caching across packages.

## Version Compatibility Matrix

| Package | Version | Compatible With | Notes |
|---------|---------|-----------------|-------|
| tsdown | ^0.x | TypeScript 5.0+, Node 18+ | Early version, may have breaking changes. |
| Vitest | ^4.0.17 | React 16.8+, TypeScript 5.0+ | happy-dom requires Node 18+. |
| @testing-library/react | ^16.3.1 | React 18+ | Requires React 18 for v16+. Use v14.x for React 17. |
| typescript-eslint | ^8.0.0 | ESLint 9+, TypeScript 5.0+ | Flat config only. |
| React (peer) | ^16.8.0 \|\| ^17 \|\| ^18 \|\| ^19 | — | Hooks require 16.8+. |

**Critical incompatibility:**
- **@testing-library/react v16+ requires React 18+** for tests. If you need to test against React 16/17:
  - Use `@testing-library/react@^14.0.0` (supports React 16.8+).
  - OR test only against React 18 in CI, document React 16.8+ runtime support.

## Bundle Size Optimization Checklist

ReleaseGlow's key constraint is minimal bundle size. Follow these practices:

- [ ] **`sideEffects: false`** in package.json (enables tree-shaking).
- [ ] **React/React DOM as peer dependencies**, never dependencies.
- [ ] **Minimize runtime dependencies**. Every dependency adds to user bundles.
- [ ] **Use native browser APIs** when possible (e.g., `localStorage`, `IntersectionObserver`) instead of libraries.
- [ ] **Code-split large features** (e.g., if adding admin dashboard later, make it optional import).
- [ ] **Test with size-limit** in CI. Fail builds if bundle exceeds limit.
- [ ] **Use `--why` flag** to audit dependency contributions: `npx size-limit --why`.
- [ ] **Avoid default exports** (harder to tree-shake). Use named exports.
- [ ] **Minify production builds** (tsdown `minify: true`).
- [ ] **Analyze user bundles** with webpack-bundle-analyzer or similar to verify tree-shaking works.

**Target bundle size for ReleaseGlow v0.1:**
- **Gzipped**: <5KB (core feature highlighting).
- **Parsed**: <15KB (uncompressed).

For context:
- React itself: ~45KB gzipped.
- Tiny libraries (like zustand): ~1KB gzipped.
- Medium libraries (like react-hook-form): ~9KB gzipped.

## Sources

### High Confidence (Official Docs, Context7, Recent WebSearch Verified)

**Build Tools:**
- [tsdown official docs](https://tsdown.dev/guide/) - Bundler documentation
- [tsdown migration guide](https tsdown.dev/guide/migrate-from-tsup) - Migration from tsup
- [tsdown vs tsup comparison](https://alan.norbauer.com/articles/tsdown-bundler/) - Performance benchmarks (MEDIUM confidence - blog post but detailed benchmarks)
- [tsup GitHub](https://github.com/egoist/tsup) - tsup repository showing deprecation notice (v8.5.1, Nov 2025)
- [tsup vs Vite/Rollup comparison](https://dropanote.de/en/blog/20250914-tsup-vs-vite-rollup-when-simple-beats-complex/) - Build tool comparison

**Testing:**
- [Vitest official site](https://vitest.dev/) - v4.0.17 current version
- [Vitest guide for React Testing Library](https://makersden.io/blog/guide-to-react-testing-library-vitest) - Integration guide
- [React Testing Library official docs](https://testing-library.com/docs/react-testing-library/intro/) - Official documentation
- [Testing in 2026: Jest vs Vitest](https://www.nucamp.co/blog/testing-in-2026-jest-react-testing-library-and-full-stack-testing-strategies) - Ecosystem comparison
- [How to Unit Test React Components with Vitest](https://oneuptime.com/blog/post/2026-01-15-unit-test-react-vitest-testing-library/view) - Recent guide (Jan 2026)

**TypeScript:**
- [TypeScript 5.8 announcement](https://devblogs.microsoft.com/typescript/announcing-typescript-5-8/) - Official release notes
- [TypeScript 5.8 release notes](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-8.html) - Official documentation
- [TypeScript 5.9 release notes](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-9.html) - Latest features
- [React with TypeScript best practices](https://www.sitepoint.com/react-with-typescript-best-practices/) - Configuration guide

**React:**
- [React hooks GitHub issue #22795](https://github.com/facebook/react/issues/22795) - Peer dependency versioning discussion
- [React peer dependencies guide](https://dev.to/icy0307/peer-dependencies-in-depth-1o3b) - Deep dive on peer dependencies
- [Mastering peer dependencies in npm](https://www.solutelabs.com/blog/peer-dependencies-in-npm) - Best practices

**Bundle Size:**
- [size-limit GitHub](https://github.com/ai/size-limit) - Official repository
- [Bundle size guide 2025](https://www.frontendtools.tech/blog/reduce-javascript-bundle-size-2025) - Modern optimization techniques

**Publishing:**
- [changesets GitHub](https://github.com/changesets/changesets) - Official repository
- [changesets official docs](https://changesets-docs.vercel.app/) - Documentation
- [Guide to version management with changesets](https://blog.logrocket.com/version-management-changesets/) - Tutorial

**Code Quality:**
- [typescript-eslint flat config guide](https://medium.com/@robinviktorsson/setting-up-eslint-and-prettier-for-a-typescript-project-aa2434417b8f) - Modern ESLint setup
- [React + TypeScript + ESLint + Prettier setup](https://dev.to/suchintan/reacttypescripteslint-prettier-full-setup-p7j) - Complete configuration guide

### Medium Confidence (WebSearch Aggregated, Multiple Sources Agreeing)

- [Complete Guide to Setting Up React with TypeScript and Rollup (2026)](https://medium.com/@robinviktorsson/complete-guide-to-setting-up-react-with-typescript-and-rollup-2025-edd6b158f181) - Build setup guide
- [Streamlining Component Library Publishing with Vite and tsup](https://leapcell.io/blog/streamlining-component-library-publishing-with-vite-and-tsup) - Library publishing guide
- [How to build a component library with React and TypeScript](https://blog.logrocket.com/how-to-build-component-library-react-typescript/) - Comprehensive guide

### Low Confidence (WebSearch Only, Unverified)

- None used in recommendations. All key decisions backed by HIGH or MEDIUM confidence sources.

---

**Stack Research for:** React Component Libraries (Headless UI, Bundle-Size-Critical)
**Researched:** 2026-02-02
**Next Steps:** Use this stack to inform roadmap phase structure. Bundle tooling (tsdown + TS config) should be Phase 1. Testing setup (Vitest) should be early Phase 2 to enable TDD.
