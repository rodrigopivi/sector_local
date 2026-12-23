// Puts photographs and pictures side by side: node tasks/evidence/DCC_21/compare.mjs SHOTS
// SHOTS holds the folders day, day-gl, night and night-gl made by study.mjs.
import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
const D=process.argv[2]+'/',rows=['front','corner','sucre','tower','above','long-wall','evening'],b64=f=>readFileSync(f).toString('base64')
const cells=rows.flatMap(n=>{const v=n==='evening'?'night-sucre':n,k=n==='evening'?'night':'day';return [`references/san-agustin/${n}.jpg`,`${D}${k}/${v}.jpg`,`${D}${k}-gl/${v}.jpg`]})
const b=await chromium.launch({channel:'chrome'}),p=await b.newPage({viewport:{width:1500,height:300}})
await p.setContent('<body style="margin:0;background:#222;color:#fff;font:600 18px sans-serif;display:grid;grid-template-columns:repeat(3,500px);text-align:center"><div>Photograph</div><div>Model, WebGPU</div><div>Model, WebGL 2</div>'+cells.map(c=>`<img style="width:500px;height:375px;object-fit:contain" src="data:image/jpeg;base64,${b64(c)}">`).join(''))
await p.waitForTimeout(400);await p.screenshot({path:'tasks/evidence/DCC_21/compare.jpg',fullPage:true,type:'jpeg',quality:84});await b.close()
