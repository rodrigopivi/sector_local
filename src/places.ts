/**
 * CORE_33. Places that joined the ordinary game, each with an off switch for
 * comparison: ?jerusalen=off, ?interiors=off, ?north=off. The older shop study
 * (?pilot) keeps the map it was built for.
 */
export type Place='jerusalen'|'interiors'|'north'
export function placeOn(place:Place,search=typeof location==='undefined'?'':location.search){
  const q=new URLSearchParams(search)
  return !q.has('pilot')&&q.get(place)!=='off'
}
