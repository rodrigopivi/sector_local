"""DCC_21. The church of San Agustin, after references/san-agustin.

Original geometry. The photographs are not used as textures. Eleven of them were solved
together as cameras, with the mapped width of the church as the scale, and positions on
the front were read from that. They are estimates, not a survey.

Metres. x runs west along the front from the axis of the main door, y up from the
forecourt, z out to the street. z 0 is the face of the front. Parts named "half-" are the
west half of the carved front and are placed twice, the second time mirrored.
Run by tools/blender/sanAgustin/build.mjs.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'compania'))
from mathutils import Vector  # noqa: E402
from mathutils.bvhtree import BVHTree  # noqa: E402
from shape import Shape, arch, band, cos, grid, parts, pi, places, plate, put, reveal, sin, sweep, teeth, turned, write  # noqa: E402

foot = -.15
west, east, side = 12.05, -10.8, 11.65   # tower face, east end of the front, long wall
top, low = 12.2, 8.35                    # front and long wall
back, rear = -44.65, -58.2               # end of the long wall, end of the church
nave = 6.0


def block(s, x0, x1, y0, y1, z0, z1):
    s.add([(x, y, z) for y in (y0, y1) for x, z in ((x0, z0), (x0, z1), (x1, z1), (x1, z0))],
          [[1, 2, 6, 5], [0, 1, 5, 4], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7], [3, 2, 1, 0]])


def look(s, t, d=(0, 0, 1)):
    """Add t with every face turned to the direction d."""
    faces = []
    for f in t.faces:
        a, b, c = (t.points[i] for i in f[:3])
        u, v = [q-p for p, q in zip(a, b)], [q-p for p, q in zip(a, c)]
        n = (u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0])
        faces.append(f if sum(p*q for p, q in zip(n, d)) > 0 else f[::-1])
    s.add(t.points, faces)


def turn(s, t, x):
    """Move a wall drawn facing the front to the west side at x. Its own x runs south."""
    s.add([(x+c, b, -a) for a, b, c in t.points], t.faces)


def four(s, make, cx, cz):
    t = Shape()
    make(t)
    for c, d in ((1, 0), (0, 1), (-1, 0), (0, -1)):
        s.add([(cx+c*x+d*z, y, cz-d*x+c*z) for x, y, z in t.points], t.faces)


def fine(t, size):
    """Split long edges in half, so that the shade of hollows has corners to lie on."""
    s, todo = Shape(), []
    for f in t.faces:
        todo += [[t.points[f[0]], t.points[f[i]], t.points[f[i+1]]] for i in range(1, len(f)-1)]
    while todo:
        q = todo.pop()
        d = [sum((u-v)**2 for u, v in zip(q[i], q[(i+1) % 3])) for i in range(3)]
        i = d.index(max(d))
        if d[i] <= size*size:
            s.add(q, [[0, 1, 2]])
            continue
        a, b, c = q[i], q[(i+1) % 3], q[(i+2) % 3]
        m = tuple((u+v)/2 for u, v in zip(a, b))
        todo += [[a, m, c], [m, b, c]]
    return s


def hollows():
    """How open each corner is to the sky and the street, from the geometry alone.
    Rays of 2.5 m over the half sphere. Stored as one character for each corner of a triangle."""
    spots = {}
    for name, x, y, z, a, b, c in places:
        spots.setdefault(name, []).append((x, y, z, a, b, c))
    soup, tris = [], []
    for name, part in parts.items():
        if name.startswith('yard-'):
            continue
        q = part['position']
        for x, y, z, a, b, c in spots.get(name, [(0, 0, 0, 1, 1, 1)]):
            n = len(soup)
            soup += [Vector((x+a*q[i]/1000, y+b*q[i+1]/1000, z+c*q[i+2]/1000)) for i in range(0, len(q), 3)]
            tris += [[n+i for i in part['index'][k:k+3]] for k in range(0, len(part['index']), 3)]
    tree = BVHTree.FromPolygons(soup, tris)
    count, reach = 48, 2.5
    rays = [(((i+.5)/count)**.5, 2*pi*((i*.618034) % 1)) for i in range(count)]
    for name, part in parts.items():
        if not name.startswith(('half-', 'middle', 'column', 'drum', 'capital', 'abacus', 'pendant')):
            continue
        x, y, z, a, b, c = spots.get(name, [(0, 0, 0, 1, 1, 1)])[0]
        q, index = part['position'], part['index']
        v = [Vector((x+a*q[i]/1000, y+b*q[i+1]/1000, z+c*q[i+2]/1000)) for i in range(0, len(q), 3)]
        faces = [index[k:k+3] for k in range(0, len(index), 3)]
        normal = [(v[j]-v[i]).cross(v[k]-v[i]) for i, j, k in faces]
        soft = [Vector((0, 0, 0)) for _ in v]
        for f, n in zip(faces, normal):
            for i in f:
                soft[i] += n
        seen, text = {}, ''
        for f, n in zip(faces, normal):
            middle = (v[f[0]]+v[f[1]]+v[f[2]])/3
            for i in f:
                d = (soft[i] if part['smooth'] else n).normalized()
                key = (i, *(round(o, 2) for o in d), *(() if part['smooth'] else (round(o, 1) for o in middle-v[i])))
                if key not in seen:
                    side = d.cross(Vector((0, 1, 0)) if abs(d.y) < .9 else Vector((1, 0, 0))).normalized()
                    up, start, shut = d.cross(side), v[i]+(middle-v[i])*.06+d*.012, 0
                    for u, turned_by in rays:
                        way = side*(u*cos(turned_by))+up*(u*sin(turned_by))+d*(1-u*u)**.5
                        far = tree.ray_cast(start, way, reach)[3]
                        if far is not None:
                            shut += 1-far/reach
                    seen[key] = chr(40+round(50*(1-shut/count)))
                text += seen[key]
        part['open'] = text


# --- Simplified carving: ribbons with a ridge, curls, leaves and flowers -------------
def ribbon(s, line, z, w=.05, h=.05):
    t, n = Shape(), len(line)
    for i, (x, y) in enumerate(line):
        (a, b), (c, d) = line[max(0, i-1)], line[min(n-1, i+1)]
        k = ((c-a)**2+(d-b)**2)**.5 or 1
        u, v = -(d-b)/k*w, (c-a)/k*w
        t.points += [(x+u, y+v, z), (x, y, z+h), (x-u, y-v, z)]
    for i in range(n-1):
        t.faces += [[3*i+j, 3*i+j+1, 3*i+j+4, 3*i+j+3] for j in (0, 1)]
    look(s, t)


def curl(s, x, y, r, a, way, z, w=.045, h=.05, n=11, turns=1.35, tail=None):
    """Spiral that starts at angle a on the rim and winds in. `tail` is where its stem begins."""
    line = [(x+r*(1-.8*i/n)*cos(a+way*turns*2*pi*i/n), y+r*(1-.8*i/n)*sin(a+way*turns*2*pi*i/n)) for i in range(n+1)]
    ribbon(s, ([tail] if tail else [])+line, z, w, h)


def leaf(s, x, y, a, size, w, z, h=.05):
    t = Shape()
    c, d = cos(a), sin(a)
    p = [(0, 0, 0), (.55*size, w, 0), (size, 0, 0), (.55*size, -w, 0), (.5*size, 0, h)]
    t.add([(x+u*c-v*d, y+u*d+v*c, z+o) for u, v, o in p], [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]])
    look(s, t)


def flower(s, x, y, r, z, n=7, h=.05):
    for i in range(n):
        leaf(s, x, y, pi/2+2*pi*i/n, r, r*.3, z, h)


def sprig(s, x, y, a, size, z, h=.05, n=5):
    for i in range(n):
        b = (i-(n-1)/2)*.42
        leaf(s, x, y, a+b, size*(1-.13*abs(i-(n-1)/2)), size*.17, z, h)


def shell(s, x, y, r, deep, z, n=20, rows=3):
    """Fluted quarter of a sphere over a niche."""
    t = Shape()
    grid(t, [[(x+q*cos(a), y+q*sin(a), z-deep*sin(pi/2*k/rows)) for i in range(n+1)
              for a in (pi*i/n,) for q in (r*cos(pi/2*k/rows)*(1-(.1 if i % 2 and k else 0))+.02,)] for k in range(rows+1)])
    look(s, t, (0, -.25, 1))


walls, trim, dark, iron, wood, red, tin, aged = (Shape() for _ in range(8))

# --- The front and the tower block --------------------------------------------------
door = arch(1.32, foot, 3.1)
niche = arch(.98, 7.45, 9.65, 16)
rose = [(9.53+.62*cos(2*pi*i/20), 8.65+.62*sin(2*pi*i/20)) for i in range(20)]
pane = [(8.22, 2.55), (8.86, 2.55), (8.86, 3.72), (8.22, 3.72)]
bay = arch(.72, 7.1, 8.78, 12, x=-8.75)
small = [arch(.6, 2.3, 3.75, 12, x=m*3.72) for m in (-1, 1)]
plate(walls, 0, [(east, foot), (west, foot), (west, top), (east, top)], door, niche, rose, pane, bay, *small)
# West face of the tower block, its south face, and the ends and backs of the front.
t = Shape()
rose2 = [(4.36+.62*cos(2*pi*i/20), 8.7+.62*sin(2*pi*i/20)) for i in range(20)]
plate(t, 0, [(0, foot), (8.2, foot), (8.2, top), (0, top)], rose2)
turn(walls, t, west)
walls.add([(west, foot, -8.2), (side, foot, -8.2), (side, low-1, -8.2), (west, low-1, -8.2)], [[0, 1, 2, 3]])
walls.add([(west, low-1, -8.2), (4.9, low-1, -8.2), (4.9, top, -8.2), (west, top, -8.2)], [[0, 1, 2, 3]])
walls.add([(4.9, low-1, -8.2), (4.9, low-1, -3), (4.9, top, -3), (4.9, top, -8.2)], [[0, 1, 2, 3]])
walls.add([(4.9, low-1, -3), (east, low-1, -3), (east, top, -3), (4.9, top, -3)], [[0, 1, 2, 3]])
walls.add([(east, foot, -3), (east, foot, 0), (east, top, 0), (east, top, -3)], [[0, 1, 2, 3]])
around = [(4.9, -8.2), (4.9, -3), (east, -3), (east, 0), (-1.2, 0), (-1.2, .14), (1.2, .14), (1.2, 0), (west, 0), (west, -8.2)]
lip = [(top, 0), (top+.05, .1), (top+.13, .13), (top+.17, .24), (top+.27, .27), (top+.3, .1), (top+.3, -.1)]
sweep(aged, around, lip, True)
aged.add([(x, top+.3, z) for x, z in ((east, 0), (west, 0), (west, -8.2), (4.9, -8.2), (4.9, -3), (east, -3))], [list(range(6))])
# Lower piece of wall set back at the east end.
walls.add([(east-.65, foot, -.9), (east, foot, -.9), (east, 10.6, -.9), (east-.65, 10.6, -.9)], [[0, 1, 2, 3]])
walls.add([(east-.65, foot, -3), (east-.65, foot, -.9), (east-.65, 10.6, -.9), (east-.65, 10.6, -3)], [[0, 1, 2, 3]])
walls.add([(east-.65, 10.6, -.9), (east, 10.6, -.9), (east, 10.6, -3), (east-.65, 10.6, -3)], [[0, 1, 2, 3]])
walls.add([(east, foot, -3), (east-.65, foot, -3), (east-.65, 10.6, -3), (east, 10.6, -3)], [[0, 1, 2, 3]])
plate(walls, .14, [(-1.2, 11.66), (1.2, 11.66), (1.2, top), (-1.2, top)])
for m in (-1, 1):
    block(walls, *sorted((m*1.06, m*1.2)), 11.66, top, -.01, .14)

# Plinth of the tower, and the string that crosses its west face.
line = [(6.5, 0), (west, 0), (west, -8.9)]
sweep(walls, line, [(foot, .16), (1.32, .16)])
sweep(trim, line, [(1.32, .16), (1.35, .24), (1.45, .27), (1.55, .22), (1.6, .1), (1.62, 0)])
walls.add([(6.5, foot, 0), (6.5, foot, .16), (6.5, 1.32, .16), (6.5, 1.32, 0)], [[0, 1, 2, 3]])
walls.add([(west+.16, foot, -8.9), (side, foot, -8.9), (side, 1.32, -8.9), (west+.16, 1.32, -8.9)], [[0, 1, 2, 3]])
trim.add([(6.5, 1.32, 0), (6.5, 1.32, .16), (6.5, 1.45, .27), (6.5, 1.62, 0)], [[0, 1, 2, 3]])
trim.add([(west+.16, 1.32, -8.9), (side, 1.32, -8.9), (side, 1.62, -8.9), (west, 1.62, -8.9), (west+.27, 1.45, -8.9)], [[0, 1, 2, 3, 4]])
sweep(trim, [(west, 0), (west, -8.2)], [(6.05, 0), (6.08, .07), (6.17, .07), (6.2, 0)])


def eye(s, x, y):
    """Round window: two rings and a deep hole."""
    band(s, x, y, 0, 2*pi, 20, [(.44, -.45), (.44, .02), (.52, .06), (.53, .1), (.62, .12), (.68, .06), (.68, 0)], False)
    plate(dark, -.45, [(x+.45*cos(2*pi*i/20), y+.45*sin(2*pi*i/20)) for i in range(20)])


eye(trim, 9.53, 8.65)
t, d0 = Shape(), dark
dark = Shape()
eye(t, 4.36, 8.7)
turn(trim, t, west)
turn(d0, dark, west)
dark = d0
reveal(walls, pane, -.45, 0)
plate(dark, -.45, pane)
for i in range(1, 5):
    x = 8.22+.64*i/5
    block(iron, x-.012, x+.012, 2.55, 3.72, -.14, -.12)
for i in range(1, 4):
    y = 2.55+1.17*i/4
    block(iron, 8.22, 8.86, y-.012, y+.012, -.12, -.1)
# East window: the sides splay inward to a smaller arch with a grille.
inner = arch(.5, 7.35, 8.62, 12, x=-8.6)
t = Shape()
n = len(bay)
t.add([(x, y, -.5) for x, y in inner]+[(x, y, 0) for x, y in bay], [[i, n+i, n+(i+1) % n, (i+1) % n] for i in range(n)])
trim.add(t.points, t.faces)
plate(dark, -.5, inner)
for i in range(1, 6):
    x = -9.1+i/6
    h = 8.62+(.25-(x+8.6)**2)**.5
    block(iron, x-.012, x+.012, 7.35, h, -.45, -.43)
for y in (7.7, 8.05, 8.4, 8.75):
    block(iron, -9.1, -8.1, y-.012, y+.012, -.43, -.41)

# --- Main door -----------------------------------------------------------------------
reveal(trim, door, -.75, .1)
plate(wood, -.72, door)
for m in (-1, 1):
    for y0, y1 in ((.2, .95), (1.1, 1.95), (2.1, 3.0)):
        for a, b in ((.1, .62), (.72, 1.22)):
            x0, x1 = sorted((m*a, m*b))
            block(wood, x0, x1, y0, y1, -.72, -.67)
block(wood, -.05, .05, foot, 4.4, -.72, -.64)
block(wood, -1.32, 1.32, 3.06, 3.16, -.72, -.65)
block(trim, -2.1, 2.1, foot, .03, 0, .75)

# --- Carved front, west half ----------------------------------------------------------
a, f, g, k = Shape(), Shape(), Shape(), Shape()     # dressed stone, carved ground, carving, walls behind the columns
# Jamb, arch and hood.
hole = [(1.32, foot), (2.1, foot), (2.1, 2.86), (1.32, 2.86)]
plate(f, .1, hole)
block(a, 2.1, 2.2, foot, 2.9, 0, .1)
band(f, 0, 3.1, 0, pi/2, 16, [(1.32, .1), (1.95, .1)], False)
band(a, 0, 3.1, 0, pi/2, 16, [(1.95, .1), (1.96, .16), (2.06, .16), (2.08, .22), (2.18, .24), (2.24, .18), (2.24, 0)], False)
sweep(a, [(1.32, -.2), (1.32, .1), (2.14, .1), (2.14, 0)], [(2.86, 0), (2.9, .06), (2.98, .08), (3.02, .13), (3.08, .13), (3.1, 0)])
band(g, 0, 3.1, 0, pi/2, 16, [(1.33, .1), (1.34, .14), (1.42, .14), (1.43, .1)], False)
grid(g, [[(1.36, foot, .1), (1.36, 2.86, .1)], [(1.4, foot, .15), (1.4, 2.86, .15)], [(1.45, foot, .1), (1.45, 2.86, .1)]][::-1])
for d in (0, 25, 51, 76):
    b = d*pi/180
    if d:
        flower(g, 1.62*sin(b), 3.1+1.62*cos(b), .17, .1)
for d in (12.5, 38, 64, 86):
    b = d*pi/180
    sprig(g, 1.52*sin(b), 3.1+1.52*cos(b), pi/2-b+.5, .28, .1, n=4)
for i in range(15):
    b = (3+6*i)*pi/180
    leaf(g, 1.8*sin(b), 3.1+1.8*cos(b), pi/2-b, .17, .062, .1, .07)
for y in (2.7, 1.25, .6):
    flower(g, 1.65, y, .16, .1)
for y in (2.12, 1.58, .1):
    sprig(g, 1.65, y, pi/2, .36, .1)
for i in range(13):
    y = 2.75-.205*i
    leaf(g, 1.87, y, 0, .22, .085, .1, .08)
# Spandrel. The small winged figure there is left out.
plate(f, .06, [(0, 5.38), *[(2.24*sin(pi/2*i/12), 3.1+2.24*cos(pi/2*i/12)) for i in range(1, 9)], (2.2, 4.2), (2.2, 5.52), (0, 5.52)][::-1])
curl(g, 1.72, 4.92, .24, 2.6, -1, .06, tail=(1.1, 5.32))
flower(g, .82, 5.3, .13, .06)
flower(g, 1.72, 5.32, .13, .06)
sprig(g, 1.95, 4.32, 1.9, .36, .06)
sprig(g, 1.32, 5.12, .5, .22, .06, n=3)
# Pilaster strips behind the columns, the niche between them.
for x in (2.62, 4.86):
    block(k, x-.36, x+.36, 1.1, 5.5, 0, .13)
    block(a, x-.4, x+.4, foot, 1.1, 0, 1.06)
    block(a, x-.5, x+.5, foot, .02, 0, 1.16)
    frame = [(x-.27, .06), (x+.27, .06), (x+.27, .98), (x-.27, .98)]
    plate(f, 1.09, frame)
    for u0, u1, v0, v1 in ((-.33, -.27, .0, 1.04), (.27, .33, .0, 1.04), (-.27, .27, .0, .06), (-.27, .27, .98, 1.04)):
        block(a, x+u0, x+u1, v0, v1, 1.03, 1.12)
    for i in range(12):
        b = 2*pi*i/12
        leaf(g, x+.05*cos(b), .52+.05*sin(b), b, min(.21/max(.2, abs(cos(b))), .4), .055, 1.09, .06)
    flower(g, x, .52, .1, 1.11, 6, .06)
plate(f, .1, [(3.02, foot), (4.46, foot), (4.46, 1.1), (3.02, 1.1)])
ribbon(g, [(3.74+.46*cos(2*pi*i/16), .55+.46*sin(2*pi*i/16)) for i in range(17)], .1, .045, .06)
flower(g, 3.74, .55, .2, .1, 9)
for m in (-1, 1):
    curl(g, 3.74+m*.5, .16, .12, pi/2, m, .1, n=8)
    sprig(g, 3.74+m*.36, .9, pi/2-m*.6, .22, .1, n=3)
hole = arch(.6, 2.3, 3.75, 12, x=3.72)
plate(k, .1, [(3.04, 1.1), (4.44, 1.1), (4.44, 5.0), (3.04, 5.0)], hole)
reveal(a, hole, -.6, .1)
plate(walls, -.6, hole)
plate(walls, -.6, [(-x, y) for x, y in hole][::-1])
shell(a, 3.72, 3.78, .59, .62, .1)
band(a, 3.72, 3.75, -pi/2, pi/2, 14, [(.6, .1), (.6, .16), (.7, .16), (.72, .1)], False)
sprig(g, 3.72, 4.47, pi/2, .26, .16, n=5)
for m in (-1, 1):
    ribbon(g, [(3.72+m*.67, 2.3), (3.72+m*.67, 3.7)], .1, .04, .04)
# Basin under the niche and its curls.
for y0, y1, w0, w1, z0, z1 in ((1.78, 2.0, .12, .3, .14, .3), (2.0, 2.18, .34, .5, .32, .46), (2.18, 2.28, .55, .55, .5, .5)):
    grid(a, [[(3.72-w, y, .1), (3.72-w*.8, y, z), (3.72+w*.8, y, z), (3.72+w, y, .1)] for y, w, z in ((y0, w0, z0), (y1, w1, z1))])
a.add([(3.17, 2.28, .1), (3.28, 2.28, .5), (4.16, 2.28, .5), (4.27, 2.28, .1)], [[0, 1, 2, 3]])
for m in (-1, 1):
    curl(g, 3.72+m*.46, 1.9, .14, 0 if m < 0 else pi, m, .1, n=8)
    curl(g, 3.72+m*.26, 1.55, .12, pi/2, -m, .1, n=8)
# Mouldings that step forward over each column.
steps = [(2.2, 0), (2.2, 1.06), (3.04, 1.06), (3.04, .12), (4.44, .12), (4.44, 1.06), (5.28, 1.06), (5.28, 0)]
sweep(a, steps, [(1.1, 0), (1.14, .06), (1.2, .06), (1.26, .14), (1.35, .16), (1.38, .06), (1.4, -.3)])
heads = [(2.05, 0), (2.05, .12), (2.26, .12), (2.26, 1.04), (2.98, 1.04), (2.98, .12), (4.5, .12), (4.5, 1.04), (5.22, 1.04), (5.22, 0)]
sweep(a, heads, [(4.78, 0), (4.84, .05), (4.9, .05), (4.94, .15), (5.02, .19), (5.06, .04), (5.08, -.15)])
for x in (2.62, 4.86):
    a.add([(x-.36, 4.78, 0), (x+.36, 4.78, 0), (x+.36, 4.78, 1.04), (x-.36, 4.78, 1.04)], [[0, 1, 2, 3]])
teeth(a, heads[1:-1], 4.84, 4.9, .04, .09, .13)
frieze = [(2.3, .06), (2.3, .94), (2.94, .94), (2.94, .1), (4.54, .1), (4.54, .94), (5.18, .94), (5.18, 0)]
sweep(f, frieze, [(5.06, 0), (5.5, 0)])
for x in (2.62, 4.86):
    sprig(g, x, 5.1, pi/2, .36, .95, .07)
block(a, 3.4, 4.08, 5.16, 5.42, .1, .16)
corona = [(.42, 0), (.42, .16), (2.22, .16), (2.22, .92), (3.02, .92), (3.02, .16), (4.46, .16), (4.46, .92), (5.3, .92), (5.3, 0)]
sweep(a, corona, [(5.48, -.06), (5.5, .04), (5.6, .06), (5.62, .02), (5.76, .04), (5.8, .14), (5.92, .16), (5.94, .28), (6.03, .36), (6.06, .5), (6.14, .52), (6.17, .4), (6.2, -.15)])
a.add([(x, 6.2, z-.15 if z > .2 else z) for x, z in corona], [[2, 3, 4, 5], [6, 7, 8, 9], [0, 1, 8, 9]])
teeth(a, corona[1:-1], 5.8, 5.9, .13, .22, .15)
# Scrolling band outside the columns, 5.9 m tall.
plate(f, .05, [(5.28, foot), (6.02, foot), (6.08, 2.3), (6.02, 4.3), (6.02, 5.5), (5.28, 5.5)])
for x, y, r, b, way, tail in ((5.68, 5.05, .25, -1.2, 1, (5.42, 4.62)), (5.66, 3.93, .33, 1.9, -1, (5.42, 4.55)), (5.66, 3.3, .2, 2.4, -1, (5.4, 3.55)), (5.6, 2.85, .18, 1.9, -1, (5.42, 3.1)),
                              (5.66, 2.28, .34, 1.9, -1, (5.4, 2.72)), (5.55, 1.72, .18, 0, 1, (5.95, 2.0)), (5.78, 1.0, .2, 2.2, -1, (5.5, 1.45))):
    curl(g, x, y, r, b, way, .05, .055, .07, 13, tail=tail)
for x, y, b, n in ((5.5, 4.4, .7, 4), (5.72, 4.35, 1.2, 3), (5.85, 3.55, -.4, 3), (5.85, 2.72, .3, 3), (5.9, 1.55, -.9, 3), (5.62, .12, 1.7, 5), (5.5, .55, 1.1, 3)):
    sprig(g, x, y, b, .36, .05, .07, n)
curl(g, 6.2, 5.62, .16, pi, -1, 0, n=9)

# --- Upper storey, west half ------------------------------------------------------------
for x in (2.62, 4.95):
    block(a, x-.42, x+.42, 6.2, 6.95, 0, .86 if x < 4 else .92)
    sprig(g, x, 6.28, pi/2, .5, .86 if x < 4 else .92, n=5)
    for m in (-1, 1):
        curl(g, x+m*.22, 6.4, .12, -pi/2, -m, .86 if x < 4 else .92, n=8)
plate(f, .1, [(3.04, 6.2), (4.53, 6.2), (4.53, 6.95), (3.04, 6.95)])
for m in (-1, 1):
    curl(g, 3.78+m*.42, 6.55, .16, pi if m < 0 else 0, m, .1, n=9, tail=(3.78, 6.7))
    sprig(g, 3.78+m*.18, 6.3, pi/2-m*.4, .3, .1, n=3)
ledge = [(2.2, 0), (2.2, .86), (3.04, .86), (3.04, .1), (4.53, .1), (4.53, .92), (5.37, .92), (5.37, 0)]
sweep(a, ledge, [(6.95, 0), (6.99, .05), (7.06, .05), (7.1, .14), (7.2, .18), (7.24, .04), (7.26, -.3)])
# Carved field beside the inner column: a tall stem with curls, and a narrower one.
plate(f, .08, [(2.2, 7.2), (4.85, 7.2), (4.85, 10.72), (2.2, 10.72)])
s0 = 3.52
ribbon(g, [(s0, 7.3), (s0+.03, 8.2), (s0-.03, 9.2), (s0, 10.3)], .08, .04, .06)
for y, r in ((7.55, .24), (8.45, .22), (9.32, .18)):
    for m in (-1, 1):
        curl(g, s0+m*.27, y, r, -pi/2, m, .08, .05, .07, 11, tail=(s0, y-r-.12))
for y, size in ((7.92, .34), (8.85, .34), (9.68, .4), (10.1, .34)):
    for m in (-1, 1):
        sprig(g, s0+m*.03, y, pi/2-m*.95, size, .08, .06, 3)
curl(g, 4.42, 9.42, .24, 1.6, -1, .08, .055, .07, 12, tail=(4.66, 9.0))
sprig(g, 4.42, 8.72, -1.9, .4, .08, .06, 4)
flower(g, 4.42, 10.25, .27, .08, 9, .07)
ribbon(g, [(4.08, 7.4), (4.08, 10.55)], .08, .03, .04)
grid(a, [[(x, y, z) for x in (3.0, 4.95)] for y, z in ((10.7, .08), (10.74, .16), (10.82, .16), (10.86, .1), (11.02, .12), (11.08, .28), (11.16, .3), (11.18, 0))])
a.add([(4.95, y, z) for y, z in ((10.7, 0), (10.7, .08), (10.82, .16), (11.02, .12), (11.16, .3), (11.18, 0))], [[1, 0, 5, 4, 3, 2]])
teeth(a, [(3.05, .12), (4.9, .12)], 10.9, 11.0, 0, .07, .16)
# Pier behind the inner column, its mouldings, and the cap above the roof line.
block(k, 2.26, 2.98, 7.2, 10.55, 0, .14)
pier = [(2.24, 0), (2.24, .8), (3.0, .8), (3.0, 0)]
sweep(a, pier, [(10.42, -.05), (10.46, .03), (10.56, .05), (10.6, .12), (10.7, .12), (10.72, 0), (10.74, -.06), (11.1, -.06), (11.14, .02), (11.24, .06), (11.3, .02), (11.4, .06), (11.46, .25), (11.56, .29), (11.6, .1), (11.64, -.08), (12.34, -.08), (12.38, .02), (12.5, .06), (12.54, .16), (12.64, .16), (12.68, .02), (12.68, -.3)])
a.add([(2.3, 12.68, -.3), (2.3, 12.68, .55), (2.94, 12.68, .55), (2.94, 12.68, -.3)], [[0, 1, 2, 3]])
block(a, 2.24, 3.0, 12.2, 12.68, -.35, .1)
flower(g, 2.62, 10.93, .15, .75, 7)
# Between pilaster and pier: two carved fields and a moulding.
plate(f, .06, [(1.0, 9.6), (2.24, 9.6), (2.24, 11.3), (0, 11.3), (0, 10.9), *[(1.24*sin(pi/2*i/8), 9.65+1.24*cos(pi/2*i/8)) for i in range(1, 7)]])
grid(a, [[(1.05, y, z), (2.24, y, z)] for y, z in ((10.24, .06), (10.28, .16), (10.36, .16), (10.4, .22), (10.48, .22), (10.5, .06))])
curl(g, 1.72, 10.78, .2, 0, 1, .06, n=10, tail=(2.12, 10.6))
sprig(g, 1.86, 10.98, 1.9, .3, .06, n=4)
curl(g, 1.78, 9.93, .2, pi, -1, .06, n=10, tail=(1.4, 10.12))
sprig(g, 1.95, 10.0, .4, .26, .06, n=3)
# Pilaster with a vase, its cap, and the bracket below.
block(a, 1.24, 1.92, 7.45, 9.25, 0, .16)
plate(f, .165, [(1.33, 7.5), (1.83, 7.5), (1.83, 9.22), (1.33, 9.22)])
plate(g, .22, [(1.48, 7.75), (1.68, 7.75), (1.74, 7.95), (1.72, 8.2), (1.64, 8.28), (1.7, 8.42), (1.46, 8.42), (1.52, 8.28), (1.44, 8.2), (1.42, 7.95)])
for y in (8.42, 8.72, 8.98):
    sprig(g, 1.58, y, pi/2, .3, .165, n=5)
for x in (1.28, 1.88):
    ribbon(g, [(x, 7.5), (x, 9.2)], .16, .03, .04)
sweep(a, [(1.04, 0), (1.04, .1), (1.18, .1), (1.18, .18), (1.98, .18), (1.98, .1), (2.24, .1)], [(9.25, 0), (9.29, .06), (9.38, .08), (9.42, .16), (9.52, .16), (9.55, 0)])
sweep(a, [(1.44, 0), (1.44, .12), (1.72, .12), (1.72, 0)], [(6.62, 0), (6.9, .05), (6.94, .1), (7.02, .1), (7.06, .06), (7.12, .12), (7.3, .32), (7.4, .36), (7.42, .3), (7.45, -.1)])
sprig(g, 1.58, 6.66, -pi/2, .24, .13, n=5)
plate(f, .05, [(0, 6.2), (2.24, 6.2), (2.24, 6.95), (0, 6.95)])
sprig(g, 1.0, 6.45, 1.2, .4, .05)
curl(g, .7, 6.5, .16, pi/2, 1, .05, n=9)
curl(g, 1.95, 6.5, .14, pi/2, -1, .05, n=9)
# Ring round the shell, and the framed top with its cornice.
band(a, 0, 9.65, 0, pi/2, 12, [(.98, .06), (.98, .14), (1.05, .16), (1.07, .1), (1.2, .1), (1.22, .2), (1.29, .2), (1.3, .06)], False)
for i in range(11):
    b = (4+8*i)*pi/180
    leaf(g, 1.07*sin(b), 9.65+1.07*cos(b), pi/2-b, .13, .055, .1, .06)
grid(a, [[(0, y, z), (1.38, y, z)] for y, z in ((11.2, .06), (11.22, .12), (11.3, .14), (11.34, .2), (11.5, .22), (11.54, .36), (11.63, .38), (11.66, 0))])
a.add([(1.38, y, z) for y, z in ((11.2, 0), (11.2, .06), (11.3, .14), (11.5, .22), (11.54, .36), (11.63, .38), (11.66, 0))], [list(range(7))[::-1]])
teeth(a, [(0, .2), (1.36, .2)], 11.38, 11.49, 0, .08, .15)
block(a, 1.1, 1.22, 10.5, 11.2, 0, .12)
# Outer pedestal, broken scroll, urn on its bracket, waterspout.
sweep(a, [(4.56, 0), (4.56, .72), (5.34, .72), (5.34, 0)], [(7.24, 0), (7.4, 0), (7.42, .05), (7.5, .07), (7.52, 0), (7.95, -.04), (8.0, -.5)])
block(a, 4.3, 4.56, 7.24, 8.0, 0, .4)
sweep(a, [(4.1, 0), (4.1, .5), (4.62, .5)], [(7.86, 0), (7.9, .06), (7.98, .06), (8.0, .12), (8.08, .12), (8.1, -.3)])
bow = [(4.38, 8.38), (4.52, 8.68), (4.78, 8.88), (5.1, 8.9), (5.34, 8.68), (5.5, 8.3), (5.7, 7.86)]
under = [(4.52, 8.3), (4.66, 8.5), (4.86, 8.64), (5.04, 8.66), (5.18, 8.5), (5.32, 8.16), (5.48, 7.76)]
out = .72
a.add([(x, y, out) for x, y in under+bow], [[i, i+1, 8+i, 7+i] for i in range(6)])
grid(a, [[(x, y, out) for x, y in bow], [(x, y, 0) for x, y in bow]])
grid(a, [[(x, y, 0) for x, y in under], [(x, y, out) for x, y in under]])
a.add([(5.48, 7.76, 0), (5.48, 7.76, out), (5.7, 7.86, out), (5.7, 7.86, 0)], [[0, 3, 2, 1][::-1]])
for i in range(6):
    (x0, y0), (x1, y1) = under[i], bow[i]
    leaf(g, x0+(x1-x0)*.1, y0+(y1-y0)*.1, 1.9-.42*i, .2, .06, out, .04)
# The rolled end is a short drum with its axis to the street.
roll = [(4.4+.2*cos(2*pi*i/14), 8.36+.2*sin(2*pi*i/14)) for i in range(14)]
grid(a, [[(x, y, .1) for x, y in roll[::-1]], [(x, y, out+.12) for x, y in roll[::-1]]][::-1], True)
plate(a, out+.12, roll)
curl(g, 4.4, 8.36, .16, 0, 1, out+.12, .03, .04, 10)
block(a, 4.7, 5.24, 7.9, 8.5, 0, .5)
sweep(a, [(4.72, 0), (4.72, .42), (5.62, .42), (5.62, 0)], [(9.0, -.3), (9.1, -.16), (9.16, -.1), (9.38, .0), (9.42, .06), (9.52, .08), (9.55, -.2)])
for i in range(6):
    leaf(g, 4.86+.125*i, 9.12, pi/2, .26, .055, .33, .05)
block(a, 4.86, 5.46, 9.5, 9.74, 0, .3)
sweep(a, [(4.8, 0), (4.8, .3), (5.52, .3), (5.52, 0)], [(9.74, 0), (9.78, .06), (9.86, .06), (9.9, -.1)])
block(a, 4.92, 5.4, 9.9, 10.9, 0, .24)
for x, m in ((4.8, -1), (5.5, 1)):
    ribbon(g, [(x+.06*sin(i*1.6), 9.95+.9*i/10) for i in range(11)], .02, .06, .1)
spout = Shape()
p, q = (5.6, 7.95, .1), (6.1, 7.98, 1.15)
ring = [(cos(2*pi*i/8), sin(2*pi*i/8)) for i in range(8)]
grid(spout, [[(o[0]+r*c*.9, o[1]+r*d, o[2]-r*c*.42) for c, d in ring] for o, r in ((p, .13), (q, .1), (q, .06), (p, .05))], True)
a.add(spout.points, spout.faces)
sweep(a, [(5.28, 0), (5.28, .05), (5.5, .05), (5.5, 0)], [(6.2, 0), (7.2, 0), (7.22, -.05)])
a.save('half-dressed', 'dressed')
fine(k, .5).save('half-behind', 'dressed')
fine(f, .62).save('half-field', 'field')
g.save('half-carving', 'carving')
for name in ('half-dressed', 'half-behind', 'half-field', 'half-carving'):
    put(name, 0, 0, 0)
    put(name, 0, 0, 0, -1, 1, 1)

# Columns. The vines on the lower part of each shaft are three rows of plain leaves here.
low_col = [(1.38, .4), (1.46, .42), (1.52, .38), (1.56, .31), (1.62, .35), (1.68, .34), (1.72, .26)]
turned('column', [*low_col, (2.94, .26), (2.97, .31), (3.06, .31), (3.09, .235), (4.2, .205), (4.24, .25), (4.3, .25), (4.33, .2)], 14, 'dressed', True)
turned('column-high', [(7.24, .38), (7.32, .4), (7.38, .34), (7.42, .29), (7.5, .32), (7.55, .24), (8.68, .24), (8.72, .29), (8.8, .29), (8.83, .24), (8.96, .24), (9.0, .2), (10.02, .175), (10.05, .22), (10.1, .22), (10.12, .18)], 14, 'dressed', True)


def round_leaves(s, rows):
    """Leaves standing on a round shaft: foot, height, radius at the foot, at the tip, width, how many, first angle."""
    for y, h, r0, r1, w, n, a0 in rows:
        for i in range(n):
            a = a0+2*pi*i/n
            t = Shape()
            t.add([(r*sin(a+b), y+v, r*cos(a+b)) for b, v, r in ((0, 0, r0), (w, .55*h, r0+(r1-r0)*.35), (0, h, r1), (-w, .55*h, r0+(r1-r0)*.35), (0, .5*h, r0+(r1-r0)*.35+.045))], [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]])
            look(s, t, (sin(a), 0, cos(a)))
            if r1 > r0+.05:
                # The tips curl away from the bell, so their backs can be seen.
                t.faces = [[0, 1, 2, 3]]
                look(s, t, (-sin(a), 0, -cos(a)))


for name, rows in (('drum', [(1.78, .38, .262, .27, .3, 7, 0), (2.14, .4, .262, .27, .3, 7, pi/7), (2.5, .4, .262, .27, .3, 7, 0)]),
                   ('drum-high', [(7.6, .34, .242, .25, .3, 7, 0), (7.94, .36, .242, .25, .3, 7, pi/7), (8.28, .36, .242, .25, .3, 7, 0)])):
    s = Shape()
    round_leaves(s, rows)
    s.save(name, 'carving')
for name, y, h, r0, wide in (('capital', 4.31, .47, .2, .36), ('capital-high', 10.1, .34, .18, .32)):
    turned(name+'-bell', [(y, r0), (y+.5*h, r0+.02), (y+.82*h, wide-.04)], 12, 'field', True)
    s = Shape()
    round_leaves(s, [(y, .5*h, r0+.01, r0+.13, .33, 8, 0), (y+.32*h, .55*h, r0+.02, wide+.05, .3, 8, pi/8)])
    s.save(name, 'carving')
    turned('abacus' if name == 'capital' else 'abacus-high', [(y+.8*h, .05), (y+.8*h+.001, wide-.05), (y+.86*h, wide), (y+h, wide), (y+h+.01, .05)], 4, turn=pi/4)
for m in (-1, 1):
    for x in (2.62, 4.86):
        for name in ('column', 'drum', 'capital-bell', 'capital', 'abacus'):
            put(name, m*x, 0, .64)
    for name in ('column-high', 'drum-high', 'capital-high-bell', 'capital-high', 'abacus-high'):
        put(name, m*2.62, 0, .47)

# --- Middle of the carved front ----------------------------------------------------------
mid, cut = Shape(), Shape()
flower(cut, 0, 4.72, .17, .1)
sprig(cut, 0, 5.2, pi/2, .3, .3, n=5)
for m in (-1, 1):
    curl(cut, m*.13, 5.22, .11, pi/2, -m, .3, n=8)
    leaf(cut, m*.05, 5.5, pi/2-m*.35, .36, .07, .34, .05)
block(mid, -.24, .24, 5.1, 5.6, 0, .3)
sweep(mid, [(-.16, 0), (-.16, .1), (.16, .1), (.16, 0)], [(5.5, .12), (5.85, .16), (5.9, .2), (5.98, .2), (6.02, .06), (6.3, .08), (6.72, .28), (6.76, .36), (6.86, .38), (6.92, .55), (7.0, .6)])
for x in (-.12, 0, .12):
    leaf(cut, x, 6.05, pi/2, .6, .06, .2, .07)
# Balcony. Its rim carries a row of small carved heads in reality, plain studs here.
rim = [(-1.12, 0), (-.98, .34), (-.62, .56), (.62, .56), (.98, .34), (1.12, 0)]
sweep(mid, rim, [(6.9, -.5), (6.95, -.18), (7.04, -.08), (7.08, 0), (7.12, .03), (7.4, .03), (7.44, .07), (7.5, .07), (7.5, -.1)])
teeth(mid, rim, 7.15, 7.38, .02, .1, .2)
mid.add([(x, 7.45, z) for x, z in rim], [list(range(6))])
# Niche with the shell. The two small side figures are plain arched panels.
z = -1.4
for m in (-1, 1):
    t = Shape()
    t.add([(m*.98, 7.45, 0), (m*.62, 7.45, z), (m*.62, 9.65, z), (m*.98, 9.65, 0)], [[0, 1, 2, 3]])
    look(mid, t, (-m, 0, .3))
    t = Shape()
    p = [(0, .55), (1, .55), (1, 1.5), (.85, 1.85), (.5, 2.0), (.15, 1.85), (0, 1.5)]
    t.add([(m*(.98-.36*(.2+.6*u)-.05), 7.45+v, z*(.2+.6*u)+.02) for u, v in p], [list(range(7))])
    look(cut, t, (-m, 0, .3))
back_wall = [(-.62, 7.45), (.62, 7.45), (.62, 9.65), (-.62, 9.65)]
glass = [(-.56, 7.6), (.56, 7.6), (.56, 9.3), (-.56, 9.3)]
plate(mid, z, back_wall, glass)
reveal(mid, glass, z-.3, z)
plate(dark, z-.3, glass)
for i in range(1, 7):
    x = -.56+1.12*i/7
    block(iron, x-.012, x+.012, 7.6, 9.3, z-.05, z-.03)
for y in (7.95, 8.3, 8.65, 9.0):
    block(iron, -.56, .56, y-.012, y+.012, z-.03, z-.01)
for x in (-.19, .19):
    block(wood, x-.03, x+.03, 7.6, 9.3, z-.25, z-.2)
mid.add([(-.98, 7.45, 0), (.98, 7.45, 0), (.62, 7.45, z), (-.62, 7.45, z)], [[0, 1, 2, 3]])
mid.add([(-.98, 9.65, 0), (.98, 9.65, 0), (.62, 9.65, z), (-.62, 9.65, z)], [[3, 2, 1, 0]])
shell(mid, 0, 9.64, .97, 1.4, .06, 26, 5)
mid.save('middle', 'dressed')
cut.save('middle-carving', 'carving')

# --- Hanging ornaments below the tower's cornice -----------------------------------------
p = Shape()
block(p, -.06, .06, 11.42, 11.8, 0, .07)
for m in (-1, 1):
    ribbon(p, [(m*.1, 11.78), (m*.2, 11.62), (m*.32, 11.52)], 0, .035, .06)
    curl(p, m*.44, 11.68, .11, pi if m > 0 else 0, -m, 0, .035, .06, 9)
    curl(p, m*.24, 11.45, .1, pi/2, -m, 0, .035, .06, 9)
    leaf(p, m*.5, 11.56, -pi/2+m*.5, .24, .06, 0)
    curl(p, m*.08, 11.26, .08, pi/2, -m, 0, .03, .05, 7)
leaf(p, 0, 11.24, -pi/2, .17, .05, 0)
p.save('pendant', 'aged')
for x in (5.4, 7.3, 9.25, 11.15):
    put('pendant', x, 0, 0)
t = Shape()
for z, w in ((1.1, 1.5), (3.1, 1.5), (5.1, 1.5), (7.1, 1.5)):
    t.add([(z+w*x, 11.8+(y-11.8)*1.2, o) for x, y, o in p.points], p.faces)
s = Shape()
turn(s, t, west)
s.save('pendants-side', 'aged')

# --- Long side wall, its doorway and the roofs ---------------------------------------------
t, d = Shape(), Shape()
ax = 16.6
gate = arch(1.35, foot, 2.85, 14, x=ax)
blind = [(9.95, 2.15), (10.95, 2.15), (10.95, 3.85), (9.95, 3.85)]
plate(t, 0, [(8.2, foot), (-back, foot), (-back, low-.2), (8.2, low-.2)], gate, blind)
reveal(t, blind, -.35, 0)
plate(t, -.35, blind)
turn(walls, t, side)
t = Shape()
reveal(t, gate, -.6, .1)
ped = 2.35
for m in (-1, 1):
    x = ax+m*ped
    block(t, x-.62, x+.62, foot, .95, 0, .62)
    sweep(t, [(x-.62, 0), (x-.62, .62), (x+.62, .62), (x+.62, 0)], [(.95, 0), (1.0, .08), (1.08, .08), (1.12, -.3)])
    block(t, x-.5, x+.5, 1.1, 4.7, 0, .12)
    sweep(t, [(x-.5, .1), (x-.5, .4), (x+.5, .4), (x+.5, .1)], [(4.62, -.1), (4.66, .02), (4.76, .04), (4.8, .14), (4.92, .16), (4.96, -.02), (5.36, -.02), (5.4, .08), (5.5, .12), (5.54, .22), (5.64, .22), (5.68, -.2), (5.68, -.4)])
sweep(t, [(ax-ped+.5, .1), (ax+ped-.5, .1)], [(5.36, 0), (5.4, .08), (5.5, .1), (5.54, .18), (5.64, .18), (5.66, -.1)])
plate(t, .1, [(ax-1.85, foot), (ax+1.85, foot), (ax+1.85, 5.4), (ax-1.85, 5.4)], gate)
band(t, ax, 2.85, -pi/2, pi/2, 16, [(1.35, .1), (1.35, .16), (1.62, .16), (1.64, .22), (1.74, .22), (1.75, .1)], False)
for m in (-1, 1):
    x0, x1 = sorted((ax+m*1.33, ax+m*1.76))
    block(t, x0, x1, 2.72, 2.88, .1, .24)
band(t, ax, 6.1, -pi/2, pi/2, 18, [(1.5, 0), (1.5, .12), (1.56, .2), (1.8, .22), (1.84, 0)], False)
for m in (-1, 1):
    x0, x1 = sorted((ax+m*1.5, ax+m*1.82))
    block(t, x0, x1, 5.6, 6.1, 0, .21)
    x0, x1 = sorted((ax+m*.44, ax+m*.66))
    block(t, x0, x1, 5.66, 6.5, 0, .12)
    block(t, x0-.05, x1+.05, 6.5, 6.64, 0, .2)
band(t, ax, 6.64, -pi/2, pi/2, 12, [(.44, 0), (.44, .12), (.66, .12), (.68, 0)], False)
plate(d, .02, arch(.42, 5.66, 6.64, 10, x=ax))
turn(trim, t, side)
turn(dark, d, side)
t = Shape()
plate(t, -.58, gate)
for x in (-.68, 0, .68):
    block(t, ax+x-.03, ax+x+.03, foot, 4.1, -.58, -.53)
turn(wood, t, side)
cope = [(low-.2, 0), (low-.16, .06), (low-.05, .06), (low, 0), (low, -.6), (low-.4, -.6)]
sweep(trim, [(side, -8.2), (side, back), (nave, back)], cope)
# The arch of the doorway pushes the coping up a little.
t = Shape()
band(t, ax, 6.1, -.5, .5, 8, [(1.84, .0), (2.2, .1), (2.3, .1), (2.35, -.3)], True)
turn(trim, t, side)
walls.add([(side, foot, back), (nave, foot, back), (nave, low-.2, back), (side, low-.2, back)], [[0, 1, 2, 3]])
walls.add([(nave, foot, back), (nave, foot, rear), (nave, 8.9, rear), (nave, 8.9, back)], [[0, 1, 2, 3]])
walls.add([(nave, low-.4, -8.2), (nave, low-.4, back), (nave, 8.9, back), (nave, 8.9, -8.2)], [[0, 1, 2, 3]])
walls.add([(nave, foot, rear), (-6.4, foot, rear), (-6.4, 8.9, rear), (nave, 8.9, rear)], [[0, 1, 2, 3]])
t = Shape()
t.add([(side-.6, low-.4, -8.2), (nave, 8.95, -8.2), (nave, 8.95, back), (side-.6, low-.4, back)], [[0, 1, 2, 3]])
look(red, t, (0, 1, 0))
walls.add([(side-.6, low-.4, back), (nave, low-.4, back), (nave, 8.95, back)], [[0, 1, 2]])
# East side, not seen in any photograph: the same height, plain.
walls.add([(east, foot, back), (east, foot, -3), (east, low, -3), (east, low, back)], [[0, 1, 2, 3]])
walls.add([(-6.4, foot, back), (east, foot, back), (east, low, back), (-6.4, low, back)], [[0, 1, 2, 3]])
walls.add([(-6.4, foot, rear), (-6.4, foot, back), (-6.4, 8.9, back), (-6.4, 8.9, rear)], [[0, 1, 2, 3]])
walls.add([(-6.4, low, back), (-6.4, low, -3), (-6.4, 8.9, -3), (-6.4, 8.9, back)], [[0, 1, 2, 3]])
t = Shape()
t.add([(-6.4, low, -3), (east, low, -3), (east, low, back), (-6.4, low, back)], [[0, 1, 2, 3]])
look(red, t, (0, 1, 0))
# Round roof of the nave. Its low side windows are left out.
n = 14
line = [(-.2-6.2*cos(pi*i/n), 8.9+3.9*sin(pi*i/n)**.9) for i in range(n+1)]
# Its south end is rounded off, as seen from Calle Sucre.
t = Shape()
round_off = [(-3, 1)]+[(rear+6.2*(1-sin(pi/2*i/6)), max(.02, cos(pi/2*i/6))) for i in range(7)]
grid(t, [[(-.2+(x+.2)*q, 8.9+(y-8.9)*q, z) for x, y in line] for z, q in round_off])
t.save('vault', 'tin', True)
tin.add([(x, y, -3) for x, y in line], [list(range(n+1))[::-1]])
tin.add([(6.0, 8.9, -3), (6.0, 8.9, rear), (-6.4, 8.9, rear), (-6.4, 8.9, -3)], [[0, 1, 2, 3]])

# --- Belfry ----------------------------------------------------------------------------------
blue, cream, line = Shape(), Shape(), Shape()
cx, cz, h = 9.28, -3.8, 2.1
floor = top+.3
hole = arch(.76, floor, 15.24, 12)
ringed = [(.3*cos(2*pi*i/16), 16.84+.3*sin(2*pi*i/16)) for i in range(16)]


def wall(s):
    plate(s, h, [(-h, floor), (h, floor), (h, 18.6), (-h, 18.6)], hole, ringed)
    reveal(s, hole, h-.65, h)


def inside(s):
    """Back of the same wall, seen through the other openings."""
    t = Shape()
    plate(t, 0, [(-h+.65, floor), (h-.65, floor), (h-.65, 16.45), (-h+.65, 16.45)], hole)
    s.add([(-x, y, h-.65) for x, y, _ in t.points], [f for f in t.faces])


four(blue, wall, cx, cz)
four(dark, inside, cx, cz)
dark.add([(cx+x, 16.45, cz+z) for x, z in ((-1.45, -1.45), (1.45, -1.45), (1.45, 1.45), (-1.45, 1.45))], [[0, 1, 2, 3]])
four(dark, lambda s: plate(s, h-.2, [(x*1.1, 16.84+(y-16.84)*1.1) for x, y in ringed]), cx, cz)


def dress(s):
    for m in (-1, 1):
        x0, x1 = sorted((m*1.46, m*2.18))
        grid(s, [[(x0, y, h+.08), (x1, y, h+.08)] for y in (13.4, 18.3)])
        e = m*1.46
        t = Shape()
        t.add([(e, 13.4, h), (e, 13.4, h+.08), (e, 18.3, h+.08), (e, 18.3, h)], [[0, 1, 2, 3]])
        look(s, t, (-m, 0, 0))
        x0, x1 = sorted((m*1.4, m*2.28))
        grid(s, [[(x0, y, z), (x1, y, z)] for y, z in ((floor, h+.18), (13.36, h+.18), (13.42, h+.08))])
        t = Shape()
        t.add([(m*1.4, floor, h), (m*1.4, floor, h+.18), (m*1.4, 13.36, h+.18), (m*1.4, 13.42, h)], [[0, 1, 2, 3]])
        look(s, t, (-m, 0, 0))
    band(s, 0, 15.24, -pi/2, pi/2, 14, [(.76, h), (.76, h+.06), (.88, h+.06), (.9, h+.1), (.98, h+.1), (.98, h)])
    band(s, 0, 16.84, 0, 2*pi, 16, [(.3, h-.2), (.3, h+.06), (.42, h+.06), (.43, h)], False)


four(cream, dress, cx, cz)
square = [(cx+x, cz+z) for x, z in ((-1, -1), (-1, 1), (1, 1), (1, -1))]
box4 = [(cx+(x-cx)*2.18, cz+(z-cz)*2.18) for x, z in square]
sweep(cream, box4, [(17.76, -.08), (17.8, .1), (17.94, .12), (17.98, 0), (18.0, -.08)], True)
sweep(cream, box4, [(18.3, -.08), (18.32, .03), (18.42, .05), (18.46, .12), (18.56, .14), (18.6, .26), (18.7, .3), (18.76, .38), (18.88, .4), (18.92, .3), (18.94, -.5)], True)
cream.add([(cx+x*1.7, 18.94, cz+z*1.7) for x, z in ((-1, -1), (-1, 1), (1, 1), (1, -1))], [[0, 1, 2, 3]])


def joints(s):
    for i in range(9):
        y = 17.22-.44*i
        w = max(0, .98**2-(y-15.24)**2)**.5 if y > 15.24 else .76
        w = max(w, (max(0, .43**2-(y-16.84)**2))**.5)
        for x0, x1 in (((-1.46, -w), (w, 1.46)) if w else ((-1.46, 1.46),)):
            grid(s, [[(x0, y-.03, h+.02), (x1, y-.03, h+.02)], [(x0, y+.03, h+.02), (x1, y+.03, h+.02)]])


four(line, joints, cx, cz)
blue.save('belfry', 'blue')
cream.save('belfry-trim', 'cream')
line.save('belfry-lines', 'cream')
turned('dome', [(18.92, 1.98), (19.4, 1.99), (19.85, 1.93), (20.1, 1.86)], 28, 'blue', True)
turned('dome-net', [(20.1, 1.87), (20.4, 1.72), (20.7, 1.5), (21.0, 1.22)], 28, 'net', True)
turned('dome-top', [(20.96, 1.2), (21.02, 1.27), (21.18, 1.3), (21.36, 1.22), (21.52, .98), (21.72, .66), (21.95, .45), (22.2, .34), (22.42, .31), (22.44, .36), (22.52, .37), (22.6, .46), (22.76, .5), (22.9, .45), (23.02, .28), (23.2, .13), (23.42, .08), (23.5, .02)], 16, 'blue', True)
for name in ('dome', 'dome-net', 'dome-top'):
    put(name, cx, 0, cz)
s = Shape()
for i in range(28):
    b, w = 2*pi*i/28, pi/28
    s.add([(cx+r*sin(c), y, cz+r*cos(c)) for c, y, r in ((b-w, 20.12, 1.89), (b, 19.88, 1.945), (b+w, 20.12, 1.89))], [[0, 1, 2]])
s.save('dome-hem', 'cream')
# Scrolled figures on the four corners, simplified to one curved fin each.
turned('fin', [(0, .3), (.16, .3), (.2, .22), (.36, .24), (.5, .15), (.66, .17), (.8, .09), (1.0, .1), (1.1, .02)], 4, 'cream', turn=pi/4)
for x, z in ((-1, -1), (-1, 1), (1, 1), (1, -1)):
    put('fin', cx+x*1.95, 18.9, cz+z*1.95)
cross = Shape()
block(cross, cx-.03, cx+.03, 23.42, 24.9, cz-.03, cz+.03)
block(cross, cx-.36, cx+.36, 24.38, 24.44, cz-.025, cz+.025)
iron.add(cross.points, cross.faces)
block(iron, -.04, .04, 12.5, 18.9, -.7, -.62)
block(trim, -.25, .25, 12.48, 12.8, -.9, -.42)

for name, shape, material in (('walls', walls, 'wall'), ('trim', trim, 'dressed'), ('dark', dark, 'dark'), ('iron', iron, 'iron'),
                              ('wood', wood, 'wood'), ('roof', red, 'red'), ('nave', tin, 'tin'), ('cornice', aged, 'aged')):
    shape.save(name, material)

# --- Forecourt: pillars, low wall and railing. Kept apart so that it can be left out ------------
yard, bars = Shape(), Shape()
edge, line = 11.75, 14.45
turned('yard-pillar', [(foot, .78), (.55, .78), (.62, .7), (2.62, .68), (2.66, .76), (2.76, .8), (2.8, .74), (2.95, .78), (3.0, .86), (3.12, .88), (3.16, .74), (3.62, .7), (3.68, .6)], 4, 'wall', turn=pi/4)
turned('yard-cap', [(3.68, .6), (3.681, .01)], 4, 'dressed', turn=pi/4)
for x in (edge, 2.25, -2.25):
    put('yard-pillar', x, 0, line)
    put('yard-cap', x, 0, line)
block(yard, 2.95, edge-.6, foot, .45, line-.3, line+.3)
block(yard, edge-.3, edge+.3, foot, .45, 1.9, line-.6)
yard.save('yard-wall', 'wall')
b = Shape()
grid(b, [[(r*cos(2*pi*i/3+.5), y, r*sin(2*pi*i/3+.5)) for i in range(3)][::-1] for y, r in ((0, .014), (1.68, .014), (1.72, .04), (1.95, .002))], True)
b.save('yard-bar', 'iron')
n = 46
for i in range(n):
    put('yard-bar', 3.05+(edge-.8-3.05)*(i+.5)/n, .45, line)
n = 72
for i in range(n):
    put('yard-bar', edge, .45, 1.9+(line-.8-1.9)*(i+.5)/n)
for y in (.6, 2.0):
    block(bars, 2.9, edge-.6, y-.02, y+.02, line-.02, line+.02)
    block(bars, edge-.02, edge+.02, y-.02, y+.02, .3, line-.6)
n = 10
for i in range(n):
    put('yard-bar', edge, .1, .35+1.5*(i+.5)/n, 1, 1.18, 1)
block(bars, edge-.04, edge+.04, foot, 2.4, 1.82, 1.9)
bars.save('yard-rail', 'iron')
hollows()
write('church.json')
