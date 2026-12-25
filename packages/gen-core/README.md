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

## Origin of the code

| File | From | Licence |
|---|---|---|
| `src/index.ts`, `src/globals.d.ts` | Written here | Own work |
| `src/identity.ts` | `src/generative/identity.ts` of the game (GEN_04) | Own work, written from published recipes: FNV-1a, the final mix of MurmurHash3, SplitMix32 and SFC32. MOD_16 checks their terms and whether any line was taken over, before anything is published |
