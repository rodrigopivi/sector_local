"""DCC_06. Tools for the house parts. Metres. x along the wall, y up, z into the street.

Each part is one mesh for one material. Every corner keeps a shade: how much of the
sky it sees past the rest of the part. The game multiplies it by the tint of the copy.
"""
import base64
import json
import math
import struct
import sys
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).resolve().parent))
from shared import out  # noqa: E402  (also empties the scene)

pieces = {}
STEP = 5000  # positions are whole fifths of a millimetre
FRONT = (0, 0, 1)
RAYS = []
for _i in range(48):
    _z = 1-(2*_i+1)/48
    _a = _i*math.pi*(3-math.sqrt(5))
    RAYS.append(Vector((math.sqrt(1-_z*_z)*math.cos(_a), math.sqrt(1-_z*_z)*math.sin(_a), _z)))


def cross(a, b):
    return (a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0])


class Mesh:
    def __init__(self):
        self.points, self.faces, self.dim = [], [], {}

    def add(self, points, faces, look=None, dim=1.):
        """look turns the whole group so that, on balance, it faces that way. dim darkens it."""
        if look:
            total = 0
            for f in faces:
                for i in range(1, len(f)-1):
                    a, b, c = points[f[0]], points[f[i]], points[f[i+1]]
                    n = cross([q-p for p, q in zip(a, b)], [q-p for p, q in zip(a, c)])
                    total += sum(p*q for p, q in zip(n, look))
            if total < 0:
                faces = [f[::-1] for f in faces]
        n = len(self.points)
        if dim != 1:
            self.dim.update({len(self.faces)+i: dim for i in range(len(faces))})
        self.points += [tuple(p) for p in points]
        self.faces += [[i+n for i in f] for f in faces]

    def rows(self, rows, look=FRONT):
        """Skin between lines of points."""
        w = len(rows[0])
        self.add([p for r in rows for p in r], [[k*w+i, k*w+i+1, k*w+w+i+1, k*w+w+i] for k in range(len(rows)-1) for i in range(w-1)], look)

    def box(self, x0, x1, y0, y1, z0, z1, sides='ftblr'):
        """f front, k back, t top, b bottom, l left, r right."""
        p = [(x, y, z) for z in (z0, z1) for y in (y0, y1) for x in (x0, x1)]
        face = {'f': [4, 5, 7, 6], 'k': [1, 0, 2, 3], 't': [6, 7, 3, 2], 'b': [0, 1, 5, 4], 'l': [0, 4, 6, 2], 'r': [5, 1, 3, 7]}
        self.add(p, [face[s] for s in sides])

    def prism(self, outline, z0, z1, skip=()):
        """Flat stone. The outline runs anticlockwise seen from the street."""
        n = len(outline)
        self.add([(x, y, z1) for x, y in outline]+[(x, y, z0) for x, y in outline],
                 [list(range(n))]+[[i, n+i, n+(i+1) % n, (i+1) % n] for i in range(n) if i not in skip])

    def wrap(self, profile, x0, x1, back=0., bottom=False, top=True, behind=False):
        """Moulding (y, depth) round the front and both ends of a block. behind closes its back."""
        base = profile[0][1]
        p = [q for y, d in profile for q in [(x0-d+base, y, back), (x0-d+base, y, d), (x1+d-base, y, d), (x1+d-base, y, back)]]
        m = len(profile)
        self.add(p, [[4*k+i, 4*k+i+1, 4*k+5+i, 4*k+4+i] for k in range(m-1) for i in range(3)]
                 + ([[4*k+3, 4*k, 4*k+4, 4*k+7] for k in range(m-1)] if behind else [])
                 + ([[4*m-4+i for i in range(4)]] if top else [])+([[3, 2, 1, 0]] if bottom else []))

    def run(self, profile, x0=0., x1=3., ends=True):
        """Moulding (y, depth) along the wall, 3 m long: the stone texture repeats after 3 m. Its two ends are closed down to the wall."""
        n = len(profile)
        self.add([(x, y, z) for y, z in profile for x in (x0, x1)], [[2*k, 2*k+1, 2*k+3, 2*k+2] for k in range(n-1)])
        if ends:
            for x, s in ((x0, 1), (x1, -1)):
                self.add([(x, y, z) for y, z in profile], [list(range(n))], (-s, 0, 0))

    def ribbon(self, line, width, high, z=0., closed=False, place=None, look=FRONT, back=False, flat=False):
        """Iron strap with a ridge, along a line in the plane of the wall. flat: no ridge, for tight scrolls."""
        n = len(line)
        rows = []
        for i in range(n):
            a = line[(i-1) % n] if closed or i else line[0]
            b = line[(i+1) % n] if closed or i < n-1 else line[-1]
            dx, dy = b[0]-a[0], b[1]-a[1]
            size = math.hypot(dx, dy) or 1
            x, y = line[i]
            nx, ny = -dy/size*width/2, dx/size*width/2
            rows.append([(x+nx, y+ny, z+high), (x-nx, y-ny, z+high)] if flat else [(x+nx, y+ny, z), (x, y, z+high), (x-nx, y-ny, z)]+([(x+nx, y+ny, z)] if back else []))
        if closed:
            rows.append(rows[0])
        if place:
            rows = [[place(*p) for p in r] for r in rows]
        w = len(rows[0])
        points = [p for r in rows for p in r]
        faces = [[k*w+i, k*w+i+1, k*w+w+i+1, k*w+w+i] for k in range(len(rows)-1) for i in range(w-1)]
        if flat:
            # On the inside of a tight curl a strap folds over. Turn each half of a step by itself.
            n = len(self.points)
            self.points += [tuple(p) for p in points]
            for f in faces:
                for t in (f[:3], [f[0], f[2], f[3]]):
                    p, q, r = (points[i] for i in t)
                    turn = sum(i*j for i, j in zip(cross([j-i for i, j in zip(p, q)], [j-i for i, j in zip(p, r)]), look))
                    if abs(turn) > 1e-9:
                        self.faces.append([i+n for i in (t if turn > 0 else t[::-1])])
        elif back:
            # Judge the way it faces by the ridge alone, then turn the back with it.
            probe = Mesh()
            probe.add(points, [f for j, f in enumerate(faces) if j % (w-1) < 2])
            total = 0
            for f in probe.faces:
                a, b, c = (points[f[k]] for k in (0, 1, 2))
                total += sum(p*q for p, q in zip(cross([q-p for p, q in zip(a, b)], [q-p for p, q in zip(a, c)]), look))
            self.add(points, [f[::-1] for f in faces] if total < 0 else faces)
        else:
            self.add(points, faces, look)

    def bar(self, a, b, width, z=0., place=None, look=FRONT):
        """Straight iron bar with three sides, open at the ends."""
        self.ribbon([a, b], width, width*.9, z, place=place, look=look, back=True)

    def diamond(self, x, y, w, h, z, thick=.008):
        self.add([(x-w, y, z), (x, y-h, z), (x+w, y, z), (x, y+h, z), (x, y, z+thick)], [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]], FRONT)

    def panel(self, outline, steps, fill=True):
        """Board with a moulded edge. steps are (inset, z). The outline is anticlockwise."""
        rings = [[(x, y, z) for x, y in inset(outline, d)] for d, z in steps]
        n = len(outline)
        self.add([p for r in rings for p in r], [[n*k+i, n*k+(i+1) % n, n*k+n+(i+1) % n, n*k+n+i] for k in range(len(rings)-1) for i in range(n)]
                 + ([[len(rings)*n-n+i for i in range(n)]] if fill else []))

    def turned(self, profile, sides, x=0., z=0., turn=0.):
        """Stack of rings (y, half width), as from a lathe."""
        grow = 1/math.cos(math.pi/sides) if sides == 4 else 1
        ring = [turn+(math.pi/4 if sides == 4 else 0)+2*math.pi*i/sides for i in range(sides)]
        p = [(x+r*grow*math.sin(a), y, z+r*grow*math.cos(a)) for y, r in profile for a in ring]
        self.add(p, [[k*sides+i, k*sides+(i+1) % sides, (k+1)*sides+(i+1) % sides, (k+1)*sides+i] for k in range(len(profile)-1) for i in range(sides)])

    def mirrored(self, other):
        """The other mesh and its mirror image."""
        for points, turn in ((other.points, 1), ([(-x, y, z) for x, y, z in other.points], -1)):
            for i, d in other.dim.items():
                self.dim[len(self.faces)+i] = d
            self.add(points, [f[::turn] for f in other.faces])


