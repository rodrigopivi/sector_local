import { CanvasTexture, SRGBColorSpace } from 'three/webgpu'

// Shared multiplier atlas. White border for plain surfaces, calf on the left,
// heathered fleece on the right. Draw once, only when entering Caminar.
export function characterTexture(){
  if(typeof document==='undefined')return null
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=1024
  const ctx=canvas.getContext('2d')!
  ctx.fillStyle='#fff'
  ctx.fillRect(0,0,1024,1024)
  let seed=93
  const grain=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const cloth=ctx.createImageData(512,1024)
  for(let i=0;i<cloth.data.length;i+=4){
    const v=208+38*grain()+9*Math.cos(Math.floor(i/2048)*Math.PI+i*.78)
    cloth.data.set([v,v,v,255],i)
  }
  ctx.putImageData(cloth,512,0)
  // Ink silhouette with skin showing through the wing ribs, eye and belly.
  ctx.save()
  ctx.translate(108,105)
  ctx.scale(1.24,1.86)
  ctx.fillStyle='#25313b'
  const ink=(path:string)=>ctx.fill(new Path2D(path),'evenodd')
  ink('M114 175 Q78 122 28 151 Q48 138 27 112 Q43 115 9 62 Q70 78 95 123 L70 55 Q119 102 118 150 Z M87 131 Q60 94 28 80 L48 111 Q62 111 87 131 M51 120 L46 137 Q64 130 82 137 Z')
  ink('M108 150 Q161 110 94 69 L117 74 L82 40 L124 59 L105 12 L148 53 L199 32 L179 63 L229 84 L211 106 L202 94 L176 98 L199 111 L178 120 L153 101 Q178 149 138 186 Q85 216 71 243 Q58 275 133 290 Q201 317 122 371 L142 368 L80 405 L109 356 L108 370 Q169 321 101 310 Q18 297 31 238 L6 253 L35 218 L9 225 L48 196 L26 195 L78 174 L52 167 Z M157 70 L184 74 L177 81 Z M202 83 L214 85 L207 88 Z M131 74 Q154 115 133 144 Q164 122 131 74 M46 259 Q43 287 97 299 Q58 286 46 259')
  ink('M136 173 Q205 174 197 140 L210 125 L205 148 L222 140 L211 157 L225 157 Q216 184 159 197 L139 226 L150 199 L111 221 Z M67 252 Q114 201 168 237 L205 206 L194 230 L223 215 L207 239 L227 237 L186 265 Q131 237 100 267 L108 246 Z')
  ctx.restore()
  const map=new CanvasTexture(canvas)
  map.colorSpace=SRGBColorSpace
  map.anisotropy=4
  return map
}
