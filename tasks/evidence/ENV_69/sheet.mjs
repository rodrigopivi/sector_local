import {chromium} from 'playwright-core';import {readFileSync} from 'node:fs'
const [dir,...n]=process.argv.slice(2),b=await chromium.launch({channel:'chrome'}),p=await b.newPage({viewport:{width:1920,height:Math.ceil(n.length/3)*360}})
await p.setContent('<body style="margin:0;display:grid;grid-template-columns:repeat(3,640px);font:16px sans-serif">'+n.map(k=>`<div style="position:relative;height:360px"><img width=640 height=360 src="data:image/jpeg;base64,${readFileSync(dir+'/'+k+'.jpg').toString('base64')}"><b style="position:absolute;left:6px;top:4px;background:#fff;padding:0 4px">${k}</b></div>`).join(''))
await p.waitForTimeout(300);await p.screenshot({path:dir+'/sheet.jpg',type:'jpeg',quality:85});await b.close()
