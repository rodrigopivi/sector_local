# Foliage runtime copies

## Leaf cluster

[leaf-cluster.png](leaf-cluster.png) is the 256 × 256 RGBA alpha mask of overlapping leaves used by the broadleaf tree crowns in `src/gardens.ts` through `src/leafTexture.ts`. It is a byte-for-byte copy of [QA_12 leaf A](../../../tasks/evidence/QA_12/images/leaf-A-6a8aae00fb41.png).

| Property | Value |
| --- | --- |
| File SHA-256 | `2a4f2779e2b9ed1deaca37d2eacd6fb3cbf41f9829aad06aa9699beb8f4153ab` |
| Decoded RGBA SHA-256 | `6a8aae00fb412c86bb969ba3d8694bde6ee90a6e4440732ff67dd2cdfaccb8d1` |
| Size | 46,791 bytes, 8-bit RGBA, non-interlaced, no colour chunks (decoded as sRGB) |
| Rows | top row first, as Canvas 2D `getImageData` returns them; the texture keeps `flipY` |
| Alpha | straight (not premultiplied); 32,310 transparent, 31,041 opaque and 2,185 partial texels |

### Provenance

The source is the project's own procedural drawing: 2,250 grey ellipses from a linear congruential generator with seed 48, drawn with Canvas 2D in `leafCluster()` of `src/gardens.ts`. It arrived with the project baseline commit `9377c1f` and was unchanged through `0ce3e26`. Chrome 159.0.8154.59 on an Apple M4 Max (ANGLE Metal) rasterized it on a WebGL 2 page during QA_12 (Iris), and the harness saved the canvas with `toDataURL('image/png')`. The image is original project work and contains no third-party material. Its licence follows the project code; the repository declares none yet.

### Verify

```sh
node tools/check-leaf-texture.mjs
shasum -a 256 assets/runtime/foliage/leaf-cluster.png tasks/evidence/QA_12/images/leaf-A-6a8aae00fb41.png
```

The first command decodes the file, checks both hashes, compares it texel by texel with the archived A, B and software rasters and exits 1 on any mismatch. The drawing itself is kept in `tools/check-leaf-texture.mjs` (`drawLeafCanvas`) for comparison only. Redrawing it does not reproduce this file reliably: that variation is the reason for the fixed copy.
