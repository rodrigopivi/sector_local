import assert from 'node:assert/strict'
import {access,readFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'

const base=new URL('../tasks/evidence/QA_11/',import.meta.url)
const catalog=await readFile(new URL('../../../references/README.md',base),'utf8')
const credits=new Map([...catalog.matchAll(/\[Commons source and license\]\(([^\n]+)\)\n\n!\[.*?\]\((\d+)\.jpg\)/g)]
  .map(([,url,id])=>[id,url]))
const notes=await readFile(new URL('README.md',base),'utf8')
const browser=await chromium.launch({channel:'chrome'})
try{
  const source=await browser.newPage()
  await source.goto(new URL('../QA_08/index.html',base).href)
  const original=await source.evaluate(()=>pairs.map(([title,id,pose])=>({title,id,pose})))
  assert.equal(original.length,12)
  await source.close()
  const weather=['Catedral','Pileta','Pórtico','Bóvedas','Nave','Órgano']
  for(const width of [390,1280]){
    const page=await browser.newPage({viewport:{width,height:844}})
    const errors=[]
    page.on('pageerror',error=>errors.push(error.message))
    await page.goto(new URL('index.html',base).href)
    const menu=page.getByLabel('Review')
    const count=original.length+weather.length
    assert.equal(await menu.locator('option').count(),count)
    const ids=new Set()
    for(let i=0;i<count;i++){
      assert.equal(await menu.inputValue(),String(i))
      const row=await page.evaluate(i=>rows[i],i)
      assert.ok(row.camera&&row.mood&&row.inspect&&row.limit)
      assert.ok('optimized' in row&&'verdict' in row)
      assert.ok(!row.verdict||row.optimized)
      ids.add(row.id)
      const links=await page.locator('a').evaluateAll(nodes=>nodes.map(a=>a.href))
      for(const url of links)if(url.startsWith('file:'))await access(new URL(url))
      const images=await page.evaluate(async()=>{
        await Promise.all([...document.images].map(img=>img.decode()))
        return [...document.images].map(img=>img.src)
      })
      assert.ok(images.every(url=>links.includes(url)))
      if(i<original.length){
        const {title,id,pose}=original[i]
        assert.equal(row.id,id)
        assert.equal(row.title,title)
        assert.equal(images[0],new URL('../../../references/'+id+'.jpg',base).href)
        const file=pose.startsWith('light-')?pose:'plaza-'+pose
        assert.equal(images[1],new URL('../ART_02/desktop/'+file+'.png',base).href)
        assert.ok(images[2].includes('/'+row.stage+'/after/'))
        assert.ok(decodeURIComponent(images[2]).includes(row.camera))
        assert.ok(credits.has(id))
        assert.equal(await page.locator('#credit').getAttribute('href'),credits.get(id))
      }else{
        const camera=weather[i-original.length]
        assert.equal(row.id,'rain-'+camera)
        assert.equal(row.mood,'Noche')
        for(const [j,mode] of ['dry','wet'].entries()){
          assert.equal(images[j],new URL('../FX_04/WebGPU/'+mode+'-'+camera+'.png',base).href)
        }
      }
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
      await page.locator('#next').click()
    }
    assert.equal(ids.size,count)
    assert.equal(await menu.inputValue(),'0')
    for(const [,link] of notes.matchAll(/\]\(([^)]+)\)/g)){
      const url=new URL(link,base)
      await access(url)
      if(url.hash)assert.ok(ids.has(decodeURIComponent(url.hash.slice(1))))
    }
    await page.keyboard.press('ArrowLeft')
    assert.equal(await menu.inputValue(),String(count-1))
    await page.goto(new URL('index.html#417',base).href)
    await page.reload()
    assert.equal(await menu.inputValue(),'11')
    assert.deepEqual(errors,[])
    console.log(width,'px · 12 photo triples, 6 weather pairs, credits and links verified')
    await page.close()
  }
}finally{await browser.close()}
