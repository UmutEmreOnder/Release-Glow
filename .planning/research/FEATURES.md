# Feature Research

**Domain:** Feature highlighting and onboarding libraries
**Researched:** 2026-02-02
**Confidence:** HIGH

## Feature Landscape

### Table Stakes (Users Expect These)

Features users assume exist. Missing these = product feels incomplete.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| **Element targeting** | Core mechanism to identify what to highlight | LOW | All libraries use CSS selectors or DOM refs. ReleaseGlow uses target IDs (React-first approach, more stable than selectors) |
| **Visual highlighting/overlay** | Users need to see what's being highlighted | MEDIUM | Standard: dark overlay with spotlight cutout. Requires z-index management, portal rendering in React |
| **Dismissal mechanism** | Users must be able to close highlights | LOW | Click handler on close button or overlay. Standard UX pattern |
| **Content display (tooltip/popover)** | Context about the feature being highlighted | MEDIUM | Positioning relative to target (top/bottom/left/right). Driver.js and Shepherd.js use Popper.js for this |
| **Single-feature display** | Only one highlight at a time | LOW | Prevents overwhelming users. State management tracks current highlight |
| **Graceful fallback** | If target not found, don't break | MEDIUM | Critical for dynamic UIs. Boarding.js uses MutationObserver to poll for elements. ReleaseGlow: "if target not rendered, nothing breaks" |
| **Keyboard navigation** | Accessibility requirement (ESC to close, Tab for buttons) | LOW | Driver.js: "Everything is controllable by keyboard." Shepherd.js has built-in keyboard support |

### Differentiators (Competitive Advantage)

Features that set the product apart. Not required, but valuable.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| **Version-scoped exclusion** | Re-highlight if feature changes significantly | MEDIUM | **ReleaseGlow differentiator**. Standard libraries track "tour completed" boolean. Version-scoping lets features evolve without permanent dismissal |
| **Config-driven (vs imperative)** | Easier to maintain, separate concerns | LOW | **ReleaseGlow differentiator**. Most libraries (Intro.js, Driver.js) use imperative API (`tour.start()`). Config approach: define in JSON/object, system handles display logic |
| **Headless UI primitives** | Users control all styling, no design conflicts | MEDIUM | **ReleaseGlow differentiator**. Most libraries ship default styles. Headless: provide positioning/logic, users provide CSS |
| **Non-intrusive target registration** | Wrap components, don't restructure app | LOW | **ReleaseGlow approach** via `<GlowTarget>` wrapper. Competitor approaches vary but often require imperative setup |
| **Storage-agnostic persistence** | Works client-only or with backend | MEDIUM | Most libraries hardcode localStorage. ReleaseGlow: configurable storage adapter |
| **Lightweight (<5kb)** | Doesn't bloat bundle | HIGH | Driver.js: ~5kb gzipped (vs 12kb+ competitors). Size matters for feature highlighting (it's auxiliary, not core product) |
| **Automatic scrolling** | Scroll target into view if off-screen | LOW | Shepherd.js and Boarding.js handle this. Important for long pages |
| **Custom eligibility rules** | Display based on user attributes, feature flags | MEDIUM | ReleaseGlow requirement: "custom rules pass" check. Allows conditional display beyond "not dismissed" |
| **Framework-agnostic core** | Works across React, Vue, vanilla JS | HIGH | Driver.js and Shepherd.js do this. Intro.js is vanilla. ReleaseGlow v0.1 is React-only, but architecture supports extraction |

### Anti-Features (Commonly Requested, Often Problematic)

Features that seem good but create problems.

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|-----------------|-------------|
| **Step-by-step product tours** | "We need full onboarding" | Scope creep. Tours ≠ feature announcements. Different use case, different UX | Explicitly out of scope. Use dedicated tour library (Intro.js, Shepherd.js) for onboarding |
| **Multi-feature simultaneous display** | "Show all new features at once" | Overwhelming users, attention split. Multiple overlays = visual chaos | Single-feature mode (v0.1). Queue/prioritize if multiple. Consider for v0.2+ with careful UX |
| **Built-in styling/themes** | "Just give me something that looks good" | Design system conflicts. Every team's brand is different | Headless primitives. Users provide all CSS. Better DX in long run |
| **User segmentation system** | "Different users see different tours" | Backend dependency. Not library's job, that's business logic | Simple userId support for storage keys. Advanced segmentation via custom eligibility rules |
| **Real-time analytics** | "Track which features users engage with" | Backend dependency, privacy concerns, scope creep | Out of scope. Users can implement via custom callbacks if needed |
| **Modal-based announcements** | "Show feature in popup before they see it" | Breaks contextual highlighting value prop. Modals = interruptive | Contextual highlights at UI targets. If feature not rendered, highlight not shown |

