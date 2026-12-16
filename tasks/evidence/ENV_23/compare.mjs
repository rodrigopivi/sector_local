// Decode the captured JPEG sequence and compare the stone below the shoes.
// The camera moves, so this measures visible temporal contrast, not GPU faults.
import {chromium} from 'playwright-core'
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
  const page=await browser.newPage()
  for(const name of ['before','final','gl']){
    const dir='qa-output/ENV_23/'+name
    const samples=JSON.parse(await readFile(dir+'/trace.json'))
    const heights=samples.slice(1).map((p,i)=>Math.abs(p[1]-samples[i][1])*1000)
    const frames=[],contrast=[]
    await page.evaluate(()=>{window.last=null})
    for(let i=0;i<48;i+=2){
      const data=await readFile(dir+'/step'+i+'.jpg')
      const {png,diff}=await page.evaluate(async jpeg=>{
        const img=new Image()
        img.src='data:image/jpeg;base64,'+jpeg
        await img.decode()
        const canvas=document.createElement('canvas')
        canvas.width=320
        canvas.height=360
        const ctx=canvas.getContext('2d')
        ctx.drawImage(img,480,560,320,140,0,0,320,140)
        const values=ctx.getImageData(0,0,320,140).data
        let diff=0
        if(window.last)for(let j=1;j<values.length;j+=4)diff+=Math.abs(values[j]-window.last[j])
        window.last=values
        ctx.drawImage(img,320,0,640,720,0,0,320,360)
        return {png:canvas.toDataURL().split(',')[1],diff:diff/(320*140)}
      },data.toString('base64'))
      if(i)contrast.push(diff)
      frames.push(Buffer.from(png,'base64'))
    }
    console.log(name,{maxFrameRiseMm:Math.max(...heights),peakChange:Math.max(...contrast),
      averageChange:contrast.reduce((a,b)=>a+b)/contrast.length})
    await writeFile(dir+'/walk.png',animation(frames))
  }
}finally{await browser.close()}
import {crc32} from 'node:zlib'
function animation(frames){
  const uint=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b}
  const chunk=(type,...parts)=>{
    const data=Buffer.concat([Buffer.from(type),...parts])
    return Buffer.concat([uint(data.length-4),data,uint(crc32(data))])
  }
  const png=[frames[0].subarray(0,33),chunk('acTL',uint(frames.length),uint(0))]
  let seq=0
  for(const [i,frame] of frames.entries()){
    const size=frame.subarray(16,24)
    assert.ok(size.equals(frames[0].subarray(16,24)))
    png.push(chunk('fcTL',uint(seq++),size,uint(0),uint(0),Buffer.from([0,1,0,30,0,0])))
    for(let pos=8;pos<frame.length;){
      const end=pos+12+frame.readUInt32BE(pos)
      if(frame.toString('ascii',pos+4,pos+8)==='IDAT'){
        png.push(i?chunk('fdAT',uint(seq++),frame.subarray(pos+8,end-4)):frame.subarray(pos,end))
      }
      pos=end
    }
  }
  return Buffer.concat([...png,chunk('IEND')])
}
