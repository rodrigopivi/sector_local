"""DCC_16. The outside of La Compañía, after the photographs in references/compania.

Original geometry. The photographs are not used as textures. Sizes are read off
front.jpg (41 px to the metre) and portal.jpg (94.5 px to the metre). They are estimates.

Metres. x to the right seen from General Morán, y up, z towards the street.
x 0 is the axis of the main door and z 0 the face of the front wall.
Everything on a "field" is carved in reality and flat here.

Run by tools/blender/compania/build.mjs.
"""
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


# Heights of the portal were first read as if everything lay on the wall. Parts that stand
# out look higher from the street. Left as read, right corrected with front.jpg.
heights = [(0, 0), (1.5, 1.5), (5.36, 5.02), (7.1, 6.47), (7.55, 7.0), (10.72, 10.4), (12.33, 11.9), (14.6, 14.9), (15.1, 15.65)]


def lift(y):
    for (a, b), (c, d) in zip(heights, heights[1:]):
        if y <= c:
            return b+(y-a)*(d-b)/(c-a)
    return y+.55


class Shape:
    def __init__(self):
        self.points, self.faces = [], []

    def add(self, points, faces):
        n = len(self.points)
        self.points += points
        self.faces += [[i+n for i in f] for f in faces]
        return self

    def save(self, name, material, smooth=False, portal=False):
        """Let Blender check and triangulate, then store millimetres."""
        if portal:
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


# Columns. Plain above, carved on the lower third: zigzags below, a spiral above.
def zigzag(k, i):
    return (.055*(1 if i % 2 else -1), 0, 0) if 1 < k < 14 else (0, 0, 0)


turned('column-low', [(0, .29), (.12, .29)]+[(.2+.1*k, .235 if k % 2 else .2) for k in range(12)]+[(1.36, .28), (1.46, .28)], 12, shift=zigzag)
turned('column-low-shaft', [(1.46, .225), (3.28, .2)], 12, smooth=True)
turned('column-high', [(0, .25), (.1, .25)]+[(.16+.135*k, .185) for k in range(8)]+[(1.16, .235), (1.28, .235)], 15,
       shift=lambda k, i: (0, .028 if i % 3 == 0 else -.012, .24*(k-1)) if 1 < k < 10 else (0, 0, .24*min(max(k-1, 0), 9)))
turned('column-high-shaft', [(1.28, .185), (2.64, .165)], 12, smooth=True)
# Two rows of leaves under a square plate. The leaves are plain.
turned('capital', [(0, .2), (.03, .24), (.06, .2), (.24, .245), (.25, .21), (.42, .28), (.43, .25)], 8, turn=pi/8)
s = Shape()
box(s, -.29, .29, .43, .53, -.29, .29)
s.save('capital-plate', 'dressed')

# Pinnacles and bases.
turned('pinnacle', [(0, .3), (.1, .3), (.14, .2), (.3, .11), (.62, .1), (.64, .17), (.72, .17), (.76, .07), (.92, .02)], 4, turn=pi/4)
turned('pedestal', [(0, .62), (.16, .62), (.2, .5), (.34, .5), (.36, .34), (.55, .26), (1.12, .26), (1.16, .42), (1.32, .46), (1.36, .24), (1.6, .2), (1.64, .1), (1.95, .12), (2.0, .02)],
       4, turn=pi/4)

# --- Front wall and what stands behind it
door, niche = arch(1.32, 0, 3.63), arch(.95, 7.85, 9.3)
steps = [(-5.05, 12.15)]
for i in range(6):
    steps += [(-5.05+.36*i, 12.15+.35*(i+1)), (-5.05+.36*(i+1), 12.15+.35*(i+1))]
