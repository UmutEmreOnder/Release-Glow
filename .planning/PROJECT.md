# ReleaseGlow

## What This Is

ReleaseGlow is an open-source React library that helps product teams highlight newly released features directly in the UI where they appear, ensuring users discover and adopt new functionality without relying on ignored changelogs or release notes. It's config-driven, storage-agnostic, and designed for minimal footprint - wrap components, don't restructure your app.

## Core Value

Users discover new features exactly where they appear in the UI, see them once, and never see them again after dismissal - no noise, no missed releases.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] Config-driven feature definition with unique IDs, versions, and content
- [ ] Provider-based architecture initialized at app root
- [ ] Target registration via wrapper component (GlowTarget)
- [ ] Eligibility checking (feature active, target mounted, not dismissed, custom rules pass)
- [ ] localStorage-based exclusion with customizable override
- [ ] Version-scoped exclusion (re-highlight if feature changes in later version)
- [ ] Highlight display for eligible features
- [ ] Dismissal handling with permanent exclusion
- [ ] Headless UI primitives (unstyled, positioning/logic only)
- [ ] Single-feature display mode (one at a time)
- [ ] TypeScript implementation with exported types
- [ ] Unit tests for core logic (eligibility, exclusion, target matching)
- [ ] README documentation with quick start and API overview
- [ ] npm package published as @releaseglow/react

### Out of Scope

- Step-by-step product tours — ReleaseGlow highlights new features, not guided flows
- Full user segmentation system — beyond simple userId support
- Modal-based onboarding — focus is contextual highlights at UI targets
- Multi-feature simultaneous display — deferred to v0.2
- Custom render functions — deferred to v0.2
- Hook-based targets (useGlowTarget) — deferred to v0.3
- SSR optimizations — v0.1 doesn't handle SSR, users wrap appropriately
- Separate core/storage packages — v0.1 ships single package, extract later if needed
- Built-in styling/themes — headless only, users provide all styles
- Comprehensive docs site — README sufficient for v0.1
- Demo site — considered for v0.2+ launch
- Public launch promotion — v0.1 publishes quietly to npm, public launch at v0.2+

## Context

**Problem:** As products grow, shipping features is easy but getting users to notice and adopt them is hard. Users ignore changelogs, skip release notes, and new features go undiscovered. Worse, persistent "What's new?" messages become noise.

**Solution approach:** Visual highlighting at the exact UI location, config-driven behavior, storage-agnostic persistence, minimal integration footprint.

**Target users:** Both indie developers and enterprise teams - built for the full spectrum from solo devs to scale-up product teams shipping frequent updates.

**Key insight:** If a target component isn't rendered, nothing breaks. This non-intrusive design means highlights naturally appear only when contextually relevant.

**Implementation context:**
- TypeScript for type safety and modern DX
- React bindings (framework-agnostic core architecture internally)
- Headless primitives - users provide styling
- localStorage default with full customization via config
- Unit tests for core logic, README-only docs for v0.1

## Constraints

- **Scope**: Open-source library, not a SaaS product — must work without backend dependencies
- **DX**: Single npm install, minimal config to get started — onboarding friction kills adoption
- **Footprint**: Wrap components, don't restructure apps — invasive changes won't be accepted by teams
- **Storage**: No assumptions about user identity or backend — must work client-only with overrides
- **React version**: Support React 16.8+ (hooks era) — too restrictive if requiring latest only
- **Bundle size**: Keep small - feature highlighting shouldn't bloat apps

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Headless UI (no default styles) | Users have design systems; built-in styles create conflicts | — Pending |
| Single package for v0.1 | Simpler DX and faster shipping; can extract core later if needed | — Pending |
| Version-scoped exclusion | Features evolve; users should see major changes even if dismissed earlier | — Pending |
| localStorage default | Works immediately without setup; overrideable for backend persistence | — Pending |
| Quiet v0.1 launch | Iterate based on early usage before public promotion | — Pending |
| Target IDs not selectors | React controls component identity; CSS selectors are fragile | — Pending |

---
*Last updated: 2026-02-02 after initialization*
