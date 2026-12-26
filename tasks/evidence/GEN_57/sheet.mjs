// Puts the pairs of pictures.mjs side by side: node tasks/evidence/GEN_57/sheet.mjs [IN] [OUT.jpg] NAME...
import {readFileSync} from 'node:fs'
import {chromium} from '../../../tools/chrome.mjs'
const [from='qa-output/pictures',to='qa-output/sheet.jpg',...names]=process.argv.slice(2),b=await chromium.launch({channel:'chrome'})
const p=await b.newPage({viewport:{width:1600,height:100}}),img=n=>'data:image/jpeg;base64,'+readFileSync(`${from}/${n}.jpg`,'base64')
await p.setContent(`<body style="margin:0;font:20px system-ui;display:grid;grid-template-columns:1fr 1fr;gap:4px;background:#fff"><b>Today</b><b>world-builder</b>${names.flatMap(n=>['today','new'].map(k=>`<img style="width:100%" src="${img(n+'-'+k)}">`)).join('')}`)
await p.waitForTimeout(300);await p.screenshot({path:to,type:'jpeg',quality:80,fullPage:true});await b.close()
