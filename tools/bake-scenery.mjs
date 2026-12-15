// Authoring tools only. The game ships the local derivatives in Git.
import {execFileSync} from 'node:child_process'
import {mkdirSync,writeFileSync} from 'node:fs'
const out='assets/runtime/scenery'
mkdirSync(out,{recursive:true})
for(const key of ['diff','nor_gl','arm']){
  const original='assets/textures/square_cobblestone/square_cobblestone_'+key+'_2k.jpg'
  const pixels=execFileSync('djpeg',['-scale','1/4',original],{maxBuffer:2**20})
  const jpeg=execFileSync('cjpeg',['-quality','94','-sample','1x1','-optimize'],{input:pixels})
  writeFileSync(out+'/'+key+'.jpg',jpeg)
  const mode=key==='diff'?['-mip_srgb']:key==='nor_gl'?['-normal_map','-mip_renorm']:['-linear','-mip_linear']
  execFileSync(process.env.BASISU || 'basisu',[
    '-ktx2','-uastc','-uastc_level','2','-y_flip','-mipmap','-resample','1024','1024',
    ...mode,'-file',original,'-output_file',out+'/'+key+'.ktx2',
  ],{stdio:'inherit'})
}
