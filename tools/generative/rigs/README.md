# Rig map v1

A rig map describes one skeleton so that authored motion can move between bodies. It is offline tooling: the game does not load it. GEN_41 reads it to compile clips.

- `rigmap.mjs`: version, roles, validation and stable JSON.
- `retarget.mjs`: reference pose transfer.
- `export.mjs`: writes `content/fixtures/gen39` from the shipped skeletons. Use `--check` to compare without writing.
- `study.mjs`: measurements and drawings.

## Conventions

| Topic | Rule |
|---|---|
| Units and axes | Metres, right-handed, Y up, facing −Z. The character's left is −X. |
| Rotations | Quaternions in `x, y, z, w` order, unit length, relative to the parent. |
| Zero pose | With identity rotations every limb hangs along −Y. Both shipped rigs already pose this way. |
| Limits | Degrees per axis, read in three.js `XYZ` Euler order. Positive X swings a limb forward. Elbows bend positive and knees negative. |
| Scale | One uniform factor on the root, from 0.5 to 1.5. Every joint scale is 1. |
| Order | Parents come before children. |

## Two sets of transforms

- `bind` is the pose the mesh was skinned in. Resident limbs point along the MakeHuman A-pose, so their bind rotations are not identity.
- `neutral` is the zero pose. Clip rotations are relative to this, never to `bind`.

`neutral` rotations are always identity, limbs hang straight down, and both sets share the same joint offsets apart from the hips. The validator enforces this.

Use `bind` only to build inverse bind matrices.

## Who owns what

| Channel | Owner |
|---|---|
| Root translation and yaw | Navigation. A clip never contains the root, and a pose that does is refused. |
| Root scale | The body: stature / 1.75 m for residents, 1 for the player. |
| Hips position and all joint rotations | The clip, in the root frame before scale. |
| Helper joints (`drivenBy`) | The character's own code, such as the player's knee caps, hair and cords. |

The current runtime also scales the resident chest by up to 1% for breathing. That stays outside the contract.

## Joints

Required: `root`, `hips`, `chest`, `head`, and per side `thigh`, `shin`, `foot`, `arm`, `elbow`. `arm` is the shoulder joint and `elbow` carries the forearm.

| Optional | If the target lacks it |
|---|---|
| `neck` | Its turn is folded into the head, which keeps its orientation |
| `hand`, `fingers`, `toes` | Dropped and reported |

Neither shipped rig has any optional joint. The neck attachment is the `head` joint's own frame. GEN_27 and GEN_46 should attach there.

## Transfer

1. Copy trunk, head and arm rotations.
2. Scale hips height above the ankle, and foot travel, by leg reach.
3. Solve each leg so the ankle meets its scaled target. The foot keeps its orientation and the knee keeps its plane.

`measure()` reports `rootSpeedRatio`. Navigation must move the target at the source speed times this ratio, or planted feet slide.

## Errors

`RigError` has a `code`, `source` file and JSON pointer `at`. The message reads `file#/joints/5/parent: detail`. An unknown version is refused before anything else is read.
