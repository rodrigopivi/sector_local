# CORE_58 — Separate late city draws from mission leaks

26 December 2026. Test harness only. Headless Chrome on the laptop, no phone.

## Reproduction

Run `node tasks/evidence/CORE_58/replay.mjs` through the serial runner. [Recorded run](replay.txt) uses WebGL 2. We delayed the first draw of an existing crowd member until the measured part of M01. The previous whole-renderer comparison fails with +1. The new diagnostic identifies crowd[7], geometry 48966, without cloning it. The mission count stays at 269. This proves a way the old check can fail. The original CORE_57 run had no IDs and its cause remains unconfirmed.

In the second case we deliberately suppressed disposal of one M01 patrol mesh (49615). The check detected +1 and the next case detected −1 when we released it. An earlier experiment held the administrator and counted two shapes because disposing that mesh normally also releases its scarf (src/pedestrians.ts). We used the patrol for the single-shape control.

## Method and limits

Before any warm-up, record the unique geometry references already in the city scene awaiting first draw. Subtract only those that Three has since initialized. Both snapshots retain the raw difference and identity changes in the report. New shapes never qualify, even if they have identical names. The comparison still fails on either sign of change. All other counters remain strict. This uses Three r180's private geometry registry and assumes those original city shapes live throughout the check while the crowd and traffic are frozen. Recheck that assumption on engine upgrades. This measures net counts, not memory bytes or replacement leaks with no net change.

## Checks

- `node tasks/evidence/CORE_58/stress.mjs` through the serial runner, with two busy CPU threads. [20/20 fresh WebGL 2 launches](stress.jsonl), seven cases each, two warm-ups and five measured repeats per case. No spontaneous raw change.
- `npm test` including both ENG_10 backends passed 1,399 with 7 skips and no failures. The deliberate replay runs separately.
