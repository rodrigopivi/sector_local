/**
 * CORE_33. Places that joined the ordinary game, each with an off switch for
 * comparison: ?jerusalen=off, ?interiors=off, ?north=off, ?shop=off, ?ugarte=off (ENV_72),
 * ?zela=off (ENV_73), ?moran=off (ENV_74), ?grau=off (ENV_75),
 * ?graueste=off (ENV_76), ?chili=off (ENV_77),
 * ?villalba=off (ENV_80), ?bolivar=off (ENV_81),
 * ?ugarteoeste=off (ENV_82), ?moraloeste=off (ENV_83), ?agustin=off (ENV_84), ?cruzverde=off (ENV_85), ?bolognesi=off (ENV_86), ?marinasur=off (ENV_87). The older shop study
 * (?pilot) keeps the map it was built for.
 */
export type Place='jerusalen'|'interiors'|'north'|'shop'|'ugarte'|'zela'|'moran'|'grau'|'graueste'|'chili'|'villalba'|'bolivar'|'ugarteoeste'|'moraloeste'|'agustin'|'cruzverde'|'bolognesi'|'marinasur'
/** ENV_62, CORE_33. The textile shop on Mercaderes is open for everyone. ?shop=off closes it. */
export const shopByDefault=true
export function placeOn(place:Place,search=typeof location==='undefined'?'':location.search){
  const q=new URLSearchParams(search)
  return !q.has('pilot')&&q.get(place)!=='off'&&(place!=='shop'||shopByDefault||q.has('shop'))
}
