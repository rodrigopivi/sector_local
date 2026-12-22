"""Trusted offline fixture. Blender metres, +Y forward, Z up."""
import json
import platform
import sys
from pathlib import Path

import bpy
import io_scene_gltf2
from mathutils import Vector


def check_runtime():
    app = bpy.app
    runtime = {
        "platform": sys.platform,
        "machine": platform.machine(),
        "blender": ".".join(map(str, app.version)),
        "build": app.build_hash.decode(),
        "python": platform.python_version(),
        "gltf": io_scene_gltf2.get_version_string(),
    }
    expected = json.loads(Path(__file__).with_name("pin.json").read_text())["runtime"]
    if runtime != expected:
        raise RuntimeError(f"Bundled tool mismatch: {runtime}, expected {expected}")
    if not app.background or app.online_access or bpy.context.preferences.filepaths.use_scripts_auto_execute:
        raise RuntimeError("Expected offline background mode with auto-execution disabled")
    return runtime


def box(name, center, dimensions):
    bpy.ops.mesh.primitive_cube_add(size=1, location=center)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = dimensions
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)


def make_door():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    units = bpy.context.scene.unit_settings
    units.system = "METRIC"
    units.scale_length = 1
    box("leaf", (0, 0, 1.2), (1.2, 0.08, 2.4))
    box("handle", (0.48, 0.08, 1.05), (0.12, 0.08, 0.04))
    for name, point in [("threshold", (0, 0, 0)), ("hinge", (-0.6, 0, 1.2))]:
        bpy.ops.object.empty_add(type="PLAIN_AXES", location=point)
        bpy.context.object.name = name
    bpy.context.view_layer.update()


def report():
    objects = {}
    for obj in bpy.context.scene.objects:
        if obj.type == "EMPTY":
            objects[obj.name] = [round(v, 6) for v in obj.matrix_world.translation]
        else:
            corners = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
            objects[obj.name] = [[round(f(axis), 6) for axis in zip(*corners)] for f in (min, max)]
    return {"metresPerUnit": bpy.context.scene.unit_settings.scale_length,
            "forward": [0, 1, 0], "objects": objects}


args = sys.argv[sys.argv.index("--") + 1:]
out = Path(args[0])
runtime = check_runtime()
if args[1:] == ["fail-probe"]:
    raise RuntimeError("Intentional DCC_01 failure")
make_door()
geometry = report()
if geometry["objects"]["leaf"] != [[-0.6, -0.04, 0], [0.6, 0.04, 2.4]]:
    raise RuntimeError("Unexpected door dimensions")
if "FINISHED" not in bpy.ops.wm.save_as_mainfile(filepath=str(out / "door.blend")):
    raise RuntimeError("Door save failed")
(out / "report.json").write_text(json.dumps(dict(runtime=runtime, **geometry), sort_keys=True, indent=2) + "\n")