def inset(outline, d):
    """Move every side of an anticlockwise outline inwards by d."""
    if not d:
        return list(outline)
    n, moved = len(outline), []
    for i in range(n):
        (ax, ay), (x, y), (bx, by) = outline[i-1], outline[i], outline[(i+1) % n]
        u, v = (x-ax, y-ay), (bx-x, by-y)
        lu, lv = math.hypot(*u), math.hypot(*v)
        p, q = (-u[1]/lu, u[0]/lu), (-v[1]/lv, v[0]/lv)
        k = d/max(.3, 1+p[0]*q[0]+p[1]*q[1])
        moved.append((x+(p[0]+q[0])*k, y+(p[1]+q[1])*k))
    return moved


def rect(x0, x1, y0, y1):
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


def arc(cx, cy, r, a0, a1, n, ry=None):
    """Points on a circle. Angles in degrees, anticlockwise from +x."""
    return [(cx+r*math.cos(math.radians(a0+(a1-a0)*i/n)), cy+(ry or r)*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)]


def spiral(cx, cy, r0, r1, a0, a1, n):
    return [(cx+(r0+(r1-r0)*i/n)*math.cos(math.radians(a0+(a1-a0)*i/n)), cy+(r0+(r1-r0)*i/n)*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)]


def curve(points, cuts=2):
    """Smooth line through the points (Catmull-Rom)."""
    p = [points[0], *points, points[-1]]
    line = []
    for i in range(1, len(p)-2):
        a, b, c, d = p[i-1:i+3]
        for j in range(cuts):
            t = j/cuts
            line.append(tuple(.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t**3) for k in (0, 1)))
    return [*line, tuple(points[-1])]


