# gen-core

Stable identities, seeded choices and checked definitions for generated worlds. It knows no kind of thing by itself and has no dependency.

Private: not published and not licensed yet. The design is in [MOD_02](../../tasks/evidence/MOD_02/README.md). Rules for every package are in [packages](../README.md).

## Seeded choices

```ts
import {streams} from 'gen-core'
const {stream}=streams('my-world/1')
const rng=stream({generatorVersion:1,worldSeed:7,packId:'town',recordId:'house.3',feature:'door'})
rng.range(0.9,1.4)   // the same on every computer, whatever else the world holds
```

The label, `my-world/1`, is part of every result. Choose it once.

## Checked definitions

```ts
import {PackError,checkShape,parseDocument} from 'gen-core'
try {
  const pack=parseDocument(text,1024*1024)   // refuses repeated members and deep nesting
  checkShape(mySchema,['kind'],pack)          // refuses unknown fields
} catch(e) {
  if(e instanceof PackError)console.log(e.at,e.code,e.message)   // /records/3/height range …
}
```

- `references()` keeps which IDs exist, who needs them and what stands on what.
- `familyTable()` and `layer()` join family defaults, the author's record and permitted overrides, and tell where each value came from.
- The schema is a small closed part of JSON Schema: `$ref` to `$defs`, `const`, `enum`, `oneOf`, objects, arrays, text and numbers. The caller brings it.
- Reading stops at the first mistake.

## Loading and swapping

```ts
import {ResourceRegistry,SceneSession} from 'gen-core'
const models=new ResourceRegistry(async (key:{file:string})=>{
  const value=await load(key.file)
  return {ownership:'owned',value,dispose:()=>value.free()}
},key=>key.file)
const session=new SceneSession<Scene>()
const ticket=await session.prepare(scene,[async (scene,use)=>{scene.add(await use.use(models,{file:'boat.bin'}))}])
ticket.activate()   // one step: the old scene goes, with everything it alone held
```

- Two scenes that ask for the same thing share one load. It is freed once, when nobody holds it.
- A failed or cancelled preparation undoes its own steps and leaves the scene in use alone.

## Stages

```ts
import {advance,begin,checkStages,resume} from 'gen-core'
const stages=[
  {id:'ask',events:['yes','no'],next:{no:null}},
  {id:'find',events:['take'],targets:['rope','sail'],retry:{event:'lost',to:'ask',max:2}},
]
checkStages(stages)
let state=begin(stages),what
;[state,what]=advance(stages,state,'yes')      // what: 'next'
const saved=JSON.stringify(state)              // later: resume(stages,JSON.parse(saved))
```

The state is plain JSON and never changes in place. Stopping halfway means forgetting it, or going back to a saved one.

## Example

[ferry.mjs](example/ferry.mjs) reads [a small definition](example/ferry.json), checks it, fills in what the author left out, loads and releases models, plays a quest with a second try, saves halfway and goes on.

## What stays the same

Until a first version is published, everything may change. From then on:

- **Results are part of the interface.** The same key text gives the same numbers in every 1.x version. A change of `hash32`, of the draws or of the key is a new major version.
- **Saved states** of `advance` made by 1.x can be read by every later 1.x. `resume` refuses those that no longer fit the stages.
- **Mistakes:** `code` and `at` of a `PackError` stay. The text of the message is for people and may change.
- **Public is only what `src/index.ts` exports.** A new optional field or a new export is a minor version.
- It needs a runtime with `TextEncoder`, `AbortController` and the language of 2022. No page, network, clock or file is used.

The repository uses the TypeScript sources. `node tools/modules/pack.mjs gen-core OUT` makes the file others would install, with JavaScript and types.

## Packs of records

`readPack(head,files,kinds)` reads a pack spread over several parsed JSON files. Every record has a `kind` and an `id`. The core knows no kind: a library or a game passes its own list, with a rule for each field and the records each one needs. All mistakes come back together, each with its file and place. A pack with a mistake is not returned.

## Origin of the code

| File | From | Licence |
|---|---|---|
| `src/index.ts`, `src/globals.d.ts` | Written here | Own work |
| `src/identity.ts` | `src/generative/identity.ts` of the game (GEN_04) | Own work, written from published recipes: FNV-1a, the final mix of MurmurHash3, SplitMix32 and SFC32. MOD_16 checks their terms and whether any line was taken over, before anything is published |
| `src/document.ts`, `src/schema.ts`, `src/references.ts` | `src/generative/validate.ts` of the game (GEN_01) | Own work |
| `src/records.ts` | The sketch of MOD_02, written anew on `src/schema.ts` (MOD_15) | Own work |
| `src/families.ts` | `src/generative/resolve.ts` of the game (GEN_04) | Own work |
| `src/resources.ts`, `src/session.ts` | `src/generative/` of the game (GEN_05) | Own work |
| `src/sequence.ts` | The idea and the rules of `src/generative/mission/bridge.ts` and `graph.ts` of the game (SZ_02), written anew | Own work |
| `example/` | Written here (MOD_08), invented content | Own work |
