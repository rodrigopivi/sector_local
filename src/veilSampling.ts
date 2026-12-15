import type { DataTexture } from 'three/webgpu'

// FX_06: the falling sheet samples only its two finest levels.
//
// QA_17 found that limiting the veil to levels 0–1 removed the transient
// changes seen with the full trilinear chain, while keeping more detail than
// base-only sampling. Three.js r180 has no per-texture LOD clamp, but it does
// support explicit mip chains: with `texture.mipmaps` set, both backends
// allocate exactly that many levels (WebGL 2 texStorage2D, WebGPU
// mipLevelCount), upload them and skip mipmap generation. A trilinear filter
// then interpolates between level 0 and level 1 and clamps at level 1 for any
// coarser footprint, the same effective sampling as TEXTURE_MAX_LOD=1 in
// QA_17. Level 1 is a 2×2 box average, rounded half up, of the RGBA8 texels
// (no colour-space conversion or premultiplication, like the GPU generator).
//
// To revert, set VEIL_LEVELS to 0: the texture keeps three's generated chain.
export const VEIL_LEVELS = 2

export interface Level { data: Uint8Array, width: number, height: number }

// Halve an RGBA8 level with a 2×2 box filter. Odd or unit sides reuse the
// last texel, so the averaged count stays 4, 2 or 1.
export function halveLevel({ data, width, height }: Level): Level {
  const w = Math.max(1, width >> 1), h = Math.max(1, height >> 1), out = new Uint8Array(w * h * 4)
  const sx = width > 1 ? 2 : 1, sy = height > 1 ? 2 : 1, n = sx * sy
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 4; c++) {
    let sum = 0
    for (let j = 0; j < sy; j++) for (let i = 0; i < sx; i++) sum += data[((y * sy + j) * width + x * sx + i) * 4 + c]!
    out[(y * w + x) * 4 + c] = Math.floor((sum + (n >> 1)) / n)
  }
  return { data: out, width: w, height: h }
}

// The first `levels` levels of the chain, level 0 being the input itself.
export function mipChain(base: Level, levels: number): Level[] {
  const chain = [base]
  while (chain.length < levels && (chain.at(-1)!.width > 1 || chain.at(-1)!.height > 1)) chain.push(halveLevel(chain.at(-1)!))
  return chain
}

// Give an RGBA8 DataTexture an explicit chain of `levels` levels. Filters,
// wraps and the image are left as they are. levels <= 0 leaves the texture
// unchanged, with generated mipmaps.
export function limitLevels(map: DataTexture, levels = VEIL_LEVELS) {
  if (levels <= 0) return map
  const { data, width, height } = map.image as Level
  map.mipmaps = mipChain({ data, width, height }, levels)
  map.generateMipmaps = false
  map.needsUpdate = true
  return map
}
