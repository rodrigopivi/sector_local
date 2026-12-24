"""DCC_09. Repeated parts of the Cathedral: capitals, columns, panels, finials, bells, ironwork.

Read from the photographs in references/cathedral. Each part is modelled once and placed many
times. Metres. x along the wall, y up, z out to the square.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'compania'))
from mathutils import Vector  # noqa: E402
from mathutils.bvhtree import BVHTree  # noqa: E402
from shape import Shape, arch, cos, grid, parts, pi, places, plate, reveal, sin, sweep, write  # noqa: E402,F401


def put(name, x, y, z, sx=1., sy=None, sz=None, yaw=0.):
    """Place a part: metres, scale, and degrees to the right seen from above."""
    places.append([name, *(round(v, 4) for v in (x, y, z, sx, sx if sy is None else sy, sx if sz is None else sz, yaw))])


def block(s, x0, x1, y0, y1, z0, z1, back=False, under=True, top=True):
    faces = [[1, 2, 6, 5], [0, 1, 5, 4], [2, 3, 7, 6]]
    if top:
        faces.append([4, 5, 6, 7])
    if under:
        faces.append([3, 2, 1, 0])
    if back:
        faces.append([3, 0, 4, 7])
    s.add([(x, y, z) for y in (y0, y1) for x, z in ((x0, z0), (x0, z1), (x1, z1), (x1, z0))], faces)


def lathe(s, profile, n, cx=0., cz=0., turn=0., wave=None):
    """Profile (y, r) from low to high round a vertical axis."""
    grid(s, [[(cx+r*(1+(wave(k, i) if wave else 0))*sin(turn+2*pi*i/n), y, cz+r*(1+(wave(k, i) if wave else 0))*cos(turn+2*pi*i/n))
              for i in range(n)] for k, (y, r) in enumerate(profile)], True)


def moved(s, t, x=0., y=0., z=0., yaw=0., tilt=0., scale=1.):
    """Add t to s, leaned back by tilt, turned by yaw (radians), then moved."""
    cy, sy, ct, st = cos(yaw), sin(yaw), cos(tilt), sin(tilt)
    out = []
    for a, b, c in t.points:
        a, b, c = a*scale, b*scale, c*scale
        b, c = b*ct+c*st, c*ct-b*st
        out.append((x+a*cy+c*sy, y+b, z+c*cy-a*sy))
    s.add(out, t.faces)


def spiral(r, depth, steps, turns, sign=1, rows=3):
    """A volute seen from the front: a raised cord winding in to an eye, on a round plate."""
    s = Shape()
    n = max(8, steps*2//3) if rows else 6
    rim = [(r*sin(2*pi*i/n), r*cos(2*pi*i/n)) for i in range(n)]
    s.add([(x, y, -depth) for x, y in rim]+[(x, y, 0) for x, y in rim]+[(0, 0, .02*r)],
          [[i, n+i, n+(i+1) % n, (i+1) % n] for i in range(n)]+[[2*n, n+(i+1) % n, n+i] for i in range(n)])
    if rows == 3:
        line = []
        for i in range(steps+1):
            f = i/steps
            a, q, w = sign*2*pi*turns*f, r*(.88-.7*f), r*(.13-.05*f)
            line.append([((q+d)*sin(a), (q+d)*cos(a), h) for d, h in ((w, 0), (0, .16*r), (-w, 0))])
        rows = [[p[k] for p in line] for k in range(3)]
        grid(s, rows if sign < 0 else rows[::-1])
    if rows == 0:
        s.points[-1] = (0, 0, .3*r)
    m = 6 if rows else 0
    s.add([(.2*r*sin(2*pi*i/m), .2*r*cos(2*pi*i/m), .02*r) for i in range(m)]+[(0, 0, .22*r)], [[m, (i+1) % m, i] for i in range(m)])
    s.faces = s.faces[:n]+[face_to(s, f, (0, 0, 1)) for f in s.faces[n:]]
    return s


def soffit(s, loop, z0, z1):
    """Sides and crown of an arched opening without a sill. The loop comes from arch()."""
    loop = loop[1:]+loop[:1]
    n = len(loop)
    s.add([(x, y, z) for z in (z0, z1) for x, y in loop], [[i, n+i, n+i+1, i+1] for i in range(n-1)])


def leaf(r0, y0, y1, half, curl, cols, rows):
    """One acanthus leaf standing against the bell: ribbed, with its tip rolled out and down."""
    s, out = Shape(), []
    for k in range(rows+1):
        f = k/rows
        up = min(1, f/.72)
        roll = max(0, (f-.72)/.28)
        y = y0+(y1-y0)*(up if roll == 0 else 1+.1*sin(pi*roll)-.16*roll)
        lift = .05+.1*up**2+curl*(sin(pi*roll*.62))
        w = half*(.62+.55*sin(pi*min(1, f*1.05)*.62)-.42*roll)
        row = []
        for i in range(cols+1):
            u = 2*i/cols-1
            rib = (.055 if i == cols/2 else 0) - .05*abs(u)+(.035 if i % 2 else 0)
            a = u*w/(r0+lift)
            row.append(((r0+lift+rib)*sin(a), y-.12*(y1-y0)*abs(u)**2*up, (r0+lift+rib)*cos(a)))
        out.append(row)
    grid(s, out)
    # The rolled tip is also seen from outside.
    if cols > 2:
        k = len(out)
        s.add(out[k-2]+out[k-1], [[i, cols+1+i, cols+2+i, i+1] for i in range(cols)])
    if cols < 4:
        return s
    # Close the tip from below.
    tip = out[-1]
    s.add(tip+[(0, tip[cols//2][1]-.12*(y1-y0), r0+.02)], [[cols+1, i+1, i] for i in range(cols)])
    return s


def flower(petals, r, high, width=.5):
    """Open flower with pointed petals and a round eye, facing z."""
    s = Shape()
    for i in range(petals):
        a, w = 2*pi*i/petals, width*pi/petals
        s.add([(0, 0, high*.4), (.62*r*sin(a-w), .62*r*cos(a-w), .1*high), (r*sin(a), r*cos(a), .15*high), (.62*r*sin(a+w), .62*r*cos(a+w), .1*high), (.55*r*sin(a), .55*r*cos(a), high*.75)],
              [[0, 4, 1], [1, 4, 2], [2, 4, 3], [3, 4, 0]])
    m = 8 if petals > 4 else 4
    s.add([(.2*r*sin(2*pi*i/m), .2*r*cos(2*pi*i/m), high*.5) for i in range(m)]+[(0, 0, high*1.1)], [[m, (i+1) % m, i] for i in range(m)])
    s.faces = [face_to(s, f, (0, 0, 1)) for f in s.faces]
    return s


def face_to(s, f, d):
    a, b, c = (Vector(s.points[i]) for i in f[:3])
    return f if (b-a).cross(c-a).dot(Vector(d)) > 0 else f[::-1]


def capital(fine):
    """Composite capital: two rows of eight leaves, egg moulding, four paired volutes on the
    diagonals, hollow-sided abacus with a flower on each side. Neck radius 1, 2.3 high."""
    s = Shape()
    n = 16 if fine else 8
    lathe(s, [(-.02, .96), (.03, 1.14), (.12, 1.18), (.2, 1.12), (.22, .99), (1.32, 1.12)] if fine else [(-.02, .96), (.08, 1.18), (.2, 1.0), (1.32, 1.12)], n)
    cols, rows = (4, 4) if fine else (2, 2)
    for i in range(8):
        moved(s, leaf(1.0, .22, .84, .43, .17, cols, rows), yaw=2*pi*(i+.5)/8)
        moved(s, leaf(1.03, .3, 1.36, .42, .24, cols, rows), yaw=2*pi*i/8)
    eggs = 16 if fine else 8
    lathe(s, [(1.3, 1.12), (1.38, 1.32), (1.5, 1.42), (1.62, 1.34), (1.66, 1.2)] if fine else [(1.3, 1.12), (1.46, 1.42), (1.66, 1.2)], eggs, wave=(lambda k, i: .035*(-1)**i if 0 < k < 4 else 0) if fine else None)
    for k in range(4):
        d = pi/4+k*pi/2
        for m in (1, -1):
            # Each corner has two scrolls that meet on the diagonal and look to its two sides.
            t = spiral(.46, .3, 12 if fine else 9, 1.5, m, 3 if fine else 0)
            a = d-m*pi/4+m*.42
            moved(s, t, 1.4*sin(d)-m*.02, 1.72, 1.4*cos(d), a)
        put_flower = flower(6, .3, .16) if fine else Shape().add([(-.28, 0, 0), (0, -.28, 0), (.28, 0, 0), (0, .28, 0), (0, 0, .2)], [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]])
        moved(s, put_flower, 1.36*sin(k*pi/2), 2.05, 1.36*cos(k*pi/2), k*pi/2)
    ring = []
    side = 3 if fine else 1
    for k in range(4):
        a, b = pi/4+k*pi/2, pi/4+(k+1)*pi/2
        p, q = (1.92*sin(a), 1.92*cos(a)), (1.92*sin(b), 1.92*cos(b))
        for i in range(side+1):
            f = .07+.86*i/side
            bow = .17*(1-(2*f-1)**2) if fine else 0
            x, z = p[0]+(q[0]-p[0])*f, p[1]+(q[1]-p[1])*f
            g = (1-bow/(x*x+z*z)**.5)
            ring.append((x*g, z*g))
    levels = [(1.86, .9), (1.99, .93), (2.0, 1.), (2.14, 1.), (2.22, 1.08), (2.3, 1.08)] if fine else [(1.9, .92), (2.05, 1.), (2.3, 1.06)]
    grid(s, [[(x*g, y, z*g) for x, z in ring] for y, g in levels], True)
    m = len(ring)
    s.add([(x*levels[0][1], levels[0][0], z*levels[0][1]) for x, z in ring], [list(range(m))[::-1]])
    s.add([(x*levels[-1][1], 2.3, z*levels[-1][1]) for x, z in ring], [list(range(m))])
    return s


def shaft(r, top, high, n, plain=False):
    """Attic base on a square foot, then a shaft that narrows upwards. y 0 is the pedestal."""
    s, b = Shape(), 1.32*r
    block(s, -b, b, 0, .3*r, -b, b, back=True, under=False)
    if plain:
        lathe(s, [(.3*r, 1.3*r), (.45*r, 1.36*r), (.6*r, 1.16*r), (.8*r, 1.12*r), (.95*r, 1.18*r), (1.1*r, r), (high*.6, top+(r-top)*.6), (high, top)], n)
        return s
    lathe(s, [(.3*r, 1.3*r), (.42*r, 1.36*r), (.58*r, 1.3*r), (.62*r, 1.16*r), (.78*r, 1.12*r), (.82*r, 1.2*r), (.96*r, 1.18*r), (1.0*r, 1.06*r), (1.15*r, r), (high*.35, r*.995), (high*.7, top+(r-top)*.52), (high, top)], n)
    return s


def pedestal(s, x, z, half, y0, y1, zw, front=None):
    """Die with base and cap on three sides, against the wall at zw."""
    f = z+half if front is None else front
    plan = [(x-half, zw), (x-half, f), (x+half, f), (x+half, zw)]
    e = y1-y0
    k = min(1, half/.45)
    sweep(s, plan, [(y0, .1*k), (y0+min(.3, .16*e), .1*k), (y0+min(.38, .2*e), 0), (y1-.2*k, 0), (y1-.16*k, .05*k), (y1-.08*k, .1*k), (y1, .1*k), (y1+.001, -half+.02)])
    q = .3*half
    # Raised frame on the front of the die.
    a, b, c, d = x-half+q, x+half-q, y0+.27*e, y1-.2*k-.08*e
    if e > 1:
        rows = [[(a+g, c+g, f+h), (a+g, d-g, f+h), (b-g, d-g, f+h), (b-g, c+g, f+h)][::-1] for g, h in ((0, 0), (0, .03), (.055, .03), (.055, 0))]
        grid(s, rows, True)


def open_sky(rays=48, reach=1.6):
    """How open each corner of a carved part is to the sky, as a letter from ( to Z. It darkens the hollows."""
    for name, part in parts.items():
        if part['material'] not in ('carving', 'creamcut'):
            continue
        p = [Vector(part['position'][i:i+3])/1000 for i in range(0, len(part['position']), 3)]
        tri = [part['index'][i:i+3] for i in range(0, len(part['index']), 3)]
        size = max((max(v[k] for v in p)-min(v[k] for v in p)) for k in range(3))
        tree = BVHTree.FromPolygons(p, tri)
        normal = [Vector() for _ in p]
        for a, b, c in tri:
            n = (p[b]-p[a]).cross(p[c]-p[a])
            for i in (a, b, c):
                normal[i] += n
        letters = []
        for v, n in zip(p, normal):
            n = n.normalized() if n.length > 1e-12 else Vector((0, 0, 1))
            free = total = 0.
            for i in range(rays):
                h = 1-(2*i+1)/rays
                a = 2.39996323*i
                q = (1-h*h)**.5
                d = Vector((q*cos(a), h, q*sin(a)))
                w = d.dot(n)*(1+.5*d.y)
                if w <= .05:
                    continue
                total += w
                if tree.ray_cast(v+n*.004*size, d, reach*size*.35)[0] is None:
                    free += w
            letters.append(chr(40+round(50*(free/total if total else 1))))
        part['open'] = ''.join(letters[i] for i in range(len(letters)))
