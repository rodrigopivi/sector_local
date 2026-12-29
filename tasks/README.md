# SectorLocal: Arequipa • Development board

[Game brief](../TASK.md) · [Photo library](../references/README.md) · [Roadmap](ROADMAP.md) · [Generative Framework](GENERATIVE.md) · [City Immersion](CITY_IMMERSION.md) · [Todo](todo/) · [In progress](in-progress/) · [Done](done/)

The [product design](../GAME_DESIGN_PLAN.md) defines the campaign and the [engine plan](SECTORLOCAL.md) tracks delivery decisions. This board tracks delivery. When a project rule conflicts with the master design, follow the design and update the brief, rules and dependent cards together. Superseded prototype cards and completed reviews document earlier builds only. Keep one file per task. Its directory is its status.

## Delivery priority

After [QA_28](done/QA_28_DECIDE_PILOT_ADOPTION.md), prioritize SL_01 city separation and GEN_34 launch recovery over optional City Immersion work. Readiness indicates satisfied dependencies. For [character bodies and motion](GENERATIVE.md#character-bodies-and-motion), start with GEN_39 when capacity opens. GEN_38 and GEN_40 can run independently. QA_31 gates adoption, alongside QA_30 for [facial work](GENERATIVE.md#facial-identity-and-animation).

The optional [Blender workflow](BLENDER.md) begins with DCC_01 and DCC_02. These can proceed independently when owners are available. QA_32 reviews the San Francisco portal before wider adoption.

[Speed, memory and steady pictures](OPTIMIZATION.md) keeps the state of the optimizations, their measurements and the next steps. Paused since 24 December 2026.

[Files kept outside version control](LOCAL_FILES.md) lists what stays in `qa-output/` and why.

**Current priority:** [engine improvements](ENGINE_IMPROVEMENTS.md) (ENG) and [modularization](MODULARIZATION.md) (MOD), accepted on 24 December 2026. Order: ENG_01 with MOD_01, the clean-up MOD_19–20 with MOD_02, ENG_06, ENG_07 and ENG_11, then the core library, workers and WASM, the world builder, gameplay and editor, and publication.

The [GEO roadmap](GEOGRAPHY.md) starts with GEO_01, a source audit for the northern downtown pilot. It can proceed independently of QA_32.

## Start a session

Read [AGENTS.md](../AGENTS.md) and the [parallel work guide](PARALLEL.md). Run `git status --short --branch`, `git worktree list` and `python3 tasks/check.py` from the repository root. The board on local main is authoritative. The directory of a card gives its status.

1. The coordinator checks active owners, dependencies, blockers and planned paths. Resume only your own assignment. Select ready work in the earliest open milestone. Look up a stable ID across folders with `find tasks -name 'QA_09_*.md'`.
2. The coordinator reserves a ready card on main using `python3 tasks/dispatch.py claim ID owner-slug`. Include `--writes` for older cards without planned paths. Commit the claim before dispatch. Limit each owner to one active card. A solo agent can perform both roles in sequence.
3. Each worker implements in a separate checkout, runs its checks and `python3 tasks/dispatch.py scope ID`, then returns a tested commit and evidence. The coordinator handles card updates. For interrupted or blocked work, follow the [release procedure](PARALLEL.md#4-integrate-or-release).
4. Verify the integrated result before moving the card to done. Keep the owner. Check each verified box and replace Pending with the date, commands, results, evidence links, limits and next step. Use repository paths in text and relative links from the card. Store evidence in `tasks/evidence/<ID>/`. Commit the move and rerun the checker.

## Card fields

| Field | Convention |
| --- | --- |
| Milestone | A1, A2, A2P, A3, B1, B2 or R1 from the roadmap |
| Depends on | Comma-separated direct IDs or `none`. All dependencies must be in done before claiming. |
| Priority | `required` or `optional` |
| Owner | `unassigned` in todo. Use a unique lowercase slug such as `iris-1` during work and keep it in done. |
| Writes | Comma-separated repository-relative files or directory roots. Older or unplanned todo cards need a scope at claim time. Only active cards reserve paths. |
| Blocked by | `none` or a specific unmet external condition. Blocked cards stay in todo. |

The checker rejects duplicate owners, invalid active scopes and overlapping reservations including parent directories. A path reserved by an active card hides conflicting planned work from Ready. Two ready candidates can still overlap each other, so claim serially and rerun the board check.

## Add or revise work

Use `MODULE_NN_SHORT_VERB_PHRASE.md` with uppercase ASCII, underscores and the next unused two-digit number within the module across all three folders. The first two segments are the immutable ID. Numbers identify work within a module. Dependencies determine order. Never recycle an ID. Only the coordinator allocates IDs. Triage suggestions in [IDEAS.md](IDEAS.md). Copy [the template](TEMPLATE.md) into todo, replace every placeholder and list direct dependency IDs separated by commas. Keep one independently verifiable outcome per card.

| Module | Responsibility |
| --- | --- |
| REF | Local evidence and spatial measurements |
| GEN | Content schemas, deterministic assembly, adapters, directors and author tools |
| DCC | Digital content creation with Blender, offline export, asset validation and matched studies |
| CORE | Browser runtime, state, movement and loading |
| ART | Materials, lighting, optimization and ambient life |
| ENV | Architecture, props, terrain and tunnels |
| ANIM | Character movement, gait, foot placement and secondary motion |
| INPUT | Desktop and touch actions |
| UI | Interface, settings and languages |
| SL | SectorLocal runtime, Arequipa missions and world systems |
| STORY | Archived puzzle prototype |
| FX | Weather and disaster effects |
| PLAY | Encounters and game mechanics |
| ENG | Engine experiments: workers, WASM, navigation, physics, animation and profiling |
| MOD | Reusable libraries, their boundaries, clean-up and publication |
| QA | Automation, reviews and phase approvals |
| REL | Packaging and release evidence |

For a defect, create a card in the affected module with reproduction steps, expected result and a regression check. Add it as a dependency of the next affected gate. If prior evidence is invalid, reopen the affected card and dependent approvals, preserve their history and return dependent work to todo for revalidation. Avoid circular dependencies. Add new required work to the dependency chain leading to REL_02. Optional work may remain in todo with a dated deferral and rationale. If included, finish and test it before the applicable gate.

A2P ends with gameplay readiness in QA_03. QA_18 requires final photographic approval before packaging. [See its sequence and review criteria](ROADMAP.md#a2p--photorealism-before-gameplay).

The checker validates structure and readiness. Human review determines visual fidelity, local accuracy and evidence quality.
