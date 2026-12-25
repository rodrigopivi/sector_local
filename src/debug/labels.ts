// Spanish labels for the development menu only.
export const PLACEMENT_REASONS={
  'below-ground':'Punto bajo el suelo construido. Sin traslado.',
  'blocked':'Punto dentro de un colisionador. Sin traslado.',
  'off-floor':'Altura distinta del suelo transitable. Sin traslado.',
  'invalid':'Coordenadas no válidas. Sin traslado.',
} as const
export const EDIT_REASONS:Readonly<Record<string,string>>={
  lamp:'Se apoya en un farol, que decide su sitio.',
  outside:'Fuera de su plaza.',
  paving:'Una rueda queda fuera del pavimento.',
  obstacle:'Toca un obstáculo.',
  bicycle:'Toca otra bicicleta.',
  away:'No está en su sitio: la usaste para pasear.',
  stale:'La definición cambió desde que se hizo este parche.',
}