top = steps[-1][1]
outline = [(-10.1, 0), (4.6, 0), (4.6, top), *steps[::-1], (-10.1, 12.15)]
s = Shape()
plate(s, 0, outline, door, [(x, lift(y)) for x, y in niche])
rim(s, outline, -1.1, 0)
back = Shape()
plate(back, 0, [(-x, y) for x, y in outline[::-1]])
s.add([(-x, y, -1.1) for x, y, z in back.points], back.faces)
# Nave behind, as a plain block. No photograph shows its west side.
box(s, -10.1, 3.0, 0, 11.6, -20, -1.1)
s.save('front-wall', 'wall')

# --- Portal, lower body
low = mirror([(-5.9, 0), (-5.9, 1), (-4.45, 1), (-4.45, .6), (-3.4, .6), (-3.4, 1), (-1.95, 1), (-1.95, .6)])
s = Shape()
for m in (-1, 1):
    half = [(x, z) for x, z in low if x*m > 0]
    if m < 0:
        half += [(-1.95, 0)]
    else:
        half = [(1.95, 0)]+half
    sweep(s, half, [(0, .1), (.16, .1), (.22, .03), (1.32, .03), (1.36, .1), (1.5, .1), (1.5, -.5)])
s.save('bases', 'dressed')
for m in (-1, 1):
    for x in (2.31, 3.04, 4.84, 5.51):
        put('column-low', m*x, 1.5, .7, 1, .91)
        put('column-low-shaft', m*x, 1.5, .7, 1, .91)
        put('capital', m*x, 4.48, .7)
        put('capital-plate', m*x, 4.54, .7, 1, .9)
# Two framed panels under each pair, each with a small pyramid.
s = Shape()
for m in (-1, 1):
    for x in (2.31, 3.04, 4.84, 5.51):
        c, y, z = m*x, .77, 1.03
        ring = [(-.29, -.45), (.29, -.45), (.29, .45), (-.29, .45)]
        inner = [(a*.86, b*.9) for a, b in ring]
        s.add([(c+a, y+b, z) for a, b in ring]+[(c+a, y+b, z+.03) for a, b in ring]+[(c+a, y+b, z+.03) for a, b in inner]+[(c+a, y+b, z) for a, b in inner],
              [[4*k+i, 4*k+(i+1) % 4, 4*k+4+(i+1) % 4, 4*k+4+i] for k in range(3) for i in range(4)])
        s.add([(c-.17, y-.35, z), (c+.17, y-.35, z), (c+.17, y+.02, z), (c-.17, y+.02, z), (c, y-.17, z+.12)], [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]])
s.save('base-panels', 'dressed')

s = Shape()
sweep(s, low, [(5.36, -.05), (5.44, .04), (5.56, .04), (5.6, .08), (5.68, .08), (5.68, 0)])
sweep(s, low, [(6.22, 0), (6.26, .07), (6.34, .07), (6.36, .12), (6.5, .12), (6.52, .24), (6.68, .24), (6.72, .36), (6.88, .4), (6.9, .46), (7.04, .46), (7.1, .4), (7.1, -.6)])
teeth(s, low, 6.36, 6.5, .12, .19, .2)
teeth(s, low, 6.56, 6.68, .24, .33, .24)
s.save('entablature-low', 'dressed', portal=True)
s = Shape()
sweep(s, low, [(5.68, 0), (6.22, 0)])
s.save('field-frieze-low', 'field', portal=True)

# Face behind the columns, with the door arch cut out.
s = Shape()
plate(s, .5, [(-1.95, 0), (1.95, 0), (1.95, 5.4), (-1.95, 5.4)], door)
reveal(s, door, -.75, .5)
s.save('door-face', 'dressed')
s = Shape()
for m in (-1, 1):
    x0, x1 = sorted((m*3.4, m*4.45))
    plate(s, .52, [(x0, 1.5), (x1, 1.5), (x1, 5.4), (x0, 5.4)])
    for a, b in ((2, 3.4), (4.45, 5.85)):
        x0, x1 = sorted((m*a, m*b))
        plate(s, .42, [(x0, 1.5), (x1, 1.5), (x1, 5.4), (x0, 5.4)])
