"""DCC_22 and DCC_23. Casa del Moral, after references/casa-del-moral.

Original geometry. The photographs are not used as textures. The outline of the house and
of its patio come from OpenStreetMap. Everything on the street front was worked out from
three photographs in the public domain, solved together with the eye at 1.6 m: street.jpg and
arms.jpg by Valentin Ramirez, 2007, and overview.jpg by Pburka, 2009. Parts that none of the
three shows are plain or left out.

Metres. x runs along Calle Moral to the west, which is to the right for someone who looks at
the front, from the axis of the door. y is up from the threshold and z out to the street.
Run by tools/blender/casaMoral/build.mjs.
"""
import sys
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path[:0] = [str(here), str(here.parent/'compania')]
from carving import ONE, PAIR  # noqa: E402
from shape import Shape, Vector, cos, grid, math, pi, plate, put, reveal, rim, sin, sweep, teeth, tessellate_polygon, turned, write  # noqa: E402

foot = -1.5                                  # under the lowest pavement a sloping street may have
west, east, back = 16.66, -19.14, -30.2       # the mapped outline
top = 6.25
yard = (-11.7, 8.65, -6.75, -23.1)            # patio: east, west, near, far
gate_x, gate_r, spring = -.4, 1.42, 2.18      # arch between the entrance and the patio

walls, trim, carved, relief, dark, iron, wood, red, white, paving, plaster = (Shape() for _ in range(11))


def block(s, x0, x1, y0, y1, z0, z1):
    s.add([(x, y, z) for y in (y0, y1) for x, z in ((x0, z0), (x0, z1), (x1, z1), (x1, z0))],
          [[1, 2, 6, 5], [0, 1, 5, 4], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7], [3, 2, 1, 0]])


def rect(x0, x1, y0, y1):
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


def returns(x0, x1, z, out):
    """Plan of something that stands out from a wall, with its two ends."""
    return [(x0, z), (x0, z+out), (x1, z+out), (x1, z)]


# --- Relief: soft shapes that stand out from a face ----------------------------------
def soften(path, closed=False):
    """Cut the corners of a path once."""
    n = len(path)
    pairs = [(path[i], path[(i+1) % n]) for i in range(n if closed else n-1)]
    cut = [(a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t) for a, b in pairs for t in (.25, .75)]
    return cut if closed else [path[0], *cut[1:-1], path[-1]]


def puff(s, z, h, outline):
    if len(outline) < 9:
        outline = soften(outline, True)
    area = sum(a[0]*b[1]-b[0]*a[1] for a, b in zip(outline, outline[1:]+outline[:1]))
    pts = outline if area > 0 else outline[::-1]
    n, cx, cy = len(pts), sum(p[0] for p in pts)/len(pts), sum(p[1] for p in pts)/len(pts)
    size = min(math.hypot(x-cx, y-cy) for x, y in pts)
    k = max(.55, 1-.035/size)
    rows = [[(cx+(x-cx)*f, cy+(y-cy)*f, z+d) for x, y in pts] for f, d in ((1, -.01), ((1+k)/2, h*.8), (k*.93, h))]
    at = len(s.points)
    grid(s, rows, True)
    inner = [Vector((x, y, 0)) for x, y, _ in rows[-1]]
    faces = []
    for a, b, c in tessellate_polygon([inner]):
        turn = (inner[b]-inner[a]).cross(inner[c]-inner[a]).z
        if abs(turn) > 1e-7:
            faces.append([at+2*n+i for i in ((a, b, c) if turn > 0 else (a, c, b))])
    s.faces += faces


def tube(s, w, z, h, path):
    path = soften(path) if len(path) > 2 else path
    w *= 1.2
    rows = []
    for i, (x, y) in enumerate(path):
        (x0, y0), (x1, y1) = path[max(0, i-1)], path[min(len(path)-1, i+1)]
        d = math.hypot(x1-x0, y1-y0)
        nx, ny = -(y1-y0)/d*w/2, (x1-x0)/d*w/2
        # From the right edge over the crown to the left one.
        rows.append([(x-nx*a, y-ny*a, z+b) for a, b in ((1, -.01), (.75, h*.75), (0, h), (-.75, h*.75), (-1, -.01))])
    at, n = len(s.points), len(path)
    s.points += [p for r in rows for p in r]
    s.faces += [[at+5*i+j, at+5*i+j+1, at+5*i+j+6, at+5*i+j+5][::-1] for i in range(n-1) for j in range(4)]
    s.faces += [[at+j for j in range(5)][::-1], [at+5*(n-1)+j for j in range(5)]]


