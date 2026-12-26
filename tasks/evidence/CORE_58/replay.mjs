// Deliberate faults in a disposable browser. Neither is part of the normal count.
import assert from 'node:assert/strict'
import {mounts} from '../ENG_10/mounts.mjs'

const release='M01, fails while mounting'
const shown='M01, shown',left='M01, left in the middle'
const {backend,errors,cases}=await mounts({webgl:true,times:5,only:[shown,left,release],async probe(page,name){
  if(!name)await page.evaluate(()=>{
    const {residents,renderer}=__game
    residents.update=()=>false
    const drawn=o=>renderer._geometries.has(o)
    let mesh=residents.meshes.find(o=>o&&!drawn(o))
    // If all have drawn already, give one a fresh copy before the city snapshot.
    const cloned=!mesh
    if(cloned){
      mesh=residents.meshes.find(Boolean)
      mesh.geometry=mesh.geometry.clone()
    }
    mesh.visible=false
    window.lateMesh=mesh
    window.cloned=cloned
  })
  if(name===shown)console.log('City',await page.evaluate(()=>{
    const mesh=window.lateMesh
    if(__game.renderer._geometries.has(mesh))throw Error('already drawn')
    mesh.frustumCulled=false
    mesh.visible=true
    return {id:mesh.geometry.id,index:__game.residents.meshes.indexOf(mesh),cloned:window.cloned}
  }))
  if(name===left)await page.evaluate(()=>{
    const {scene,renderer}=__game
    window.registrations=[]
    const registry=renderer._geometries,init=registry.initGeometry
    registry.initGeometry=function(ro){
      const entry={geometry:ro.geometry,object:ro.object.name}
      window.registrations.push(entry)
      ro.geometry.addEventListener('dispose',()=>{entry.disposed=true})
      return init.call(this,ro)
    }
    function added({child}){
      if(child.name!=='Resident patrol')return
      const mesh=child.getObjectByName('patrol')
      scene.removeEventListener('childadded',added)
      mesh.geometry.dispose=function(){
        if(!renderer._geometries.has(mesh))throw Error('mission actor never drawn')
        window.held=this
        delete this.dispose
      }
    }
    scene.addEventListener('childadded',added)
  })
  if(name===release)console.log('Still registered',await page.evaluate(()=>{
    const live=window.registrations.filter(r=>!r.disposed).map(r=>[r.object,r.geometry.id])
    window.held.dispose()
    return live
  }))
}})
assert.equal(backend,'WebGL 2')
assert.deepEqual(errors,[])
console.log(JSON.stringify(cases,null,2))
assert.equal(cases[shown].shapes.raw,1)
assert.match(cases[shown].shapes.added[0].owner,/^crowd\[/)
assert.deepEqual(cases[shown].grew,{})
assert.deepEqual(cases[left].grew,{geometries:1})
assert.deepEqual(cases[release].grew,{geometries:-1})