s.save('field-between-columns', 'field')
s = Shape()
for m in (-1, 1):
    curl = [(5.88, 1.5), (6.5, 1.5), (6.85, 1.9), (6.9, 3.6), (6.75, 4.6), (6.8, 5.4), (6.5, 6.3), (5.88, 6.4)]
    curl = curl if m > 0 else [(-x, y) for x, y in curl[::-1]]
    plate(s, .1, curl)
    rim(s, curl, 0, .1)
s.save('field-beside-portal', 'field', portal=True)

s = Shape()
band(s, 0, 3.63, -pi/2, pi/2, 20, [(1.32, .5), (1.32, .62), (1.44, .66), (1.5, .6), (1.74, .6), (1.8, .7), (1.92, .7), (1.92, .5)])
for m in (-1, 1):
    x0, x1 = sorted((m*1.32, m*1.95))
    box(s, x0, x1, 0, 3.4, .5, .62)
    sweep(s, [(x0, .5), (x0, .62), (x1, .62), (x1, .5)], [(3.35, 0), (3.41, .06), (3.47, .06), (3.55, .13), (3.63, .13), (3.63, -.05)])
    for i in range(1, 6):
        a = m*pi/2*(i-.3)/5.4
        x, y = 1.62*sin(a), 3.63+1.62*cos(a)
        ring = [(x+.085*cos(pi*k/3), y+.085*sin(pi*k/3), .6) for k in range(6)]
        s.add(ring+[(x, y, .67)], [[k, (k+1) % 6, 6] for k in range(6)])
s.save('door-arch', 'dressed')

# Door leaves with studs, closed.
s = Shape()
plate(s, -.7, door)
for m in (-1, 1):
    x0, x1 = sorted((m*.05, m*1.22))
    for y0, y1 in ((.12, 1.75), (1.9, 3.55)):
        box(s, x0, x1, y0, y1, -.7, -.66)
s.save('door', 'wood')
s = Shape()
for m in (-1, 1):
    for i in range(4):
        for k in range(10):
            x, y = m*(.2+.29*i), .32+.36*k
            if abs(y-1.82) > .1:
                s.add([(x-.045, y-.045, -.66), (x+.045, y-.045, -.66), (x+.045, y+.045, -.66), (x-.045, y+.045, -.66), (x, y, -.61)], [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]])
s.save('door-studs', 'iron')

# --- Portal, upper body
high = mirror([(-3.1, 0), (-3.1, .85), (-1.87, .85), (-1.87, .45)])
s = Shape()
sweep(s, high, [(7.1, .04), (7.24, .04), (7.28, 0), (7.42, 0), (7.46, .05), (7.55, .05), (7.55, -.6)])
sweep(s, high, [(10.72, -.05), (10.78, .04), (10.86, .04), (10.9, .08), (10.96, .08), (10.96, 0)])
sweep(s, high, [(11.4, 0), (11.44, .07), (11.52, .07), (11.54, .13), (11.68, .13), (11.7, .26), (11.86, .26), (11.9, .38), (12.1, .44), (12.13, .52), (12.27, .52), (12.33, .46), (12.33, -.6)])
teeth(s, high, 11.54, 11.68, .13, .2, .2)
teeth(s, high, 11.74, 11.86, .26, .36, .24)
s.save('entablature-high', 'dressed', portal=True)
s = Shape()
sweep(s, high, [(10.96, 0), (11.4, 0)])
s.save('field-frieze-high', 'field', portal=True)
for m in (-1, 1):
    for x in (2.17, 2.8):
        put('column-high', m*x, 7.0, .56, 1, 1.09)
        put('column-high-shaft', m*x, 7.0, .56, 1, 1.09)
        put('capital', m*x, 9.87, .56, .85, .95, .85)
        put('capital-plate', m*x, 9.9, .56, .9)
