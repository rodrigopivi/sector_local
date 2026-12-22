# Blender exchange v1

Run `node tools/blender/contract/demo.mjs` from the root. It prints the
runtime-facing projection of the [door fixture](../../../content/fixtures/dcc02/door.json).
This is a contract example. The game does not import it. DCC_03 must validate real
GLB files before publication. The door.geometry.json measurement control is test-only.

## Input and trust

Call `compileEntry(utf8Bytes, installation)` once per asset variant. Supply the
installer's own Maps, never maps supplied by an authored pack.

- **assets** maps the reviewed SHA-256 of the exact manifest bytes to a stable
  {key, asset, variant, version} record. Pin one digest per released revision.
  Whitespace changes require review too. Increment version for changed exports.
  Never approve by hashing an incoming file and automatically adding its digest.
- **inputs** maps vetted local relative names to bytes, including the recipe.
  The caller controls file access and containment. The validator performs no
  filesystem lookup, network request, script execution or registration.
- **materials** maps slot references to reviewed GEN_05 city or library material keys.
  The demonstration uses stand-ins for wood and brass. Only these bindings use
  the existing ResourceKey type. The separate asset key does not introduce a
  geometry kind into the GEN_03 pack schema.

Use unique JSON field names. V1 consumes standard JSON.parse output and checks
record IDs for uniqueness within each manifest. A release catalog must enforce
cross-manifest uniqueness. Use the same opaque ID syntax as pack v1.
No extension fields are allowed. Numbers for counts and revisions are positive uint32.

| Field | Meaning |
|---|---|
| schemaVersion, asset, variant, version | Format 1, stable asset ID, variant ID and export revision |
| author | Source commit, recipe path and SHA-256, pinned toolchain identity. Offline only |
| rights | Nonblank license identifier and credit. Approval of rights is a human review step |
| files | Local file IDs, paths, byte lengths and raw SHA-256 digests |
| slots | Stable slot IDs and installed material references |
| lods | Ordered near to far. Each has a draw file ID, local min/max XYZ, slot IDs, triangles and draw count |
| budget | Maximum total file bytes including diagnostics, triangles and draws per active LOD |
| proxy | Optional separate file ID for diagnostic review. Never attached to the city or drawn |
| sockets, origin, space, forward | Shared by all LODs. Threshold at local zero, engine metres, forward [0,0,-1] |

The result separates author, diagnostic and shipping. Store only the shipping projection
with approved draw files. Its sha256 identifies the reviewed input manifest. Each file
has its own digest. Verification of declared mesh counts, materials, bounds, sockets,
winding, dependencies and actual screen cost belongs to the exporter and review steps.
The tests use synthetic bytes for alternate LOD and proxy references.

## Coordinates

Bake approved mesh transforms relative to the threshold. Reject mirrored or ambiguous
scale and strip authoring parents before packaging. Convert Blender metres, Z up,
+Y facing to engine (x,z,−y) once. When the exporter already converts axes, compare
readback directly. Reorder min and max after negation. V1 accepts only baked engine
space, with a single city parent. No nested transform, scale or matrix is accepted.

Call `place(shipping, {position, yaw})` with a city-sampled absolute threshold
position and right-handed Y yaw in radians within [−π,π]. Rotate local points by
(x cos a + z sin a, y, −x sin a + z cos a), then translate them. Rotate directions
without translation. The city owns terrain, stairs, clearance, collision and interaction.
