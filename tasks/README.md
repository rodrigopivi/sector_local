# El Fuego del Apu • Development board

[Game brief](../TASK.md) · [Photo library](../references/README.md) · [Roadmap](ROADMAP.md) · [Todo](todo/) · [In progress](in-progress/) · [Done](done/)

The brief defines the game. This board tracks delivery. Resolve conflicts in the brief and update dependent cards together. Keep one file per task. Its directory is its status.

## Start a session

1. Run `python3 tasks/check.py` from the project root. Resume active work first. Otherwise take a ready card from the earliest milestone. Start with **REF_01** for the scene plan. CORE_01 and ART_01 can proceed independently.
2. Read the acceptance checks and relevant brief section. Look up a stable ID across folders with `find tasks -name 'REF_01_*.md'`. Every dependency must be in done. A card with an external blocker waits in todo.
3. Move the file and replace “unassigned” with your name or session ID. Limit active work to one card per owner. For example, from the project root run

   ```sh
   mv tasks/todo/REF_01_SURVEY_PLAZA.md tasks/in-progress/
   ```

4. Record decisions, changed paths and the next step in the card as work progresses. If blocked, document what will unblock it, return it to todo and clear the owner. Record incoming field evidence on the waiting card before clearing its blocker.
5. Check each box only after verification. Replace “Pending” with dated evidence, commands and results, artifact links and any remaining limitations. Use paths relative to the project root in text or links relative to the card. Put large evidence in `tasks/evidence/<ID>/` when needed.
6. Review the change against the brief, run relevant checks, move to done and rerun the board check. Keep the owner for history. Include the card move alongside the work in version control when available. At session end leave reproducible handoff notes.

## Add or revise work

Use `MODULE_NN_SHORT_VERB_PHRASE.md` with uppercase ASCII, underscores and the next unused two-digit number within the module across all three folders. The first two segments are the immutable ID. Numbers identify work within a module. Dependencies determine order. Never recycle an ID. Copy [the template](TEMPLATE.md) into todo, replace every placeholder and list direct dependency IDs separated by commas. Keep one independently verifiable outcome per card.

| Module | Responsibility |
| --- | --- |
| REF | Local evidence and spatial measurements |
| CORE | Browser runtime, state, movement and loading |
| ART | Materials, lighting, optimization and ambient life |
| ENV | Architecture, props, terrain and tunnels |
| INPUT | Desktop and touch actions |
| UI | Interface, settings and languages |
| STORY | Narrative, riddles and ending |
| FX | Weather and disaster effects |
| PLAY | Encounters and game mechanics |
| QA | Automation, reviews and phase approvals |
| REL | Packaging and release evidence |

For a defect, create a card in the affected module with reproduction steps, expected result and a regression check. Add it as a dependency of the next affected gate. If prior evidence is invalid, reopen the affected card and dependent approvals, preserve their history and return dependent work to todo for revalidation. Avoid circular dependencies. Add new required work to the dependency chain leading to REL_02. Optional work may remain in todo with a dated deferral and rationale. If included, finish and test it before the applicable gate.

A2P is the photorealism review between A2 and A3. [See its sequence and review criteria](ROADMAP.md#a2p--photorealism-before-gameplay).

The checker validates structure and readiness. Human review determines visual fidelity, local accuracy and evidence quality.
