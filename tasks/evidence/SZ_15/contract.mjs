// Offline design probe. The caller supplies a trusted registration, never a module path.
import assert from 'node:assert/strict'
const id = value => typeof value === 'string' && value.length<=64 && /^[a-z][a-z0-9]*(?:[._-][a-z0-9]+)*$/.test(value)
function fields(value,keys){
  assert.ok(value && typeof value==='object' && !Array.isArray(value))
  assert.deepEqual(Object.keys(value).sort(),keys.split(' ').sort())
}
function unique(keys,valid=id){
  assert.ok(Array.isArray(keys) && keys.every(valid))
  assert.equal(new Set(keys).size,keys.length,'duplicate ID')
}
function freeze(value){
  if(value && typeof value==='object'){
    for(const child of Object.values(value))freeze(child)
    Object.freeze(value)
  }
  return value
}
export function bind(input,installed){
  const m=structuredClone(input)
  fields(m,'schemaVersion cityId revision frame spawn anchors parcels climates factions capabilities resources variants')
  assert.equal(m.schemaVersion,1)
  assert.ok(id(m.cityId) && id(m.frame))
  assert.equal(m.cityId,installed.policy.cityId)
  assert.equal(m.frame,installed.frame)
  assert.ok(Number.isSafeInteger(m.revision) && m.revision>0)
  assert.equal(m.revision,installed.revision)
  const {policy}=installed
  unique(policy.resources.map(r=>r.source.key))
  for(const [field,allowed] of Object.entries({
    climates:policy.climates,factions:policy.factions,capabilities:policy.capabilities,
    parcels:policy.world,resources:policy.resources.map(r=>r.source.key)
  })){
    unique(m[field],field==='capabilities'?k=>typeof k==='string' && /^[A-Z][A-Z0-9_]*$/.test(k):id)
    for(const k of m[field])assert.ok(allowed.includes(k),'unregistered '+field+' '+k)
  }
  assert.ok(m.climates.length)
  unique(m.anchors.map(a=>a.id))
  const points=new Map()
  for(const a of m.anchors){
    fields(a,'id x z')
    assert.ok(Number.isFinite(a.x) && Number.isFinite(a.z))
    assert.ok(Math.abs(a.x)<=10000 && Math.abs(a.z)<=10000)
    const y=installed.ground(a.x,a.z)
    assert.ok(Number.isFinite(y) && Math.abs(y)<=500,'unmapped ground')
    points.set(a.id,freeze({...a,y}))
  }
  assert.ok(points.has(m.spawn),'missing spawn')
  assert.ok(Array.isArray(m.variants))
  unique(m.variants.map(v=>v.id))
  for(const v of m.variants){
    fields(v,'id pack revision')
    assert.ok(id(v.pack) && Number.isSafeInteger(v.revision) && v.revision>0)
    assert.deepEqual(installed.variants.get(v.id),[v.pack,v.revision])
  }
  const effective=freeze(structuredClone({...policy,world:m.parcels,climates:m.climates,
    factions:m.factions,capabilities:m.capabilities,
    resources:policy.resources.filter(r=>m.resources.includes(r.source.key))}))
  return Object.freeze({
    manifest:freeze(m),policy:effective,
    point(key){
      assert.ok(points.has(key),'unknown anchor')
      return points.get(key)
    },
    variant(key){
      const v=m.variants.find(v=>v.id===key)
      assert.ok(v,'unknown variant')
      return v
    }
  })
}