def disc(s, z, h, c, a, b, n=10):
    puff(s, z, h, [(c[0]+a*cos(2*pi*i/n), c[1]+b*sin(2*pi*i/n)) for i in range(n)])


def flower(name, r, petals, h=.05, leaves=True):
    """Rosette in a square field: a button, petals and, in the corners, four leaves."""
    s = Shape()
    for i in range(petals):
        a = 2*pi*i/petals
        u, v, w = (cos(a), sin(a)), (-sin(a), cos(a)), r*sin(pi/petals)*.92
        pts = [(r*f*u[0]+w*g*v[0], r*f*u[1]+w*g*v[1], b) for f, g, b in ((.26, 0, 0), (.72, -1, 0), (1, 0, 0), (.72, 1, 0), (.68, 0, h))]
        s.add(pts, [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]])
    if leaves:
        for a, b in ((1, 1), (-1, 1), (-1, -1), (1, -1)):
            q = [(a*r*.98, b*r*.98), (a*r*.98, b*r*.55), (a*r*.6, b*r*.6), (a*r*.55, b*r*.98)]
            q = q if a*b < 0 else q[::-1]
            s.add([(x, y, 0) for x, y in q]+[(a*r*.8, b*r*.8, h*.7)], [[i, (i+1) % 4, 4] for i in range(4)])
    disc(s, .01, h*1.1, (0, 0), r*.28, r*.28, 6)
    s.save(name, 'carved')


# --- Walls of the house -----------------------------------------------------------------
# The openings nearly fill their grilles, as in street.jpg (ENV_89).
windows = {                                   # centre: opening, lintel mouldings, grille
    'one': dict(x=-8.82, w=.88, y0=.26, y1=2.43, gw=.98, g0=.15, g1=2.54, low=2.87, high=3.75, cap=(.93, 1.22, 1.97), half=1.38, sill=False),
    'two': dict(x=6.22, w=.8, y0=.7, y1=2.54, gw=.9, g0=.66, g1=2.64, low=3.56, high=4.52, cap=(.66, 1.1, 2.77), half=1.32, sill=True),
    'three': dict(x=9.27, w=.78, y0=.7, y1=2.56, gw=.88, g0=.66, g1=2.66, low=3.55, high=4.5, cap=(.66, 1.1, 2.76), half=1.32, sill=True),
    'four': dict(x=14.28, w=.7, y0=.48, y1=2.38, gw=.8, g0=.44, g1=2.48, low=2.58, high=3.42, cap=(.74, 1.02, 1.92), half=1.12, sill=True),
}
door = rect(-1.72, 1.72, foot, 4.44)          # the stones of the doorway close this
holes = [rect(v['x']-v['w'], v['x']+v['w'], v['y0'], v['y1']) for v in windows.values()]
lower = [(-9.98, -6.05), (6.0, 10.3), (10.95, 14.95)]
edge = 5.72                                  # a shallow step runs along the parapet between the spouts
plate(walls, 0, [(east, foot), (west, foot), (west, edge), (east, edge)], door, *holes)
cuts = [east, *[x for a in lower for x in a], west]
for i in range(len(cuts)-1):
    x0, x1 = cuts[i:i+2]
    z = -.13 if i % 2 else 0
    plate(walls, z, rect(x0, x1, edge, top if z == 0 else top-.07))
    y = top if z == 0 else top-.07
    walls.add([(x0, y, z), (x1, y, z), (x1, y, -.62), (x0, y, -.62)], [[0, 1, 2, 3]])
    walls.add([(x0, 5.2, -.62), (x1, 5.2, -.62), (x1, y, -.62), (x0, y, -.62)], [[3, 2, 1, 0]])
    if i % 2:
        walls.add([(x0, edge, z), (x1, edge, z), (x1, edge, 0), (x0, edge, 0)], [[3, 2, 1, 0]])
        walls.add([(x0, edge, 0), (x0, top, 0), (x0, top, z), (x0, edge, z)], [[3, 2, 1, 0]])
        walls.add([(x1, edge, 0), (x1, top, 0), (x1, top, z), (x1, edge, z)], [[0, 1, 2, 3]])
        for x, turn in ((x0, 1), (x1, -1)):
            walls.add([(x, y, z), (x, top, z), (x, top, -.62), (x, y, -.62)], [[0, 1, 2, 3][::turn]])

