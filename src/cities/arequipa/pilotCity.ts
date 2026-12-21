// Native Node and SSR review entry. The browser uses the byte-preserving Vite asset.
import {readManifest} from './nodeManifest.mjs'
import {installArequipa} from './registration.ts'
export {installArequipa,families} from './registration.ts'

export const installed=installArequipa(readManifest())
export const city=installed.policy
