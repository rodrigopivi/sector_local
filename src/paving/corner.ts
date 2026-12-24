/** Two distances from a kerb onto a sidewalk as one, with the kerbs meeting in a curve. */
export const rounded=(a:number,b:number,radius:number)=>a>0&&b>0&&a<radius&&b<radius?radius-Math.hypot(radius-a,radius-b):Math.min(a,b)