# West side on Calle Simón Bolívar, back and east side. No open photograph shows them.
for a, b in (((west, 0), (west, back)), ((west, back), (east, back)), ((east, back), (east, 0))):
    walls.add([(x, y, z) for x, z in (a, b) for y in (foot, top)], [[0, 2, 3, 1]])
# Parapet of the other three sides, and the flat roof behind it.
i = .62
inner = [(west-i, -i), (west-i, back+i), (east+i, back+i), (east+i, -i)]
outer = [(west, -i), (west, back), (east, back), (east, -i)]
for k in range(3):
    a, b, c, d = outer[k], outer[k+1], inner[k+1], inner[k]
    walls.add([(x, top, z) for x, z in (a, b, c, d)], [[0, 1, 2, 3]])
    walls.add([(c[0], 5.2, c[1]), (d[0], 5.2, d[1]), (d[0], top, d[1]), (c[0], top, c[1])], [[0, 1, 2, 3]])
e, w, n, f = yard
for x0, x1, z0, z1 in ((east+i, west-i, n, -i), (east+i, west-i, back+i, f), (east+i, e, f, n), (w, west-i, f, n)):
    walls.add([(x0, 5.2, z1), (x1, 5.2, z1), (x1, 5.2, z0), (x0, 5.2, z0)], [[0, 1, 2, 3]])

# Pilaster at the west corner, seen from the street in street.jpg.
sweep(trim, [(15.92, 0), (15.92, .12), (west+.12, .12), (west+.12, -.62), (west, -.62)],
      [(foot, .06), (.42, .06), (.48, 0), (4.3, 0), (4.34, .07), (4.44, .08), (4.48, .16), (4.6, .18), (4.62, -.12)])

# --- Doorway ----------------------------------------------------------------------------
lintel = 3.13
jamb = 1.16
for m in (-1, 1):
    plan = [(jamb, -.9), (jamb, .1), (1.66, .1), (1.66, .06), (1.76, .06), (1.76, .22), (2.23, .22), (2.23, 0)]
    plan = plan if m > 0 else [(-x, z) for x, z in plan[::-1]]
    sweep(trim, plan, [(foot, 0), (2.62, 0)])
    # Plinth under the outer pilaster only.
    sweep(trim, returns(*sorted((m*1.72, m*2.27)), 0, .26), [(foot, .1), (.1, .1), (.13, .06), (.2, .05), (.26, -.04)])
    cap = [(2.6, 0), (2.62, .05), (2.7, .07), (2.74, .02), (2.84, .04), (2.88, .1), (3.02, .15), (3.12, .19), (3.16, .19), (3.16, -.1)]
    sweep(trim, plan, cap)
    teeth(carved, plan, 2.9, 3.03, .06, .175, .085)
    # Upper pilaster with its two carved fields.
    x0, x1 = sorted((m*1.81, m*2.29))
    sweep(trim, returns(x0, x1, 0, .16), [(3.14, 0), (4.24, 0)])
    put('daisy', m*2.05, 4.02, .16, .21, .21, 1)
    put('daisy', m*2.05, 3.48, .16, .19, .19, 1)
    for a in (-1, 1):
        tube(relief, .055, .16, .05, [(m*2.05+a*.03, 3.68), (m*2.05+a*.1, 3.79), (m*2.05+a*.18, 3.7)])
        tube(relief, .055, .16, .05, [(m*2.05+a*.02, 3.32), (m*2.05+a*.13, 3.27), (m*2.05+a*.17, 3.2), (m*2.05+a*.09, 3.19)])
    # Moulding over it. It stops short of the bracket in the middle.
    plan = [(.73, .05), (.73, .1), (1.75, .1), (1.75, .16), (2.29, .16), (2.29, 0)]
    plan = plan if m > 0 else [(-x, z) for x, z in plan[::-1]]
    sweep(trim, plan, [(4.2, -.04), (4.21, .04), (4.28, .07), (4.31, .1), (4.36, .11), (4.4, .19), (4.46, .22), (4.48, .2), (4.5, -.06)])
    teeth(carved, plan, 4.215, 4.285, .03, .085, .06)
    teeth(carved, plan, 4.375, 4.455, .1, .225, .075)
    for k in range(4):
        put('daisy' if k % 2 else 'rosette', m*(.555+k*.33), 4.015, .08, .155, .2, 1)

