# Story progression

A standalone module for the five prototype Parts. See the [campaign plan](../../tasks/SECTOR_ZONE.md) for the separate production contract. It tracks the current Part, objective, key items, seals and world mood. It saves a checkpoint at the start of each Part. It has no Three.js, DOM or input dependencies. Import everything from `src/progression/index.ts`.

Story modules call `dispatch` with validated story events. They never send keyboard, pointer or touch events. INPUT_01 maps devices to actions. Story and play modules turn actions into the events below once the game rule is satisfied, for example after a puzzle module has checked a solution.

## Units

Positions are world metres from [REF_01](../../tasks/evidence/REF_01/README.md): Y up, pavement Y=0, fountain centre at the origin and −Z toward the Cathedral. `yaw` uses the same convention as the protagonist's `root.rotation.y`: yaw 0 faces −Z and the facing vector is (−sin yaw, 0, −cos yaw). Parts are the numbers 1–5. Mood `tremor` and `ash` are normalised from 0 to 1. FX owners map them to effects.

## Parts and start fixtures

Every Part starts from a fixed state. A checkpoint restores exactly that state.

| Part | Spawn x, y, z, yaw | Inventory | Seals | Mood | First objective |
| --- | --- | --- | --- | --- | --- |
| 1 | 0, 0.055, 35, −0.06 | none | all hidden | sunrise | `find-vendor` |
| 2 | 7.1, 0.101, 59.15, 0.12 | manuscript | all hidden | morning, then afternoon and dusk | `find-seals` |
| 3 | −19.68, 1.45, −84.97, −2.03 | manuscript | all held | eruption, tremor 1 | `escape-cathedral` |
| 4 | 5.84, 1.13, −66.3, 3.05 | manuscript | all held | eruption, ash 1 | `take-revolver` |
| 5 | 6, −8, −100, 0 | manuscript, revolver, shotgun, flashlight | all held | tunnel | `clear-corridors` |

All five spawns are provisional, `verified: false`, with a note naming the card that places them. Parts 1–4 stand clear of the CORE_03 colliders at the traversal floor height. Part 5 is a placeholder until ENV_09 builds the tunnels. Override any of them with `createProgression({config:{spawns:{2:{…}}}})`.

`PENDING_FACTS` keeps the trumpet bearing (REF_02) and the arch count (REF_03) at `null`. Progression never stores or checks a puzzle answer.

## Event types

| Event | Part | Requires | Effect |
| --- | --- | --- | --- |
| `{type:'vendor-found'}` | 1 | — | objective `take-manuscript` |
| `{type:'manuscript-received'}` | 1 | `vendor-found` | **→ Part 2** |
| `{type:'seal-taken',seal}` | 2 | seals in `sealPrerequisites[seal]` held | seal held, light darkens, tremor rises. The third seal moves **→ Part 3** |
| `{type:'cathedral-exited'}` | 3 | — | **→ Part 4** |
| `{type:'item-taken',item:'revolver'}` | 4 | — | adds the revolver |
| `{type:'wave-cleared',wave:1\|2\|3}` | 4 | revolver, previous wave | next wave objective |
| `{type:'item-taken',item:'shotgun'}` | 4 | wave 1 cleared | adds the shotgun. Optional |
| `{type:'crack-entered'}` | 4 | wave 3 cleared | **→ Part 5** |
| `{type:'corridor-cleared',corridor:n}` | 5 | corridor n−1. n ≤ `corridors` (default 3) | — |
| `{type:'chamber-entered'}` | 5 | last corridor | objective `break-seals` |
| `{type:'chamber-seal-broken',seal}` | 5 | `chamber-entered` | seal broken. Any order |
| `{type:'boss-defeated'}` | 5 | all three seals broken | objective `reach-surface` |
| `{type:'surface-reached'}` | 5 | `boss-defeated` | `complete`, dawn mood, objective `credits` |

`seal` is `'fountain'`, `'arcades'` or `'cathedral'`. By default the organ seal requires the other two, because the organ clue needs dusk (STORY_02). Events must be plain objects with exactly these fields. Anything else is `malformed`.

A transition replaces the state with the next Part's start fixture. So Part 5 always starts with both weapons and the flashlight, even if the player skipped the shotgun. Ammunition, health, hints and wave rosters belong to their own modules.

