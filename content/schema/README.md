# Sector Zone pilot pack v1

[Draft 2020-12 schema](pack.v1.schema.json) · [Readonly authoring types](../../src/generative/contracts.ts) · [Mercaderes](../fixtures/gen01/mercaderes.json) · [Synthetic harbor](../fixtures/gen01/delta.json)

The author supplies a single UTF-8 JSON document. The envelope plus catalog is the city manifest for this pilot. No JS, imports, expressions or callbacks are authorable. Do not execute a structurally valid pack. Before preparing any resources, GEN_03 must check the document, references, permissions, inventory and budgets against the chosen city and runtime. The example coordinates are test data. GEN_02 owns placement evidence and GEN_12 owns the first playable binding.

## Change policy

Edit [define.mjs](define.mjs) and run `node content/schema/define.mjs` at the repository root. Commit both generated files together. Run `node --test tests/gen_01.test.mjs` and `npm run typecheck`. The TypeScript types describe structure and literal choices. Only validation can establish numeric bounds, valid IDs, reachability and runtime support. Use type-only imports. No game code loads fixtures.

The schema and generator versions must both equal 1. The content revision is a positive unsigned 32-bit integer. Reject other formats, unknown fields, duplicate JSON keys, coercion, unsupported capability requests and future versions before activation. Preserve the last good scene on error. Version changes require old fixtures and explicit migration or rejection. No implicit upgrades.

## Names and limits

- IDs are case-sensitive ASCII strings of 1–64 characters beginning with a lowercase letter. Continue with lowercase letters or digits. A dot, hyphen or underscore may separate nonempty groups. Treat every ID as opaque. A dot never implies ownership. Resolve within one pack. Qualify cached entries by city, pack and revision. Use maps, never property traversal.
- The catalog declares the player and default follow camera, up to 128 resources, 1–256 anchors, up to 32 factions and 32 climates and 1–64 pilot flags. Register catalog declarations, 1–128 records and dialogue line IDs in one namespace before following references. Reject the second declaration at its ID. Step IDs are local to one mission. Shared library keys identify explicitly installed entries and do not add declarations.
- Seeds range from 0 to 4294967295 inclusive. Zero, false, absent and null are distinct. GEN_04 owns the versioned deterministic streams and test vectors. Include world seed, pack ID, record ID, feature and optional seed. Never use iteration index. Sort independent declarations by ID for canonical output. Preserve authored line and step order.
- The only required capability in v1 is INTERACT. New objective families require a versioned shape, a handler and tests. The list of capabilities represents requirements and grants no authority.

## Coordinates and ownership

All numbers are finite. World X/Z are within ±10,000 metres and Y within ±500 metres. Local coordinates have the same numerical limits. Y is up. At yaw zero forward is −Z. Yaw is in radians from −π through π. Transform a local offset by the owner's Y rotation and translation. For owner yaw a, X adds cos(a)x + sin(a)z and Z adds −sin(a)x + cos(a)z. Compose yaw then normalize. Ground mode `sample` samples world ground at the transformed X/Z and adds authored y once. Mode `absolute` uses y in the declared frame without sampling. Horizontal clearance radius is 0–10 metres. Visual, collision and interaction consumers share one resolved position.

World anchors have no owner. A local anchor names a frontage, resident or bicycle. Its owner references another anchor. Check the entire ownership graph for missing, mistyped and recursive references, even when declarations follow their consumers. GEN_04 resolves parent first. GEN_06–08 register adapters for their own records. The city owns world anchors. The session owns temporary instances. Placement and actor anchors follow their owners through updates and expire with them.

| Kind | References and behavior |
|---|---|
| frontage | One display at a city parcel anchor, with a material ID and stock seed. Replace the matching slot once. Width, street geometry and collision remain with the city builder. |
| resident | Adult with a seed, placement anchor, outfit and voice IDs. Resolve compatibility before fitting. Keep the actor's ID stable through retries. |
| bicycle | Decorative step frame with wire basket or none, six-digit hex paint and rideable fixed to false. Never add to the ride registry. |
| camera | OTS looks at a declared anchor. Vertical FOV 25–90 degrees. Blend 0–3 seconds. Fallback references the catalog follow rig. GEN_09 acquires the camera temporarily and restores input and rig on every exit. |
| dialogue | 1–32 ordered lines with player or resident speaker. Require nonblank Spanish and English, each 1–280 Unicode code points. Optional gesture is nod or wave. A clip references a declared local audio resource. GEN_10 advances subtitles even if playback fails. Missing translations fail authoring. |
| mission | 2–32 steps structurally. The v1 runner accepts only the four-step greeting below. Its sole terminal reward references a declared pilot flag. |

## Resources

Each resource has an ID, kind, positive uint32 version, variant ID and exactly one source. Registered keys resolve through the trusted city adapter or an allowed shared library. Local paths are relative to the pack root under assets/, at most 160 characters. The schema restricts extensions and path segments. GEN_03 also checks canonical containment, file type, actual bytes, availability, licensing and voice consent. Require a license (1–80 characters) and attribution (1–256) for local files. Both must be nonblank. Registered entries inherit provenance from their registry. No URL fetches, traversal or arbitrary module loading.

GEN_05 stages a candidate session. Acquire shared resources by resolved immutable library or city key, version and variant. Commit once after all required preparation succeeds. On cancellation or failure, settle pending loads and release only this attempt's handles. Borrowed resources belong to the registry. Dispose owned resources once, after their last user releases them.

## Events and activation

GEN_11 starts at the declared step ID. Follow next IDs, reject cycles, missing exits and unreachable steps. The pilot requires exactly one of each step below in this traversal order. A non-null weatherOverride must first resolve to a declared climate. Even a valid climate override is unsupported by the pilot. Null inherits the active weather.

1. Enter the anchor named by triggerZone. The enter target must match it.
2. Interact with the designated resident. Start the referenced camera shot and dialogue.
3. Accept dialogueComplete only for that dialogue and the active attempt. An intentional skip counts once.
4. Finish once, committing the flag and pilot checkpoint together. Never grant production items or campaign progress.

Runtime events carry city, pack, mission, attempt, current step, event name and target ID. Only trusted adapters emit them. Ignore stale attempts, wrong speakers, wrong targets and repeated completions. Cancel mid-line without reward, restore the prior camera and return to interaction. Denied storage falls back to memory. The pack cannot request arbitrary effects, combat or writes.

## Diagnostics

Use the input file, JSON Pointer into the original document, error code and actionable detail. Report missing fields at the expected path, references at their use, a cycle at its closing edge and unreachable steps at the first unreachable ID. [Negative fixtures](../fixtures/gen01/invalid.json) are independent single-field sets on a fresh copy of Mercaderes. Apply value at path, including adding an unknown field when absent. Use the expected pointer in `at` when supplied, otherwise use `path`. Only schema cases should fail structural validation. The test oracle exercises this corpus and is separate from the production compiler.