def part(name, mesh, smooth=0, relief=False, reach=.3):
    """Let Blender check, triangulate and shade one part.

    smooth: edges flatter than this many degrees are rounded.
    relief: tilted edges get the sky above and the street below, as in DCC_15.
    """
    data = bpy.data.meshes.new(name)
    data.from_pydata([(x, -z, y) for x, y, z in mesh.points], [], mesh.faces)
    if data.validate(verbose=False):
        raise ValueError(name+' has broken faces')
    if smooth:
        data.shade_smooth()
        data.set_sharp_from_angle(angle=math.radians(smooth))
    else:
        data.shade_flat()
    data.update()
    data.calc_loop_triangles()
    tree = BVHTree.FromPolygons([v.co for v in data.vertices], [tuple(t.vertices) for t in data.loop_triangles])
    seen, position, normals, shades, index = {}, [], [], [], []
    for tri in data.loop_triangles:
        if tri.area < 1e-8:
            continue
        for loop, normal in zip(tri.loops, tri.split_normals):
            v = data.vertices[data.loops[loop].vertex_index].co
            p = tuple(round(c*STEP) for c in (v.x, v.z, -v.y))
            n = tuple(round(c*127) for c in (normal[0], normal[2], -normal[1]))
            dim = mesh.dim.get(tri.polygon_index, 1)
            if (p, n, dim) not in seen:
                seen[p, n, dim] = len(seen)
                position.extend(p)
                normals.extend(n)
                up = Vector(normal).normalized()
                # Start a little inside the face so that a neighbour's edge does not count.
                start = v+up*.004+(tri.center-v)*.02
                rays = [d for d in RAYS if d.dot(up) > .15]
                clear = sum(tree.ray_cast(start, d, reach)[0] is None for d in rays)/len(rays)
                tone = .42+.58*clear
                if relief and up.y > -.9:
                    tone *= .76+.42*up.z
                shades.append(max(0, min(255, round(tone*dim*235))))
            index.append(seen[p, n, dim])
    if max(map(abs, position)) > 32767 or len(shades) > 65535:
        raise ValueError(name+' does not fit the packed numbers')
    pieces[name] = {'vertices': len(shades), 'triangles': len(index)//3,
                    'position': pack('h', position), 'normal': pack('b', normals), 'shade': pack('B', shades), 'index': pack('H', index)}


def pack(kind, numbers):
    return base64.b64encode(struct.pack('<%d%s' % (len(numbers), kind), *numbers)).decode()


def write():
    (out/'parts.json').write_text(json.dumps(pieces, separators=(',', ':'), sort_keys=True)+'\n')
    print('triangles', {k: v['triangles'] for k, v in pieces.items()})