## Outcomes and ordering

`dispatch(event)` returns one of:

- `applied`, with the new `state`, the trigger `key` and the `transition` or `null`;
- `duplicate`, when the same trigger already fired in this Part attempt;
- `rejected`, with `reason` `malformed`, `complete`, `wrong-part` or `out-of-order`;
- `queued`, when called from inside a listener.

Checks run in that order: malformed, duplicate, complete, wrong-part, out-of-order. Only `applied` changes anything. Every other result returns the same state object, writes nothing and notifies no one. Each result except `queued` also has `checkpoint`: `saved`, `unavailable` or `skipped`.

An applied event runs in this order:

1. The new state is committed.
2. On a transition, the new Part's checkpoint is written.
3. Listeners run in subscription order with `{kind:'event', outcome, checkpoint}`.
4. Events that listeners dispatched run next, in first-in, first-out order, each through the same steps.

A listener that throws does not stop the others. Its error goes to `onError`, which by default rethrows it asynchronously. `newGame`, `retry` and `jumpTo` notify listeners with `kind` `new-game`, `retry` or `jump`. They throw if called from a listener.

## Session API

```ts
const progression=createProgression({config?, storage?, onError?})
progression.loaded        // {status:'restored'|'empty'|'corrupt'|'unsupported'|'unavailable', state, detail?}
progression.state         // frozen ProgressState {part, inventory, seals, triggers, complete}
progression.part, .objective, .mood, .spawn, .storageAvailable
progression.dispatch(event)
progression.retry()       // back to the start of the current Part, after a defeat
progression.newGame()     // clears the checkpoint and returns to Part 1
progression.jumpTo(part)  // debug menu only. Saves that Part's checkpoint
progression.subscribe(listener) // returns unsubscribe
```

The pure functions `apply`, `startOf`, `parseEvent`, `eventKey`, `objectiveOf`, `moodOf` and `spawnOf` are also exported for tests and tools.

## Storage schema

This five-Part prototype is confined to development. The campaign will use a separate city and campaign namespace. The rename changes the prototype key without importing earlier test records. The key is `sector-zone-arequipa/progression`. Version 1 stores only start-of-Part states:

```json
{"schema":"sector-zone-arequipa/progression","version":1,"part":3,"inventory":["manuscript"],"seals":{"fountain":"held","arcades":"held","cathedral":"held"}}
```

- The record must have exactly these five fields. `inventory` and `seals` must equal the start fixture for `part`, and the value must be at most 4096 characters. Otherwise it is `corrupt`.
- A well-formed record with another integer version of 2 or more is `unsupported`. Add a migration in `storage.ts` before you bump `VERSION`.
- Spawn and mood come from the current config, not storage, so moving a provisional location never strands a save.
- Loading never writes. A corrupt or unsupported value stays until the next Part starts or `newGame()` clears it.
- Every storage call is wrapped in try/catch. A denied `localStorage` getter, `SecurityError`, `QuotaExceededError` or a missing API leaves play running in memory. The failure appears as `loaded.status === 'unavailable'`, `checkpoint === 'unavailable'` and `storageAvailable === false`. A later call that succeeds sets `storageAvailable` back to true.

## Minimal integration

```ts
import { createProgression } from './progression'

const progression=createProgression()
if(progression.loaded.status==='corrupt' || progression.loaded.status==='unsupported')
  console.warn('Starting a new game:',progression.loaded.detail)
placePlayer(progression.spawn)            // {x,y,z,yaw} in world metres
applyMood(progression.mood)               // {light,tremor,ash}

progression.subscribe(change=>{
  if(change.kind==='event' && change.outcome.transition){
    placePlayer(progression.spawn)
    showPart(change.outcome.transition.to)
  }
  applyMood(progression.mood)
  showObjective(progression.objective)
})

// In the vendor's interaction handler, after INPUT_01 reports the interact action:
progression.dispatch({type:'vendor-found'})
// After the manuscript scene finishes:
progression.dispatch({type:'manuscript-received'})
```

`placePlayer`, `applyMood`, `showPart` and `showObjective` stand for the scene and UI owners' code. Wiring into `src/main.ts` belongs to INPUT_01 and later integration cards.
