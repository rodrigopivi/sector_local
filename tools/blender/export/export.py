"""Trusted door study. Run via run.mjs in a fresh pinned Blender process."""
import json
from pathlib import Path
import runpy
import sys

import bpy

root = Path(__file__).resolve().parents[3]
out = Path(sys.argv[sys.argv.index("--") + 1])
# This fixed recipe checks the pinned interpreter, build, exporter and offline flags.
runpy.run_path(str(root / "tools/blender/bootstrap/door.py"))
contract = json.loads((root / "content/fixtures/dcc02/door.json").read_text())
objects = bpy.context.scene.objects

# Sentinels exercise selection and orphan filtering in every export.
bpy.ops.object.camera_add()
bpy.ops.object.light_add(type="POINT")
bpy.ops.mesh.primitive_cube_add()
bpy.context.object.name = "helper"
bpy.context.object.data.materials.append(bpy.data.materials.new("unused"))
bpy.ops.object.select_all(action="DESELECT")
for slot in contract["slots"]:
    obj = objects[slot["id"]]
    if obj.type != "MESH" or obj.parent or obj.matrix_world.to_3x3().determinant() <= 0:
        raise ValueError("Expected unparented positive mesh transform")
    obj.data.materials.clear()
    obj.data.materials.append(bpy.data.materials.new(slot["material"]))
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

# Bake mesh locations about the shared threshold. Keep sockets as named nodes.
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for socket in contract["sockets"]:
    obj = objects[socket["id"]]
    if obj.type != "EMPTY" or obj.parent:
        raise ValueError("Expected unparented socket")
    obj.select_set(True)

result = bpy.ops.export_scene.gltf(
    filepath=str(out / "door.glb"), export_format="GLB", use_selection=True,
    export_apply=True, export_yup=True, export_normals=True, export_texcoords=False,
    export_materials="EXPORT", export_cameras=False, export_lights=False,
    export_animations=False, export_extras=False, export_skins=False, export_morph=False,
)
if "FINISHED" not in result:
    raise RuntimeError("GLB export failed")