## Feature Dependencies

```
[Visual Highlighting]
    └──requires──> [Element Targeting]
    └──requires──> [Overlay/Portal Rendering]

[Dismissal]
    └──requires──> [Persistence Storage]

[Version-Scoped Exclusion]
    └──requires──> [Persistence Storage]
    └──requires──> [Feature ID + Version tracking]

[Custom Eligibility Rules]
    └──enhances──> [Feature Display Logic]
    └──requires──> [Config-Driven Architecture]

[Automatic Scrolling]
    └──enhances──> [Element Targeting]
    └──conflicts──> [Fixed Position Targets]

[Storage-Agnostic Persistence]
    └──enables──> [Backend Integration]
    └──enables──> [Multi-Device Sync]
```

### Dependency Notes

- **Visual Highlighting requires Element Targeting:** Can't highlight what you can't find
- **Visual Highlighting requires Overlay/Portal:** z-index issues without React Portal rendering above all content
- **Dismissal requires Persistence:** State must survive page reloads
- **Version-Scoped Exclusion requires Feature ID + Version:** Track dismissals per `featureId@version`, not just `featureId`
- **Custom Eligibility enhances Display Logic:** Goes beyond "is dismissed?" to "should this user see this?"
- **Automatic Scrolling conflicts with Fixed Position:** Can't scroll fixed elements (header, sidebar) into view
- **Storage-Agnostic enables Backend Integration:** Swap localStorage for API calls to sync across devices

## MVP Definition

### Launch With (v0.1)

Minimum viable product for ReleaseGlow — what's needed to validate the concept.

- [x] **Element targeting via target IDs** — Core mechanism, React-first approach
- [x] **Visual highlighting with overlay** — Headless primitives for positioning/logic
- [x] **Dismissal with persistence** — localStorage default, mark feature as seen
- [x] **Version-scoped exclusion** — Key differentiator vs competitors
- [x] **Config-driven architecture** — Define features in config, not imperative calls
- [x] **Single-feature display mode** — One highlight at a time
- [x] **Graceful fallback** — Target not rendered = nothing breaks
- [x] **Custom eligibility rules** — Conditional display logic
- [x] **Provider-based initialization** — Wrap app root, features defined at top
- [x] **TypeScript types** — DX requirement for React ecosystem

### Add After Validation (v0.2)

Features to add once core is working and validated by real usage.

- [ ] **Multi-feature simultaneous display** — Currently out of scope. Needs careful UX design to avoid overwhelming users
- [ ] **Custom render functions** — Let users override highlight/tooltip rendering entirely
- [ ] **Automatic scrolling** — Scroll target into view if off-screen
- [ ] **Keyboard navigation enhancements** — Arrow keys for multi-step (if added), Tab trapping in highlight
- [ ] **Animation controls** — Fade in/out, customizable transitions
- [ ] **Demo site** — Public-facing examples showcasing library capabilities
- [ ] **Comprehensive docs site** — Beyond README, full API reference, guides

### Future Consideration (v0.3+)

Features to defer until product-market fit is established.

