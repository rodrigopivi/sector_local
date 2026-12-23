import {placeOn} from '../places'

/**
 * GEO_08, CORE_33. The generated houses are part of the ordinary game.
 * ?north=off leaves them out. ?north=study or control starts among them, with
 * key N to compare them with the houses they replaced.
 */
export function northMode(){
  if(!placeOn('north'))return
  return comparing()??'study'
}
/** Set only when someone asks to compare the two versions. */
export function comparing(){
  if(typeof location==='undefined')return
  const q=new URLSearchParams(location.search),mode=q.get('north')
  if(!q.has('campaign')&&!q.has('pilot')&&(mode==='study'||mode==='control'))return mode
}
/** South kerb of Moral, clear of the cars, facing two generated houses. */
export const northEntry={x:16,z:-182.8}
