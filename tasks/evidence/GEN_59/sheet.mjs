import {readFileSync} from 'node:fs'
import {chromium} from '../../../tools/chrome.mjs'
const [from,to,...names]=process.argv.slice(2),b=await chromium.launch({channel:'chrome'}),p=await b.newPage({viewport:{width:1600,height:100}})
await p.setContent(`<body style="margin:0;display:grid;grid-template-columns:1fr 1fr;gap:4px">${names.map(n=>`<img style="width:100%" src="data:image/jpeg;base64,${readFileSync(`${from}/${n}.jpg`,'base64')}">`).join('')}`);await p.waitForTimeout(300);await p.screenshot({path:to,type:'jpeg',quality:80,fullPage:true});await b.close()
