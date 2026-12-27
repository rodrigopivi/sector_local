"""One indexed mesh per linked Blender data block, plus aisle-local translations."""
import base64
import json
import struct
import sys
from pathlib import Path

import bpy


def encode(raw):
    return base64.b64encode(raw).decode('ascii')


def shape(mesh):
    mesh.calc_loop_triangles()
    corners = mesh.corner_normals
    vertices, indices = {}, bytearray()
    for tri in mesh.loop_triangles:
        face = []
        for loop in tri.loops:
            x, y, z = mesh.vertices[mesh.loops[loop].vertex_index].co
            a, b, c = corners[loop].vector
            point = tuple(round(q*10000) for q in (x, z, -y))
            normal = tuple(round(q*127) for q in (a, c, -b))
            face.append(vertices.setdefault(struct.pack('<iiibbb', *point, *normal), len(vertices)))
        if len(set(face)) == 3:
            indices.extend(struct.pack('<HHH', *face))
    if not indices:
        raise ValueError(mesh.name)
    return dict(batch=mesh['batch'], rgb=mesh['rgb'], shine=mesh['shine'],
                corners=encode(b''.join(vertices)), index=encode(indices), places=[])


def export(path):
    parts = {}
    for obj in sorted(bpy.context.scene.objects, key=lambda o: o.name):
        if obj.type != 'MESH':
            continue
        if obj.modifiers or obj.parent or not obj.matrix_world.to_3x3().is_identity:
            raise ValueError(f'Apply modifiers, rotation and scale before exporting {obj.name}')
        mesh = obj.data
        if mesh not in parts:
            parts[mesh] = shape(mesh)
        x, y, z = obj.location
        parts[mesh]['places'].extend(round(v*10000) for v in (x, z, -y))
    path.write_text('[\n'+',\n'.join(json.dumps(p, separators=(',', ':')) for p in parts.values())+'\n]\n')
    print('Nave:', len(parts), 'linked meshes,', len(bpy.context.scene.objects), 'pieces')


if __name__ == '__main__':
    # Run after opening a .blend with auto-execution disabled.
    export(Path(sys.argv[sys.argv.index('--')+1]) / 'nave.json')
