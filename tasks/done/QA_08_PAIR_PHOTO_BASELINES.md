# QA_08 — Pair photo baselines

Milestone: A2P
Depends on: ART_02, QA_01
Priority: required
Owner: Codex
Blocked by: none

## Outcome

Make a local comparison gallery from the existing ART_02 captures and photo library. Keep original aspect ratios and separate visual evidence from field measurements.

## Acceptance

- [x] Cover the four frontages, skyline, gardens, fountain, nave, altar, organ and after-dark lighting. Identify the camera and reference for each pair.
- [x] Log the visible differences, view limitations and responsible cards. Verify links and the gallery at desktop and phone widths. Keep the baseline separate from new captures.

## Evidence and handoff

14 December 2026 · [Comparison gallery](../evidence/QA_08/index.html) · [Reference credits](../../references/README.md)

Reviewed 12 pairs using the existing ART_02 browser frames. The gallery identifies photo numbers, camera poses, differences in framing, visible gaps and the cards that address them. The night reference is paired with a wider dusk image until ART_06 adds a closer night camera. These comparisons establish the starting point only.

Run `node tools/check-gallery.mjs` from the project root. Headless Chrome loaded all 12 pairs, checked local links and navigation and found no horizontal overflow at 1280 × 800 or 390 × 844. ART_05 starts with the portal and Flores street. QA_09 preserves the open capture issue.
