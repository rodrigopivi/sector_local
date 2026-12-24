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
from parts import Shape, arch, block, capital, cos, flower, grid, lathe, moved, open_sky, pedestal, pi, plate, put, reveal, shaft, sin, spiral, sweep, write  # noqa: E402

floor = .11


def H(h):
    """Metres above the floor of the platform in the photographs, to the height of the game."""
    return floor+1.2*h


wall_z, back_z = .05, -.62      # face of the front, face towards the nave
col_z, giant_z = .4, .62        # axes of the small and the giant columns
foot = .02
wall, dressed, cream, cut, glass, iron, wood, base = (Shape() for _ in range(8))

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
shaft(.34, .3, H(6.3)-H(1.75), 14).save('column-low', 'drum')
shaft(.265, .235, H(12.85)-H(9.46), 12).save('column-high', 'drum')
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


stage = 'bay'
if stage == 'bay':
    giant(33)
    giant(43)
    holes, a, b = door_bay(38, 33, 43)
    x0, x1 = 32, 44
    order(dressed, x0, x1, wall_z, a, middle, .24, (7.56, 7.7, .13, .17))
    order(dressed, x0, x1, wall_z, b, upper, .2, (13.76, 13.85, .12, .14))
    plate(wall, wall_z, [(x0, foot), (x1, foot), (x1, H(15.65)), (x0, H(15.65))], *holes)

for name, shape, material in (('wall', wall, 'wall'), ('dressed', dressed, 'dressed'), ('cream', cream, 'cream'), ('cut', cut, 'carving'), ('glass', glass, 'dark'),
                              ('iron', iron, 'iron'), ('wood', wood, 'wood'), ('base', base, 'base')):
    if shape.faces:
        shape.save(name, material)
open_sky()
write('cathedral.json')