# Reaches behind the carved pilasters. Any narrower and the sky shows beside them.
plate(trim, .08, [(-1.84, lintel), (1.84, lintel), (1.84, 4.46), (-1.84, 4.46)])
trim.add([(-1.72, lintel, -.9), (1.72, lintel, -.9), (1.72, lintel, .08), (-1.72, lintel, .08)], [[0, 1, 2, 3]])
# Bracket: steps that shrink downwards, then six rows of small blocks.
steps = [(3.76, .24, .2), (3.83, .27, .24), (3.85, .31, .28), (3.91, .32, .3), (3.93, .36, .34), (4.0, .37, .36), (4.02, .42, .4),
         (4.11, .43, .42), (4.13, .46, .46), (4.19, .46, .46), (4.21, .5, .5), (4.32, .51, .52), (4.34, .56, .56), (4.4, .57, .57)]
grid(trim, [[(-h, y, .06), (-h, y, .08+d), (h, y, .08+d), (h, y, .06)] for y, h, d in steps])
trim.add([(-.57, 4.4, .06), (-.57, 4.4, .65), (.57, 4.4, .65), (.57, 4.4, .06)], [[0, 1, 2, 3]])
teeth(carved, returns(-.5, .5, 0, .57), 4.225, 4.325, -.02, .075, .08)
grid(trim, [[(-h, y, .06), (-h, y, .08+d), (h, y, .08+d), (h, y, .06)] for y, h, d in ((3.15, .16, .09), (3.78, .22, .17))])
trim.add([(-.16, 3.15, .06), (.16, 3.15, .06), (.16, 3.15, .17), (-.16, 3.15, .17)], [[0, 1, 2, 3]])
for k in range(6):
    y = 3.17+k*.102
    h, d = .16+.06*(y-3.15)/.63, .17+.08*(y-3.15)/.65
    for j in range(5):
        a = -h+2*h*j/5
        o = .075 if (j+k) % 2 else .035
        block(carved, a+.004, a+2*h/5-.004, y, y+.092, d-.02, d+o)
# Small head on the edge of the bracket.
disc(relief, .6, .15, (0, 4.34), .085, .11, 10)
disc(relief, .7, .1, (0, 4.32), .02, .045, 6)
for m in (-1, 1):
    disc(relief, .6, .1, (m*.12, 4.39), .07, .05, 8)
    disc(relief, .7, .055, (m*.034, 4.365), .016, .012, 6)

# Tympanum and the hood over it.
cy, r = 4.89, 1.755
n = 26
half = [(r*cos(pi*k/n), cy+r*sin(pi*k/n)) for k in range(n+1)]
plate(trim, .02, [(-r, 4.44), (r, 4.44), *half])
for kind, *rest in PAIR+ONE:
    copies = (1, -1) if (kind, *rest) in PAIR else (1,)
    rest[1 if kind == 'tube' else 0] *= 1.2
    for m in copies:
        if kind == 'puff':
            puff(relief, .02, rest[0], [(m*x, y) for x, y in rest[1]])
        elif kind == 'tube':
            tube(relief, rest[0], .02, rest[1], [(m*x, y) for x, y in rest[2]])
        else:
            disc(relief, .02, rest[0], (m*rest[1][0], rest[1][1]), rest[2], rest[3])

# The hood follows the arch, then turns out into two sloping ears. It is open at the top.
gap = math.radians(21.5)
base = [(r*sin(a), cy+r*cos(a)) for a in (gap+(math.radians(78)-gap)*k/12 for k in range(13))]
base += [(2.37, 4.69)]
profile = [(-.02, 0), (-.02, .1), (.04, .13), (.08, .22), (.16, .25), (.19, .33), (.27, .37), (.31, .47), (.41, .52), (.45, .5), (.45, -.05)]


