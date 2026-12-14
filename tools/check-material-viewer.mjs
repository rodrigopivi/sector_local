import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
  const page=await browser.newPage()
  await page.goto(new URL('../tasks/evidence/ART_05/index.html',import.meta.url).href)
  for(const width of [390,1280]){
    await page.setViewportSize({width,height:800})
    for(const pose of ['Pórtico','Bóvedas','Jardines','Calle Flores']){
      await page.getByLabel('View').selectOption(pose)
      for(const backend of ['WebGPU','WebGL2'])for(const mood of ['Amanecer','Tarde']){
        await page.getByLabel('Renderer').selectOption(backend)
        await page.getByLabel('Lighting').selectOption(mood)
        await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())))
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      }
    }
    await page.locator('input').fill('25')
    assert.equal(await page.locator('figure').evaluate(f=>f.style.getPropertyValue('--split')),'25%')
    console.log(width,'16 comparisons verified')
  }
  await page.goto(new URL('../tasks/evidence/ENV_10/index.html',import.meta.url).href)
  for(const width of [390,1280]){
    await page.setViewportSize({width,height:800})
    for(const backend of ['WebGPU','WebGL2']){
      await page.getByLabel('Renderer').selectOption(backend)
      for(let i=0;i<13;i++){
        assert.equal(await page.getByLabel('View').inputValue(),String(i))
        await page.evaluate(()=>Promise.all([...document.images].map(img=>img.decode())))
        assert.equal(await page.locator('img').count(),i<8?3:2)
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
        await page.locator('#next').click()
      }
    }
    console.log(width,'26 architecture comparisons verified')
  }
  await page.goto(new URL('../tasks/evidence/ENV_11/index.html',import.meta.url).href)
  for(const width of [390,1280]){
    await page.setViewportSize({width,height:800})
    for(const backend of ['WebGPU','WebGL2']){
      await page.getByLabel('Renderer').selectOption(backend)
      for(const pose of ['Jardines','Alameda','Galería','Misti','Paseo','Pileta','Apertura']){
        await page.getByLabel('View').selectOption(pose)
        const camera=page.getByLabel('Camera')
        const pan=['Jardines','Alameda','Galería','Misti'].includes(pose)
        assert.equal(await camera.isEnabled(),pan)
        for(const step of pan?['','490','500','510','520']:['']){
          if(pan)await camera.selectOption(step)
          await page.evaluate(()=>Promise.all([...document.images].map(img=>img.decode())))
          assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
        }
      }
    }
    console.log(width,'46 garden comparisons verified')
  }
  await page.goto(new URL('../tasks/evidence/ENV_12/index.html',import.meta.url).href)
  for(const width of [390,1280]){
    await page.setViewportSize({width,height:800})
    for(const backend of ['WebGPU','WebGL2']){
      await page.getByLabel('Renderer').selectOption(backend)
      for(const pose of ['Pileta','Cascadas','Tuturutu','Trompeta']){
        await page.getByLabel('View').selectOption(pose)
        const flow=pose==='Pileta'||pose==='Tuturutu'
        const play=page.getByRole('button')
        assert.equal(await play.isEnabled(),flow)
        for(const shot of ['Amanecer','Ocaso',...(flow?['0','1','2','3']:[])]){
          await page.getByLabel('Camera').selectOption(shot)
          await page.evaluate(()=>Promise.all([...document.images].map(img=>img.decode())))
          assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
        }
        if(flow){
          await play.click()
          await page.waitForFunction(()=>document.querySelector('#after').src.endsWith('-1.png'))
          await play.click()
        }
      }
    }
    console.log(width,'32 fountain comparisons and flow playback verified')
  }
  await page.goto(new URL('../tasks/evidence/ENV_13/index.html',import.meta.url).href)
  for(const width of [390,1280]){
    await page.setViewportSize({width,height:800})
    for(const backend of ['WebGPU','WebGL2']){
      await page.getByLabel('Renderer').selectOption(backend)
      for(let index=0;index<9;index++){
        await page.getByLabel('View').selectOption({index})
        const light=page.getByLabel('Lighting')
        assert.equal(await light.isEnabled(),index<3)
        for(const mood of index<3?['Amanecer','Ocaso']:['Amanecer']){
          if(index<3)await light.selectOption(mood)
          await page.evaluate(()=>Promise.all([...document.images].map(img=>img.decode())))
          assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
        }
      }
    }
    console.log(width,'24 Cathedral interior comparisons verified')
  }
  await page.goto(new URL('../tasks/evidence/ART_06/index.html',import.meta.url).href)
  for(const width of [390,1280]){
    await page.setViewportSize({width,height:800})
    for(const backend of ['desktop','compact']){
      await page.getByLabel('Renderer').selectOption(backend)
      for(let index=0;index<9;index++){
        await page.getByLabel('View').selectOption({index})
        const shots=index===8?11:index===3||index===7?1:5
        for(let i=0;i<shots;i++){
          if(shots===5)await page.getByLabel('Lighting').selectOption({index:i})
          if(shots===11)await page.getByLabel('Threshold position').fill(String(i*10))
          await page.evaluate(()=>Promise.all([...document.images].map(img=>img.decode())))
          assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
        }
      }
    }
    console.log(width,'64 lighting and 22 doorway comparisons verified')
  }
  await page.goto(new URL('../tasks/evidence/FX_04/index.html',import.meta.url).href)
  for(const width of [390,1280]){
    await page.setViewportSize({width,height:800})
    for(const backend of ['WebGPU','WebGL2']){
      await page.getByLabel('Renderer').selectOption(backend)
      for(let index=0;index<13;index++){
        await page.getByLabel('View').selectOption({index})
        for(const step of index<6?['45']:['0','1','2']){
          await page.getByRole('slider').fill(step)
          await page.evaluate(()=>Promise.all([...document.images].map(img=>img.decode())))
          assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
        }
      }
    }
    console.log(width,'12 rain comparisons and 42 crossing and motion frames verified')
  }
}finally{await browser.close()}