s = Shape()
plate(s, .3, [(-3.1, 7.5), (3.1, 7.5), (3.1, 10.8), (-3.1, 10.8)], niche)
for m in (-1, 1):
    wing = [(3.08, 7.5), (3.55, 7.5), (3.62, 8.6), (3.5, 9.6), (3.68, 10.6), (3.6, 11.9), (3.08, 11.9)]
    wing = wing if m > 0 else [(-x, y) for x, y in wing[::-1]]
    plate(s, .1, wing)
    rim(s, wing, 0, .1)
s.save('field-upper', 'field', portal=True)
# Shell above the window.
s = Shape()
reveal(s, niche, -.35, .3)
hole = [(-.41, 7.8), (.41, 7.8), (.41, 9.1), (-.41, 9.1)]
plate(s, -.35, arch(.95, 7.85, 9.3), hole)
reveal(s, hole, -.6, -.35)
band(s, 0, 9.3, -pi/2, pi/2, 18, [(.95, .3), (.97, .4), (1.1, .4), (1.14, .3)])
for m in (-1, 1):
    x0, x1 = sorted((m*.95, m*1.14))
    box(s, x0, x1, 7.8, 9.3, .3, .39)
s.save('niche', 'dressed', portal=True)
s, n = Shape(), 30
ring = [(.93*cos(pi*i/n), 9.3+.93*sin(pi*i/n), .22 if i % 2 else .1) for i in range(n+1)]
mid = [(.5*cos(pi*i/n), 9.24+.5*sin(pi*i/n), -.12 if i % 2 else -.2) for i in range(n+1)]
s.add(ring+mid+[(0, 9.14, -.33)], [[i, i+1, n+2+i, n+1+i] for i in range(n)]+[[n+1+i, n+2+i, 2*n+2] for i in range(n)])
s.save('shell', 'dressed', portal=True)
s = Shape()
plate(s, -.58, hole)
s.save('window-dark', 'dark', portal=True)
s = Shape()
for i in range(1, 6):
    box(s, -.41+.137*i-.012, -.41+.137*i+.012, 7.8, 9.1, -.46, -.436)
for i in range(1, 6):
    box(s, -.41, .41, 7.8+.217*i-.012, 7.8+.217*i+.012, -.47, -.45)
s.save('window-bars', 'iron', portal=True)
# Ledge under the window, on a bracket that hangs over the door.
s = Shape()
shelf = [(-1, .3), (-1, 1.15), (1, 1.15), (1, .3)]
sweep(s, shelf, [(7.12, -.6), (7.3, -.42), (7.45, -.18), (7.55, -.05), (7.6, .02), (7.7, .02), (7.72, .08), (7.82, .08), (7.82, -.8)])
sweep(s, [(-.3, .5), (-.3, 1.0), (.3, 1.0), (.3, .5)], [(5.75, -.2), (6.0, -.08), (6.3, 0), (6.4, .06), (6.55, .06), (6.6, -.02), (7.15, .12)])
s.save('window-ledge', 'dressed', portal=True)

# --- Curved gable
r, cy = 4.13, 10.47
lip = [(-.72, 0), (-.7, .1), (-.56, .1), (-.54, .2), (-.36, .2), (-.32, .34), (-.14, .4), (-.1, .48), (0, .48), (0, -.5)]
end, inner = math.asin(3.65/r), math.asin(2.1/r)
s = Shape()
for a0, a1, z, n in ((-end, -inner, .78, 8), (-inner, inner, .5, 18), (inner, end, .78, 8)):
    band(s, 0, cy, a0, a1, n, [(r+d, z+o) for d, o in lip])
