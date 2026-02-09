---
phase: quick
plan: 1
type: execute
wave: 1
depends_on: []
files_modified: [packages/react/README.md]
autonomous: true

must_haves:
  truths:
    - "README clearly communicates that ReleaseGlow is experimental/pre-1.0 software"
    - "Warning is visible before any usage instructions"
  artifacts:
    - path: "packages/react/README.md"
      provides: "Experimental warning banner"
      contains: "experimental"
  key_links: []
---

<objective>
Add an experimental project warning to the @releaseglow/react README.

Purpose: The project is at v0.1.0 and has not been published yet. Users (and anyone browsing the repo) should immediately see that this is experimental, pre-1.0 software with no stability guarantees. This sets correct expectations before they read any further.

Output: Updated packages/react/README.md with a prominent warning block near the top.
</objective>

<execution_context>
@C:/Users/umut/.claude/get-shit-done/workflows/execute-plan.md
@C:/Users/umut/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@packages/react/README.md
</context>

<tasks>

<task type="auto">
  <name>Task 1: Add experimental warning block to README</name>
  <files>packages/react/README.md</files>
  <action>
    Insert a blockquote warning block immediately after the badge row (line 7) and before the one-liner description paragraph (line 9). Use a GitHub-flavored markdown alert with the WARNING type:

    ```
    > [!WARNING]
    > **Experimental -- not yet published.** ReleaseGlow is pre-1.0 software under active development. APIs may change without notice between minor versions. Do not use in production until a stable release is announced.
    ```

    Place a blank line before and after the warning block to separate it visually from the badges above and the description below. Do NOT change any other content in the README.
  </action>
  <verify>
    1. Read packages/react/README.md and confirm the warning block exists between the badge row and the description paragraph.
    2. Confirm the rest of the README content is unchanged.
  </verify>
  <done>
    The README contains a visible WARNING alert block stating the project is experimental and pre-1.0, positioned before any usage content.
  </done>
</task>

</tasks>

<verification>
- packages/react/README.md contains `> [!WARNING]` block
- Warning mentions "experimental", "pre-1.0", and "APIs may change"
- No other README content was modified
</verification>

<success_criteria>
README clearly warns visitors that ReleaseGlow is experimental software, visible before any usage instructions.
</success_criteria>

<output>
After completion, create `.planning/quick/1-add-experimental-project-warning-to-read/1-SUMMARY.md`
</output>
