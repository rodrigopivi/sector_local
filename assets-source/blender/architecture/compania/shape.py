"""Tools shared by the recipes of La Compañía. Metres. x along the wall, y up, z into the street."""
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.geometry import tessellate_polygon

out = Path(sys.argv[sys.argv.index('--')+1]).resolve()
bpy.ops.wm.read_factory_settings(use_empty=True)
parts, places = {}, []
sin, cos, pi = math.sin, math.cos, math.pi


class Shape:
    def __init__(self):
        self.points, self.faces = [], []

    def add(self, points, faces):
        n = len(self.points)
        self.points += points
        self.faces += [[i+n for i in f] for f in faces]
        return self

    def save(self, name, material, smooth=False, lift=None):
        """Let Blender check and triangulate, then store millimetres."""
        if lift:
            self.points = [(x, lift(y), z) for x, y, z in self.points]
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.points, [], self.faces)
        if mesh.validate(verbose=False):
            raise ValueError(name+' has broken faces')
        mesh.calc_loop_triangles()
        seen, position, index = {}, [], []
        for tri in mesh.loop_triangles:
            corners = [tuple(round(c*1000) for c in mesh.vertices[i].co) for i in tri.vertices]
            a, b, c = map(Vector, corners)
            if (b-a).cross(c-a).length < 1:
                continue
            for key in corners:
                if key not in seen:
                    seen[key] = len(seen)
                    position.extend(key)
                index.append(seen[key])
        parts[name] = {'material': material, 'smooth': smooth, 'position': position, 'index': index}


def grid(shape, rows, closed=False):
    """Rows of equal length, each to the right along the wall, from low to high."""
    n = len(rows[0])
    shape.add([p for r in rows for p in r], [[k*n+i, k*n+(i+1) % n, (k+1)*n+(i+1) % n, (k+1)*n+i]
              for k in range(len(rows)-1) for i in range(n if closed else n-1)])


def box(s, x0, x1, y0, y1, z0, z1):
    s.add([(x, y, z) for y in (y0, y1) for x, z in ((x0, z0), (x0, z1), (x1, z1), (x1, z0))],
          [[1, 2, 6, 5], [0, 1, 5, 4], [2, 3, 7, 6], [4, 5, 6, 7], [3, 2, 1, 0]])


def plate(s, z, outline, *holes):
    """Flat wall facing the street, with openings."""
    loops = [[Vector((x, y, 0)) for x, y in loop] for loop in (outline, *holes)]
    flat = [(p.x, p.y, z) for loop in loops for p in loop]
    faces = []
    for a, b, c in tessellate_polygon(loops):
        A, B, C = flat[a], flat[b], flat[c]
        turn = (B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0])
        if abs(turn) > 1e-7:
            faces.append([a, b, c] if turn > 0 else [a, c, b])
    s.add(flat, faces)


def reveal(s, loop, z0, z1):
    """Sides of an opening given counterclockwise, from the face z1 in to z0."""
    n = len(loop)
    s.add([(x, y, z) for z in (z0, z1) for x, y in loop], [[i, n+i, n+(i+1) % n, (i+1) % n] for i in range(n)])


def rim(s, loop, z0, z1):
    """Outside edge of a slab."""
    n = len(loop)
    s.add([(x, y, z) for z in (z0, z1) for x, y in loop], [[i, (i+1) % n, n+(i+1) % n, n+i] for i in range(n)])


def arch(half, foot, spring, n=14, x=0):
    return [(x-half, foot), (x+half, foot)]+[(x+half*cos(pi*i/n), spring+half*sin(pi*i/n)) for i in range(n+1)]


def sweep(s, plan, profile, closed=False):
    """Moulding (y, out) carried round a plan (x, z), with mitred corners."""
    n, move = len(plan), []
    for i in range(n):
        normal = []
        for a, b in ((i-1, i), (i, i+1)):
            if closed or 0 <= a and b < n:
                (x0, z0), (x1, z1) = plan[a % n], plan[b % n]
                d = math.hypot(x1-x0, z1-z0)
                normal.append((-(z1-z0)/d, (x1-x0)/d))
        (ax, az), (bx, bz) = normal[0], normal[-1]
        k = 1+ax*bx+az*bz
        move.append(((ax+bx)/k, (az+bz)/k))
    grid(s, [[(x+o*mx, y, z+o*mz) for (x, z), (mx, mz) in zip(plan, move)] for y, o in profile], closed)


def teeth(s, plan, y0, y1, o0, o1, step, closed=False):
    """Row of small blocks under a cornice."""
    for (x0, z0), (x1, z1) in zip(plan, plan[1:]+plan[:1] if closed else plan[1:]):
        d = math.hypot(x1-x0, z1-z0)
        tx, tz = (x1-x0)/d, (z1-z0)/d
        n = int((d+2*o0)/step)
        for i in range(n):
            a = d/2+(i-(n-1)/2)*step
            c = [(a-step*.29, o0), (a+step*.29, o0), (a+step*.29, o1), (a-step*.29, o1)]
            c = [(x0+t*tx-o*tz, z0+t*tz+o*tx) for t, o in c]
            s.add([(x, y, z) for y in (y0, y1) for x, z in c], [[3, 2, 6, 7], [2, 1, 5, 6], [0, 3, 7, 4], [0, 1, 2, 3]])


def band(s, cx, cy, a0, a1, n, profile, caps=True):
    """Moulding (radius, z) carried round an arc. Angles from the top, to the right."""
    turn = [a0+(a1-a0)*i/n for i in range(n+1)]
    grid(s, [[(cx+r*sin(a), cy+r*cos(a), z) for a in turn] for r, z in profile])
    if caps:
        for a, flip in ((a0, 1), (a1, -1)):
            s.add([(cx+r*sin(a), cy+r*cos(a), z) for r, z in profile], [list(range(len(profile)))[::flip]])


def turned(name, profile, sides, material='dressed', smooth=False, turn=0., shift=None):
    s, grow = Shape(), 1/cos(pi/4) if sides == 4 else 1
    rows = []
    for k, (y, r) in enumerate(profile):
        row = []
        for i in range(sides):
            dy, dr, da = shift(k, i) if shift else (0, 0, 0)
            a = turn+da+2*pi*i/sides
            row.append(((r+dr)*grow*sin(a), y+dy, (r+dr)*grow*cos(a)))
        rows.append(row)
    grid(s, rows, True)
    s.save(name, material, smooth)


def put(name, x, y, z, sx=1, sy=None, sz=None):
    places.append([name, *(round(v, 4) for v in (x, y, z, sx, sx if sy is None else sy, sx if sz is None else sz))])


def mirror(plan):
    return plan+[(-x, z) for x, z in plan[::-1]]


def write(file):
    count = {k: len(v['index'])//3 for k, v in parts.items()}
    (out/file).write_text(json.dumps({'parts': parts, 'places': places}, separators=(',', ':'), sort_keys=True))
    placed = {p[0] for p in places}
    print('triangles', sum(n for k, n in count.items() if k not in placed)+sum(count[p[0]] for p in places), count)
