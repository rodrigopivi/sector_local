# MOD_07 — Stages in gen-core

24 December 2026. `packages/gen-core/src/sequence.ts` moves through stages on named events.

- **It can:** alternatives, each with its own way on; things to collect in any order; a bounded second try; saving and going on; refusing stages that nobody can reach or that lead in circles.
- **The state is plain JSON** and never changes in place. Interrupting means forgetting it.
- **The campaign now uses it.** Order of missions, access, rewards, evidence, pressure, saves and the world stay in `src/generative/mission`. The key and the format of saved games are the same.
- **New for the game later:** a choice may lead down its own way. The campaign file does not use that yet.

**Same behaviour.** [same.mjs](same.mjs) played the old and the new campaign side by side: 84,000 steps, 3,720 finished missions, 4,716 second tries, with refused events, old tickets, interruptions and reloads. Views and saved texts were the same at every step. Of 6,000 damaged campaign files both refused the same 5,273. The real campaign has no second try and one stage with targets, so the script adds more.

It needs a copy of the old files: `git show 9a6335db:src/generative/mission/FILE` into `old/src/generative/mission/` beside the script, run from `qa-output/MOD_07`.

**Decided from MOD_02:** the shop study keeps its own small runner until the shop itself moves. It checks where the player stands and holds a camera and a dialogue, which is not general. The study switch `?pilot` and the switches that close streets have their own card, MOD_22.

`tests/mod_07.test.mjs` proves branching, interruption, saving and resuming with a ferryman and a lost rope.

Own work, from SZ_02, written anew. No story of the game moved. Full tests: see [MOD_08](../../done/MOD_08_PROVE_THE_CORE_ALONE.md).
