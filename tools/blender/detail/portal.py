"""Offline DCC_05. Project-original geometry, metres from the raised sill."""
import bpy
import json
import math
from pathlib import Path

p = json.loads(Path("content/fixtures/dcc05/portal.json").read_text())
out = Path("qa-output/DCC_05").resolve()
out.mkdir(parents=True, exist_ok=True)
r = p["radius"]
spring = p["height"] - r


def point(x, y, z):
    return x, -z, y  # glTF Y up, +Z faces the street


def prism(loop, back, front, material="stone"):
    # CCW profile seen from the street
    area2 = sum(x*v-y*u for (x,y),(u,v) in zip(loop, loop[1:]+loop[:1]))
    if area2 <= 0 or front <= back:
        raise ValueError("Inverted prism")
    verts, faces = parts[material]
    a = len(verts)
    n = len(loop)
    b = a + n
    for z in (back, front):
        verts.extend(point(x, y, z) for x, y in loop)
    faces.extend([list(reversed(range(a, b))), list(range(b, b+n))])
    for i in range(n):
        j = (i+1) % n
        faces.append([a+i, a+j, b+j, b+i])


def box(x, y, w, h, back, front, material="stone"):
    prism([(x+dx*w/2, y+dy*h/2) for dx, dy in
           [(-1,-1), (1,-1), (1,1), (-1,1)]], back, front, material)


def build(level, count):
    def arc(radius):
        return [(radius*math.cos(i*math.pi/count),
                 spring+radius*math.sin(i*math.pi/count)) for i in range(count+1)]

    prism([(-r,0), (r,0)] + arc(r), -.40, -.24, "wood")
    prism(arc(r)[::-1] + [(r,6.22), (-r,6.22)], -.41, .17)
    for side in [-1,1]:
        box(side*3.24, 3.11, 3.24, 6.22, -.41, .185)
        for x in p["columns"]:
            box(side*x, 2.83, .38, 5.66, .18, .56)
            for y in [.21,5.57]:
                if x == p["columns"][0]:
                    box(side*x, y, .69, .32, .02, .715)
                elif x == p["columns"][1]:
                    box(side*4.72, y, 1.15, .32, .02, .715)
            if level == "near":
                for dx in [-.17,.17]:
                    box(side*x+dx, 2.97, .07, 5, .55, .59)
        for y in [.55,1.52,2.5]:
            box(side*.82, y, 1.57, .06, -.24, -.14, "iron")
        if level == "near":
            for j in range(8):
                box(side*(j+.5)*r/8, spring/2, r/8-.006, spring, -.24, -.21, "wood")
            box(side*.27, 1.52, .105, .22, -.14, -.105, "iron")
        for w, h, t, z in [(3.26,2,.2,.3),(2.93,1.76,.08,.17)]:
            box_y = 6.59
            prism([(side*x,box_y+y) for x,y in
                   [(0,h-t),(w,0),(w,t),(0,h)]][::side], -.1, z)
    rings = [(r,2,.42)] if level == "distant" else [(r,1.71,.35),(1.71,1.93,.28),(1.93,2,.42)]
    for inner, outer, front in rings:
        prism(arc(outer)+arc(inner)[::-1], .15, front)
        for side in [-1,1]:
            box(side*(inner+outer)/2,spring/2,outer-inner,spring,.15,front)
    box(0,6.19,10.96,.82,-.24,.72)
    if level == "near":
        for y in [5.9,6.34]:
            box(0,y,10.74,.1,.71,.75)


palette = {"stone":(.55,.25,.14,1), "wood":(.17,.074,.035,1), "iron":(.04,.04,.04,1)}
for level, count in p["segments"].items():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    parts = {name:([],[]) for name in palette}
    build(level, count)
    for name, (vertices, faces) in parts.items():
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(vertices, [], faces)
        mesh.update()
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        mat = bpy.data.materials.new(name)
        mat.diffuse_color = palette[name]
        mesh.materials.append(mat)
    for name, coords in p["sockets"].items():
        obj = bpy.data.objects.new(name, None)
        obj.location = point(*coords)
        bpy.context.collection.objects.link(obj)
    result = bpy.ops.export_scene.gltf(filepath=str(out / (level+".glb")), export_format="GLB",
        export_yup=True, export_normals=True, export_texcoords=False, export_animations=False)
    if "FINISHED" not in result:
        raise RuntimeError(level)
