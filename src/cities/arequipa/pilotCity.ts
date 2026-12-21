import manifest from '../../../content/cities/arequipa/manifest.json' with {type:'json'}
import {installCity} from '../../generative/city/manifest.ts'
import type {CityPolicy} from '../../generative/validate'
import type {Family} from '../../generative/resolve'

// Installed host capabilities. A pack cannot grant itself a resource.
const permissions:CityPolicy={
  "cityId": "arequipa",
  "capabilities": [
    "INTERACT"
  ],
  "player": "player",
  "follow": "follow",
  "flags": [
    "pilot.greeted"
  ],
  "factions": [],
  "climates": [
    "sunrise"
  ],
  "world": [
    "market.north.pilot"
  ],
  "resources": [
    {
      "kind": "material",
      "version": 1,
      "variant": "standard",
      "source": {
        "type": "registered",
        "key": "stone"
      }
    },
    {
      "kind": "outfit",
      "version": 1,
      "variant": "standard",
      "source": {
        "type": "registered",
        "key": "keeper.standard"
      }
    },
    {
      "kind": "voice",
      "version": 1,
      "variant": "standard",
      "source": {
        "type": "registered",
        "key": "subtitles"
      }
    },
    {
      "kind": "outfit",
      "version": 1,
      "variant": "standard",
      "source": {
        "type": "registered",
        "key": "keeper.market"
      }
    }
  ]
}

export function installArequipa(text:string){
  return installCity(text,{frame:'plaza',revision:1,policy:permissions})
}
export const installed=installArequipa(JSON.stringify(manifest))
export const city=installed.policy

export const families:Family[]=[
  {"kind":"frontage","family":"display","version":1,"generator":1,
   "defaults":{"finish":"plaster","seed":0},
   "overridable":["seed"],"streams":["stock"]},
  {"kind":"resident","family":"adult","version":1,"generator":1,
   "defaults":{"heightM":1.68,"gesture":"none","idleLook":true},
   "variants":{"gesture":["none","nod","wave"]},
   "ranges":{"heightM":[1.45,1.95]},
   "overridable":["outfit","heightM","gesture","idleLook"],"streams":["body","face","idle"]},
  {"kind":"bicycle","family":"base","version":1,"generator":1,
   "defaults":{"basket":"none","paint":"#1c1d1f","rideable":false,"stand":"kickstand","lean":-0.12,"steer":-0.35},
   "variants":{"basket":["wire","none"],"stand":["kickstand","lamp"],"rideable":[false]},
   "ranges":{"lean":[-0.3,0.3],"steer":[-0.6,0.6]},
   "patterns":{"paint":"#[0-9a-f]{6}"},
   "overridable":["paint","basket","lean","steer"],"streams":["wear"]},
  {"kind":"bicycle","family":"step","version":1,"generator":1,"extends":{"family":"base","version":1},
   "defaults":{"basket":"wire"}},
  {"kind":"camera","family":"ots","version":1,"generator":1,
   "defaults":{"fovDegrees":57,"blendSeconds":0.4},
   "ranges":{"fovDegrees":[25,90],"blendSeconds":[0,3]},
   "overridable":["fovDegrees","blendSeconds"]},
  {"kind":"dialogue","family":"default","version":1,"generator":1},
  {"kind":"mission","family":"default","version":1,"generator":1}
]
