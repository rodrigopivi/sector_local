// Decides which sun shadow layers to draw again while the camera moves.
// A layer that is kept stays right for everything inside the box it was drawn
// for. Boxes are in light space, where z grows toward the sun.
export type Box={x0:number,x1:number,y0:number,y1:number,z0:number,z1:number}
export type Cover={x:number,y:number,half:number,top:number,depth:number}

// Longest life of a kept layer in moving frames, so passing cars do not leave
// their shadows behind for long. The nearest layer holds the player's own
// shadow and is drawn in every one.
export const phoneLife:readonly number[]=[1,8,30]
// CORE_46. A computer shows people and cars farther out, so their shadows may lag less.
export const life:readonly number[]=[1,2,4]
// A caster this far above the view, toward the sun, must still be in the map.
const above=130

export function covers({x,y,half,top,depth}:Cover,b:Box){
  return b.x0>=x-half && b.x1<=x+half && b.y0>=y-half && b.y1<=y+half && b.z1<=top-above && b.z0>=top-depth
}

export function shadowHold(){
  let held:(Cover&{age:number,behind:boolean})[]=[]
  return {
    // Every layer has just been drawn, or has to be.
    reset(){held=[]},
    // The view stands still and every layer has caught up with it.
    rested(layers:number){
      for(let i=0;i<layers;i++)if(held[i]?.behind!==false)return false
      return true
    },
    // This layer lacks something. Draw it again in the next frame.
    forget(i:number){delete held[i]},
    drawn(i:number,cover:Cover){held[i]={...cover,age:0,behind:false}},
    pick(moving:boolean,boxes:Box[],life=phoneLife){
      const draw:number[]=[]
      let aged:number|undefined
      boxes.forEach((box,i)=>{
        const layer=held[i]
        if(!layer)return void draw.push(i)
        if(moving){layer.age++;layer.behind=true}
        const limit=life[i]??life.at(-1)!
        if(moving&&i===0 || !covers(layer,box))draw.push(i)
        // Once the camera stops, each layer catches up with the last view.
        else if(layer.behind && (!moving || layer.age>=limit)){
          if(aged===undefined || layer.age/limit>held[aged]!.age/(life[aged]??life.at(-1)!))aged=i
        }
      })
      // At most one layer a frame is drawn for its age alone.
      if(aged!==undefined && !draw.some(i=>i>0))draw.push(aged)
      return draw
    },
  }
}