def along(m):
    """Points of the hood with the direction in which it grows."""
    out = []
    for k, (x, y) in enumerate(base):
        ns = []
        for a, b in ((k-1, k), (k, k+1)):
            if a >= 0 and b < len(base):
                dx, dy = base[b][0]-base[a][0], base[b][1]-base[a][1]
                d = math.hypot(dx, dy)
                ns.append((-dy/d, dx/d))
        (ax, ay), (bx, by) = ns[0], ns[-1]
        q = 1+ax*bx+ay*by
        out.append((m*x, y, m*(ax+bx)/q, (ay+by)/q))
    return out


for m in (-1, 1):
    row = along(m)
    grid(trim, [[(x+o*u, y+o*v, z) for x, y, u, v in (row if m > 0 else row[::-1])] for o, z in profile])
    for k in (0, -1):
        x, y, u, v = row[k]
        cap = [(x+o*u, y+o*v, z) for o, z in profile]+[(x, y, -.05)]
        trim.add(cap, [list(range(len(cap)))[::-1 if (k == 0) == (m > 0) else 1]])
    # Leaves along its two carved bands.
    for o0, o1, z, h, step in ((.085, .158, .235, .035, .075), (.315, .405, .49, .04, .08)):
        for (x0, y0, u0, v0), (x1, y1, u1, v1) in zip(row, row[1:]):
            d = math.hypot(x1+o1*u1-x0-o1*u0, y1+o1*v1-y0-o1*v0)
            for j in range(count := max(1, round(d/step))):
                p = []
                for t in ((j+.18)/count, (j+.82)/count):
                    x, y, u, v = (a+(b-a)*t for a, b in zip((x0, y0, u0, v0), (x1, y1, u1, v1)))
                    p += [(x+o0*u, y+o0*v), (x+o1*u, y+o1*v)]
                q = [p[0], p[1], p[3], p[2]] if m > 0 else [p[2], p[3], p[1], p[0]]
                q = q[::-1]
                mid = [(sum(a[0] for a in q)/4*.45+a[0]*.55, sum(a[1] for a in q)/4*.45+a[1]*.55) for a in q]
                carved.add([(a, b, z-.03) for a, b in q]+[(a, b, z+h) for a, b in mid],
                           [[4, 5, 6, 7]]+[[i, (i+1) % 4, 4+(i+1) % 4, 4+i] for i in range(4)])
    # Stone between the ear and the moulding below, with a simple leaf.
    s = [(1.7, 4.44), (2.27, 4.44), (2.27, 4.84), (1.8, 5.22), (1.7, 5.22)]
    s = s if m > 0 else [(-x, y) for x, y in s[::-1]]
    plate(trim, .16, s)
    ring = [(m*2.27, 4.44), (m*2.27, 4.84)]
    trim.add([(x, y, z) for z in (0, .16) for x, y in ring], [[0, 1, 3, 2][::-m]])
    trim.add([(m*1.7, y, z) for z in (.0, .16) for y in (4.44, 5.22)], [[0, 1, 3, 2][::m]])
    tube(relief, .09, .16, .05, [(m*1.84, 4.56), (m*1.95, 4.72), (m*1.86, 4.88)])
    tube(relief, .09, .16, .05, [(m*2.18, 4.56), (m*2.06, 4.66), (m*1.95, 4.82)])
    # Scrolls beside the open top. They point to the street.
    for z0, z1, q in ((-.35, .34, .135),):
        c = (m*.52, 7.0)
        turn = [(c[0]+q*cos(2*pi*k/12), c[1]+q*sin(2*pi*k/12)) for k in range(12)]
        grid(trim, [[(x, y, z) for x, y in turn[::-1]] for z in (z0, z1)][::-1], True)
        trim.add([(x, y, z1) for x, y in turn], [list(range(12))])
        disc(relief, z1, .04, c, .1, .1, 10)
        disc(relief, z1, .08, c, .045, .045, 8)
    puff(relief, .02, .1, [(m*.27, 6.63), (m*.27, 6.86), (m*.66, 6.74), (m*.66, 6.52)])
    put('rosette', m*.47, 6.68, .1, .135, .135, 1)

