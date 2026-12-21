# GEN_03 • Local pack compiler

Base 4acb08b, reservation 2957b97. Node 22.19.0 with native TypeScript stripping. Run from the repository root. Pick a fresh output directory for each compilation.

```sh
mkdir -p qa-output/GEN_03
node tools/generative/check.mjs arequipa content/fixtures/gen01/mercaderes.json
node tools/generative/compile.mjs delta content/fixtures/gen01/delta.json qa-output/GEN_03/harbor
node --test tests/gen_01.test.mjs tests/gen_03.test.mjs
python3 tasks/dispatch.py scope GEN_03
python3 tasks/check.py
GNM_INPUT=qa-output/GEN_25 GNM_PYTHON=qa-output/GEN_25/venv/bin/python npm test
```

## Consumer contract

- Host selects a city independently. The CLI uses [test inventories](../../../content/fixtures/gen03/cities.json) for the two GEN_01 fixtures. These include no production grants. GEN_12 supplies actual city bindings, confirmed world placement and installed handlers. Never derive the policy from untrusted content.
- Pass the original JSON text and trusted CityPolicy to [validatePack](../../../src/generative/validate.ts) in both authoring and runtime. Parsing an object upstream would lose duplicate keys. It checks v1 schema and generator versions, shape, IDs, ownership, mission traversal, INTERACT availability, city grants and registered or approved sources. It returns a frozen pack sorted by ID and object key. Dialogue and step arrays retain their order. The schema walker covers only the closed v1 vocabulary. Review its keyword support on schema changes.
- On a PackError, retain the active scene. The CLI adds file, object path and field to the original JSON Pointer, code and detail on stderr. Document or I/O errors can refer to the root. Failure exits nonzero. Both commands return the manifest on stdout on success. Compilation stages pack.json, resources.json and verified bytes in a temporary sibling and renames once. Use one writer per target and a stable local source tree.
- Registered entries use city, kind, key, version and variant. Local entries require a host-approved path, kind, version, variant, license, credit and SHA-256 of pre-reviewed bytes. Recorded voices and clips also require consent. Supported bindings are WebP material, GLB outfit and Ogg or MP3 audio. Opaque binaries stay disabled. No local assets are granted by default. The compiler checks exact bytes and refuses links, but does no decoding or rights investigation. Host approval requires independent format, content and rights review.
- Pilot safeguards chosen here are 1 MiB per JSON input and normalized document, nesting to 32, 8 MiB per file and 32 MiB total unique file bytes. Registered assets are excluded from that byte count. GEN_04 owns transforms. GEN_05 must check actual availability, verify local bytes against host approvals again, prepare adapters before activation and unwind failures. No scene is activated by validation.

## Results

- 48/48 focused tests passed. All 39 mutations were rejected with expected codes and original pointers in fresh check and compile processes. No invalid output was published. Successful check left the directory unchanged. Reversed independent declarations produced identical pack and manifest bytes in a second process. Mercaderes measured 2,593 + 484 bytes and Delta 2,345 + 467. Each requires three registered resources.
- Additional checks cover undeclared grants, unavailable handlers, duplicate parcel use, escaped keys, oversized inputs, missing or altered files, symlinks, audio consent, existing targets and frozen output.
- Compared a Vite build of 4acb08b in scratch against the combined build using unchanged asset and reference inputs. All 31 files matched byte for byte with diff -qr. No visual changes or new runtime costs in this build. No physical-device measurements.
- TypeScript, build, scope and board checks passed. npm test with the existing offline fixture passed 592/593. The WebGPU debug overlay timed out at tests/debug.test.mjs line 365 waiting for 20 frames within 30 seconds. The unchanged test passed alone in 21.1 seconds with `node --test --test-concurrency=1 --test-name-pattern='on default renderer' tests/debug.test.mjs`. WebGL 2 and the bicycle checks passed in the full run.
