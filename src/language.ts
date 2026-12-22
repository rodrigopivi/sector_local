export type Language='es'|'en'

export function language():Language {
  return typeof document!=='undefined'&&document.documentElement.lang==='en'?'en':'es'
}

export function setLanguage(value:Language){
  document.documentElement.lang=value
  document.dispatchEvent(new Event('game-language'))
}

// The city UI lives for the lifetime of its document.
export function localize(draw:(english:boolean)=>void){
  const update=()=>draw(language()==='en')
  update()
  document.addEventListener('game-language',update)
}

export function text(es:string,en:string){
  return language()==='en'?en:es
}
