# Requirements

## v1 Requirements

### Configuration & Architecture
- [x] **ARCH-01**: Provider-based architecture initialized at app root (`<ReleaseGlowProvider>`)
- [x] **ARCH-02**: Config-driven feature definition (features defined in config object, not imperative API)
- [x] **ARCH-03**: TypeScript implementation with strict mode
- [x] **ARCH-04**: TypeScript types exported for all public APIs (ReleaseGlowConfig, FeatureItem, etc.)

### Target Registration
- [x] **TARGET-01**: GlowTarget wrapper component for registering UI targets
- [x] **TARGET-02**: Target registration via target ID (string identifier, not CSS selector)
- [x] **TARGET-03**: Provider tracks registered targets (mount/unmount lifecycle)
- [x] **TARGET-04**: Graceful handling when target not rendered (no errors, silently skip)

### Eligibility Engine
- [x] **ELIG-01**: Check if feature is active for current release (via activeFeatureIds config)
- [x] **ELIG-02**: Check if target component is currently mounted
- [x] **ELIG-03**: Check if user has already dismissed the feature
- [x] **ELIG-04**: Support custom eligibility rules via config (optional rules.isEligible function)
- [x] **ELIG-05**: Skip feature silently if any eligibility check fails

### Persistence & Exclusion
- [x] **PERSIST-01**: localStorage-based exclusion by default (key: `releaseglow:<userId | "anon">`)
- [x] **PERSIST-02**: Storage-agnostic architecture (customizable via config.exclusion)
- [x] **PERSIST-03**: Version-scoped exclusion (store `featureId@version`, not just `featureId`)
- [x] **PERSIST-04**: Re-highlight feature if version changes (even if previously dismissed)
- [x] **PERSIST-05**: Fallback to in-memory storage if localStorage unavailable (QuotaExceededError, disabled)
- [x] **PERSIST-06**: Exclusion on dismissal (mark feature as seen when user dismisses)

### Display & Highlighting
- [x] **DISPLAY-01**: Single-feature display mode (only one highlight shown at a time)
- [x] **DISPLAY-02**: Visual highlight overlay rendering (positioning logic, no built-in styles)
- [x] **DISPLAY-03**: Headless UI primitives (users provide all styling via custom components or CSS)
- [x] **DISPLAY-04**: Content display (title and description from feature config)
- [x] **DISPLAY-05**: Dismissal UI mechanism (close button/click handler)
- [x] **DISPLAY-06**: Keyboard navigation (ESC key to dismiss)

### Developer Experience
- [x] **DX-01**: README documentation with quick start guide
- [x] **DX-02**: README documentation with API reference overview
- [x] **DX-03**: Example usage in README (complete working example)
- [x] **DX-04**: Unit tests for eligibility logic
- [x] **DX-05**: Unit tests for exclusion/persistence logic
- [x] **DX-06**: Unit tests for target matching logic

### Distribution
- [x] **DIST-01**: npm package published as @releaseglow/react
- [x] **DIST-02**: Package includes TypeScript type definitions (.d.ts files)
- [x] **DIST-03**: Package bundle size <5KB gzipped (verified via size-limit)
- [x] **DIST-04**: React as peer dependency (not bundled, versions 16.8.0 || 17.x || 18.x || 19.x)

---

## v2 Requirements (Deferred)

### Multi-Feature Display
- [ ] Multi-feature simultaneous display mode (show multiple highlights at once)
- [ ] Priority-based ordering (display higher priority features first)
- [ ] Queue strategies (configurable via display.order in config)

### Custom Rendering
- [ ] Custom render functions (config.ui.renderOverlay, config.ui.renderBadge)
- [ ] Lifecycle callbacks (onShow, onDismiss hooks)
- [ ] Animation controls (fade in/out, customizable transitions)

### Enhanced UX
- [ ] Automatic scrolling (scroll target into view if off-screen)
- [ ] Keyboard navigation enhancements (Tab trapping, arrow keys if multi-step)

### Documentation & Examples
- [ ] Demo site (live interactive examples)
- [ ] Comprehensive docs site (beyond README)
- [ ] Public launch promotion (Reddit/HN announcement)

---

## Out of Scope

- **Step-by-step product tours** — ReleaseGlow highlights new features, not guided onboarding flows. Use dedicated tour libraries (Intro.js, Shepherd.js) for multi-step tours.
- **User segmentation system** — Beyond simple userId support. Advanced segmentation should use custom eligibility rules or external feature flags.
- **Modal-based announcements** — Breaks contextual highlighting value proposition. Features are highlighted where they appear in UI, not in popups.
- **Real-time analytics** — Backend dependency and scope creep. Users can implement via custom callbacks if needed.
- **Built-in styling/themes** — Headless-only approach. Design system conflicts are too common; users provide all styles.
- **SSR optimizations** — v0.1 doesn't handle SSR. Users wrap appropriately for Next.js/Remix environments.
- **Hook-based targets** — `useGlowTarget()` deferred to v0.3. Wrapper component sufficient for v0.1.
- **Framework-agnostic core** — Separate @releaseglow/core package deferred until demand exists. v0.1 ships single React package.
- **Separate storage packages** — @releaseglow/storage-local deferred. v0.1 includes localStorage in main package.

---

## Traceability

*Mapping of requirements to roadmap phases.*

| Requirement | Phase | Status |
|-------------|-------|--------|
| ARCH-01 | Phase 2 | Complete |
| ARCH-02 | Phase 2 | Complete |
| ARCH-03 | Phase 1 | Complete |
| ARCH-04 | Phase 1 | Complete |
| TARGET-01 | Phase 2 | Complete |
| TARGET-02 | Phase 2 | Complete |
| TARGET-03 | Phase 2 | Complete |
| TARGET-04 | Phase 2 | Complete |
| ELIG-01 | Phase 3 | Complete |
| ELIG-02 | Phase 3 | Complete |
| ELIG-03 | Phase 3 | Complete |
| ELIG-04 | Phase 3 | Complete |
| ELIG-05 | Phase 3 | Complete |
| PERSIST-01 | Phase 2 | Complete |
| PERSIST-02 | Phase 2 | Complete |
| PERSIST-03 | Phase 2 | Complete |
| PERSIST-04 | Phase 2 | Complete |
| PERSIST-05 | Phase 2 | Complete |
| PERSIST-06 | Phase 3 | Complete |
| DISPLAY-01 | Phase 3 | Complete |
| DISPLAY-02 | Phase 3 | Complete |
| DISPLAY-03 | Phase 3 | Complete |
| DISPLAY-04 | Phase 3 | Complete |
| DISPLAY-05 | Phase 3 | Complete |
| DISPLAY-06 | Phase 3 | Complete |
| DX-01 | Phase 4 | Complete |
| DX-02 | Phase 4 | Complete |
| DX-03 | Phase 4 | Complete |
| DX-04 | Phase 4 | Complete |
| DX-05 | Phase 4 | Complete |
| DX-06 | Phase 4 | Complete |
| DIST-01 | Phase 1 | Complete |
| DIST-02 | Phase 1 | Complete |
| DIST-03 | Phase 1 | Complete |
| DIST-04 | Phase 1 | Complete |

---

*Last updated: 2026-02-04 after Phase 4 completion*
