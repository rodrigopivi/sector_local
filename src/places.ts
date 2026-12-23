/**
 * CORE_33. Places that joined the ordinary game, each with an off switch for
 * comparison: ?jerusalen=off, ?interiors=off, ?north=off. The older shop study
 * (?pilot) keeps the map it was built for.
 */
export type Place='jerusalen'|'interiors'|'north'|'shop'
/** ENV_62. The textile shop on Mercaderes still needs ?shop. Make this true to open it for everyone, with ?shop=off to close it. */
export const shopByDefault=false
export function placeOn(place:Place,search=typeof location==='undefined'?'':location.search){
  const q=new URLSearchParams(search)
  return !q.has('pilot')&&q.get(place)!=='off'&&(place!=='shop'||shopByDefault||q.has('shop'))
}
