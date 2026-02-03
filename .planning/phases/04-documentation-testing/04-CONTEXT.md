# Phase 4: Documentation & Testing - Context

**Gathered:** 2026-02-03
**Status:** Ready for planning

<domain>
## Phase Boundary

Write README documentation and unit tests so external developers can integrate the library confidently. Covers quick start, API reference, advanced examples, persistence deep-dive, troubleshooting FAQ, and unit tests for eligibility, exclusions, target matching, and all three dismiss paths. Deployment, marketing, and versioned changelog are separate concerns.

</domain>

<decisions>
## Implementation Decisions

### README structure
- Opens with a one-liner description + badge row (npm, size, license) — scannable at a glance
- API reference uses props/options table first, followed by a code example showing those props in context
- Persistence gets a full in-depth section: how exclusions are stored, version-scoped key format (`featureId@version`), and how to provide a custom StorageAdapter
- Includes a troubleshooting / FAQ section covering common gotchas: feature not showing, dismissal not persisting, target not matching

### Developer onboarding flow
- Three-part mental model taught before any code: "Provider holds config. Targets register in your UI. Eligible features light up at their target."
- Assumes developer already has a working React project — no scaffolding steps
- After quickstart: a one-sentence callout that dismissals are version-scoped ("users will see the highlight again if you ship a new version")
- Quickstart is followed by a customization section (StorageAdapter + eligibility rules), then API reference, then persistence deep-dive, then FAQ

### Code examples
- Quickstart example is the absolute minimum: Provider + one GlowTarget + one feature in config
- All examples in TypeScript — no JS variants
- Three advanced examples with their own code blocks:
  - Custom StorageAdapter (swapping localStorage for backend-backed persistence)
  - Multiple features + priority (what happens when several features are eligible at once under single-feature display mode)
  - Programmatic dismiss (using useGlowDismiss from a button or event handler outside the popover)
- All examples are self-contained snippets — no links to the demo app

### Test scope & style
- Mix of behavior and unit tests: behavior tests for the public-facing surface, unit tests for critical internals
- Test framework: Claude's discretion (pick what integrates cleanest with the existing Vite monorepo)
- Test areas map to success criteria plus explicit dismiss-path coverage:
  - Eligibility logic (feature active, target mounted, not dismissed, custom rules)
  - Exclusion / persistence (localStorage write, version-scoped keys, fallback to in-memory)
  - Target matching (registration, unregistration, lifecycle)
  - Dismiss paths — each tested independently: close button, ESC key, click-outside
- No numeric coverage gate — tests pass if all mapped scenarios pass

### Claude's Discretion
- Test framework and runner choice (Vitest vs Jest — pick based on monorepo fit)
- Exact coverage report configuration
- Whether to add any additional unit tests beyond the mapped scenarios if gaps are obvious during implementation

</decisions>

<specifics>
## Specific Ideas

- FAQ entries should target the three most likely post-quickstart stumbling blocks: feature not appearing, dismissal not sticking, target ID mismatch
- The persistence section should be thorough enough that a developer can confidently swap to a backend-backed StorageAdapter without reading source code
- Version-scoped dismissal (`featureId@version`) deserves a brief callout in onboarding AND a full explanation in the persistence section — it's the key "aha" for returning users

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 04-documentation-testing*
*Context gathered: 2026-02-03*
