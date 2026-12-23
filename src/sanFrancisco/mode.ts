// The review link cannot change mission or encounter geometry.
export function portalMode(){
  if(typeof location==='undefined')return
  const q=new URLSearchParams(location.search),mode=q.get('portal')
  if(!q.has('campaign')&&!q.has('pilot')&&(mode==='study'||mode==='control'))return mode
}

/** DCC_20. The church before the Blender model. The portal study was made for that one and needs it. */
export function oldLook(){
  if(portalMode())return true
  return typeof location!=='undefined'&&new URLSearchParams(location.search).get('sanfrancisco')==='old'
}
