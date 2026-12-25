import {installCity,manifestBytes} from '../../generative/city/manifest.ts'
import {decodeDocument} from '../../generative/city/document.ts'
import type {CityPolicy} from '../../generative/validate'

// Installed host capabilities. A pack cannot grant itself a resource.
const permissions:CityPolicy={
  "cityId": "arequipa",
  "capabilities": [
    "INTERACT"
  ],
  "player": "player",
  "follow": "follow",
  "flags": [],
  "factions": [],
  "climates": [
    "sunrise"
  ],
  "world": [],
  "resources": []
}

export function installArequipa(input:string|Uint8Array){
  const text=typeof input==='string'?input:decodeDocument(input,manifestBytes)
  return installCity(text,{frame:'plaza',revision:1,policy:permissions})
}