# Block in the middle with a face under a shell.
block(trim, -.26, .26, 6.56, 7.14, -.4, .16)
block(trim, -.31, .31, 7.12, 7.2, -.45, .2)
disc(relief, .16, .06, (0, 6.76), .08, .11, 10)
for a in (-60, -36, -12, 12, 36, 60):
    a = math.radians(a)
    tube(relief, .055, .16, .04, [(.11*sin(a), 6.85+.05*cos(a)), (.25*sin(a), 6.85+.21*cos(a))])
for m in (-1, 1):
    tube(relief, .06, .16, .04, [(m*.1, 6.62), (m*.2, 6.64), (m*.24, 6.74), (m*.17, 6.78)])
# Stone behind the doorway: a round-topped mass that rises above the wall.
R = 2.13
mass = [(R*cos(pi*k/20), cy+R*sin(pi*k/20)) for k in range(21)]
mass = [(1.7, cy), *[(x, y) for x, y in mass if abs(x) < 2.15], (-1.7, cy)]
plate(trim, 0, mass)
t = Shape()
plate(t, 0, mass)
trim.add([(x, y, -1.05) for x, y, _ in t.points], [q[::-1] for q in t.faces])
ring = mass[1:-1]
grid(trim, [[(x, y, 0) for x, y in ring[::-1]], [(x, y, -1.05) for x, y in ring[::-1]]])
for m in (-1, 1):
    x0, x1 = sorted((m*1.89, m*2.43))
    block(trim, x0, x1, 5.3, 6.42, -.72, .1)
    block(trim, x0-.04, x1+.04, 6.4, 6.47, -.76, .14)
    put('finial', m*2.1, 6.46, -.14, .92)
put('finial', 0, 7.19, -.1, 1.05)
turned('finial', [(0, .27), (.04, .27), (.06, .2), (.16, .2), (.18, .25), (.22, .25), (.24, .17), (.3, .2), (.4, .22), (.44, .17), (.45, .09), (.52, .11), (.58, .04)], 4, 'dressed', turn=pi/4)
flower('daisy', 1, 12, .06)
flower('rosette', 1, 7, .06)

# --- Entrance passage ---------------------------------------------------------------------
n_yard = yard[2]
near, far, wide = -.9, n_yard, 1.95
back_wall = far+.55
vault = [(wide*cos(pi*k/14), 2.45+1.75*sin(pi*k/14)) for k in range(15)]
line = [(wide, foot), *vault, (-wide, foot)]
grid(plaster, [[(x, y, near) for x, y in line], [(x, y, back_wall) for x, y in line]])
t = Shape()
opening = [(jamb, foot), (jamb, lintel), (-jamb, lintel), (-jamb, foot)]
plate(t, 0, [(-wide, foot), *opening[::-1], (wide, foot), *vault])
plaster.add([(x, y, near) for x, y, _ in t.points], [q[::-1] for q in t.faces])
arch_in = [(gate_x+gate_r*cos(pi*k/18), spring+gate_r*sin(pi*k/18)) for k in range(19)]
hole = [(gate_x-gate_r, foot), (gate_x+gate_r, foot), *arch_in]
plate(plaster, back_wall, [(-wide, foot), (gate_x-gate_r, foot), *arch_in[::-1], (gate_x+gate_r, foot), (wide, foot), *vault])
reveal(plaster, hole[1:]+hole[:1], far, back_wall)
# The street door stands open: two studded leaves against the walls of the passage.
for m in (-1, 1):
    x = m*1.3
    block(wood, x-.04, x+.04, .02, 3.06, near-1.16, near-.02)
    for k in range(7):
        y = .3+k*.42
        block(iron, x-m*.075-.03, x-m*.075+.03, y, y+.035, near-1.1, near-.08)
# Barred gate near the patio. One half is shut and the other folded back.
for x0, x1 in ((gate_x-gate_r+.03, gate_x+.02),):
    for k in range(10):
        x = x0+(x1-x0)*k/9
        q = .022 if k in (0, 9) else .012
        block(iron, x-q, x+q, .06, 2.12, back_wall-.3-q, back_wall-.3+q)
    for y in (.08, .75, 1.45, 2.1):
        block(iron, x0, x1, y-.02, y+.02, back_wall-.315, back_wall-.285)
for k in range(10):
    z = back_wall-.27+1.25*k/9
    block(iron, gate_x+gate_r+.1, gate_x+gate_r+.125, .06, 2.12, z-.012, z+.012)
