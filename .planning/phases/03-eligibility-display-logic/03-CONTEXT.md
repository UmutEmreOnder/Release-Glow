# Phase 3: Eligibility & Display Logic - Context

**Gathered:** 2026-02-03
**Status:** Ready for planning

<domain>
## Phase Boundary

Eligible features are highlighted with dismissible overlays at their registered target locations. A feature is eligible when it is active, its GlowTarget is mounted, and it has not been dismissed. Only one feature highlights at a time. The library is fully headless — no default styles are shipped; the consuming app provides all visual styling via className/style props and render props.

</domain>

<decisions>
## Implementation Decisions

### Overlay appearance
- GlowTarget exposes two independent boolean flags: `showMessage` and `highlight`
  - `showMessage = true` → popover appears (positioned via Portal to document.body)
  - `highlight = true` → target element gets a glowing border effect
- Both highlight and popover are fully unstyled by default — user applies all styles via `className` and `style` props on both the highlight wrapper and the popover container
- Popover placement is user-configurable per GlowTarget (top/bottom/left/right), with auto-flip as fallback when clipped by the viewport
- Popover renders into a React Portal (document.body) to avoid z-index and overflow:hidden issues

### Dismiss interaction
- Three dismiss triggers: close button, ESC key, and click outside the popover
- Dismissal is immediate — no confirmation step
- Both the highlight border and popover disappear together on dismiss
- ESC key listener is scoped — only active while a popover is visible
- The close button is NOT rendered by the library. User renders their own close button inside the popover
- `onDismiss(featureId)` callback is available in each feature's config for the consuming app to hook into (analytics, follow-up logic, etc.)
- Dismiss function is accessible two ways:
  - Via the `renderPopover` render prop: `renderPopover={({ title, description, dismiss }) => ...}`
  - Via the `useGlowDismiss(featureId)` hook, exported for use in deeper component trees

### Feature priority & sequencing
- Priority is determined by order in the `features[]` array passed to the provider — first eligible feature shows
- Target must be mounted in the DOM for its feature to be eligible for display
- If a target unmounts while its popover is showing, the popover disappears immediately but the feature is NOT marked as dismissed — it will re-show when the target remounts again

### Overlay content layout
- The popover content is rendered entirely by the consuming app via a `renderPopover` render prop
- The render prop receives: `{ title, description, dismiss }` — title and description come from the feature config
- No feature metadata (version, release date) is passed to the popover
- `renderPopover` can be set at two levels:
  - **Global default** on `ReleaseGlowProvider` — applies to all features
  - **Per-target override** on individual `GlowTarget` — overrides the global default for that target

### Claude's Discretion
- Whether the next eligible feature auto-appears immediately after dismissal or waits for a re-evaluation trigger (navigation, mount event, etc.)

</decisions>

<specifics>
## Specific Ideas

- The `showMessage` / `highlight` flag design on GlowTarget gives the consuming app fine-grained control: a target can show only the highlight border, only the popover, or both
- The render prop + hook dual-access pattern for `dismiss` mirrors common headless UI library conventions (e.g. Radix UI)

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 03-eligibility-display-logic*
*Context gathered: 2026-02-03*
