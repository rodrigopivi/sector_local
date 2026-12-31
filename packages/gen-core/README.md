# gen-core

Stable identities, seeded choices and checked definitions for generated worlds. It knows no kind of thing by itself and has no dependency.

It needs a runtime with `TextEncoder`, `AbortController` and the language of 2022. Node 22 is tested. It uses no page, network, clock or file.

With TypeScript, set `moduleResolution` to `nodenext` or `bundler`. The types name `AbortSignal`, so add `dom` to `lib` or install the types of Node.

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

[ferry.mjs](example/ferry.mjs) reads [a small definition](example/ferry.json), checks it, fills in what the author left out, loads and releases models, plays a quest with a second try, saves halfway and goes on. Copy both files into your project, then:

```js
import {readFileSync} from 'node:fs'
import {play} from './ferry.mjs'
console.log((await play(readFileSync('ferry.json','utf8'))).log)
```

## Packs of records

`readPack(head,files,kinds)` reads a pack spread over several parsed JSON files. Every record has a `kind` and an `id`. The core knows no kind: a library or a game passes its own list, with a rule for each field and the records each one needs. All mistakes come back together, each with its file and place. A pack with a mistake is not returned.

## Versions

`MAJOR.MINOR.PATCH`. **The same input gives the same result** until the first number changes. Before 1.0.0 the second number does that work, so 0.2.0 may break what 0.1.0 did. [CHANGELOG.md](CHANGELOG.md) names every such change.

- **Numbers.** The same label and key give the same draws. `hash32`, the draws and the text of the key belong to this promise.
- **Saved states** of `advance` can be read by every later version with the same first number. `resume` refuses those that no longer fit the stages.
- **Mistakes.** `code` and `at` of a `PackError` stay. The text of the message is for people and may change.
- **Public** is only what `gen-core` itself exports.

## Origin and licence

Written for this project by its owner, with AI assistants. No code was copied from elsewhere, as far as the records show.

The [PolyForm Noncommercial License 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0) of its repository covers it: noncommercial use only, and its notice stays with every copy. The package is not published to npm.

A source file `src/NAME.ts` becomes `dist/NAME.js` and `dist/NAME.d.ts`.

| Source | What it holds | Known methods |
|---|---|---|
| `src/index.ts`, `src/globals.d.ts` | What is public, and types of the runtime. `globals` is not packed | |
| `src/identity.ts` | Identities and seeded draws | FNV-1a (Fowler, Noll, Vo), the last step of MurmurHash3 (Austin Appleby), SplitMix in 32 bits, SFC32 (Chris Doty-Humphrey) |
| `src/document.ts`, `src/schema.ts`, `src/references.ts` | Reading and checking | A small part of JSON Schema |
| `src/families.ts` | Defaults and overrides | |
| `src/records.ts` | Packs of several files | |
| `src/resources.ts`, `src/session.ts` | Loading and swapping | |
| `src/sequence.ts` | Stages | |
| `example/` | Invented content | |
