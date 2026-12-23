"""Tools shared by the recipes of the street kit. Metres. x along the wall, y up, z into the street."""
import bpy
import json
import math
import sys
from pathlib import Path

out = Path(sys.argv[sys.argv.index('--')+1]).resolve()
bpy.ops.wm.read_factory_settings(use_empty=True)
parts = {}


def part(name, points, faces, smooth=False):
    """Let Blender check, triangulate and shade one part."""
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([(x, -z, y) for x, y, z in points], [], faces)
    if mesh.validate(verbose=False):
        raise ValueError(name+' has broken faces')
    mesh.shade_smooth() if smooth else mesh.shade_flat()
    mesh.update()
    mesh.calc_loop_triangles()
    seen, vertices, normals, indices = {}, [], [], []
    for tri in mesh.loop_triangles:
        for loop, normal in zip(tri.loops, tri.split_normals):
            v = mesh.vertices[mesh.loops[loop].vertex_index].co
            n = tuple(round(c, 3)+0. for c in normal)
            key = (round(v.x, 4)+0., round(v.z, 4)+0., round(-v.y, 4)+0., n[0], n[2], -n[1]+0.)
            if key not in seen:
                seen[key] = len(seen)
                vertices.extend(key[:3])
                normals.extend(key[3:])
            indices.append(seen[key])
    parts[name] = {'position': vertices, 'normal': normals, 'index': indices}


def turned(name, profile, sides, turn=0, smooth=False):
    """Stack of rings (y, half width). Four sides and a turn of 45° make a square."""
    grow = 1/math.cos(math.pi/sides) if sides == 4 else 1
    points = [(r*grow*math.sin(turn+2*math.pi*i/sides), y, r*grow*math.cos(turn+2*math.pi*i/sides))
              for y, r in profile for i in range(sides)]
    faces = [[k*sides+i, k*sides+(i+1) % sides, (k+1)*sides+(i+1) % sides, (k+1)*sides+i]
             for k in range(len(profile)-1) for i in range(sides)]
    part(name, points, faces, smooth)


def moulding(name, profile):
    """Profile (y, z) drawn along one metre, seen from the street side."""
    points = [(x, y, z) for y, z in profile for x in (0, 1)]
    part(name, points, [[2*k, 2*k+1, 2*k+3, 2*k+2] for k in range(len(profile)-1)])


def write():
    (out/'parts.json').write_text(json.dumps(parts, separators=(',', ':'), sort_keys=True))
    print('triangles', {k: len(v['index'])//3 for k, v in parts.items()})