- [ ] **Hook-based targets** — `useGlowTarget(id)` for non-wrapper approach
- [ ] **SSR optimizations** — Handle server rendering edge cases
- [ ] **Framework-agnostic core package** — Extract React bindings, support Vue/Svelte
- [ ] **Backend storage adapters** — Pre-built adapters for common backends (Supabase, Firebase)
- [ ] **Progress tracking** — "User has seen 3 of 5 new features"
- [ ] **Highlight scheduling** — Time-based display ("show this feature 3 days after signup")
- [ ] **A/B testing integration** — Display different highlight variants

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|---------------------|----------|
| Element targeting (target IDs) | HIGH | LOW | P1 |
| Visual highlighting overlay | HIGH | MEDIUM | P1 |
| Dismissal + persistence | HIGH | LOW | P1 |
| Version-scoped exclusion | HIGH | MEDIUM | P1 |
| Config-driven architecture | HIGH | LOW | P1 |
| Single-feature display | HIGH | LOW | P1 |
| Graceful fallback | HIGH | MEDIUM | P1 |
| Custom eligibility rules | MEDIUM | MEDIUM | P1 |
| Headless UI primitives | MEDIUM | MEDIUM | P1 |
| Storage-agnostic persistence | MEDIUM | MEDIUM | P1 |
| Automatic scrolling | MEDIUM | LOW | P2 |
| Multi-feature display | MEDIUM | HIGH | P2 |
| Custom render functions | MEDIUM | MEDIUM | P2 |
| Keyboard nav enhancements | LOW | LOW | P2 |
| Animation controls | LOW | MEDIUM | P2 |
| Hook-based targets | MEDIUM | LOW | P3 |
| SSR optimizations | LOW | HIGH | P3 |
| Framework-agnostic core | MEDIUM | HIGH | P3 |

**Priority key:**
- P1: Must have for launch (v0.1)
- P2: Should have, add when possible (v0.2)
- P3: Nice to have, future consideration (v0.3+)

## Competitor Feature Analysis

| Feature | Intro.js | Shepherd.js | react-joyride | Driver.js | ReleaseGlow |
|---------|----------|-------------|---------------|-----------|-------------|
| **API Style** | Imperative | Imperative | Declarative (React state) | Imperative | **Config-driven** |
| **Element Targeting** | CSS selectors | CSS selectors | CSS selectors | CSS selectors | **Target IDs (React refs)** |
| **Overlay/Highlighting** | Built-in styles | Built-in styles | Via react-floater | Built-in styles | **Headless primitives** |
| **Dismissal Tracking** | Boolean "completed" | Boolean "completed" | Component state | Boolean "completed" | **Version-scoped** |
| **Persistence** | localStorage (hardcoded) | localStorage (hardcoded) | User implements | Not built-in | **Storage-agnostic** |
| **Multi-step Tours** | ✅ Primary use case | ✅ Primary use case | ✅ Primary use case | ✅ Supported | ❌ **Not a tour library** |
| **Single Highlights** | ✅ Possible but not primary | ✅ Possible | ✅ Possible | ✅ **Primary use case** | ✅ **Primary use case** |
| **Framework Support** | Vanilla JS | Vanilla + wrappers | React only | Vanilla JS | React (v0.1) |
| **Bundle Size** | ~10kb gzipped | ~12kb+ gzipped | ~10kb+ gzipped | **~5kb gzipped** | Target: **<5kb** |
| **Keyboard Support** | ✅ | ✅ Full a11y | Via react-floater | ✅ **Everything** | ✅ (ESC to close) |
| **Auto Scroll** | ✅ | ✅ | Partial | ✅ | Deferred to v0.2 |
| **Graceful Fallback** | Partial | Partial | Breaks if selector wrong | Partial | ✅ **"Nothing breaks"** |
| **Custom Eligibility** | ❌ | ❌ | User implements | ❌ | ✅ **Built-in** |
| **License** | AGPL (commercial license) | MIT | MIT | MIT | **MIT** (planned) |
| **GitHub Stars** | ~21k | ~10k | ~7k | ~23k | N/A (new) |
| **Last Updated** | Active (2026) | Active (2026) | Slower updates | Active (2026) | N/A (new) |

### Key Insights from Competitor Analysis

**Intro.js:**
- Most popular (21k stars)
- Good for step-by-step onboarding
- AGPL license requires commercial purchase
- Not optimized for "single new feature" use case

**Shepherd.js:**
- Solid choice for multi-step tours
- Uses Popper.js for positioning (robust, responsive)
- Built-in accessibility
- MIT license (better for OSS projects)
- Heavier bundle size

**react-joyride:**
- React-first approach (good integration)
- Declarative via React state (better than imperative)
- Relies on react-floater for positioning
- Slower update cadence (potential maintenance concern)

**Driver.js:**
- **Closest competitor to ReleaseGlow**
- Lightweight (~5kb), no dependencies
- Primary use case: highlight single elements
- Full keyboard support
- Imperative API (less maintainable than config-driven)
- No built-in persistence or version scoping