# Lantern under a small crown of straps.
s = Shape()
lx, lz = -.26, -2.6
for y0, y1, r0, r1 in ((2.2, 2.26, .1, .17), (2.26, 2.55, .17, .21), (2.55, 2.68, .23, .12)):
    grid(s, [[(lx+q*sin(2*pi*k/6), y, lz+q*cos(2*pi*k/6)) for k in range(6)] for y, q in ((y0, r0), (y1, r1))], True)
s.add([(lx+.1*sin(2*pi*k/6), 2.2, lz+.1*cos(2*pi*k/6)) for k in range(6)], [list(range(6))[::-1]])
iron.add(s.points, s.faces)
for k in range(6):
    a = 2*pi*k/6
    q = [(.12, 2.68), (.18, 2.78), (.16, 2.88), (.02, 2.93)]
    for (r0, y0), (r1, y1) in zip(q, q[1:]):
        c = [(lx+r*sin(a)+o*cos(a), y, lz+r*cos(a)-o*sin(a)) for r, y in ((r0, y0), (r1, y1)) for o in (-.015, .015)]
        iron.add(c+c, [[0, 1, 3, 2], [6, 7, 5, 4]])
block(iron, lx-.008, lx+.008, 2.9, 4.18, lz-.008, lz+.008)
paving.add([(-wide, 0, far), (wide, 0, far), (wide, 0, near), (-wide, 0, near)], [[3, 2, 1, 0]])
paving.add([(-jamb, 0, near), (jamb, 0, near), (jamb, 0, .1), (-jamb, 0, .1)], [[3, 2, 1, 0]])

# --- First patio ----------------------------------------------------------------------------
paving.add([(e, 0, f), (w, 0, f), (w, 0, n_yard), (e, 0, n_yard)], [[3, 2, 1, 0]])
tall = 5.75


def patio_window(x):
    w, y0, y1 = .6, .6, 2.45
    h = rect(x-w, x+w, y0, y1)
    face = rect(x-.98, x+.98, .5, 2.95)
    plate(white, .06, face, h)
    rim(white, face, 0, .06)
    reveal(white, h, -.35, .06)
    plate(dark, -.34, h)
    for y, q in ((2.91, [(0, 0), (.03, .05), (.09, .06), (.12, .13), (.18, .15), (.2, -.05)]), (.38, [(0, 0), (.02, .08), (.12, .08), (.14, -.05)])):
        sweep(white, returns(x-1.02, x+1.02, 0, .06), [(y+a, b) for a, b in q])
    for m in (-1, 1):
        sweep(white, returns(*sorted((x+m*w, x+m*1.0)), .0, .07), [(2.52, 0), (2.55, .05), (2.62, .06), (2.66, .1), (2.7, -.05)])


def cage(s, x, half, y0, y1, z0, z1, n, m):
    """Iron bars that stand out from the wall, with their two short sides."""
    for k in range(n+1):
        a = x-half+2*half*k/n
        block(s, a-.01, a+.01, y0, y1, z1-.02, z1)
    for k in range(m+1):
        y = y0+.03+(y1-y0-.06)*k/m
        block(s, x-half, x+half, y-.013, y+.013, z1-.004, z1+.016)
        for q in (-1, 1):
            block(s, x+q*half-.013, x+q*half+.013, y-.013, y+.013, z0, z1-.006)
    for q in (-1, 1):
        a = z0+(z1-z0)*.5
        block(s, x+q*half-.01, x+q*half+.01, y0, y1, a-.01, a+.01)


centres = (-3.6, .6)
holes = [rect(x-.9, x+.9, .55, 2.9) for x in centres]
plate(red, f, rect(e, w, foot, tall), *holes)
a, b = len(white.points), len(dark.points)
for x in centres:
    patio_window(x)
white.points[a:] = [(x, y, z+f) for x, y, z in white.points[a:]]
dark.points[b:] = [(x, y, z+f) for x, y, z in dark.points[b:]]
for x in centres:
    cage(iron, x, .66, .64, 2.55, f, f+.2, 9, 5)
