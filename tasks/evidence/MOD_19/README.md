# MOD_19 — What goes and what stays

24 December 2026. The full list with proof, lines and bytes is [MOD_01's dead-code.md](../MOD_01/dead-code.md), made with `tools/modules/map.mjs` on `d86bbd2c`. This page adds Rodrigo's decisions of the same day and the parts that list left open. MOD_20 carries it out.

## Remove, approved by Rodrigo

| Step | What | From the list |
|---|---|---|
| 1 | Old outside of the Cathedral, `?cathedral=old`. First point its three tests at the new building | Entry 1 |
| 2 | Old Santa Catalina convent, `?convent=old` | Entry 2 |
| 3 | Older drawing of the generated houses, `?kit=off`, `?balcony=old`, `?doors=old` | Entry 3. CORE_43 is closed, so it can go |
| 4 | The hidden northern houses, `?north=control` and `study`, key N, and their four review tools | Entry 4. `?north=off` stays with question B |
| 5 | San Francisco portal study, `?portal`, `?portalAudit`, key O, `portal.glb`, and the older church `?sanfrancisco=old` | Question C |
| 6 | The old five-part story `src/progression` and its test. The debug menu loses what depends on it and keeps the rest | Question D |
| 7 | The dawn study `?sunrise` with the link "Estudio →", `&measure`, and `?calibration` | Question E |
| 8 | `?reflections=low` | Question J |
| 9 | Pushing the bicycle on foot, `pushHold` | Question I |
| 10 | Tools of the finished fountain and WebGL drift studies (QA_12–17) and their tests. `check-leaf-texture.mjs` stays: move into it what it takes from them | Question H, first group |
| 11 | Exports and imports nothing uses. Then turn on `noUnusedLocals` in `tsconfig.json` | Entries 5 and 6 |

## Keep

| What | Until |
|---|---|
| The shop study `?pilot` and `&night` | The core library is done (MOD_07). Then remove |
| The 18 switches that close a place, such as `?jerusalen=off` | The same. Then remove, as a step of its own |
| The two-city switcher | MOD_15 has its own example |
| Tools of the head, body and motion studies | GEN_45 and GEN_46 are decided |
| `?camera=lab` | Rodrigo decided to keep it as a separate route |
| `?parts=baked` | `tools/ground/coplanar.mjs` can read shared parts |
| `?detail`, `?edges`, `?sectors` | ENG_01 and the phone test are done |

## Branches and working copies

Rodrigo asked for the old working copies to go: [what stayed and why](../../LOCAL_FILES.md). Branches cost almost nothing and were not touched. Two hold work that is not in main:

| Branch | What | Advice |
|---|---|---|
| `codex/art_28-codex` | Worn sillar and paving, one commit, on hold | Keep. ART_28 decides |
| `agent/qa_21-iris` | Two commits of a ride test of 19 December | An older try of QA_21, which is closed. Can go when Rodrigo agrees |

## Limits

Unused functions inside Python tools, and unused pictures in `references/` and `assets-source/`, were not searched. They are not part of the game or of the libraries.