**ReleaseGlow Differentiators:**
1. **Config-driven** (not imperative): Define features, system handles logic
2. **Version-scoped exclusion**: Re-highlight evolved features
3. **Target IDs** (not CSS selectors): Stable, React-native approach
4. **Storage-agnostic**: Works client-only or with backend
5. **Headless primitives**: No design conflicts
6. **Built for feature announcements** (not tours): Single-purpose, focused

## Library Architecture Comparison

### Imperative API Pattern (Intro.js, Shepherd.js, Driver.js)

```javascript
// Define tour
const driver = new Driver({
  steps: [
    { element: '.my-element', popover: { title: 'New feature!' } }
  ]
});

// Trigger manually
driver.start();
```

**Pros:** Fine-grained control, trigger on demand
**Cons:** Scattered logic, manual lifecycle management, doesn't scale for many features

### Declarative State Pattern (react-joyride)

```javascript
// Define in component state
const [steps] = useState([
  { target: '.my-element', content: 'New feature!' }
]);

<Joyride steps={steps} run={shouldRun} />
```

**Pros:** React-native, component-based
**Cons:** Still requires manual `run` control, persistence not handled

### Config-Driven Pattern (ReleaseGlow)

```javascript
// Define at app root
const features = [
  { id: 'dark-mode', version: '2.1.0', content: 'Try dark mode!' }
];

<GlowProvider features={features}>
  <App />

  // In component
  <GlowTarget id="dark-mode">
    <DarkModeToggle />
  </GlowTarget>
</GlowProvider>
```

**Pros:** Centralized config, automatic lifecycle, scales to many features, version-scoped
**Cons:** Less flexibility for complex scenarios (mitigated by custom eligibility rules)

## Sources

**Library Documentation (MEDIUM-HIGH Confidence):**
- [Intro.js Official Site](https://introjs.com) — Features overview
- [Shepherd.js Official Site](https://shepherdjs.dev) — Features and accessibility details
- [react-joyride Documentation](https://docs.react-joyride.com) — React integration patterns
- [Driver.js GitHub](https://github.com/kamranahmedse/driver.js) — API style, bundle size, keyboard support
- [Driver.js Official Site](https://driverjs.com) — Feature capabilities

**Ecosystem Research (MEDIUM Confidence — WebSearch verified with multiple sources):**
- [5 Best React Product Tour Libraries for Onboarding UX (2026)](https://whatfix.com/blog/react-onboarding-tour/) — Library comparison
- [5 Best React Onboarding Libraries in 2026 (Compared)](https://onboardjs.com/blog/5-best-react-onboarding-libraries-in-2025-compared) — Feature analysis
- [Top Libraries for Product Tours & Highlights (Medium)](https://medium.com/dogus-teknoloji/top-libraries-for-product-tours-highlights-5976077cb3bf) — Usage patterns
- [npm-compare: driver.js vs shepherd.js vs intro.js](https://npm-compare.com/driver.js,intro.js,shepherd.js,vue-tour) — Stats comparison

**Technical Patterns (MEDIUM Confidence):**
- [Product Fruits: Introducing New Features](https://productfruits.com/use-cases/introducing-new-or-forgotten-feature) — Conditional display patterns
- [Selecting and Targeting Elements - Product Fruits Help](https://help.productfruits.com/en/article/selecting-and-targeting-elements) — CSS selector challenges
- [Boarding.js - Lightweight Vanilla JS Guided Tours](https://www.cssscript.com/guided-tour-boarding/) — Dynamic targeting with MutationObserver
- [React Portals for z-index Issues (Medium)](https://medium.com/@sheidasepehri01/z-index-not-working-use-react-createportal-to-solve-overlapping-issues-4a57112a4dd1) — Overlay rendering patterns
- [Portal Rendering in React (Medium, Dec 2025)](https://tiwarivikas.medium.com/understanding-portal-rendering-in-react-447d2b24fcb7) — DOM hierarchy escape patterns

**Accessibility Research (HIGH Confidence):**
- [Shepherd.js Documentation](https://shepherdjs.dev) — ARIA compliance, keyboard navigation
- [Driver.js README](https://github.com/kamranahmedse/driver.js) — "Everything is controllable by keyboard"
- [W3C ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/) — Keyboard interface standards

---
*Feature research for: ReleaseGlow feature highlighting library*
*Researched: 2026-02-02*