# The other three sides. No free photograph shows them, so the arch has no mouldings here.
red.add([(e, foot, f), (e, foot, n_yard), (e, tall, n_yard), (e, tall, f)], [[1, 0, 3, 2]])
red.add([(w, foot, n_yard), (w, foot, f), (w, tall, f), (w, tall, n_yard)], [[1, 0, 3, 2]])
t = Shape()
plate(t, 0, [(e, foot), (gate_x-gate_r, foot), *arch_in[::-1], (gate_x+gate_r, foot), (w, foot), (w, tall), (e, tall)])
red.add([(x, y, n_yard) for x, y, _ in t.points], [q[::-1] for q in t.faces])
# Pale coping all round.
plan = [(e, n_yard), (w, n_yard), (w, f), (e, f)]
sweep(white, plan, [(tall-.02, 0), (tall+.02, .08), (tall+.12, .1), (tall+.14, -.35), (5.2, -.35)], True)

# --- Windows on the street --------------------------------------------------------------------
for v in windows.values():
    x, w0, y0, y1 = v['x'], v['w'], v['y0'], v['y1']
    h = rect(x-w0, x+w0, y0, y1)
    reveal(walls, h, -.5, 0)
    plate(dark, -.49, h)
    cage(iron, x, v['gw'], v['g0'], v['g1'], 0, .34, 12, 5)
    half = v['half']
    ledge = [(0, 0), (.03, .1), (.08, .12), (.11, .2), (.16, .21), (.17, -.02)]
    for y, o in ((v['low'], 0), (v['high'], .04)):
        sweep(trim, returns(x-half+.2, x+half-.2, 0, .02), [(y+a, b+(o if b > 0 else 0)) for a, b in ledge])
        for m in (-1, 0, 1):                  # carved bosses, plain here
            c = x+m*(half-.16)
            block(carved, c-.15, c+.15, y+.035, y+.185, -.01, .26+o)
    block(trim, x-half+.3, x+half-.3, v['low']+.24, v['high']-.08, -.02, .07)  # carved panel, plain here
    a, b, y = v['cap']
    for m in (-1, 1):
        x0, x1 = sorted((x+m*a, x+m*b))
        sweep(trim, returns(x0, x1, 0, .02), [(y, 0), (y+.02, .05), (y+.08, .06), (y+.1, .11), (y+.18, .13), (y+.2, -.02)])
    if v['sill']:
        q = v['gw']+.08
        sweep(trim, returns(x-q, x+q, 0, .36), [(y0-.24, -.06), (y0-.2, .0), (y0-.12, .03), (y0-.06, .03), (y0-.05, -.36)])
        trim.add([(x-q+.06, y0-.24, 0), (x+q-.06, y0-.24, 0), (x+q-.06, y0-.24, .3), (x-q+.06, y0-.24, .3)], [[0, 1, 2, 3]])
        if y0 > .6:                           # bracket under the sill
            s = [(x-q*.75, y0-.24), (x+q*.75, y0-.24)]
            low = y0-.72
            trim.add([(s[0][0], s[0][1], 0), (s[0][0], s[0][1], .3), (s[1][0], s[1][1], .3), (s[1][0], s[1][1], 0), (x-.12, low, 0), (x-.12, low, .04), (x+.12, low, .04), (x+.12, low, 0)],
                     [[4, 5, 1, 0], [5, 6, 2, 1], [6, 7, 3, 2], [7, 6, 5, 4]])

# Rain spouts: a stone channel on a block. Their carving is plain here.
for x, y in ((-10.45, 5.78), (-5.15, 5.74), (-3.23, 4.98), (3.23, 4.98), (5.4, 5.7), (10.7, 5.68), (15.3, 5.66)):
    block(trim, x-.2, x+.2, y, y+.14, -.02, .6)
    for m in (-1, 1):
        block(trim, x+m*.15-.05, x+m*.15+.05, y+.13, y+.3, -.02, .62)

for name, shape, material in (('walls', walls, 'wall'), ('trim', trim, 'dressed'), ('carved', carved, 'carved'), ('relief', relief, 'carved'), ('dark', dark, 'dark'), ('iron', iron, 'iron'),
                              ('wood', wood, 'wood'), ('red', red, 'red'), ('white', white, 'white'), ('plaster', plaster, 'plaster'), ('paving', paving, 'paving')):
    shape.save(name, material, name == 'relief')
write('house.json')
