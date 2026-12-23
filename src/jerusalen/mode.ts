/** ENV_69. Opt in with ?play&jerusalen. The ordinary map keeps its closed ends. */
export const opened=(()=>{
  if(typeof location==='undefined')return false
  const q=new URLSearchParams(location.search)
  return q.has('jerusalen')&&!q.has('campaign')&&!q.has('pilot')
})()
/** Mapped corner of the SUNAT block on Mercaderes. The closed map has it 3.7 m further west. */
export const sunatCorner=193.5
