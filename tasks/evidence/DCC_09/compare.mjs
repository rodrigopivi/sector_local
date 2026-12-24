// Puts photographs, today's Cathedral and the new one side by side: node tasks/evidence/DCC_09/compare.mjs SHOTS
// SHOTS holds the folders old, day, day-webgl, old-night, night and night-webgl made by study.mjs, and gate-new.
import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
const D=process.argv[2]+'/',E='tasks/evidence/DCC_09/',ref=n=>`references/cathedral/${n}.jpg`,b64=f=>readFileSync(f).toString('base64')
const sheets={
  gate:[['Photograph','Today','New, first step'],['corner','portal','capital'].map((n,i)=>[ref(['oblique','small-portal','capital'][i]),`${D}old/${['bay','portal','capital'][i]}.jpg`,`${D}gate-new/${['bay','portal','capital'][i]}.jpg`])],
  front:[['Photograph','Today','New'],['front','oblique','corner','fountain'].map(n=>[ref(n),`${D}old/${n}.jpg`,`${D}day/${n}.jpg`])],
  towers:[['Photograph','Today','New'],['tower-west','tower-east','arch-east'].map(n=>[ref(n),`${D}old/${n}.jpg`,`${D}day/${n}.jpg`])],
  close:[['Today','New, WebGPU','New, WebGL 2'],['portal','bay','capital','bay-far'].map(n=>['old','day','day-webgl'].map(k=>`${D}${k}/${n}.jpg`))],
  night:[['Today','New, WebGPU','New, WebGL 2'],['oblique','tower-west','fountain','portal'].map(n=>['old-night','night','night-webgl'].map(k=>`${D}${k}/${n}.jpg`))],
}
const b=await chromium.launch({channel:'chrome'}),p=await b.newPage({viewport:{width:1650,height:300}})
for(const [name,[heads,rows]] of Object.entries(sheets)){
  await p.setContent('<body style="margin:0;background:#222;color:#fff;font:600 18px sans-serif;display:grid;grid-template-columns:repeat(3,550px);text-align:center">'+heads.map(h=>`<div>${h}</div>`).join('')+rows.flat().map(c=>`<img style="width:550px;height:412px;object-fit:contain" src="data:image/jpeg;base64,${b64(c)}">`).join(''))
  await p.waitForTimeout(400);await p.screenshot({path:`${E}${name}.jpg`,fullPage:true,type:'jpeg',quality:82})
}
await b.close()
