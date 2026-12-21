// Preserve original UTF-8, duplicate keys and whitespace without an extra request.
import url from '../../../content/cities/arequipa/manifest.json?url&inline'
import {installArequipa} from './registration'
export {families} from './registration'

const encoded=url.split(';base64,')[1]
if(encoded===undefined)throw Error('Expected inline city manifest')
export const installed=installArequipa(Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)))
export const city=installed.policy
