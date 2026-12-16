import type { ItemId, Light, Objective, SealId, SealState } from '../progression'

// Spanish labels for the development menu only.
export const OBJECTIVES:Readonly<Record<Objective,string>>={
  'find-vendor':'Buscar al librero','take-manuscript':'Recibir el manuscrito',
  'find-seals':'Buscar los sellos','solve-organ':'Resolver el enigma del órgano',
  'escape-cathedral':'Salir de la Catedral',
  'take-revolver':'Tomar el revólver','clear-wave-1':'Superar la oleada 1','clear-wave-2':'Superar la oleada 2',
  'clear-wave-3':'Superar la oleada 3','enter-crack':'Entrar en la grieta',
  'clear-corridors':'Despejar los corredores','enter-chamber':'Entrar en la cámara',
  'break-seals':'Romper los sellos','defeat-boss':'Derrotar al líder','reach-surface':'Volver a la plaza',
  'credits':'Créditos',
}
export const ITEM_LABELS:Readonly<Record<ItemId,string>>={manuscript:'manuscrito',revolver:'revólver',shotgun:'escopeta',flashlight:'linterna'}
export const SEAL_LABELS:Readonly<Record<SealId,string>>={fountain:'Pileta',arcades:'Portales',cathedral:'Catedral'}
export const SEAL_STATES:Readonly<Record<SealState,string>>={hidden:'oculto',held:'en mano',broken:'roto'}
export const LIGHTS:Readonly<Record<Light,string>>={sunrise:'amanecer',morning:'mañana',afternoon:'tarde',dusk:'anochecer',eruption:'erupción',tunnel:'túnel',dawn:'alba'}
export const PLACEMENT_REASONS={
  'below-ground':'Túneles sin construir (ENV_09). Solo cambia el estado, sin traslado.',
  'blocked':'Punto dentro de un colisionador. Sin traslado.',
  'off-floor':'Altura distinta del suelo transitable. Sin traslado.',
  'invalid':'Coordenadas no válidas. Sin traslado.',
} as const
