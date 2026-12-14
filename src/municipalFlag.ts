import { CanvasTexture, DoubleSide, Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace } from 'three/webgpu'

// Distance study of photo 21. The shield is intentionally simplified at this scale.
function fabric(){
  const canvas=document.createElement('canvas')
  canvas.width=768
  canvas.height=512
  const ctx=canvas.getContext('2d')!
  ctx.fillStyle='#c50d27'
  ctx.fillRect(0,0,768,512)
  ctx.fillStyle='#fffdf3'
  ctx.fillRect(256,0,256,512)
  ctx.translate(384,256)
  ctx.strokeStyle='#b69745'
  ctx.lineWidth=6
  ctx.fillStyle='#c0322a'
  const shield=new Path2D('M-61 -69 Q0 -57 61 -69 L56 25 Q48 62 0 76 Q-48 62 -56 25 Z')
  ctx.fill(shield)
  ctx.save()
  ctx.clip(shield)
  ctx.fillStyle='#6aafce'
  ctx.fillRect(-62,-70,62,69)
  ctx.fillStyle='#f8f2d8'
  ctx.fillRect(0,-70,62,69)
  ctx.fillStyle='#ac873a'
  ctx.fillRect(28,-40,5,34)
  ctx.fillStyle='#34623e'
  ctx.beginPath()
  ctx.arc(30,-39,16,0,2*Math.PI)
  ctx.fill()
  ctx.fillStyle='#dcaf46'
  ctx.fill(new Path2D('M-53 -49 L-43 -47 -36 -32 -13 -31 -17 -10 -21 -10 -22 -23 -39 -24 -42 -9 -46 -9 Z'))
  ctx.fill(new Path2D('M-39 12 Q-16 63 38 26 Q-6 38 -6 8 Z'))
  ctx.restore()
  ctx.stroke(shield)
  for(const sign of [-1,1])for(let j=0;j<14;j++){
    const angle=(j-6)*.17
    ctx.beginPath()
    ctx.ellipse(sign*89*Math.cos(angle),96*Math.sin(angle),7,16,sign*(angle+.48),0,Math.PI*2)
    ctx.fillStyle=j%2?'#3b653d':'#547747'
    ctx.fill()
  }
  ctx.fillStyle='#426344'
  ctx.fill(new Path2D('M-32 -82 Q0 -107 32 -82 L23 -72 Q0 -82 -23 -72 Z'))
  const map=new CanvasTexture(canvas)
  map.colorSpace=SRGBColorSpace
  map.anisotropy=4
  return map
}

export function municipalFlag(){
  const cloth=new PlaneGeometry(3.9,2.6,60,20)
  const p=cloth.getAttribute('position'),uv=cloth.getAttribute('uv')
  for(let i=0;i<p.count;i++){
    const t=1-uv.getX(i),v=uv.getY(i)-.5
    const wave=12*t+v*1.7+.36*Math.sin(6*t)
    const fold=.31*Math.sin(wave)+.058*Math.sin(2.6*wave+v*2)
    p.setXYZ(i,-3.53*t+.08*t*Math.sin(wave),19.82+v*2.6-.64*t+.15*t*Math.cos(wave),
      .1+Math.sqrt(t)*fold)
  }
  cloth.computeVertexNormals()
  return new Mesh(cloth,new MeshStandardMaterial({map:fabric(),side:DoubleSide,roughness:.93}))
}
