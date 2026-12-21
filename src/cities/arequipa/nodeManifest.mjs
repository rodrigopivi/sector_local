import {readFileSync} from 'node:fs'
export function readManifest(){
  return readFileSync(new URL('../../../content/cities/arequipa/manifest.json',import.meta.url))
}
