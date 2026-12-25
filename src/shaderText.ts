import {
  InstancedInterleavedBuffer, InstancedMesh, InstanceNode, InterleavedBufferAttribute, BufferGeometry, Node, NodeBuilder, NodeMaterialObserver, StaticDrawUsage,
  type BufferAttribute, type Object3D, type WebGPURenderer,
} from 'three/webgpu'
import {attribute,mat4} from 'three/tsl'

// CORE_48. Three r180 takes about a quarter of the start to write shader text. This file makes it write the same text sooner, and
// once for all instanced objects of a material instead of once for each. Check it again before another version of Three.

// 1. Bookkeeping. Three searches whole lists and runs patterns over names of types for every step of every material.
type Builder={nodes:object[],sequentialNodes:object[],known?:Set<object>,ordered?:Set<object>,setHashNode(node:object,hash:string):void}
const builder=NodeBuilder.prototype as unknown as Record<string,(this:Builder,...rest:never[])=>unknown>
builder.addNode=function(node:{getHash(b:Builder):string}){
  const known=this.known??=new Set(this.nodes)
  if(known.has(node))return
  known.add(node)
  this.nodes.push(node)
  this.setHashNode(node,node.getHash(this))
}
builder.addSequentialNode=function(node:object){
  const ordered=this.ordered??=new Set(this.sequentialNodes)
  if(ordered.has(node))return
  ordered.add(node)
  this.sequentialNodes.push(node)
}
// These depend on the name of the type and nothing else.
for(const name of ['getTypeLength','isMatrix','isVector','getComponentType']){
  const ask=builder[name]!,answers=new Map<unknown,unknown>()
  builder[name]=function(type:never){
    let answer=answers.get(type)
    if(answer===undefined)answers.set(type,answer=ask.call(this,type))
    return answer
  }
}
// The same nodes in the same order, as a list instead of a generator that makes an object for each.
Object.assign(Node.prototype,{getChildren(this:Record<string,unknown>){
  const children:unknown[]=[],take=(v:unknown)=>{if((v as {isNode?:boolean}|null)?.isNode===true)children.push(v)}
  for(const name of Object.getOwnPropertyNames(this)){
    if(name.startsWith('_'))continue
    const value=this[name] as object|null
    if(!value||typeof value!=='object'&&typeof value!=='function')continue
    if(Array.isArray(value))value.forEach(take)
    else if((value as {isNode?:boolean}).isNode===true)children.push(value)
    else if(Object.getPrototypeOf(value)===Object.prototype)for(const key in value)if(!key.startsWith('_'))take((value as Record<string,unknown>)[key])
  }
  return children
}})

// 2. Instances. Three puts the transforms of an instanced mesh into the nodes of its material, so each mesh needs its own text.
// As attributes of the shape they are found by name, and one text serves every mesh.
const COLUMNS=['instanceX','instanceY','instanceZ','instanceW'] as const
const TINT='instanceTint'
const setup=InstanceNode.prototype.setup
InstanceNode.prototype.setup=function(this:InstanceNode&{instanceMatrixNode:Node|null,instanceColorNode:Node|null},b){
  const shape=(b as unknown as {geometry?:BufferGeometry|null}).geometry
  if(shape?.hasAttribute(COLUMNS[0])){
    this.instanceMatrixNode??=(mat4 as (...columns:unknown[])=>Node)(...COLUMNS.map(name=>attribute(name,'vec4')))
    if(shape.hasAttribute(TINT))this.instanceColorNode??=attribute(TINT,'vec3')
  }
  return setup.call(this,b)
}
/** Let the still instanced meshes below root share the text of their materials. Returns how many do. */
export function shareInstances(root:Object3D){
  let shared=0
  root.traverse(mesh=>{
    if(!(mesh instanceof InstancedMesh)||!mesh.instanceMatrix.count)return
    const {instanceMatrix:from,instanceColor}=mesh
    if(from.usage!==StaticDrawUsage||instanceColor&&instanceColor.usage!==StaticDrawUsage||mesh.morphTexture||mesh.geometry.hasAttribute(COLUMNS[0]))return
    const old=mesh.geometry,shape=new BufferGeometry()
    // Several meshes may use one shape. The copy has the same buffers, and its own transforms.
    shape.name=old.name
    shape.setIndex(old.index)
    for(const [name,a] of Object.entries(old.attributes))shape.setAttribute(name,a as BufferAttribute)
    shape.groups=old.groups
    shape.drawRange=old.drawRange
    shape.boundingBox=old.boundingBox
    shape.boundingSphere=old.boundingSphere
    shape.userData=old.userData
    const columns=new InstancedInterleavedBuffer(from.array as Float32Array,16,1)
    // Whoever changes a transform tells the mesh, as before.
    Object.defineProperty(columns,'version',{get:()=>from.version})
    COLUMNS.forEach((name,i)=>{
      const column=Object.assign(new InterleavedBufferAttribute(columns,4,i*4),{id:columns.uuid+i})
      // Three looks here for changes.
      Object.defineProperty(column,'version',{get:()=>from.version})
      shape.setAttribute(name,column)
    })
    if(instanceColor)shape.setAttribute(TINT,instanceColor)
    mesh.geometry=shape
    // Three tells instanced meshes apart by this name when it looks for a text. With another shape the mesh is on its own again.
    const own=mesh.uuid
    Object.defineProperty(mesh,'uuid',{configurable:true,get(){return this.geometry===shape?'instances':own}})
    shared++
  })
  return shared
}

// In each picture Three hands new values to the first object of a text, and to the others only if they have changed. It overlooks the
// strength of the light of the sky, so when the time of day changed some objects kept the light of before.
type Watch={getRenderObjectData(item:object):{sky?:number}}
const equals=NodeMaterialObserver.prototype.equals
NodeMaterialObserver.prototype.equals=function(this:NodeMaterialObserver,...rest){
  const same=equals.apply(this,rest),item=rest[0] as unknown as {scene:{environmentIntensity:number}}
  const data=(this as unknown as Watch).getRenderObjectData(item),sky=item.scene.environmentIntensity
  if(data.sky===sky)return same
  data.sky=sky
  return false
}

// 3. Three remembers the version of each attribute but compares it with the id. They differ, so it listed the attributes of every
// object anew in every frame.
type Item={attributesId:Record<string,unknown>|null,attributes:unknown,geometry:BufferGeometry,getAttributes():unknown}
export function rememberAttributes(renderer:WebGPURenderer){
  const objects=(renderer as unknown as {_objects?:{createRenderObject(...rest:unknown[]):Item}})._objects
  if(!objects)return
  const create=objects.createRenderObject
  objects.createRenderObject=function(...rest){
    const item=create.apply(this,rest),type=Object.getPrototypeOf(item) as Item&{remembers?:boolean}
    if(!type.remembers){
      type.remembers=true
      const list=type.getAttributes
      type.getAttributes=function(this:Item){
        if(this.attributes!==null)return this.attributes
        const attributes=list.call(this),ids=this.attributesId!
        // Without an id a change could go unseen: those are listed anew, as before.
        for(const name in ids)ids[name]=(this.geometry.getAttribute(name) as {id?:unknown}).id??NaN
        return attributes
      }
    }
    return item
  }
}
