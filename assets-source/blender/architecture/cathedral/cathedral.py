"""DCC_09. The outside of the Cathedral of Arequipa, after references/cathedral.

Original geometry. The photographs are not used as textures. Seven of them were solved together
as cameras, with the doors of the game as the scale, and positions were read from that. They are
estimates, not a survey.

Metres, in the frame of src/cathedral.ts: x along the front, y up from the platform, z 0 on the
surveyed front line and growing towards the square. Heights read from the photographs are
stretched by 1.2, because the nave of the game reaches 18 m. H() does that in one place.
Run by tools/blender/cathedral/build.mjs.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from parts import Shape, face_to, soffit, arch, block, capital, cos, flower, grid, lathe, moved, open_sky, pedestal, pi, plate, put, reveal, shaft, sin, spiral, sweep, write  # noqa: E402

floor = .11


def H(h):
    """Metres above the floor of the platform in the photographs, to the height of the game."""
    return floor+1.2*h


wall_z, back_z = .05, -.62      # face of the front, face towards the nave
col_z, giant_z = .4, .62        # axes of the small and the giant columns
foot = .02
wall, dressed, cream, cut, glass, iron, wood, base, bronze, roofs, inner = (Shape() for _ in range(11))

# --- Mouldings: (height above the floor, reach) ----------------------------------------------
middle = [(6.79, -.05), (6.79, .05), (6.94, .05), (6.95, .1), (7.08, .1), (7.13, .18), (7.21, .18), (7.22, .02), (7.48, .02), (7.55, .13),
          (7.7, .13), (7.71, .33), (7.78, .43), (7.79, .52), (7.9, .52), (8.03, .66), (8.07, -.3)]
upper = [(13.36, -.05), (13.36, .05), (13.46, .05), (13.55, .15), (13.6, .15), (13.61, .02), (13.71, .02), (13.75, .12),
         (13.85, .12), (13.86, .28), (13.91, .43), (13.97, .43), (14.05, .54), (14.07, -.4)]
great = [(11.55, -.05), (11.55, .06), (11.9, .06), (11.92, .12), (12.16, .12), (12.22, .22), (12.32, .24), (12.33, .02), (13.02, .02), (13.08, .12), (13.12, .15),
         (13.38, .15), (13.4, .4), (13.52, .52), (13.54, .62), (13.74, .65), (13.78, .7), (13.98, .86), (14.06, .87), (14.09, -.45)]


def teeth(plan, y0, y1, out, reach, step):
    """Dentils: one small block, placed along every straight piece."""
    for (x0, z0), (x1, z1) in zip(plan, plan[1:]):
        d = ((x1-x0)**2+(z1-z0)**2)**.5
        if d < .2:
            continue
        tx, tz = (x1-x0)/d, (z1-z0)/d
        # Outside corners get teeth past the end, inside corners stop short.
        n = max(1, int(d/step))
        yaw = {(1, 0): 0, (0, 1): -90, (0, -1): 90, (-1, 0): 180}.get((round(tx), round(tz)), 0)
        for i in range(n):
            a = d/2+(i-(n-1)/2)*step
            put('dentil', x0+tx*a-tz*out, y0, z0+tz*a+tx*out, step*.6, y1-y0, reach, yaw)


def order(s, x0, x1, z, stops, profile, step, tooth):
    """Entablature from x0 to x1 on a wall at z, stepping out over the columns at stops (x, half, front)."""
    plan = [(x0, z)]
    for x, half, front in stops:
        plan += [(x-half, z), (x-half, front), (x+half, front), (x+half, z)]
    plan.append((x1, z))
    plan = [p for i, p in enumerate(plan) if i == 0 or p != plan[i-1]]
    sweep(s, plan, [(H(h), o) for h, o in profile])
    y0, y1, a, b = tooth
    teeth(plan, H(y0), H(y1), a, b, step)


def low(x, z=col_z, plinth=True):
    y = H(1.75)
    if plinth:
        put('foot-low', x, 0, z)
    put('column-low', x, y, z)
    put('capital-small', x, H(6.3), z, .3, (H(6.79)-H(6.3))/2.3)


def high(x, z=col_z, plinth=True):
    y = H(9.46)
    if plinth:
        put('foot-high', x, 0, z)
    put('column-high', x, y, z)
    put('capital-small', x, H(12.85), z, .235, (H(13.36)-H(12.85))/2.3)


def giant(x):
    y = H(2.35)
    put('foot-giant', x, 0, giant_z)
    put('column-giant', x, y, giant_z)
    put('capital', x, H(10.52), giant_z, .5, (H(11.55)-H(10.52))/2.3)
    f = giant_z+.5
    plan = [(x-.5, wall_z), (x-.5, f), (x+.5, f), (x+.5, wall_z)]
    sweep(dressed, plan, [(H(h), o) for h, o in great])
    teeth(plan, H(13.12), H(13.38), .15, .2, .25)
    put('cross', x, (H(12.33)+H(13.02))/2, f+.02, .86, .78, 1)


def strip(s, x0, x1, y0, y1, z, z1):
    block(s, x0, x1, y0, y1, z, z1)


def window(x, half, y0, y1, glass_half, glass_top, ped=True, zw=wall_z, deep=.56):
    """Splayed opening in a painted stone frame. The hole in the wall is returned."""
    zi = zw-deep
    outer = [(x-half, y0), (x+half, y0), (x+half, y1), (x-half, y1)]
    inner = [(x-glass_half, y0+.12), (x+glass_half, y0+.12), (x+glass_half, glass_top), (x-glass_half, glass_top)]
    n = 4
    cream.add([(a, b, zw+.02) for a, b in outer]+[(a, b, zi) for a, b in inner], [[(i+1) % n, i, n+i, n+(i+1) % n][::-1] for i in range(n)])
    glass.add([(a, b, zi) for a, b in inner], [[0, 1, 2, 3]])
    g = .025
    for i in range(1, 5):
        a = x-glass_half+2*glass_half*i/5
        plate(iron, zi+.06, [(a-g/2, y0+.12), (a+g/2, y0+.12), (a+g/2, glass_top), (a-g/2, glass_top)])
    for i in range(1, 6):
        b = y0+.12+(glass_top-y0-.12)*i/6
        plate(iron, zi+.07, [(x-glass_half, b-g/2), (x+glass_half, b-g/2), (x+glass_half, b+g/2), (x-glass_half, b+g/2)])
    # Frame: two raised bands round the opening, open at the sill.
    w = .36
    plan = [(-half, y0), (-half, y1), (half, y1), (half, y0)]
    rows = []
    for o, d in ((0, .02), (0, .1), (.05, .13), (.16, .13), (.19, .08), (w-.1, .08), (w-.07, .15), (w, .15), (w, 0)):
        rows.append([(x-half-o, y0, zw+d), (x-half-o, y1+o, zw+d), (x+half+o, y1+o, zw+d), (x+half+o, y0, zw+d)])
    grid(cream, rows)
    if ped:
        gable(cream, x, half+w+.05, y1+w, zw)
    return outer


def gable(s, x, half, y, zw, rise=.27, frieze=.42):
    """Carved band on two consoles, small cornice and pointed gable."""
    block(s, x-half+.06, x+half-.06, y, y+frieze, zw, zw+.12)
    for m in (-1, 1):
        block(s, x+m*(half-.06)-.13, x+m*(half-.06)+.13, y-.35, y+frieze, zw, zw+.24)
        put('scroll', x+m*(half-.06), y+.02, zw+.24, .5)
    put('frond', x, y+frieze/2, zw+.13, (half-.25)/1.3, .85, 1)
    yc, reach = y+frieze, half+.2
    sweep(s, [(x-half, zw), (x-half, zw+.22), (x+half, zw+.22), (x+half, zw)], [(yc, -.05), (yc, .03), (yc+.05, .06), (yc+.06, .16), (yc+.14, .2), (yc+.15, -.2)])
    top = yc+.15
    apex = top+2*reach*rise
    plate(s, zw+.2, [(x-reach, top), (x+reach, top), (x, apex)])
    rake(s, [(x-reach, top), (x, apex), (x+reach, top)], [(-.03, zw+.2), (-.03, zw+.3), (.04, zw+.36), (.05, zw+.44), (.16, zw+.48), (.17, zw)])
    put('fan', x, top+.02, zw+.21, reach*.62, reach*.52, 1)


def rake(s, path, profile):
    """Moulding (rise across the slope, z) carried along a line in the plane of the wall."""
    n, move = len(path), []
    for i in range(n):
        normal = []
        for a, b in ((i-1, i), (i, i+1)):
            if 0 <= a and b < n:
                (x0, y0), (x1, y1) = path[a], path[b]
                d = ((x1-x0)**2+(y1-y0)**2)**.5
                normal.append((-(y1-y0)/d, (x1-x0)/d))
        (ax, ay), (bx, by) = normal[0], normal[-1]
        k = 1+ax*bx+ay*by
        move.append(((ax+bx)/k, (ay+by)/k))
    grid(s, [[(x+o*mx, y+o*my, z) for (x, y), (mx, my) in zip(path, move)] for o, z in profile])
    ends = [[(x+o*mx, y+o*my, z) for o, z in profile] for (x, y), (mx, my) in ((path[0], move[0]), (path[-1], move[-1]))]
    s.add(ends[0], [list(range(len(profile)))])
    s.add(ends[1], [list(range(len(profile)))[::-1]])


def door(x, r, spring, ring):
    """Round-headed doorway: moulded ring on imposts and jambs, stone reveal, open leaves, three steps."""
    n = 24
    grid(dressed, [[(x-q*cos(pi*i/n), spring+q*sin(pi*i/n), z) for i in range(n+1)] for q, z in
                   ((r, wall_z), (r, wall_z+.1), (r+.05, wall_z+.13), (r+ring-.16, wall_z+.13), (r+ring-.14, wall_z+.18), (r+ring-.04, wall_z+.2), (r+ring, wall_z+.16), (r+ring, wall_z))])
    for m in (-1, 1):
        a, b = sorted((x+m*r, x+m*(r+ring-.04)))
        block(dressed, a, b, foot, spring-.24, wall_z, wall_z+.12)
        plan = [(a-.02*(m > 0), wall_z), (a-.02*(m > 0), wall_z+.12), (b+.02*(m < 0), wall_z+.12), (b+.02*(m < 0), wall_z)]
        sweep(dressed, plan, [(spring-.26, -.05), (spring-.26, .03), (spring-.18, .05), (spring-.15, .1), (spring-.04, .13), (spring, .13), (spring+.01, -.1)])
        # Each leaf stands open against its jamb.
        put('leaf', x+m*(r-.1), foot, back_z+.12, -m, (spring+r*.96-foot)/7.6, r/2.41, 90 if m < 0 else -90)
    hole = arch(r, foot, spring, n, x)
    reveal(dressed, hole, back_z, wall_z)
    for j in range(3):
        top = .128+.115*j+.0695
        block(dressed, x-r-.89+.1*j, x+r+.89-.1*j, .02+.115*j, top, .06, 2.315-.48*j)
    block(dressed, x-r, x+r, .1, .426, -.6, .2)
    return hole


# --- Parts ----------------------------------------------------------------------------------
capital(True).save('capital', 'carving')
capital(False).save('capital-small', 'carving')
shaft(.34, .3, H(6.3)-H(1.75), 14, True).save('column-low', 'drum')
shaft(.265, .235, H(12.85)-H(9.46), 12, True).save('column-high', 'drum')
shaft(.59, .5, H(10.52)-H(2.35), 24).save('column-giant', 'drum')
# Pedestals. They reach back from the axis of the column to the wall.
for name, halves in (('foot-low', ((.44, foot, H(1.75), .44),)), ('foot-high', ((.36, H(8.05), H(9.46), .36),)), ('foot-pair', ((.82, foot, H(1.75), .44), (.74, H(8.05), H(9.46), .36)))):
    s = Shape()
    for half, y0, y1, f in halves:
        pedestal(s, 0, 0, half, y0, y1, wall_z-col_z, f)
    s.save(name, 'dressed')
s = Shape()
pedestal(s, 0, 0, .8, foot, H(2.35), wall_z-giant_z)
s.save('foot-giant', 'dressed')
s = Shape()
block(s, -.5, .5, 0, 1, 0, 1, top=False)
s.save('dentil', 'dressed')
# Four leaves crossed on a small framed panel, as on the frieze over every column.
s = Shape()
for x0, x1, y0, y1 in ((-.5, .5, -.5, -.44), (-.5, .5, .44, .5), (-.5, -.44, -.44, .44), (.44, .5, -.44, .44)):
    block(s, x0, x1, y0, y1, 0, .04)
t = flower(4, .56, .09, .8)
moved(s, Shape().add([((x-y)*.7071, (x+y)*.7071, z) for x, y, z in t.points], t.faces))
s.save('cross', 'carving')
s = Shape()
t = spiral(.36, .2, 10, 1.4)
moved(s, t, 0, .15, 0)
s.save('scroll', 'creamcut')
# Running foliage of the window bands, 2.6 m long: a flower between curling stems.
s = Shape()
moved(s, flower(8, .2, .08))
for m in (-1, 1):
    for i, q in enumerate((.42, .8, 1.14)):
        t = spiral(.17, .03, 10, 1.3, m*(-1)**i)
        moved(s, t, m*q, 0, .03)
s.save('frond', 'creamcut')
# Shell of the gables, half round, radius 1.
s = Shape()
for i in range(9):
    a, w = pi*(i/8-.5)*.86, .15
    s.add([(.12*sin(a-w), .12*cos(a-w), .01), (.12*sin(a+w), .12*cos(a+w), .01), (.62*sin(a+w), .66*cos(a+w), .02), (.8*sin(a), .84*cos(a), .06), (.62*sin(a-w), .66*cos(a-w), .02), (.45*sin(a), .5*cos(a), .09)],
          [[0, 5, 1], [1, 5, 2], [2, 5, 3], [3, 5, 4], [4, 5, 0]])
s.faces = [f[::-1] for f in s.faces]
s.save('fan', 'creamcut')
# Door leaf 2.41 wide, 7.6 high, with a quarter-round head and sunk panels. The hinge is at x 0.
s = Shape()
w, h, t = 2.41, 7.6, .09
head = [(0, 0), (w, 0), (w, h)]+[(w*(1-sin(pi/2*i/8)), h-w+w*cos(pi/2*i/8)) for i in range(1, 9)]
for z, turn in ((0, 1), (-t, -1)):
    q = Shape()
    plate(q, z, head)
    s.add(q.points, [f[::turn] for f in q.faces])
k = len(head)
s.add([(x, y, z) for z in (-t, 0) for x, y in head], [[i, (i+1) % k, k+(i+1) % k, k+i] for i in range(k)])
for z, turn in ((0, 1), (-t, -1)):
    q = Shape()
    for x0, x1, y0, y1 in ((.2, 2.2, .25, 1.2), (.2, 2.2, 1.4, 3.1), (.2, 1.12, 3.3, 4.1), (1.28, 2.2, 3.3, 4.1), (.2, 2.2, 4.3, 5.0)):
        for a, b, d in ((0, .08, .05), (.16, .2, .03)):
            loop = [(x0+a, y0+a), (x1-a, y0+a), (x1-a, y1-a), (x0+a, y1-a)]
            m = [(x0+b, y0+b), (x1-b, y0+b), (x1-b, y1-b), (x0+b, y1-b)]
            q.add([(x, y, z) for x, y in loop]+[(x, y, z+turn*d) for x, y in m], [[i, (i+1) % 4, 4+(i+1) % 4, 4+i][::turn] for i in range(4)])
            q.add([(x, y, z+turn*d) for x, y in m], [[0, 1, 2, 3][::turn]])
    s.add(q.points, q.faces)
s.save('leaf', 'wood')


# --- Front ------------------------------------------------------------------------------------
def door_bay(x, near, far):
    """End bay: round doorway between two pairs of columns, a gabled window over it, giants at both sides."""
    r = 2.02
    hole = [door(x, r, 4.45, .55)]
    hole.append(window(x, 1.06, H(8.5), H(11.45), .67, H(10.75)))
    stops_low, stops_high = [], []
    for m in (-1, 1):
        a, b = x+m*2.78, x+m*3.56
        c = (a+b)/2
        # The pair shares one pedestal and one break of the entablature.
        put('foot-pair', c, 0, col_z)
        for q in (a, b):
            low(q, plinth=False)
            high(q, plinth=False)
        stops_low.append((c, .74, col_z+.3))
        stops_high.append((c, .68, col_z+.25))
        for q in (a, b):
            put('cross', q, (H(7.22)+H(7.48))/2, col_z+.32, .5, .26, 1)
    return hole, stops_low, stops_high


roof_y = 18.15
top_y = H(14.06)
block_z, half_b = .85, 4.85        # tower blocks: face and half width
towers = (-27.1, 24.3)
tower_z = -3.2
end_x = 43.65                      # the front stops here, a lower wall goes on to the arches
side_x = 46.2


def run(s, plan, profile, step=None, tooth=None, lift=0., closed=False):
    """Moulding along a free plan, with its dentils."""
    sweep(s, plan, [(H(h+lift), o) for h, o in profile], closed)
    if tooth:
        y0, y1, a, b = tooth
        teeth(plan+(plan[:1] if closed else []), H(y0+lift), H(y1+lift), a, b, step)


def face(t, side, x):
    """Turn a wall drawn facing the front to face along x. side 1 looks east, -1 looks west."""
    return Shape().add([(x+side*c, b, -side*a) for a, b, c in t.points], t.faces)


def join(s, t):
    s.add(t.points, t.faces)


def bay(x0, x1, holes, y1=None):
    plate(wall, wall_z, [(x0, foot), (x1, foot), (x1, y1 or top_y), (x0, y1 or top_y)], *holes)


mid_teeth, up_teeth, great_teeth = (7.56, 7.7, .13, .17), (13.76, 13.85, .12, .14), (13.12, 13.38, .15, .2)


def small_window(x, half=.72):
    return window(x, half, H(8.4), H(11.05), half*.66, H(10.5))


def curved(x, half, y, zw, rise):
    """Round-topped pediment of the middle window."""
    r = (half*half+rise*rise)/(2*rise)
    a = [(-half+2*half*i/12) for i in range(13)]
    path = [(x+u, y+(r*r-u*u)**.5-(r-rise)) for u in a]
    plate(cream, zw+.2, path[::-1]+[(x-half, y-.001)] if False else [(x-half, y-.02), (x+half, y-.02)]+path[::-1][1:-1])
    rake(cream, path, [(-.05, zw+.2), (-.05, zw+.3), (.05, zw+.36), (.06, zw+.46), (.2, zw+.5), (.21, zw)])


def tower_block(c, dial):
    """Projecting block under a tower: four columns in each storey, a medallion below, a dial or a plain frame above."""
    x0, x1, z = c-half_b, c+half_b, col_z-wall_z+block_z
    cols = [c+q for q in (-4., -1.95, 1.95, 4.)]
    a, b = [], []
    for q in cols:
        low(q, z)
        high(q, z)
        put('cross', q, (H(7.22)+H(7.48))/2, z+.32, .56, .27, 1)
        a.append((q, .38, z+.3))
        b.append((q, .31, z+.24))
    for stops, profile, step, tooth in ((a, middle, .24, mid_teeth), (b, upper, .2, up_teeth)):
        plan = [(x0, wall_z), (x0, block_z)]
        for q, h, f in stops:
            plan += [(q-h, block_z), (q-h, f), (q+h, f), (q+h, block_z)]
        run(dressed, plan+[(x1, block_z), (x1, wall_z)], profile, step, tooth)
    # Round opening and medallion.
    n, ry = 20, H(6.5)
    ring = [(c+.42*sin(-2*pi*i/n), ry+.42*cos(2*pi*i/n)) for i in range(n)]
    plate(wall, block_z, [(x0, foot), (x1, foot), (x1, top_y), (x0, top_y)], ring)
    reveal(dressed, ring, block_z-.4, block_z)
    glass.add([(x, y, block_z-.4) for x, y in ring], [list(range(n))])
    grid(dressed, [[(c+r*sin(2*pi*i/n), ry+r*cos(2*pi*i/n), block_z+d) for i in range(n)] for r, d in ((.42, .0), (.42, .1), (.5, .15), (.6, .12), (.63, 0))], True)
    oval = H(4.41)
    grid(bronze, [[(c+(.72+q)*sin(2*pi*i/28), oval+(1.24+q)*cos(2*pi*i/28), block_z+d) for i in range(28)] for q, d in ((-.16, .05), (-.12, .12), (.0, .16), (.08, .1), (.1, 0))], True)
    bronze.add([(c-.56*sin(2*pi*i/28), oval+1.08*cos(2*pi*i/28), block_z+.05) for i in range(28)], [list(range(28))])
    for m, x in ((-1, x0), (1, x1)):
        t = Shape()
        u = sorted((-m*wall_z, -m*block_z))
        plate(t, 0, [(u[0], foot), (u[1], foot), (u[1], top_y), (u[0], top_y)])
        join(wall, face(t, m, x))
    # Square moulded frame.
    y0, y1, h = H(10.0), H(12.45), 1.32
    ends = [(c-h, y0), (c+h, y0), (c+h, y1), (c-h, y1)]
    grid(dressed, [[(c+(x-c)*k, (y0+y1)/2+(y-(y0+y1)/2)*k, block_z+d) for x, y in ends[::-1]] for k, d in ((.76, 0), (.76, .06), (.8, .08), (.84, .05), (.93, .05), (.95, .1), (1, .1), (1, 0))], True)
    for x in dial['panels']:
        put('frond-stone', c+x, H(12.3), block_z+.01, .62, 2.3, 1.4)
    if dial['clock']:
        put('clock', c, (y0+y1)/2, block_z+.02)


def parapet(x0, x1, piers):
    """Low wall behind the cornice, with little piers over the columns and a coping."""
    y0, y1, f, b = top_y-.05, H(15.6), -.12, -.55
    plan, spots = [(x0, f)], sorted(piers)
    for x, h in spots:
        plan += [(x-h, f), (x-h, f+.14), (x+h, f+.14), (x+h, f)]
    plan.append((x1, f))
    grid(dressed, [[(x, y, z) for x, z in plan] for y in (y0, y1-.16)])
    sweep(dressed, plan, [(y1-.16, 0), (y1-.15, .07), (y1-.03, .1), (y1, .06), (y1, -.62)])
    block(dressed, x0, x1, roof_y-.1, y1-.001, b, b+.05, back=True, under=False, top=False)


def finial(x, y, tall=True):
    h = .62
    plan = [(x-h, -.62), (x-h, .3), (x+h, .3), (x+h, -.62)]
    e = H(16.15) if tall else H(15.95)
    sweep(dressed, plan, [(top_y-.02, 0), (e-.26, 0), (e-.24, .08), (e-.12, .14), (e, .14), (e+.001, -h)])
    block(dressed, x-h, x+h, roof_y-.1, e, -.64, -.6, back=True, under=False)
    if tall:
        put('finial', x, e, -.16)


def middle_bay():
    r = 2.41
    holes = [door(0, r, 5.36, .66), window(0, 1.12, H(8.35), H(11.45), .8, H(10.85), False)]
    a, b = [], []
    for m in (-1, 1):
        for q in (3.55, 4.75, 5.95):
            low(m*q)
            high(m*q)
            put('cross', m*q, (H(7.22)+H(7.48))/2, col_z+.32, .5, .26, 1)
            a.append((m*q, .38, col_z+.3))
            b.append((m*q, .31, col_z+.25))
        # The figures and garlands beside the window are left as plain strips.
        block(cream, *sorted((m*1.52, m*1.98)), H(8.2), H(12.0), wall_z, wall_z+.16)
        put('scroll', m*1.75, H(11.7), wall_z+.17, .8)
    y = H(11.45)+.36
    block(cream, -1.98, 1.98, y, H(12.15), wall_z, wall_z+.13)
    put('frond', 0, (y+H(12.15))/2, wall_z+.14, 1.25, .9, 1)
    y = H(12.12)
    sweep(cream, [(-2.1, wall_z), (-2.1, wall_z+.2), (2.1, wall_z+.2), (2.1, wall_z)], [(y, -.05), (y, .04), (y+.06, .08), (y+.08, .2), (y+.18, .26), (y+.2, -.2)])
    curved(0, 2.4, y+.2, wall_z, .98)
    put('fan', 0, y+.24, wall_z+.22, .95, .8, 1.6)
    for m in (-1, 1):
        put('frond', m*1.3, y+.38, wall_z+.22, .5, 1., 1.3)
    return holes, a, b


def pediment():
    """Gable over the middle bay, 1.1 m thick, with a small gable on each giant column."""
    y0, x, apex, b = top_y, 6.85, H(17.12), -1.05
    plate(wall, wall_z, [(-x, y0-.02), (x, y0-.02), (0, apex)])
    prof = [(-.42, wall_z-.02), (-.42, .2), (-.3, .22), (-.29, .32), (-.14, .34), (-.13, .52), (0, .62), (.02, .72), (.17, .78), (.2, .8), (.22, b)]
    rake(dressed, [(-x-.25, y0+.12), (0, apex+.1), (x+.25, y0+.12)], prof)
    dressed.add([(-x-.25, y0, b), (x+.25, y0, b), (0, apex+.3, b)], [[2, 1, 0]])
    n = 26
    for m in (-1, 1):
        for i in range(n):
            f = (i+.5)/n
            put('dentil', m*x*(1-f), y0+.12+(apex+.1-y0-.12)*f-.56, .2, .15, .15, .14)
    for m in (-1, 1):
        g, f = m*7.5, giant_z+.5
        dressed.add([(g-1.38, y0, f+.3), (g+1.38, y0, f+.3), (g, y0+.93, f+.3)], [[0, 1, 2]])
        rake(dressed, [(g-1.4, y0), (g, y0+.95), (g+1.4, y0)], [(-.06, f+.3), (-.06, f+.42), (.05, f+.5), (.06, f+.6), (.2, f+.64), (.21, wall_z)])


def front():
    gx = {-1: (7.5, 16.4), 1: (7.5, 14.95)}
    holes, a, b = middle_bay()
    bay(-7.6, 7.6, holes)
    piers = {-1: [], 1: []}
    for m in (-1, 1):
        g1, g2 = gx[m]
        for x in (g1, g2, 33, 43):
            giant(m*x)
        k = (g2-g1)/7.45
        c = towers[(m+1)//2]
        near, far = abs(c)-half_b, abs(c)+half_b
        lows = [g1+k*q for q in (1.7, 3.75, 5.85)]
        highs = [g1+k*q for q in (1.65, 5.95)]
        win = [g1+k*3.8]
        if m > 0:
            lows += [17.05, 18.65]
            highs += [17.05]
            win += [18.6]
        else:
            lows += [18.95, 20.95]
            highs += [18.95]
            win += [21.2]
        h1 = [small_window(m*x) for x in win]
        for x in lows:
            low(m*x)
            put('cross', m*x, (H(7.22)+H(7.48))/2, col_z+.32, .5, .26, 1)
        for x in highs:
            high(m*x)
        bay(*sorted((m*7.6, m*(near+.05))), h1)
        a += [(m*x, .38, col_z+.3) for x in lows]
        b += [(m*x, .31, col_z+.25) for x in highs]
        piers[m] += highs
        # Outer end: on the east side one more bay stands between the tower and the giant column.
        d_holes, c_low, c_high = door_bay(m*38, 33, 43)
        if m > 0:
            for x in (29.75, 31.62):
                low(x)
                put('cross', x, (H(7.22)+H(7.48))/2, col_z+.32, .5, .26, 1)
                c_low.append((x, .38, col_z+.3))
            high(31.62)
            c_high.append((31.62, .31, col_z+.25))
            d_holes.append(small_window(30.12, .6))
        x0, x1 = sorted((m*(far-.05), m*end_x))
        bay(x0, x1, d_holes)
        order(dressed, x0, x1, wall_z, sorted(c_low), middle, .24, mid_teeth)
        order(dressed, x0, x1, wall_z, sorted(c_high), upper, .2, up_teeth)
        p = [(m*x, .34) for x in ([31.62] if m > 0 else [])+[34.84, 41.16]]
        parapet(*sorted((m*(far-.4), m*end_x)), p)
        parapet(*sorted((m*7.6, m*(near+.4))), [(m*x, .34) for x in highs])
        for x in (g1, g2):
            finial(m*x, 0)
        for x in (33, 43):
            finial(m*x, 0, False)
    lo, hi = towers[0]+half_b, towers[1]-half_b
    order(dressed, lo, hi, wall_z, sorted(a), middle, .24, mid_teeth)
    order(dressed, lo, hi, wall_z, sorted(b), upper, .2, up_teeth)
    pediment()
    tower_block(towers[0], {'clock': False, 'panels': (-2.98, 2.98)})
    tower_block(towers[1], {'clock': True, 'panels': (-2.98,)})


def shell():
    """Inner faces, roof, ends and back. The sides and the back are plain: no open photograph shows them in the place the game gives them."""
    n = 16
    holes = [[(x, z) for x, z in arch(r, foot, s, n, c)] for c, r, s in ((-38, 2.02, 4.45), (0, 2.41, 5.36), (38, 2.02, 4.45))]
    t = Shape()
    plate(t, back_z, [(-45.8, foot), (45.8, foot), (45.8, 11.9), (-45.8, 11.9)], *holes)
    inner.add(t.points, [f[::-1] for f in t.faces])
    rear = -24.55
    for z, d in ((rear, -1), (rear+.35, 1)):
        w = side_x-.1
        (wall if d < 0 else inner).add([(-w, foot, z), (w, foot, z), (w, roof_y+.4, z), (-w, roof_y+.4, z)], [[0, 1, 2, 3][::d]])
    for m in (-1, 1):
        wing = H(13.8) if m > 0 else H(9.9)
        x0, x1 = sorted((m*end_x, m*side_x))
        plate(wall, wall_z, [(x0, foot), (x1, foot), (x1, wing), (x0, wing)])
        # Lower part up to the wall of the nave, then the high part behind it.
        deep = -6.65
        for zs, x, y0, y1 in (((wall_z, deep), side_x, foot, wing), ((deep, rear), side_x-.1, foot, roof_y+.4), ((wall_z, deep), end_x, wing-.05, roof_y+.4)):
            t = Shape()
            u = sorted(-m*z for z in zs)
            plate(t, 0, [(u[0], y0), (u[1], y0), (u[1], y1), (u[0], y1)])
            join(wall, face(t, m, m*x))
        x0, x1 = sorted((m*end_x, m*(side_x-.1)))
        plate(wall, deep, [(x0, wing-.05), (x1, wing-.05), (x1, roof_y+.4), (x0, roof_y+.4)])
        roofs.add([(x0, wing, deep), (x0, wing, wall_z), (x1+.1, wing, wall_z), (x1+.1, wing, deep)], [[0, 1, 2, 3]])
        cap = [(-.5, 0), (-.5, .05), (-.36, .07), (-.34, .16), (-.12, .22), (-.1, .3), (.02, .34), (.04, -.3)]
        plan = [(m*end_x, wall_z), (m*side_x, wall_z), (m*side_x, deep)]
        sweep(dressed, plan if m > 0 else plan[::-1], [(wing+h, o) for h, o in cap]+[(wing-.02, -.31)])
        high_cap = [(roof_y+.4+h, o) for h, o in cap]+[(roof_y-.05, -.31)]
        plan = [(m*end_x, wall_z-.6), (m*end_x, deep), (m*(side_x-.1), deep), (m*(side_x-.1), rear)]
        sweep(dressed, plan if m > 0 else plan[::-1], high_cap)
        plan = [(m*side_x, wall_z-.3), (m*side_x, rear)]
        sweep(dressed, plan if m > 0 else plan[::-1], [(foot, .12), (1.1, .12), (1.25, 0)])
        for zs, y1 in (((back_z, deep), wing-.1), ((deep, rear+.35), 18.05)):
            t = Shape()
            u = sorted(m*z for z in zs)
            plate(t, 0, [(u[0], foot), (u[1], foot), (u[1], y1), (u[0], y1)])
            join(inner, face(t, -m, m*45.85))
    sweep(dressed, [(side_x-.1, rear), (.1-side_x, rear)], high_cap)
    # Terrace: flat, with the long low swell of the vault under it.
    w, e = side_x-.15, end_x
    roofs.add([(-w, roof_y, rear), (-w, roof_y, -6.65), (w, roof_y, -6.65), (w, roof_y, rear), (-e, roof_y, -6.65), (-e, roof_y, -.5), (e, roof_y, -.5), (e, roof_y, -6.65)], [[0, 1, 2, 3], [4, 5, 6, 7]])
    grid(roofs, [[(x, roof_y-.02+q*.95*sin(pi*i/12), -4.6-15.5*i/12) for x, q in ((-43, 0), (-41, 1), (41, 1), (43, 0))] for i in range(13)][::-1] if False else
         [[(x, roof_y-.02+q*.95*sin(pi*i/12), -4.6-15.5*i/12) for x, q in ((-43, 0), (-41, 1), (41, 1), (43, 0))] for i in range(13)])
    wall.add([(-e, top_y-.05, -.5), (e, top_y-.05, -.5), (e, roof_y, -.5), (-e, roof_y, -.5)], [[0, 1, 2, 3]])
    # Deck behind the cornice.
    roofs.add([(-e, top_y+.005, -.52), (-e, top_y+.005, .1), (e, top_y+.005, .1), (e, top_y+.005, -.52)], [[0, 1, 2, 3]])
    for c in towers:
        roofs.add([(c-half_b, top_y+.006, 0), (c-half_b, top_y+.006, block_z+.1), (c+half_b, top_y+.006, block_z+.1), (c+half_b, top_y+.006, 0)], [[0, 1, 2, 3]])
    # Slab under the paving of the platform, as in the old model.
    base.add([(-side_x, .09, 0), (-side_x, .09, 15.3), (side_x, .09, 15.3), (side_x, .09, 0), (-side_x, -.08, 15.3), (side_x, -.08, 15.3)], [[0, 1, 2, 3], [4, 5, 2, 1]])


def side_arch(m):
    """Arch across the end of the platform. The one on the east is as high as the giant columns, the one on the west is lower."""
    lift = 0 if m > 0 else -4.15
    cx, cz, w, r = m*(side_x-.6), 7.65, 1.32, 4.3
    crown_top = H(11.55+lift)
    spring = crown_top-.12-.6-r
    y0, z0, z1 = H(2.35), wall_z, 15.42
    k = -m                                         # the face towards the platform
    for d in (-1, 1):
        t, u = Shape(), sorted(-d*z for z in (z0, z1))
        hole = arch(r, foot, spring, 28, -d*cz)
        plate(t, 0, [(u[0], foot), (-d*cz-r, foot)]+[(-d*cz-r*cos(pi*i/28), spring+r*sin(pi*i/28)) for i in range(29)]+[(-d*cz+r, foot), (u[1], foot), (u[1], crown_top), (u[0], crown_top)])
        if d > 0:
            soffit(t, hole, -2*w, 0)
        join(wall, face(t, d, cx+d*w))
        t = Shape()
        grid(t, [[(-d*cz-q*cos(pi*i/28), spring+q*sin(pi*i/28), e) for i in range(29)] for q, e in ((r, 0), (r, .1), (r+.1, .16), (r+.36, .16), (r+.38, .24), (r+.52, .28), (r+.56, .2), (r+.56, 0))])
        block(t, -d*cz-.3, -d*cz+.3, spring+r-.12, crown_top, 0, .42, back=True)
        for q in (-1, 1):
            block(t, *sorted((-d*cz+q*r, -d*cz+q*(r+.6))), spring-.3, spring, 0, .22)
        join(dressed, face(t, d, cx+d*w))
    plate(wall, z1, [(cx-w, foot), (cx+w, foot), (cx+w, crown_top), (cx-w, crown_top)])
    for z in (cz-r, cz+r):                         # imposts inside the opening
        block(dressed, cx-w-.1, cx+w+.1, spring-.3, spring, z-.14, z+.14, back=True)
    # Columns: two on each face of the outer pier and two towards the square. The pier at the wall
    # has two outside and one towards the platform.
    stand = {-m: (2.62, 12.72, 14.55), m: (.95, 2.62, 12.72, 14.55)}
    spots = [(cx+d*(w+.36), z, d) for d in (-1, 1) for z in stand[d]]+[(cx-.74, z1+.36, 0), (cx+.74, z1+.36, 0)]
    neck, name = H(10.52+lift), 'column-giant' if m > 0 else 'column-west'
    for x, z, _ in spots:
        put(name, x, y0, z)
        put('capital', x, neck, z, .5, (crown_top-neck)/2.3)
    plan = [(cx-w, z0)]
    for z in stand[-1]:
        plan += [(cx-w, z-.5), (cx-w-.86, z-.5), (cx-w-.86, z+.5), (cx-w, z+.5)]
    plan += [(cx-w, z1), (cx-1.24, z1), (cx-1.24, z1+.86), (cx-.24, z1+.86), (cx-.24, z1), (cx+.24, z1), (cx+.24, z1+.86), (cx+1.24, z1+.86), (cx+1.24, z1), (cx+w, z1)]
    for z in stand[1][::-1]:
        plan += [(cx+w, z+.5), (cx+w+.86, z+.5), (cx+w+.86, z-.5), (cx+w, z-.5)]
    plan.append((cx+w, z0))
    run(dressed, plan, great, .27, great_teeth, lift)
    roofs.add([(cx-w-.1, H(14.08+lift), z0), (cx-w-.1, H(14.08+lift), z1+.1), (cx+w+.1, H(14.08+lift), z1+.1), (cx+w+.1, H(14.08+lift), z0)], [[0, 1, 2, 3]])
    y = (H(12.33+lift)+H(13.02+lift))/2
    for x, z, d in spots:
        put('shells', x+d*.52 if d else x, y, z if d else z+.52, .86, .8, 1, d*90)
    # Footings of dark stone. They stand on the plaza, 1.07 m below the platform.
    low_y = -1.07
    for a, b in ((-.1, 3.42), (11.88, z1+1.05)):
        plan = [(cx-2.28, a), (cx-2.28, b), (cx+2.28, b), (cx+2.28, a)]
        sweep(base, plan, [(low_y, 0), (y0-.42, 0), (y0-.4, .06), (y0-.3, .1), (y0-.04, .1), (y0, .06), (y0+.001, -1.02)])
        if a > 5:
            base.add([(cx+2.28, low_y, a), (cx-2.28, low_y, a), (cx-2.28, y0, a), (cx+2.28, y0, a)], [[0, 1, 2, 3]])
    base.add([(cx-w, y0+.002, cz+r-.2), (cx-w, y0+.002, z1+.2), (cx+w, y0+.002, z1+.2), (cx+w, y0+.002, cz+r-.2)], [[0, 1, 2, 3]])
    # Corner pedestal of ENV_46: same faces as cornerPedestal() in src/elevations.ts.
    length = 2*side_x+.005
    i0, o1 = length/2-.6-2.38, 46.2+5*.39
    x0, x1 = sorted((m*i0, m*o1))
    b0, f1, t = 7.65+6.05-1.84, 15.4+3*.39, .685
    sweep(base, [(x0, b0), (x0, f1), (x1, f1), (x1, b0), (x0, b0)], [(low_y, .06), (low_y+.28, .06), (low_y+.29, 0), (t-.21, 0), (t-.2, .03), (t-.14, .05), (t, .05), (t+.001, -.4)])
    # Low closed gate. Posts, rails and spears.
    for q in (-1, 1):
        block(iron, cx-.04, cx+.04, .16, 2.42, cz+q*4.24-.04, cz+q*4.24+.04, back=True)
    for y in (.3, .5, 1.95, 2.18):
        block(iron, cx-.045, cx+.045, y-.03, y+.03, cz-4.3, cz+4.3, back=True)
    for i in range(26):
        put('rail', cx, .14, cz-4.3+8.6*(i+.5)/26, 1.03, .96, 1, 90)


def fence():
    """Railing towards the square on the line of the old one: the three ways in stay open."""
    for m in (-1, 1):
        for a, b in ((3.8, 34.4), (41.6, 43.3)):
            x0, x1 = sorted((m*a, m*b))
            block(base, x0, x1, .05, .48, 14.74, 15.26, back=True)
            for y in (.62, .86, 1.98, 2.22):
                block(iron, x0, x1, y-.022, y+.022, 14.98, 15.02, back=True)
            n = round((b-a)/.32)
            for i in range(n):
                put('rail', x0+(b-a)*(i+.5)/n, .46, 15, (b-a)/n/.32)
        for x in (3.8, 34.4):
            put('gatepost', m*x, .05, 15)
        put('obelisk', m*41.6, .05, 15)


# --- Towers -----------------------------------------------------------------------------------
def ring(a, b, p, wide, thin):
    """Eight-sided plan: faces on the axes at a, on the diagonals at b, with raised strips at the corners."""
    out, c = [], 2**-.5
    for k in range(8):
        d, e, w = (a, b, wide) if k % 2 == 0 else (b, a, thin)
        q, t, v = k*pi/4, (e-d*c)/c, (e+p-(d+p)*c)/c
        for u, h in ((-v, d+p), (-t+w, d+p), (-t+w, d), (t-w, d), (t-w, d+p)):
            out.append((u*cos(q)+h*sin(q), h*cos(q)-u*sin(q)))
    return out


def corner(a, b):
    """Places of the eight corners and their directions."""
    c = 2**-.5
    t = (b-a*c)/c
    out = []
    for k in range(4):
        q = k*pi/2
        for u in (-t, t):
            x, z = u*cos(q)+a*sin(q), a*cos(q)-u*sin(q)
            out.append((x, z, q+(pi/8 if u > 0 else -pi/8)))
    return out


def tower():
    """One tower above its block, drawn round its own axis and placed twice."""
    stone, trim, dark, metal, green, iron_t, timber = (Shape() for _ in range(7))
    y0, a, v = top_y, 3.65, 3.15
    r, spring, e = 1.36, H(18.3)-1.36, .6
    top = H(19.02)
    for k in range(4):
        q = k*pi/2
        t = Shape()
        plate(t, a, [(-v, y0), (-r, y0)]+[(-r*cos(pi*i/18), spring+r*sin(pi*i/18)) for i in range(19)]+[(r, y0), (v, y0), (v, top), (-v, top)])
        soffit(t, arch(r, y0, spring, 18), a-e, a)
        u = Shape()
        plate(u, a-e, [(-v+.2, y0), (-r, y0)]+[(-r*cos(pi*i/18), spring+r*sin(pi*i/18)) for i in range(19)]+[(r, y0), (v-.2, y0), (v-.2, top), (.2-v, top)])
        t.add(u.points, [f[::-1] for f in u.faces])
        t.add([(v, y0, a), (a, y0, v), (a, top, v), (v, top, a)], [[0, 1, 2, 3]])
        moved(stone, t, yaw=q)
        t = Shape()
        grid(t, [[(-g*cos(pi*i/18), spring+g*sin(pi*i/18), a+d) for i in range(19)] for g, d in ((r, 0), (r, .09), (r+.08, .12), (r+.34, .12), (r+.36, 0))])
        for m in (-1, 1):
            block(t, *sorted((m*r, m*(r+.4))), spring-.2, spring, a, a+.17)
            pedestal(t, m*2.36, a+.3, .82, y0, H(15.2), a, a+.78)
        moved(trim, t, yaw=q)
        t = Shape()
        pedestal(t, 0, .3, .46, y0, H(15.2), -.3, .8)
        moved(trim, t, 3.4*sin(q+pi/4)*2**.5, 0, 3.4*cos(q+pi/4)*2**.5, q+pi/4)
    plan = []
    for k in range(4):
        q = k*pi/2
        c, s = cos(q), sin(q)
        pts = [(-v, a)]
        for x in (-2.36, 2.36):
            pts += [(x-.72, a), (x-.72, a+.62), (x+.72, a+.62), (x+.72, a)]
        pts.append((v, a))
        g = 3.4
        d = 2**-.5
        for u, h in ((-.34, 0), (-.34, .62), (.34, .62), (.34, 0)):
            pts.append((g+(u+h)*d, g+(h-u)*d))
        plan += [(x*c+z*s, z*c-x*s) for x, z in pts]
    crown = [(19.0, -.05), (19.0, .06), (19.2, .08), (19.22, .14), (19.27, .15), (19.28, .02), (19.52, .02), (19.56, .1), (19.6, .12), (19.74, .12), (19.75, .25), (19.82, .32),
             (19.83, .39), (19.94, .41), (20.05, .5), (20.08, .5), (20.12, -.2)]
    sweep(trim, plan, [(H(h), o) for h, o in crown], True)
    m = len(plan)
    trim.add([(x*.95, H(20.1), z*.95) for x, z in plan], [list(range(m))])
    dark.add([(x, top-.02, z) for x, z in ((-3.2, -3.2), (3.2, -3.2), (3.2, 3.2), (-3.2, 3.2))], [[0, 1, 2, 3]])
    stone.add([(x, y0+.02, z) for x, z in ((-v, a-.02), (v, a-.02), (a-.02, v), (a-.02, -v), (v, .02-a), (-v, .02-a), (.02-a, -v), (.02-a, v))], [list(range(8))])
    # Swelling roof, drum with its two rolls, upper cornice. One skin.
    skin = [(20.08, 3.95, 4.75, .1), (20.55, 4.14, 4.98, .13), (21.05, 4.18, 5.02, .15), (21.45, 4.08, 4.88, .16), (21.8, 3.84, 4.56, .16), (22.08, 3.5, 4.12, .16), (22.28, 3.16, 3.68, .15), (22.45, 2.94, 3.36, .14), (22.75, 2.76, 3.06, .12), (23.15, 2.62, 2.85, .12)]
    for h, o in ((23.2, .02), (23.28, .16), (23.42, .24), (23.58, .24), (23.72, .16), (23.8, .02), (24.68, .02), (24.72, .1), (24.8, .16), (24.92, .16), (25.0, .08), (25.02, 0), (25.92, 0), (25.95, .08), (26.05, .12), (26.07, .24), (26.17, .3), (26.3, .4), (26.33, .4), (26.36, -.65)):
        skin.append((h, 2.62+o, 2.85+o, .12))
    grid(stone, [[(x, H(h), z) for x, z in ring(aa, bb, p, .6 if h > 21 else .72, .3)] for h, aa, bb, p in skin], True)
    ornaments = []
    for k in range(8):
        q, d = k*pi/4, 2.64 if k % 2 == 0 else 2.87
        for u, g, z in (((-.4, .36, 0), (.4, .36, 0), (-1.12, .3, .12), (1.12, .3, .12)) if k % 2 == 0 else ((0, .3, 0),)):
            ornaments.append(('rosette', (d+z)*sin(q)+u*cos(q), H(24.25), (d+z)*cos(q)-u*sin(q), g, k*45))
        if k % 2 == 0:
            ornaments.append(('tower-panel', (d-.02)*sin(q), H(25.47), (d-.02)*cos(q), 1, k*45))
            ornaments.append(('oculus', 4.05*sin(q), H(21.22), 4.05*cos(q), 1, k*45))
            t = Shape().add([(.72*sin(-2*pi*i/20), .42*cos(2*pi*i/20), .07) for i in range(20)], [list(range(20))])
            moved(dark, t, 4.05*sin(q), H(21.22), 4.05*cos(q), q, .3)
    # Upper belfry with eight openings.
    aa, bb = 2.12, 2.3
    b0, neck, cap, lid = H(26.34), H(29.72), H(30.15), H(31.0)
    c = 2**-.5
    for k in range(8):
        d, o, r = (aa, bb, .62) if k % 2 == 0 else (bb, aa, .4)
        half = (o-d*c)/c
        s1 = H(29.35)-r
        t = Shape()
        plate(t, d, [(-half, b0), (-r, b0)]+[(-r*cos(pi*i/12), s1+r*sin(pi*i/12)) for i in range(13)]+[(r, b0), (half, b0), (half, cap), (-half, cap)])
        soffit(t, arch(r, b0, s1, 12), d-.4, d)
        u, g = Shape(), half-.16
        plate(u, d-.4, [(-g, b0), (-r, b0)]+[(-r*cos(pi*i/12), s1+r*sin(pi*i/12)) for i in range(13)]+[(r, b0), (g, b0), (g, cap), (-g, cap)])
        t.add(u.points, [f[::-1] for f in u.faces])
        moved(stone, t, yaw=k*pi/4)
        t = Shape()
        grid(t, [[(-g*cos(pi*i/12), s1+g*sin(pi*i/12), d+z) for i in range(13)] for g, z in ((r, 0), (r, .06), (r+.16, .08), (r+.17, 0))])
        for m in (-1, 1):
            block(t, *sorted((m*r, m*(r+.2))), s1-.14, s1, d, d+.12)
        moved(trim, t, yaw=k*pi/4)
    for x, z, q in corner(aa, bb):
        t = Shape()
        pedestal(t, 0, .1, .27, b0, H(27.0), -.2, .4)
        moved(trim, t, x, 0, z, q)
    dark.add([(x, cap-.02, z) for x, z in ((-1.7, -1.7), (1.7, -1.7), (1.7, 1.7), (-1.7, 1.7))], [[0, 1, 2, 3]])
    levels = [(30.12, -.05), (30.12, .04), (30.3, .06), (30.32, .02), (30.56, .02), (30.6, .1), (30.66, .12), (30.67, .24), (30.78, .28), (30.95, .42), (31.0, .42), (31.02, -.3)]
    grid(trim, [[(x, H(h), z) for x, z in ring(aa+o, bb+o, .3, .34, .3)] for h, o in levels], True)
    flat = [(x*.93, H(31.0), z*.93) for x, z in ring(aa+.35, bb+.35, .3, .34, .3)]
    trim.add(flat, [list(range(len(flat)))])
    stone.add([(x, b0+.02, z) for x, z, _ in corner(aa-.02, bb-.02)], [list(range(8))])
    # Metal spire: flared skirt, roll, eight sides, ball and cross.
    eight = [(2.0, 31.0), (1.72, 31.5), (1.5, 32.1), (1.36, 32.75), (1.48, 32.82), (1.5, 32.98), (1.3, 33.06), (.86, 34.7), (.2, 37.4), (.28, 37.45), (.28, 37.6), (.12, 37.65), (.1, 38.1)]
    lathe(metal, [(H(h), g/cos(pi/8)) for g, h in eight], 8, turn=pi/8)
    n, cy, g = 16, H(38.55), .6
    lathe(green, [(cy+g*sin(-pi/2+pi*i/9), max(.01, g*cos(-pi/2+pi*i/9))) for i in range(10)], n)
    hi = cy+g
    block(iron_t, -.05, .05, hi-.05, H(41.0), -.05, .05, back=True)
    block(iron_t, -.62, .62, H(40.15), H(40.15)+.1, -.05, .05, back=True)
    for i in range(8):
        t = Shape()
        block(t, -.02, .02, 0, .42, -.02, .02, back=True)
        q = pi*i/4+pi/8
        iron_t.add([(x*cos(q)+y*sin(q), H(40.15)+.05+y*cos(q)-x*sin(q), z) for x, y, z in t.points], t.faces)
    # Timbers that carry the bells.
    for m in (-1, 1):
        block(timber, -3.0, 3.0, H(17.6), H(17.6)+.22, m*.9-.11, m*.9+.11, back=True)
    names = (('tower-wall', stone, 'wall'), ('tower-trim', trim, 'dressed'), ('tower-dark', dark, 'dark'), ('tower-spire', metal, 'spire'), ('tower-ball', green, 'copper'), ('tower-iron', iron_t, 'iron'), ('tower-wood', timber, 'wood'))
    for name, shape, material in names:
        shape.save(name, material)
    for c in towers:
        for name, x, y, z, g, yaw in ornaments:
            put(name, c+x, y, tower_z+z, g, None, None, yaw)
        for name, _, _ in names:
            put(name, c, 0, tower_z)
        for k in range(4):
            q = k*pi/2
            for x, z in ((-2.73, 3.95), (-1.99, 3.95), (1.99, 3.95), (2.73, 3.95), (3.4+.3*.7071, 3.4+.3*.7071)):
                p, w = c+x*cos(q)+z*sin(q), tower_z+z*cos(q)-x*sin(q)
                put('column-belfry', p, H(15.2), w)
                put('capital-small', p, H(18.5), w, .245, (H(19.02)-H(18.5))/2.3, None, k*90+(45 if x == z else 0))
        for x, z, q in corner(aa, bb):
            x, z = x+.12*sin(q), z+.12*cos(q)
            put('column-lantern', c+x, H(27.0), tower_z+z)
            put('capital-small', c+x, neck, tower_z+z, .185, (cap-neck)/2.3, None, round(q*180/pi))
            put('pinnacle', c+x*1.04, H(31.0), tower_z+z*1.04, 1, 1, 1, round(q*180/pi))
    put('bell', towers[0], H(17.6)+.05, tower_z, 1.05)
    put('bell', towers[1], H(17.6)+.05, tower_z+1.2, .5)
    for k in range(6):
        q = k*pi/3
        put('bell', towers[1]+1.5*sin(q), H(16.9), tower_z+1.5*cos(q), .55)


flower(8, 1, .13, .8).save('rosette', 'dressed')
# Oval between two square frames, under the upper cornice of a tower.
s = Shape()
grid(s, [[((.36+g)*sin(-2*pi*i/16), (.42+g)*cos(2*pi*i/16), z) for i in range(16)] for g, z in ((.06, 0), (.04, .08), (-.04, .06), (-.04, 0))], True)
for m in (-1, 1):
    x = m*1.12
    for x0, x1, b0, b1 in ((x-.24, x+.24, -.42, -.36), (x-.24, x+.24, .36, .42), (x-.24, x-.18, -.36, .36), (x+.18, x+.24, -.36, .36)):
        block(s, x0, x1, b0, b1, .1, .17)
s.save('tower-panel', 'dressed')
# Border of the oval opening in the swelling roof, with its scrolls, leaned back like the roof.
s, t = Shape(), Shape()
grid(t, [[((.78+g)*sin(-2*pi*i/20), (.46+g)*cos(2*pi*i/20), z) for i in range(20)] for g, z in ((.18, -.1), (.16, .12), (.06, .16), (-.05, .1), (-.08, -.1))], True)
for m in (-1, 1):
    for x, y, g in ((.22, .66, .17), (.86, .44, .2), (1.12, .12, .18), (1.0, -.38, .2)):
        moved(t, spiral(g, .2, 10, 1.4, m), m*x, y, .14)
moved(s, t, tilt=.3)
s.save('oculus', 'dressed')
shaft(.59, .5, H(10.52-4.15)-H(2.35), 24).save('column-west', 'drum')
shaft(.27, .24, H(18.5)-H(15.2), 10, True).save('column-belfry', 'drum')
shaft(.2, .18, H(29.72)-H(27.0), 8, True).save('column-lantern', 'drum')
s = Shape()
lathe(s, [(0, .3), (.06, .36), (.14, .34), (.2, .22), (.28, .2), (.36, .3), (.62, .4), (.82, .36), (1.06, .2), (1.12, .18), (1.18, .25), (1.24, .25), (1.3, .18), (1.44, .22), (1.56, .15), (1.62, .01)], 14)
s.save('finial', 'drum')
s = Shape()
block(s, -.2, .2, 0, .5, -.2, .2, back=True, under=False)
sweep(s, [(-.2, -.2), (-.2, .2), (.2, .2), (.2, -.2)], [(.5, 0), (.52, .05), (.6, .05), (.62, -.02)], True)
s.add([(-.17, .62, -.17), (-.17, .62, .17), (.17, .62, .17), (.17, .62, -.17), (0, 2.25, 0)], [[1, 2, 4], [2, 3, 4], [3, 0, 4], [0, 1, 4]])
s.save('pinnacle', 'dressed')
s = Shape()
lathe(s, [(-1.2, .01), (-1.42, .56), (-1.42, .62), (-1.4, .78), (-1.3, .8), (-1.1, .62), (-.8, .5), (-.4, .43), (-.22, .32), (-.12, .1), (0, .08)], 14)
s.save('bell', 'bronze')
# Four shells in a cross frame, as over the columns of the side arches.
s = Shape()
for x0, x1, y0, y1 in ((-.5, .5, -.5, -.45), (-.5, .5, .45, .5), (-.5, -.45, -.45, .45), (.45, .5, -.45, .45), (-.03, .03, -.45, .45), (-.45, -.03, -.03, .03), (.03, .45, -.03, .03)):
    block(s, x0, x1, y0, y1, 0, .05)
for sx in (-1, 1):
    for sy in (-1, 1):
        for i in range(5):
            q, w = pi/2*(i+.5)/5, .13
            pts = [(.05, .05, .01), (.37*sin(q-w)+.04, .37*cos(q-w)+.04, .015), (.4*sin(q)+.04, .4*cos(q)+.04, .05), (.37*sin(q+w)+.04, .37*cos(q+w)+.04, .015), (.2*sin(q)+.04, .2*cos(q)+.04, .07)]
            n = len(s.points)
            s.points += [(sx*x, sy*y, z) for x, y, z in pts]
            s.faces += [face_to(s, [n+j for j in f], (0, 0, 1)) for f in ([0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4])]
s.save('shells', 'carving')
# The scroll panels beside the dial: stems curling out of a flower.
s = Shape()
moved(s, flower(8, .2, .08))
for m in (-1, 1):
    for i, q in enumerate((.42, .8, 1.14)):
        moved(s, spiral(.17, .03, 10, 1.3, m*(-1)**i), m*q, 0, .03)
s.save('frond-stone', 'carving')
# Two spears of the railing with one ring above and one below, .32 m wide.
s = Shape()
for x in (-.08, .08):
    for a, b, y0, y1 in ((.012, .012, 0, 2.02), (.034, .002, 2.02, 2.22)):
        s.add([(x+a*sin(2*pi*i/3), y0, a*cos(2*pi*i/3)) for i in range(3)]+[(x+b*sin(2*pi*i/3), y1, b*cos(2*pi*i/3)) for i in range(3)], [[i, (i+1) % 3, 3+(i+1) % 3, 3+i] for i in range(3)])
for y in (1.64,):
    for x in (0,):
        for turn in (1, -1):
            n = 6
            t = Shape()
            grid(t, [[(x+q*sin(2*pi*i/n), y+q*cos(2*pi*i/n), 0) for i in range(n)] for q in (.05, .072)], True)
            s.add(t.points, [f[::turn] for f in t.faces])
s.save('rail', 'iron')
s = Shape()
for x in (-.15, .15):
    for z in (-.15, .15):
        block(s, x-.025, x+.025, 0, 2.7, z-.025, z+.025, back=True)
for y in (.1, .9, 1.7, 2.4, 2.66):
    block(s, -.18, .18, y, y+.05, -.18, .18, back=True)
for k in range(4):
    moved(s, spiral(.13, .02, 8, 1.3), 0, 2.88, .05, k*pi/2)
s.save('gatepost', 'iron')
# Dark pillar with a pointed cap and a ball, at both ends of the railing.
s = Shape()
sq = [(-1, -1), (-1, 1), (1, 1), (1, -1)]
grid(s, [[(x*q, y, z*q) for x, z in sq] for y, q in ((0, .42), (.25, .42), (.3, .37), (1.55, .37), (1.6, .42), (1.72, .47), (1.85, .47), (1.87, .4), (3.7, .1), (3.75, .13))], True)
lathe(s, [(3.72, .08), (3.8, .16), (3.92, .2), (4.04, .16), (4.12, .01)], 10)
s.save('obelisk', 'base')
# Dial: dark plate, ring of twelve strokes, two hands at ten past ten.
s = Shape()
for r0, r1 in ((.86, .93), (.6, .63)):
    grid(s, [[(q*sin(2*pi*i/32), q*cos(2*pi*i/32), z) for i in range(32)] for q, z in ((r0, .05), (r0, .08), (r1, .08), (r1, .05))], True)
for i in range(12):
    q, t = 2*pi*i/12, Shape()
    block(t, -.03, .03, .66, .84, .05, .08)
    s.add([(x*cos(q)+y*sin(q), y*cos(q)-x*sin(q), z) for x, y, z in t.points], t.faces)
for q, k, w in ((-pi/3, .45, .035), (pi/3, .68, .025)):
    t = Shape()
    block(t, -w, w, -.1, k, .08, .1)
    s.add([(x*cos(q)+y*sin(q), y*cos(q)-x*sin(q), z) for x, y, z in t.points], t.faces)
s.save('clock', 'cream')

front()
shell()
fence()
for m in (-1, 1):
    side_arch(m)
tower()
for c in (towers[1],):
    glass.add([(c+.93*sin(-2*pi*i/32), (H(10.0)+H(12.45))/2+.93*cos(2*pi*i/32), block_z+.06) for i in range(32)], [list(range(32))])

for name, shape, material in (('wall', wall, 'wall'), ('dressed', dressed, 'dressed'), ('cream', cream, 'cream'), ('cut', cut, 'carving'), ('glass', glass, 'dark'),
                              ('iron', iron, 'iron'), ('wood', wood, 'wood'), ('base', base, 'base'), ('bronze', bronze, 'bronze'), ('roofs', roofs, 'roof'), ('inner', inner, 'wall')):
    if shape.faces:
        shape.save(name, material)
open_sky()
write('cathedral.json')
