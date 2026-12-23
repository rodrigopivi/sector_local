/** GEO_08. Opt in with ?play&north=study, or north=control to start on today's houses. */
export function northMode(){
  if(typeof location==='undefined')return
  const q=new URLSearchParams(location.search),mode=q.get('north')
  if(!q.has('campaign')&&!q.has('pilot')&&(mode==='study'||mode==='control'))return mode
}
/** South kerb of Moral, clear of the cars, facing two generated houses. */
export const northEntry={x:16,z:-182.8}