for i in range(37):
    a = -end*.97+2*end*.97*i/36
    z = .5 if abs(a) < inner else .78
    ca, sa, m = cos(a), sin(a), []
    for q, d in ((-.075, r-.52), (.075, r-.52), (.075, r-.38), (-.075, r-.38)):
        m.append((d*sa+q*ca, cy+d*ca-q*sa))
    s.add([(x, y, w) for w in (z+.2, z+.29) for x, y in m], [[4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [3, 0, 4, 7]])
band(s, 0, 14.58, -pi/2, pi/2, 12, [(.001, .72), (.3, .72), (.34, .82), (.5, .82), (.5, .3)])
box(s, -.52, .52, 14.45, 14.62, .3, .95)
s.save('gable', 'dressed', portal=True)
s = Shape()
rr = r-.68
face = [(rr*sin(a), cy+rr*cos(a)) for a in [end-2*end*i/24 for i in range(25)] if cy+rr*cos(a) > 12.33]
arc = [(face[0][0], 12.33), *face, (face[-1][0], 12.33)]
hollow = arch(.36, 12.75, 13.15, 10)
plate(s, .52, arc, hollow)
s.save('field-gable', 'field', portal=True)
s = Shape()
reveal(s, hollow, .2, .52)
plate(s, .2, hollow)
band(s, 0, 13.15, -pi/2, pi/2, 10, [(.36, .52), (.38, .62), (.5, .62), (.52, .52)])
sweep(s, [(-.62, .52), (-.62, .75), (.62, .75), (.62, .52)], [(12.45, -.12), (12.6, 0), (12.72, .06), (12.75, .06), (12.75, -.3)])
s.save('gable-niche', 'dressed', portal=True)
for m in (-1, 1):
    put('pinnacle', m*2.36, 14.1, .8, .95, 1.45)

# Broken half gables over the outer columns, each with a pedestal.
s, field = Shape(), Shape()
for m in (-1, 1):
    a0, a1 = sorted((-m*.28, m*1.3))
    band(s, m*4.4, 6.83, a0, a1, 14, [(2.22+d*.72, .55+o) for d, o in lip])
    x, y = m*(4.4-2.0*sin(.28)), 6.83+2.0*cos(.28)
    band(s, x-m*.08, y-.02, -pi, pi, 10, [(.001, 1.12), (.12, 1.1), (.16, 1.04), (.24, 1.04), (.24, .4)], False)
    pts = [(m*4.4+1.7*sin(a), 6.83+1.7*cos(a)) for a in [a1-(a1-a0)*i/12 for i in range(13)]]
    pts = [p for p in pts if p[1] > 7.15]
    plate(field, .5, [(min(p[0] for p in pts), 7.1), (max(p[0] for p in pts), 7.1), *pts])
    put('pedestal', m*5.0, 8.45, .55, 1.05, 1.42)
s.save('half-gables', 'dressed', portal=True)
field.save('field-half-gables', 'field', portal=True)

# --- Tower
x0, x1, z0, z1 = 3.9, 10.95, -6.4, .12
plan = [(x0, z0), (x0, z1), (x1, z1), (x1, z0)]
s = Shape()
slot = [(7.2, 2.7), (8.05, 2.7), (8.05, 3.55), (7.2, 3.55)]
plate(s, z1, [(x0, 0), (x1, 0), (x1, 12.4), (x0, 12.4)], slot)
reveal(s, slot, -.5, z1)
for m, x in ((1, x1), (-1, x0)):
    pts = [(x, 0, z1), (x, 0, z0), (x, 12.4, z0), (x, 12.4, z1)]
    s.add(pts, [[0, 1, 2, 3][::m]])
s.add([(x0, 0, z0), (x1, 0, z0), (x1, 12.4, z0), (x0, 12.4, z0)], [[3, 2, 1, 0]])
s.save('tower-wall', 'wall')
s = Shape()
plate(s, -.48, slot)
s.save('tower-window', 'dark')
s = Shape()
west = [(6.95, z1), (x1, z1), (x1, z0)]
sweep(s, west, [(0, .3), (.55, .3), (.62, .22), (1.4, .22), (1.46, .3), (1.6, .3), (1.68, .12), (1.72, 0)])
sweep(s, [(6.2, z1), (x1, z1), (x1, z0)], [(6.32, 0), (6.36, .07), (6.46, .07), (6.52, 0)])
sweep(s, plan, [(11.2, 0), (11.24, .08), (11.32, .08), (11.36, .14), (11.44, .14), (11.5, .03), (12.3, .03), (12.34, .1), (12.44, .1), (12.48, .22), (12.6, .3), (12.64, .4), (12.78, .4), (12.85, .34), (12.85, -.9)], True)
for x in (6.0, 7.75):
    n = 16
    s.add([(x+q*cos(2*pi*i/n), 11.9+q*sin(2*pi*i/n), z) for q, z in ((.36, z1+.03), (.34, z1+.12), (.27, z1+.12)) for i in range(n)]
          + [(x+.25*cos(2*pi*i/n), 11.9+.25*sin(2*pi*i/n), z1+(.1 if i % 2 else .05)) for i in range(n)]+[(x, 11.9, z1+.13)],
          [[k*n+i, k*n+(i+1) % n, (k+1)*n+(i+1) % n, (k+1)*n+i] for k in range(3) for i in range(n)]+[[3*n+i, 3*n+(i+1) % n, 4*n] for i in range(n)])
s.save('tower-mouldings', 'dressed')

# Belfry: four walls with one arch each.
bx, bz = (x0+x1)/2, (z0+z1)/2
hx, hz = 3.12, 2.86
wall, dressed = Shape(), Shape()
for q in range(4):
    along, deep = (hx, hz) if q % 2 == 0 else (hz, hx)
    c, sn = [(1, 0), (0, 1), (-1, 0), (0, -1)][q]

    def spin(p, c=c, sn=sn):
        return (bx+p[0]*c+p[2]*sn, p[1], bz-p[0]*sn+p[2]*c)
    a, b = Shape(), Shape()
    hole = arch(.88, 12.95, 15.3, 14)
    plate(a, deep, [(-along, 12.85), (along, 12.85), (along, 17.2), (-along, 17.2)], hole)
    reveal(a, hole, deep-.95, deep)
    inside = Shape()
    plate(inside, 0, [(-along+.95, 12.85), (along-.95, 12.85), (along-.95, 17.2), (-along+.95, 17.2)], hole)
    a.add([(x, y, deep-.95) for x, y, z in inside.points], [f[::-1] for f in inside.faces])
    band(b, 0, 15.3, -pi/2, pi/2, 14, [(.88, deep), (.9, deep+.06), (1.14, deep+.06), (1.16, deep)])
    for m in (-1, 1):
        u0, u1 = sorted((m*.88, m*along))
        sweep(b, [(u0, deep), (u1, deep)], [(15.1, 0), (15.14, .09), (15.24, .09), (15.3, .0)])
        u0, u1 = sorted((m*(along-.62), m*along))
        box(b, u0, u1, 13.1, 17.1, deep, deep+.05)
    wall.add([spin(p) for p in a.points], a.faces)
    dressed.add([spin(p) for p in b.points], b.faces)
wall.save('belfry-wall', 'wall')
ring = [(bx-hx, bz-hz), (bx-hx, bz+hz), (bx+hx, bz+hz), (bx+hx, bz-hz)]
sweep(dressed, ring, [(12.85, .16), (13.0, .16), (13.08, .05), (13.1, 0)], True)
sweep(dressed, ring, [(16.85, 0), (16.9, .09), (17, .09), (17.05, .05), (17.2, .05), (17.25, .16), (17.36, .16), (17.42, .34), (17.6, .42), (17.64, .54), (17.8, .54), (17.86, .48), (17.86, -hz+.01)], True)
dressed.save('belfry-mouldings', 'dressed')
s = Shape()
box(s, bx-hx+.9, bx+hx-.9, 12.8, 12.9, bz-hz+.9, bz+hz-.9)
box(s, bx-hx+.9, bx+hx-.9, 17.15, 17.25, bz-hz+.9, bz+hz-.9)
s.save('belfry-floor', 'wall')
turned('dome', [(0, 2.05), (.42, 2.05), (.44, 1.95)]+[(.44+1.35*sin(pi/2*i/7), 1.95*cos(pi/2*i/7)+.001) for i in range(1, 8)], 24, 'wall', True)
put('dome', bx, 17.86, bz, 1, 1.25)
turned('bell', [(0, .5), (.06, .5), (.12, .42), (.4, .33), (.75, .28), (.88, .16), (.92, .01)], 16, 'bell', True)
put('bell', bx, 14.0, bz+1.2)
s = Shape()
box(s, bx-hx+.8, bx+hx-.8, 15, 15.22, bz+1.1, bz+1.3)
s.save('bell-beam', 'wood')
turned('tower-block', [(0, .6), (.62, .6), (.66, .68), (.8, .68), (.84, .45), (.9, .45)], 4, 'dressed', turn=pi/4)
for sx in (-1, 1):
    for sz in (-1, 1):
        put('tower-block', bx+sx*(hx-.5), 17.86, bz+sz*(hz-.5))
        put('pinnacle', bx+sx*(hx-.5), 18.74, bz+sz*(hz-.5), .95, 1)
put('pinnacle', bx, 20.05, bz, .8, .7)

# --- East wall of the yard. a runs from the street to the church, b stands out into the yard.
far, near = (-10.1, 0), (-9.23, 13.56)
length = math.hypot(far[0]-near[0], far[1]-near[1])
ta, tb = (far[0]-near[0])/length, (far[1]-near[1])/length


def side(p):
    a, y, b = p
    return (near[0]+a*ta-b*tb, y, near[1]+a*tb+b*ta)


rise = [(6.6, 8.6)]
for i in range(6):
    rise += [(6.6+.85*i, 8.6+.64*(i+1)), (6.6+.85*(i+1), 8.6+.64*(i+1))]
line = [(0, 0), (length, 0), (length, rise[-1][1]), *[p for p in rise[::-1] if p[0] < length], (0, 8.6)]
mid = 3.2
pane = [(3.35, 7.1), (3.9, 7.1), (3.9, 7.6), (3.35, 7.6)]
way = arch(.72, 0, 2.05, 12, mid)
sides = {k: Shape() for k in ('wall', 'dressed', 'field', 'wood', 'dark')}
plate(sides['wall'], 0, line, pane, way)
rim(sides['wall'], line, -.9, 0)
reveal(sides['wall'], pane, -.5, 0)
plate(sides['dark'], -.5, pane)
reveal(sides['dressed'], way, -.45, 0)
plate(sides['wood'], -.45, way)
band(sides['dressed'], mid, 2.05, -pi/2, pi/2, 14, [(.72, 0), (.74, .12), (.9, .12), (.94, 0)])
for m in (-1, 1):
    a0, a1 = sorted((mid+m*1.05, mid+m*1.6))
    box(sides['dressed'], a0, a1, 0, 2.75, 0, .3)
    sweep(sides['dressed'], [(a0, 0), (a0, .3), (a1, .3), (a1, 0)], [(2.75, 0), (2.8, .08), (2.92, .08), (2.98, .18), (3.1, .18), (3.1, -.2)])
    box(sides['dressed'], a0+.05, a1-.05, 3.1, 3.4, 0, .32)
    sweep(sides['dressed'], [(a0+.05, 0), (a0+.05, .3), (a1-.05, .3), (a1-.05, 0)], [(3.4, 0), (3.45, .12), (3.55, .12), (3.55, -.2)])
    x, y, z = side((mid+m*1.325, 3.55, .1))
    put('pinnacle', x, y, z, .8, 1.3)
    curl = [(mid+m*a, y) for a, y in ((1.6, .9), (1.95, 1.2), (2.05, 2.2), (1.9, 3), (1.95, 3.6), (1.6, 3.7))]
    plate(sides['field'], .08, curl if m > 0 else curl[::-1])
    rim(sides['field'], curl if m > 0 else curl[::-1], 0, .08)
sweep(sides['dressed'], [(mid-1.05, 0), (mid-1.05, .14), (mid+1.05, .14), (mid+1.05, 0)], [(3.0, 0), (3.04, .08), (3.14, .08), (3.14, -.1)])
crest = [(mid+a, y) for a, y in ((-.85, 3.14), (.85, 3.14), (.75, 3.7), (.55, 4.3), (.25, 4.8), (0, 4.95), (-.25, 4.8), (-.55, 4.3), (-.75, 3.7))]
plate(sides['field'], .14, crest)
rim(sides['field'], crest, 0, .14)
for material, shape in sides.items():
    turned_shape = Shape()
    turned_shape.add([side(p) for p in shape.points], shape.faces)
    turned_shape.save('yard-'+material, material)

# --- Railing on a low wall, with five stone piers. The gates are drawn shut.
turned('pier', [(0, .44), (.5, .44), (.52, .38), (2.45, .38), (2.5, .43), (2.6, .43), (2.68, .52), (2.86, .52), (2.92, .42), (2.98, .001)], 4, turn=pi/4)
line, right = 12.9, 9.6
for x in (-2.35, 2.35):
    put('pier', x, 0, line)
for z in (line, 6.6):
    put('pier', right, 0, z)
stone, iron = Shape(), Shape()
runs = [((-9.25, line), (-2.75, line)), ((2.75, line), (right-.4, line)), ((right, line-.5), (right, 7.1)), ((right, 6.1), (right, .45))]
for (ax, az), (cx, cz) in runs:
    d = math.hypot(cx-ax, cz-az)
    tx, tz = (cx-ax)/d, (cz-az)/d
    nx, nz = -tz, tx

    def at(t, y, o, ax=ax, az=az, tx=tx, tz=tz, nx=nx, nz=nz):
        return (ax+t*tx+o*nx, y, az+t*tz+o*nz)

    def beam(s, t0, t1, y0, y1, o):
        b = Shape()
        box(b, t0, t1, y0, y1, -o, o)
        s.add([at(p[0], p[1], p[2]) for p in b.points], b.faces)
    beam(stone, 0, d, 0, .5, .24)
    for y in (.72, 2.0):
        beam(iron, 0, d, y, y+.035, .018)
    for i in range(round(d/.17)):
        t = (i+.5)*d/round(d/.17)
        iron.add([at(t+a, y, b) for y in (.5, 2.12) for a, b in ((-.013, -.008), (.013, -.008), (0, .015))]
                 + [at(t+a, 2.16, 0) for a in (-.04, .04)]+[at(t, 2.34, 0)],
                 [[0, 2, 5, 3], [2, 1, 4, 5], [1, 0, 3, 4], [6, 7, 8]])
stone.save('yard-kerb', 'dressed')
iron.save('railing', 'iron')
s = Shape()
for m in (-1, 1):
    for i in range(12):
        x = m*(.08+.158*i)
        t = 2.15+.75*(1-i/11)**.6
        s.add([(x+a, y, line+b) for y in (.08, t) for a, b in ((-.013, -.008), (.013, -.008), (0, .015))], [[0, 2, 5, 3], [2, 1, 4, 5], [1, 0, 3, 4]])
    x0, x1 = sorted((m*.05, m*1.95))
    for y in (.08, .75, 2.1):
        box(s, x0, x1, y, y+.04, line-.02, line+.02)
s.save('gate', 'iron')

count = {k: len(v['index'])//3 for k, v in parts.items()}
(out/'church.json').write_text(json.dumps({'parts': parts, 'places': places}, separators=(',', ':'), sort_keys=True))
placed = {p[0] for p in places}
print('triangles', sum(n for k, n in count.items() if k not in placed)+sum(count[p[0]] for p in places), count)
