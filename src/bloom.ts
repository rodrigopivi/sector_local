import { NodeMaterial, QuadMesh, RendererUtils, Vector2, type Node, type NodeBuilder, type NodeFrame, type RenderTarget } from 'three/webgpu'
import { nodeObject } from 'three/tsl'
import BloomNode from 'three/addons/tsl/display/BloomNode.js'

type Blur=NodeMaterial&{colorTexture:{value:unknown},direction:{value:Vector2},invSize:{value:Vector2}}
/** The parts of Three r180's BloomNode that its declarations leave out. */
type Parts={
  _nMips:number,_renderTargetBright:RenderTarget,_renderTargetsHorizontal:RenderTarget[],_renderTargetsVertical:RenderTarget[]
  _separableBlurMaterials:Blur[],_highPassFilterMaterial:NodeMaterial,_compositeMaterial:NodeMaterial
  _getSeparableBlurMaterial(builder:NodeBuilder,kernelRadius:number):Blur
}
const kernels=[6,10,14,18,22],size=new Vector2(),quad=new QuadMesh()
let state:ReturnType<typeof RendererUtils.resetRendererState>

/**
 * Three r180's bloom with a blur material per direction instead of one per mip.
 *
 * The stock pass gives each material two textures in turn, every frame. Each
 * change makes r180's Sampler add a dispose listener that it cannot remove, so
 * memory and the cost of the next change grow for as long as the page is open.
 * Here every material keeps its texture. Three r181 fixed the listener, so this
 * file can go when the project moves to it.
 */
class SteadyBloomNode extends BloomNode{
  private down:Blur[]=[]
  static override get type(){return 'SteadyBloomNode'}
  private get parts(){return this as unknown as Parts}

  setup(builder:NodeBuilder){
    const p=this.parts
    for(const old of [...p._separableBlurMaterials,...this.down])old.dispose()
    p._separableBlurMaterials.length=0
    const output=super.setup(builder) as Node
    if(p._nMips!==kernels.length)throw Error('Three changed its bloom levels')
    this.down=kernels.map(k=>p._getSeparableBlurMaterial(builder,k))
    let input=p._renderTargetBright
    p._separableBlurMaterials.forEach((across,i)=>{
      const down=this.down[i]!
      across.colorTexture.value=input.texture
      across.direction.value=new Vector2(1,0)
      down.colorTexture.value=p._renderTargetsHorizontal[i]!.texture
      down.direction.value=new Vector2(0,1)
      down.invSize.value=across.invSize.value
      input=p._renderTargetsVertical[i]!
    })
    return output
  }

  updateBefore(frame:NodeFrame){
    const p=this.parts,renderer=frame.renderer!
    state=RendererUtils.resetRendererState(renderer,state)
    renderer.getDrawingBufferSize(size)
    this.setSize(size.width,size.height)
    const draw=(material:NodeMaterial,target:RenderTarget)=>{
      quad.material=material
      renderer.setRenderTarget(target)
      quad.render(renderer)
    }
    draw(p._highPassFilterMaterial,p._renderTargetBright)
    for(let i=0;i<p._nMips;i++){
      draw(p._separableBlurMaterials[i]!,p._renderTargetsHorizontal[i]!)
      draw(this.down[i]!,p._renderTargetsVertical[i]!)
    }
    draw(p._compositeMaterial,p._renderTargetsHorizontal[0]!)
    RendererUtils.restoreRendererState(renderer,state)
  }
}

export const bloom=(node:Node,strength?:number,radius?:number,threshold?:number)=>
  nodeObject(new SteadyBloomNode(nodeObject(node),strength,radius,threshold))
