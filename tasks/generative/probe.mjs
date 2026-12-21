// Run from repository root. Read only, using the current checkout and existing dependencies.
import assert from 'node:assert/strict'
import {gzipSync} from 'node:zlib'
import {MeshStandardMaterial, Texture} from 'three/webgpu'
import {createServer} from 'vite'

const server = await createServer({
  server: {middlewareMode:true, watch:null, hmr:false, ws:false},
  optimizeDeps: {noDiscovery:true}
})
try {
  const {parcels} = await server.ssrLoadModule('/src/mercaderes/frontages.ts')
  const {marketBuildings} = await server.ssrLoadModule('/src/mercaderes/build.ts')
  const stone = new MeshStandardMaterial({
    map:new Texture(), normalMap:new Texture(), roughnessMap:new Texture()
  })
  function snapshot() {
    const {group, lights} = marketBuildings(stone)
    const meshes = []
    group.traverse(object => {
      if (!object.isMesh) return
      const {attributes, index} = object.geometry
      const buffers = {}
      for (const [key, attr] of Object.entries({...attributes, index})) {
        if (!attr) continue
        const a = attr.array
        buffers[key] = {
          type:a.constructor.name, size:attr.itemSize, normalized:attr.normalized,
          bytes:Buffer.from(new Uint8Array(a.buffer, a.byteOffset, a.byteLength))
        }
      }
      meshes.push(buffers)
    })
    return {meshes, lights:structuredClone(lights)}
  }
  const source = [...parcels]
  const json = JSON.stringify(source)
  const original = snapshot()
  try {
    parcels.splice(0, parcels.length, ...JSON.parse(json))
    assert.deepEqual(snapshot(), original)
    const lot = parcels.find(p => p.style==='display' && p.block===1 && p.side==='north')
    assert.ok(lot, 'Review the pilot address after any parcel edit')
    lot.seed += 1
    assert.notDeepEqual(snapshot().meshes, original.meshes, 'Fixture must respond to the pilot seed')
  } finally {
    parcels.splice(0, parcels.length, ...source)
  }
  const {meshes, lights} = original
  console.log(JSON.stringify({
    parcels:source.length, styles:new Set(source.map(p=>p.style)).size,
    jsonBytes:Buffer.byteLength(json), gzipBytes:gzipSync(json).length,
    meshes:meshes.length, lights:lights.length,
    bufferBytes:meshes.flatMap(Object.values).reduce((n,b)=>n+b.bytes.length,0),
    roundTrip:'identical', changedSeed:'different',
    pilot:source.find(p=>p.style==='display' && p.block===1 && p.side==='north')
  },null,2))
} finally {
  await server.close()
}
