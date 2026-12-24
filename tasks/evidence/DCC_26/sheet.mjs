// node tasks/evidence/DCC_26/sheet.mjs OUT.jpg COLUMNS WIDTH FILE=LABEL ...  : pictures side by side. _ is a space in a label.
import {chromium} from 'playwright-core';import {readFileSync} from 'node:fs'
const [out,cols,w,...items]=process.argv.slice(2),b=await chromium.launch({channel:'chrome'}),p=await b.newPage({viewport:{width:+cols*(+w+6)+6,height:400}})
const cell=i=>{const k=i.indexOf('='),f=i.slice(0,k),l=i.slice(k+1).replaceAll('_',' ');return `<figure style="margin:0"><img style="width:${w}px;display:block" src="data:image/${f.endsWith('png')?'png':'jpeg'};base64,${readFileSync(f).toString('base64')}"><figcaption>${l}</figcaption></figure>`}
await p.setContent(`<body style="margin:6px;background:#1c1c1c;color:#eee;font:14px system-ui;display:grid;grid-template-columns:repeat(${cols},${w}px);gap:6px">${items.map(cell).join('')}`);await p.waitForTimeout(300)
await p.screenshot({path:out,type:'jpeg',quality:84,fullPage:true});await b.close()
