"""DCC_19. The street side of the Convent of Santa Catalina, after references/santa-catalina.

Original geometry. The photographs are not used as textures. Positions along the
street come from the OpenStreetMap outlines of the church and the domed end. Heights
are worked out from the photographs with the eye at 1.6 m. They are estimates.

Metres. x runs north along the street from the middle of the visitor arch, y up from
the road, z out to the street. z 0 is the building line of the game, so only mouldings
above head height pass it. Run by tools/blender/santaCatalina/build.mjs.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'compania'))
from shape import Shape, arch, band, cos, grid, pi, plate, put, reveal, sin, sweep, turned, write  # noqa: E402

foot = -.12


def block(s, x0, x1, y0, y1, z0, z1):
    """A box with all six sides. The shared one leaves out the back."""
    s.add([(x, y, z) for y in (y0, y1) for x, z in ((x0, z0), (x0, z1), (x1, z1), (x1, z0))],
          [[1, 2, 6, 5], [0, 1, 5, 4], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7], [3, 2, 1, 0]])


def side(s, x, outline, right=True):
    """Flat wall across the street line, from an outline (z, y)."""
    t = Shape()
    plate(t, 0, [(-z, y) for z, y in outline])
    s.add([(x, y, -a) for a, y, _ in t.points], t.faces if right else [f[::-1] for f in t.faces])


def prism(s, x0, x1, profile, back=None, left=True, right=True):
    """Profile (z, y) from the foot upwards, carried from x0 to x1, with its two ends."""
    grid(s, [[(x0, y, z), (x1, y, z)] for z, y in profile])
    end = profile[-1][0] if back is None else back
    outline = [*profile, (end, profile[-1][1]), (end, foot)] if back is not None else [*profile, (end, foot)]
    for x, on, turn in ((x0, left, False), (x1, right, True)):
        if on:
            side(s, x, outline, turn)


def quarter(y0, z0, y1, z1, n=8):
    """Rounded shoulder that leans back from (z0, y0) to (z1, y1)."""
    return [(z1+(z0-z1)*cos(pi/2*i/n), y0+(y1-y0)*sin(pi/2*i/n)) for i in range(n+1)]


def four(s, make, cx, cz):
    """Draw one face around its own middle and repeat it on the four sides."""
    t = Shape()
    make(t)
    for k in range(4):
        c, d = (1, 0, -1, 0)[k], (0, 1, 0, -1)[k]
        s.add([(cx+c*x+d*z, y, cz-d*x+c*z) for x, y, z in t.points], t.faces)


def square(x, z, h):
    return [(x-h, z-h), (x-h, z+h), (x+h, z+h), (x+h, z-h)]


def lid(s, plan, y):
    s.add([(x, y, z) for x, z in plan], [list(range(len(plan)))])


def grille(s, x0, x1, y0, y1, z, dx, dy, w=.03, top=None):
    """Upright and level bars in front of an opening. `top` gives the arch over x."""
    n, m = max(1, round((x1-x0)/dx)), max(1, round((y1-y0)/dy))
    for i in range(1, n):
        x = x0+(x1-x0)*i/n
        t = top(x) if top else y1
        s.add([(x-w/2, y0, z), (x+w/2, y0, z), (x+w/2, t, z), (x-w/2, t, z)], [[0, 1, 2, 3]])
    for j in range(1, m):
        y = y0+(y1-y0)*j/m
        a, b = x0, x1
        if top:
            inside = [x0+(x1-x0)*k/40 for k in range(41) if top(x0+(x1-x0)*k/40) > y]
            if not inside:
                continue
            a, b = inside[0], inside[-1]
        s.add([(a, y-w/2, z+.004), (b, y-w/2, z+.004), (b, y+w/2, z+.004), (a, y+w/2, z+.004)], [[0, 1, 2, 3]])


walls, shoulders, trim, dark, iron, wood, red, white, paving, vault = (Shape() for _ in range(10))


def opening(half, sill, spring, x, z, depth, stone=walls, bars=(.16, .3), edge=None):
    """Arched window: the sides, the dark behind, and a grille."""
    hole = arch(half, sill, spring, x=x)
    reveal(stone, hole, z-depth, z)
    plate(dark, z-depth, hole)
    if bars:
        grille(iron, x-half, x+half, sill, spring+half, z-depth*.45, *bars, top=lambda a: spring+max(0, half**2-(a-x)**2)**.5)
    return hole


# --- Corner wall and visitor arch ------------------------------------------------
south, gate = -11., -.3
rim6 = [(foot, 0), (5.55, 0), (5.85, -.05), (6.1, -.2), (6.27, -.42), (6.35, -.75), (6.35, -1.3), (foot, -1.3)]
sweep(walls, [(south, -2.1), (south, gate), (-2.75, gate)], rim6)
# Along Ugarte the wall is lower and ends in a sloped coping.
sweep(walls, [(south+.12, -14), (south+.12, -2.1)], [(foot, 0), (4.75, 0), (4.75, .1), (4.85, .1), (5.15, -.55), (5.15, -1.2), (foot, -1.2)])
t = [(foot, 0), (5.55, 0), (5.85, -.05), (6.1, -.2), (6.27, -.42), (6.35, -.75), (6.35, -1.3)]
walls.add([(south-o, y, -2.1) for y, o in t]+[(south+1.3, foot, -2.1)], [list(range(len(t)+1))])

spring, r = 2.72, 1.79
crest = 7.35
a0 = [(-2.75, foot), (-r, foot), *[(-r*cos(pi*i/24), spring+r*sin(pi*i/24)) for i in range(25)], (r, foot), (2.75, foot), (2.75, crest)]
hood = 5.62
arc = [(2.47*cos(pi*i/32), hood+2.47*sin(pi*i/32)) for i in range(33)]
outline = [*a0, *[(x, y) for x, y in arc if y > crest], (-2.75, crest)]
plate(walls, gate, outline)
t = Shape()
plate(t, 0, outline)
walls.add([(x, y, gate-1.0) for x, y, _ in t.points], [f[::-1] for f in t.faces])
ring = [(x, y) for x, y in arc if y > crest]
grid(walls, [[(x, y, gate) for x, y in [(-2.75, crest), *ring[::-1], (2.75, crest)]], [(x, y, gate-1.0) for x, y in [(-2.75, crest), *ring[::-1], (2.75, crest)]]])
side(walls, -2.75, [(gate, 6.0), (gate, crest), (gate-1.0, crest), (gate-1.0, 6.0)], False)
inside = [(-r, foot), *[(-r*cos(pi*i/24), spring+r*sin(pi*i/24)) for i in range(25)], (r, foot)]
grid(walls, [[(x, y, gate-1.0) for x, y in inside], [(x, y, gate) for x, y in inside]])

# Stones of the arch, then its moulding, on piers with capitals.
band(trim, 0, spring, -pi/2, pi/2, 28, [(r, gate-.02), (r, gate+.05), (2.16, gate+.05), (2.17, gate+.1), (2.24, gate+.1), (2.26, gate+.16), (2.36, gate+.2), (2.46, gate+.12), (2.46, gate)])
for m in (-1, 1):
    # 2 cm inside the arch, or its stone and the pier share one face (ENV_89).
    x0, x1 = sorted((m*(r-.02), m*2.42))
    p = [(x0, gate-.3), (x0, gate+.12), (x1, gate+.12), (x1, gate)] if m > 0 else [(x0, gate), (x0, gate+.12), (x1, gate+.12), (x1, gate-.3)]
    sweep(trim, p, [(foot, .05), (.3, .05), (.34, 0), (2.34, 0), (2.36, .05), (2.42, .05), (2.45, 0), (2.52, .02), (2.58, .1), (2.66, .13), (2.72, .13), (2.72, -.1)])
# Cornice that carries the relief arch, breaking forward over the corbel.
line = [(-2.6, gate), (-2.6, gate+.02), (-.5, gate+.02), (-.5, gate+.2), (.5, gate+.2), (.5, gate+.02), (2.6, gate+.02), (2.6, gate)]
sweep(trim, line, [(5.26, 0), (5.3, .07), (5.38, .09), (5.4, .16), (5.5, .2), (5.54, .26), (5.62, .26), (5.62, -.02)])
sweep(trim, [(-.42, gate), (-.42, gate+.02), (.42, gate+.02), (.42, gate)], [(4.42, -.34), (4.46, -.2), (4.56, -.16), (4.86, -.1), (4.9, -.02), (4.98, 0), (5.02, .1), (5.14, .16), (5.26, .2)])
prow = Shape()
prow_profile = [(gate, 4.36), (gate+.1, 4.42), (gate+.16, 4.6), (gate+.24, 4.95), (gate, 4.95)]
prism(prow, -.17, .17, prow_profile, None, False, False)
# Its own ends: those of prism() reach the ground and hung in the arch as a thin line (ENV_89).
side(prow, -.17, prow_profile, False)
side(prow, .17, prow_profile, True)
trim.add(prow.points, prow.faces)
band(trim, 0, hood, -pi/2, pi/2, 32, [(1.94, gate-.01), (1.94, gate+.08), (2.02, gate+.1), (2.04, gate+.2), (2.18, gate+.24), (2.2, gate+.36), (2.34, gate+.42), (2.47, gate+.34), (2.47, gate-.02)])
# What is left of two flat strips beside the figure. Rough in reality.
for m in (-1, 1):
    x = m*1.12
    block(trim, x-.16, x+.16, hood, hood+1.42, gate-.02, gate+.06)
# Wooden leaves folded back against the passage.
for m in (-1, 1):
    leaf = [(-1.35-1.68*i/12, 0) for i in range(13)]
    top = [min(4.3, spring+(max(0, r*r-(r-(i/12)*1.68)**2))**.5) for i in range(13)]
    x = m*(r-.13)
    for off, turn in ((-m*.05, -m), (m*.05, m)):
        pts = [(x+off, foot, z) for z, _ in leaf]+[(x+off, y, z) for (z, _), y in zip(leaf, top)]
        wood.add(pts, [[i, i+1, 14+i, 13+i][::turn] for i in range(12)])
    for y in (.7, 1.6, 2.5):
        block(iron, x-.075, x+.075, y, y+.07, -3.0, -1.4)

# --- Passage open to the sky: red on the left, bare stone on the right --------------
wide, near, far = 1.79, -6.0, -21.0
block(red, -wide-.6, -wide, foot, 4.5, near-.7, gate-1.0)
prism(walls, wide, 10.9, [(gate-.9, 5.0), (gate-.9, 7.2), (near-.7, 7.6)], near-.7)
s = Shape()
plate(s, 0, [(-near+.7, foot), (-near+.7, 7.6), (-gate+.9, 7.2), (-gate+.9, foot)][::-1])
walls.add([(wide, y, -a) for a, y, _ in s.points], [f[::-1] for f in s.faces])
block(walls, wide, 9.0, foot, 7.3, near-.7, near-.5)
block(dark, wide-.02, wide+.05, 3.5, 4.35, -3.75, -3.35)
block(trim, wide-.05, wide+.02, 3.4, 3.5, -3.85, -3.25)
block(walls, south+.6, -wide-.6, 4.4, 4.6, near-.3, gate-1.2)
# Lantern on a bracket on the red wall.
block(iron, -wide, -wide+.55, 3.62, 3.66, -4.62, -4.58)

# --- Far side of the patio: two arches under a pale coping -------------------------
holes = [arch(1.6, foot, 2.9, x=m*1.9) for m in (-1, 1)]
plate(red, far, [(-7.5, foot), (7.5, foot), (7.5, 5.85), (-7.5, 5.85)], *holes)
for h in holes:
    reveal(red, h, far-1.3, far)
    plate(dark, far-1.3, h)
for m in (-1, 1):
    band(white, m*1.9, 2.9, -pi/2, pi/2, 18, [(1.6, far-.01), (1.6, far+.03), (1.71, far+.03), (1.71, far-.01)])
    block(white, m*3.68-.2, m*3.68+.2, 2.74, 2.92, far-.05, far+.09)
block(white, -.34, .34, 2.72, 2.92, far-.3, far+.1)
sweep(trim, [(-7.5, far), (7.5, far)], [(5.8, 0), (5.84, .1), (5.96, .14), (6.0, .22), (6.1, .22), (6.1, -1.9)])
for x0, x1 in ((-2.3, -.4), (.5, 2.4)):
    block(trim, x0, x1, 6.1, 6.45, far-.5, far-.05)

# --- Wall between the arch and the belfry ----------------------------------------
prism(walls, 2.75, 7.4, [(gate, foot), *[(gate-z, y) for z, y in ((0, 7.55), (.06, 7.85), (.22, 8.1), (.5, 8.25), (.9, 8.3))]], gate-1.3)
prism(walls, 7.4, 9.9, [(0, foot), (-.1, 7.0), (-.18, 7.7), (-.38, 7.95), (-.7, 8.05)], -2.6)
prism(walls, 9.9, 11.5, [(-1.35, foot), (-1.35, 8.7)], -2.6)

# --- Nave: wall, barrel roof and curved gable ------------------------------------
n0, n1, wall, eave, rear = 10.9, 55.2, -1.5, 10.25, -11.0
b = 12  # steps across the roof
roof = [(wall-.35-(rear-wall)*-1*0, eave)]
span = (wall-.35, rear+.35)
roof = [(span[0]+(span[1]-span[0])*(1-cos(pi*i/b))/2, eave+2.25*sin(pi*i/b)**.85) for i in range(b+1)]
grid(vault, [[(n0+.5, y, z), (n1, y, z)] for z, y in roof])
for x in (19.6, 28.1, 35.5, 42.2, 48.9):
    prism(vault, x-.45, x+.45, [(z, y+.14) for z, y in roof], None)
s = Shape()
top = [(wall-.0, 9.6), (wall-.9, 9.6), (wall-.9, 10.05), (wall-1.7, 10.05), (wall-1.7, 10.5)]
crown = [(wall-1.7+(rear-wall+3.4)*i/16, 10.5+2.35*sin(pi*i/16)**.8) for i in range(17)]
gable = [(wall, foot), *top[:-1], *crown, *[(rear-(z-wall), y) for z, y in top[:-1][::-1]], (rear, foot)]
side(walls, n0, gable, False)
side(walls, n0+.7, [(z, y) for z, y in gable if y > 9][::1], True)
grid(walls, [[(n0, y, z), (n0+.7, y, z)] for z, y in gable[1:-1]])
walls.add([(n0, foot, rear), (n1, foot, rear), (n1, eave, rear), (n0, eave, rear)], [[3, 2, 1, 0]])
walls.add([(n0, eave, rear), (n1, eave, rear), (n1, eave, span[1]), (n0, eave, span[1])], [[3, 2, 1, 0]])

# Buttresses: x from, x to, height. Each steps back near the top.
rows = [(21.2, 22.8, 9.35), (26.9, 28.8, 9.55), (34.6, 36.9, 9.75), (41.1, 43.1, 9.8), (47.9, 49.8, 9.9)]
for x0, x1, h in rows:
    prism(walls, x0, x1, [(0, foot), (-.1, h-1.3), (-.36, h-1.3), (-.38, h-.85), (-.66, h-.85), (-.68, h-.42), (-.98, h-.42), (-1.0, h)], -1.55)
edges = [17.8, *[x for a in rows for x in a[:2]], 54.4]
bays = [(edges[i], edges[i+1]) for i in range(0, len(edges), 2)]
door_bay = 2
holes = []
for i, (x0, x1) in enumerate(bays):
    c = (x0+x1)/2
    if i != door_bay:
        # A thick lower wall whose top leans back in a quarter round.
        prism(walls, x0, x1, [(-.42, foot), (-.52, 5.0)], wall, False, False)
        grid(shoulders, [[(x0, y, z), (x1, y, z)] for z, y in quarter(5.0, -.52, 6.65, wall)])
    if i == door_bay:
        holes.append(opening(.52, 7.25, 8.6, c, wall, .5))
    elif i == 3:
        holes.append(opening(.66, 6.95, 8.2, c, wall, .5))
mid = (bays[door_bay][0]+bays[door_bay][1])/2
door = arch(1.24, foot, 3.2, x=mid)
plate(walls, wall, [(17.8, foot), (54.4, foot), (54.4, eave), (17.8, eave)], *holes, door)
grid(trim, [[(17.8, y, wall+o), (54.4, y, wall+o)] for y, o in ((eave-.14, .0), (eave-.12, .07), (eave, .07), (eave+.02, -.36))])

# Side door: an arch in a frame, pilasters, and a cornice across the bay.
x0, x1 = bays[door_bay]
face = wall+.16
plate(trim, face, [(x0, foot), (x1, foot), (x1, 5.75), (x0, 5.75)], door)
reveal(trim, door, wall-.45, face)
plate(wood, wall-.4, door)
for i in range(1, 8):
    x = mid-1.24+2.48*i/8
    h = 3.2+(1.24**2-(x-mid)**2)**.5
    block(wood, x-.012, x+.012, foot, h-.02, wall-.42, wall-.375)
band(trim, mid, 3.2, -pi/2, pi/2, 22, [(1.24, face), (1.24, face+.05), (1.5, face+.05), (1.52, face+.1), (1.6, face+.1), (1.6, face)])
for m in (-1, 1):
    a, c = sorted((mid+m*1.24, mid+m*1.56))
    sweep(trim, [(a, face-.02), (a, face+.05), (c, face+.05), (c, face-.02)], [(foot, 0), (3.0, 0), (3.03, .05), (3.18, .07), (3.2, .0), (3.2, -.04)])
    a, c = sorted((mid+m*1.78, mid+m*2.3))
    sweep(trim, [(a, face-.02), (a, face+.2), (c, face+.2), (c, face-.02)], [(foot, .06), (.5, .06), (.54, 0), (4.5, 0), (4.53, .05), (4.62, .05), (4.66, .01), (4.78, .02), (4.84, .1), (4.98, .14), (5.04, .14), (5.04, 0), (5.75, 0)])
line = [(x0, face), (mid-2.34, face), (mid-2.34, face+.22), (mid-1.74, face+.22), (mid-1.74, face), (mid+1.74, face), (mid+1.74, face+.22), (mid+2.34, face+.22), (mid+2.34, face), (x1, face)]
sweep(trim, line, [(5.72, 0), (5.76, .1), (5.86, .13), (5.9, .24), (6.02, .3), (6.06, .42), (6.18, .46), (6.2, .4), (6.24, -.16)])

# --- Belfry ----------------------------------------------------------------------
cx, half = 14.6, 3.2
cz = -half
base = square(cx, cz, half)
sweep(walls, base, [(foot, .06), (.85, .04), (.95, -.02), (10.3, -.14), (11.75, -.14)], True)
sweep(trim, base, [(10.3, -.14), (10.34, -.02), (10.42, .02), (10.46, .1), (10.56, .12), (10.6, -.12)], True)
sweep(trim, base, [(11.7, -.14), (11.74, .02), (11.84, .06), (11.88, .18), (12, .24), (12.04, .36), (12.16, .42), (12.2, .3), (12.36, -.2), (12.36, -.9)], True)
high = 2.72


def stage(s):
    hole = arch(.76, 13.18, 15.46)
    plate(s, high, [(-high, 12.3), (high, 12.3), (high, 18.06), (-high, 18.06)], hole)
    reveal(s, hole, high-.4, high)


four(walls, stage, cx, cz)
four(dark, lambda s: plate(s, high-.4, arch(.76, 13.18, 15.46)), cx, cz)
lattice = Shape()


def bars(s):
    top = lambda x: 15.46+max(0, .76**2-x*x)**.5
    grille(s, -.76, .76, 13.18, 16.372, high-.16, .17, .17, .05, top)


four(lattice, bars, cx, cz)


def belt(s):
    """Moulding at the spring of the arch, the arch over it, and two flat panels."""
    for m in (-1, 1):
        a, c = sorted((m*1.0, m*(high+.0)))
        grid(s, [[(a, y, high+o), (c+(o if m > 0 else 0), y, high+o)] if m > 0 else [(a-o, y, high+o), (c, y, high+o)] for y, o in ((15.364, 0), (15.4, .08), (15.52, .12), (15.568, 0))])
        block(s, m*1.72-.42, m*1.72+.42, 14.2, 14.68, high-.02, high+.05)
    band(s, 0, 15.46, -pi/2, pi/2, 18, [(.76, high), (.76, high+.04), (.98, high+.04), (1.0, high+.12), (1.12, high+.14), (1.16, high)])


four(trim, belt, cx, cz)
ring = square(cx, cz, high)
sweep(trim, ring, [(12.36, 0), (12.38, .16), (12.62, .16), (12.68, 0)], True)
sweep(trim, ring, [(16.96, 0), (16.996, .08), (17.116, .1), (17.164, 0)], True)
sweep(trim, ring, [(17.86, 0), (17.9, .1), (18.04, .14), (18.08, .28), (18.22, .34), (18.26, .48), (18.4, .56), (18.46, .56), (18.52, .4), (18.58, -.3), (18.88, -.32), (18.9, -.5)], True)
lid(trim, square(cx, cz, high-.5), 18.9)
eight = [(cx+1.86*sin(a), cz+1.86*cos(a)) for a in (-pi/8-pi/4*3+pi/4*i for i in range(8))]
sweep(walls, eight, [(18.86, 0), (19.58, 0)], True)
sweep(trim, eight, [(19.56, 0), (19.6, .08), (19.7, .1), (19.74, -.04)], True)
four(dark, lambda s: plate(s, 1.86*cos(pi/8)+.012, [(-.24, 19), (.24, 19), (.24, 19.46), (-.24, 19.46)]), cx, cz)
walls.save('walls', 'wall')
trim.save('trim', 'dressed')
lattice.save('lattice', 'lattice')
turned('belfry-dome', [(19.72+1.22*sin(pi/2*i/7), 1.8*cos(pi/2*i/7)+.02) for i in range(8)], 20, 'dome', True)
put('belfry-dome', cx, 0, cz)
turned('belfry-top', [(20.86, .42), (20.96, .44), (21.02, .26), (21.26, .2), (21.32, .34), (21.42, .34), (21.48, .16), (21.72, .12), (21.8, .2), (21.9, .16), (21.98, .03)], 10, 'dressed', True)
put('belfry-top', cx, 0, cz)
cross = Shape()
block(cross, -.028, .028, 21.86, 23.46, -.028, .028)
block(cross, -.42, .42, 22.91, 22.965, -.024, .024)
for x, y in ((-.42, 22.94), (.42, 22.94), (0, 23.46)):
    block(cross, x-.07, x+.07, y-.07, y+.07, -.02, .02)
s = Shape()
s.add([(z, y, -x) for x, y, z in cross.points], cross.faces)
iron.add([(cx+x, y, cz+z) for x, y, z in s.points], s.faces)
# Stacked corner posts. Their tops are carved in reality and plain here.
turned('belfry-post', [(0, .4), (.28, .4), (.3, .3), (.42, .27), (.75, .27), (.8, .36), (.92, .36), (.96, .24), (1.3, .22), (1.36, .3), (1.46, .28), (1.52, .1), (1.6, .02)], 4, turn=pi/4)
for a in (-1, 1):
    for c in (-1, 1):
        put('belfry-post', cx+a*2.05, 18.86, cz+c*2.05)

# --- Domed end -------------------------------------------------------------------
walls, trim = Shape(), Shape()
d0, d1 = 55.1, 69.1
body = 12.5
front = -.9
sweep(walls, [(d0, front-12.8), (d0, front), (d1, front), (d1, front-12.8)], [(foot, 0), (body-.9, 0), (body-.9, -.12), (body, -.14)], True)
lid(walls, [(d0+.1, front-12.7), (d0+.1, front-.1), (d1-.1, front-.1), (d1-.1, front-12.7)], body)
for x0, x1, h, z in ((54.4, 56.5, 11.2, 0), (67.0, 69.2, 11.35, 0), (69.2, 70.6, 8.1, -.08)):
    prism(walls, x0, x1, [(z, foot), (z-.14, h-.5), (z-.3, h-.08), (z-.6, h)], -2.2)
dx, dz = (d0+d1)/2, front-6.4
H, notch, deep, gap = 5.95, .34, .46, 2.75
one = [(-H+notch, H), (-gap, H), (-gap, H-deep), (gap, H-deep), (gap, H), (H-notch, H), (H-notch, H-notch)]
plan = []
for k in range(4):
    for x, z in one:
        for _ in range(k):
            x, z = z, -x
        plan.append((dx+x, dz+z))
low, high = body, 14.85
sweep(walls, plan, [(low, 0), (high-.3, 0)], True)
sweep(trim, plan, [(high-.34, 0), (high-.3, .1), (high-.18, .13), (high-.14, .24), (high, .3), (high+.04, .24), (high+.12, -.2)], True)
lid(trim, plan, high+.1)
tiny = arch(.5, 13.05, 13.7, 10)
four(dark, lambda s: plate(s, H-deep+.012, tiny), dx, dz)


def cage(s):
    grille(s, -.66, .66, 12.95, 14.4, H-deep+.24, .19, .29, .032)
    for m in (-1, 1):
        for y in (12.95, 14.38):
            block(s, m*.66-.016, m*.66+.016, y-.016, y+.016, H-deep, H-deep+.24)
            block(s, -.66, .66, y-.016, y+.016, H-deep+.22, H-deep+.25)
        block(s, m*.66-.016, m*.66+.016, 12.95, 14.38, H-deep+.22, H-deep+.25)


four(iron, cage, dx, dz)
n, rise = 13, 5.2
turned('dome', [(high+.02, 5.62), (high+.12, 5.62)]+[(high+.12+rise*sin(pi/2*i/n), 5.5*cos(pi/2*i/n)) for i in range(n)], 44, 'dome', True)
put('dome', dx, 0, dz)
turned('dome-lid', [(high+rise+o, w) for o, w in ((-.07, .84), (.17, .84), (.19, .98), (.33, .98), (.37, .8), (.39, .02))], 16)
put('dome-lid', dx, 0, dz)
# Four rounded corners, each with a pair of small stacked finials.
turned('corner', [(0, 1.62), (.14, 1.6)]+[(.14+1.15*sin(pi/2*i/6), .42+1.16*cos(pi/2*i/6)) for i in range(1, 7)], 4, 'dome', turn=pi/4)
turned('finial', [(0, .3), (.42, .27), (.46, .36), (.58, .36), (.62, .2), (.72, .2), (.76, .27), (.9, .27), (.98, .14), (1.06, .03)], 4, turn=pi/4)
for a in (-1, 1):
    for c in (-1, 1):
        put('corner', dx+a*4.3, high+.02, dz+c*4.3)
        for e in (-1, 1):
            put('finial', dx+a*4.3+a*e*.45, high+1.0, dz+c*4.3-c*e*.45, 1.35)

# --- Lower rooms against the domed end -------------------------------------------
r0, r1 = 70.6, 79.1
z = -.5
deepest = z-.55
for c, w, h in ((72.2, .34, 1.05), (76.0, .52, 1.25)):
    out = [(c-w-.24, 3.0), (c+w+.24, 3.0), (c+w+.24, 3.42+h), (c-w-.24, 3.42+h)]
    into = [(c-w, 3.12), (c+w, 3.12), (c+w, 3.12+h), (c-w, 3.12+h)]
    walls.add([(x, y, deepest) for x, y in into]+[(x, y, z) for x, y in out], [[i, 4+i, 4+(i+1) % 4, (i+1) % 4] for i in range(4)])
    plate(dark, deepest, into)
    grille(iron, c-w, c+w, 3.12, 3.12+h, deepest+.05, .2, .3)
plate(walls, z, [(r0, foot), (r1, foot), (r1, 7.0), (r0, 7.0)],
      *[[(c-w-.24, 3.0), (c+w+.24, 3.0), (c+w+.24, 3.42+h), (c-w-.24, 3.42+h)] for c, w, h in ((72.2, .34, 1.05), (76.0, .52, 1.25))])
top = [(z, 6.96), (z+.12, 6.98), (z+.12, 7.1), (z-.3, 7.32), (z-1.5, 7.55), (z-3.5, 7.7), (z-8.5, 7.3)]
grid(trim, [[(r0, y, a), (r1, y, a)] for a, y in top])
side(walls, r1, [(z, foot), *[(a, y) for a, y in top if a <= z], (z-8.5, foot)])
walls.add([(r0, foot, z-8.5), (r1, foot, z-8.5), (r1, 7.3, z-8.5), (r0, 7.3, z-8.5)], [[3, 2, 1, 0]])
# Taller block with a curved top behind them.
hump = [(-3.2, 8.9), *[(-3.2-8.2*i/10, 8.9+1.15*sin(pi*i/10)) for i in range(1, 10)], (-11.4, 8.9)]
prism(walls, d1, 75.2, [(-3.2, foot), *hump, (-11.4, foot)], None, False, True)

# --- Long wall with a sloped shoulder part way up ---------------------------------
low, step, last, north = 79.1, 160., 166., 179.2


def long_wall(x0, x1, top):
    plan = [(x0, 0), (x1, 0)]
    sweep(walls, plan, [(foot, -.2), (4.4, -.25)])
    sweep(trim, plan, [(4.4, -.25), (4.38, -.09), (4.5, -.07), (4.56, -.12)])
    grid(shoulders, [[(x0, y, z), (x1, y, z)] for z, y in ((-.12, 4.56), (-.92, 5.35))])
    sweep(walls, plan, [(5.35, -.92), (top-.16, -.96), (top-.03, -1.05), (top, -1.2), (top, -1.55), (top-.1, -1.7), (foot, -1.7)])


long_wall(low, step, 6.55)
long_wall(step, last, 6.05)
# The south end stands 30 cm in front of the rooms beside it (ENV_89).
side(walls, low, [(-.2, foot), (-.25, 4.4), (-.12, 4.56), (-.92, 5.35), (-.96, 6.39), (-1.05, 6.52), (-1.2, 6.55), (-1.55, 6.55), (-1.7, 6.45), (-1.7, foot)], False)
side(walls, step, [(-.92, 5.35), (-.96, 6.39), (-1.05, 6.52), (-1.2, 6.55), (-1.55, 6.55), (-1.7, 6.4), (-1.7, 5.35)])
side(walls, last, [(-.2, foot), (-.25, 4.4), (-.12, 4.56), (-.92, 5.35), (-.96, 5.89), (-1.05, 6.02), (-1.2, 6.05), (-1.55, 6.05), (-1.7, 5.95), (-1.7, foot)])
# The higher panel, near the corner of Zela, and a blocked half round.
curve = [(114.5+8.2*i/14, 6.85+.95*sin(pi*.62*i/14)) for i in range(15)]
panel = [(114.5, 5.0), (122.7, 5.0), *curve[::-1]]
plate(walls, -.5, panel)
grid(walls, [[(x, y, -.5) for x, y in curve], [(x, y, -1.5) for x, y in curve]])
walls.add([(x, y, -1.5) for x, y in panel], [list(range(len(panel)))[::-1]])
for x, h, right in ((114.5, curve[0][1], False), (122.7, curve[-1][1], True)):
    side(walls, x, [(-.5, 5.0), (-.5, h), (-1.5, h), (-1.5, 5.0)], right)
disc = [(105+1.45*cos(pi*i/14), 5.25+1.35*sin(pi*i/14)) for i in range(15)]
plate(walls, -.42, [(103.55, 4.8), (106.45, 4.8), *disc])
grid(walls, [[(x, y, -.42) for x, y in disc[::-1]], [(x, y, -1.1) for x, y in disc[::-1]]])

# Lower wall to the corner, with a plain doorway, then round it along Zela.
gate2 = [(168.0, foot), (169.3, foot), (169.3, 2.5), (168.0, 2.5)]
plate(walls, -.25, [(last, foot), (north, foot), (north, 4.1), (last, 4.1)], gate2)
reveal(walls, gate2, -.6, -.25)
plate(wood, -.55, gate2)
sweep(trim, [(167.7, -.25), (167.7, -.15), (169.6, -.15), (169.6, -.25)], [(2.5, 0), (2.5, .04), (2.78, .04), (2.82, .14), (2.94, .16), (2.98, -.08)])
for a, c in ((167.7, 168.0), (169.3, 169.6)):
    block(trim, a, c, foot, 2.5, -.3, -.15)
coping = [(4.1, 0), (4.1, .1), (4.2, .1), (4.42, -.4), (4.42, -.8), (foot, -.8)]
sweep(trim, [(last, -.25), (north, -.25), (north, -14)], coping)
sweep(walls, [(north, -.25), (north, -14)], [(foot, 0), (4.1, 0)])

# Pavement in the recesses, up to the walls.
paving.add([(south, .1, -1.6), (south, .1, .02), (north, .1, .02), (north, .1, -1.6)], [[0, 1, 2, 3]])

for name, shape, material in (('walls-north', walls, 'wall'), ('trim-north', trim, 'dressed'), ('shoulders', shoulders, 'shoulder'), ('vault', vault, 'vault'),
                              ('dark', dark, 'dark'), ('iron', iron, 'iron'), ('wood', wood, 'wood'), ('red', red, 'red'), ('white', white, 'white'), ('paving', paving, 'paving')):
    shape.save(name, material)

# --- The saint, simplified: a cloaked figure with a bunch of lilies ----------------
stand = (0, 5.62, gate+.24)


def body(name, rows, material, n=12, a0=0., a1=2*pi, close=True):
    """Rounded shape from rows of (y, half width, half depth, z)."""
    s = Shape()
    k = n if close else n+1
    grid(s, [[(w*sin(a0+(a1-a0)*i/n), y, c+d*cos(a0+(a1-a0)*i/n)) for i in range(k)] for y, w, d, c in rows], close)
    s.save(name, material, True)
    put(name, *stand)


body('saint-robe', [(0, .27, .15, 0), (.05, .28, .16, 0), (.5, .21, .14, 0), (.8, .19, .13, 0), (.98, .16, .09, 0), (1.06, .09, .07, .01), (1.09, .1, .09, .02)], 'robe', 14)
# White veil round the face, under the dark hood of the cloak.
body('saint-veil', [(1.02, .13, .1, .01), (1.14, .12, .11, .005), (1.28, .12, .105, 0), (1.37, .09, .08, -.005), (1.42, .02, .02, -.01)], 'robe', 14)
body('saint-cloak', [(.04, .43, .12, -.08), (.4, .41, .15, -.06), (.8, .35, .16, -.04), (.98, .27, .15, -.03), (1.08, .17, .13, -.025), (1.22, .15, .14, -.025), (1.36, .125, .12, -.025), (1.45, .03, .03, -.03)], 'cloak', 16, .27*pi, 1.73*pi, False)
body('saint-face', [(1.1, .04, .03, .085), (1.14, .062, .05, .085), (1.22, .076, .062, .08), (1.31, .062, .05, .075), (1.35, .02, .02, .07)], 'skin', 10)
body('saint-arm', [(.66, .06, .04, .12), (.7, .17, .06, .11), (.77, .18, .06, .1), (.82, .07, .04, .09)], 'robe', 10)
s = Shape()
ring = [(.24*sin(2*pi*i/20), 1.3+.24*cos(2*pi*i/20), -.09) for i in range(20)]
s.add(ring+[(.0, 1.3, -.09)], [[(i+1) % 20, i, 20] for i in range(20)])
s.save('saint-halo', 'gold')
put('saint-halo', *stand)
s = Shape()
for x, y, r in ((.3, 1.12, .075), (.4, 1.22, .06), (.22, 1.2, .055), (.36, 1.32, .055), (.27, 1.02, .05)):
    rows = [(-r, .3*r), (-.4*r, .9*r), (.4*r, .9*r), (r, .2*r)]
    grid(s, [[(x+w*sin(2*pi*i/6), y+h, .12+w*cos(2*pi*i/6)) for i in range(6)] for h, w in rows], True)
s.save('saint-lilies', 'lily')
put('saint-lilies', *stand)
s = Shape()
grid(s, [[(x+.018*sin(2*pi*i/5), y, z+.018*cos(2*pi*i/5)) for i in range(5)] for x, y, z in ((.06, .72, .18), (.2, .92, .16), (.31, 1.1, .13))], True)
s.save('saint-stem', 'leaf')
put('saint-stem', *stand)
write('convent.json')
