"""DCC_20. The church of San Francisco and its stone neighbours, after the photographs in references/san-francisco.

Original geometry. The photographs are not used as textures. Sizes are read off
portal.jpg (104 px to the metre) and the other views listed there. They are estimates.

Metres. x to the right seen from Calle Zela, y up from the paving of the forecourt,
z towards Zela. x 0 is the axis of the brick doorway and z 0 the face of the church.
The garden lies 1.05 lower. Every front stands on the line where the game already stops the player.

Run by tools/blender/sanFrancisco/build.mjs.
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'compania'))
from shape import Shape, arch, band, box, cos, grid, mirror, parts, pi, plate, put, reveal, rim, sin, sweep, teeth, turned, write  # noqa: E402

floor, garden = .48, -1.05


# --- Tools
def block(s, x0, x1, y0, y1, z0, z1):
    """A closed box. The shared one is open behind."""
    box(s, x0, x1, y0, y1, z0, z1)
    n = len(s.points)-8
    s.faces.append([n+3, n, n+4, n+7])


def rect(x0, x1, y0, y1):
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


SIDES = {'south': lambda u, o: (u, o), 'west': lambda u, o: (-o, u), 'east': lambda u, o: (o, -u), 'north': lambda u, o: (-u, -o)}


def place(s, x=0., z=0., face='south'):
    """Turn a wall drawn towards +z. u runs to the right seen from outside."""
    s.points = [(x+SIDES[face](u, o)[0], h, z+SIDES[face](u, o)[1]) for u, h, o in s.points]
    return s


def join(s, other):
    s.add(other.points, other.faces)


def funnel(s, outer, inner, z0, z1):
    """Splayed sides of an opening, from the face z1 in to a smaller hole at z0."""
    n = len(outer)
    s.add([(x, y, z0) for x, y in inner]+[(x, y, z1) for x, y in outer], [[i, n+i, n+(i+1) % n, (i+1) % n] for i in range(n)])


def trace(s, line, profile):
    """Moulding (up, z) carried along a line (x, y) in the wall, with mitred corners."""
    n, move = len(line), []
    for i in range(n):
        normal = []
        for a, b in ((i-1, i), (i, i+1)):
            if 0 <= a and b < n:
                (x0, y0), (x1, y1) = line[a], line[b]
                d = math.hypot(x1-x0, y1-y0)
                normal.append((-(y1-y0)/d, (x1-x0)/d))
        (ax, ay), (bx, by) = normal[0], normal[-1]
        k = max(.35, 1+ax*bx+ay*by)
        move.append(((ax+bx)/k, (ay+by)/k))
    grid(s, [[(x+o*mx, y+o*my, z) for (x, y), (mx, my) in zip(line, move)] for o, z in profile])


def slab(s, z0, z1, outline, *holes):
    plate(s, z1, outline, *holes)
    rim(s, outline, z0, z1)
    for hole in holes:
        reveal(s, hole, z0, z1)


def ring(name, x, y, r, material='brick'):
    """Bricks or blocks that point at a centre. The game reads it for its joints."""
    parts[name]['ring'] = [round(v*1000) for v in (x, y, r)]
    parts[name]['material'] = material


def bars(s, x0, x1, y0, y1, z, across=.17, up=.5, w=.022):
    nx, ny = round((x1-x0)/across), round((y1-y0)/up)
    for i in range(1, nx):
        x = x0+(x1-x0)*i/nx
        block(s, x-w/2, x+w/2, y0, y1, z-w/2, z+w/2)
    for i in range(1, ny):
        y = y0+(y1-y0)*i/ny
        block(s, x0, x1, y-w/2, y+w/2, z-w/2, z+w/2)


def leaves(wood, half, foot, spring, z, rows, x=0., studs=5, at=(0, 0), face='south'):
    """Two closed leaves of planks with rows of studs, on a front that stands at `at`."""
    def top(u):
        return spring+math.sqrt(max(0, half*half-u*u))
    n = 5
    for m in (-1, 1):
        for i in range(n):
            a, b = m*half*i/n, m*half*(i+1)/n
            a, b = sorted((a, b))
            # Every second plank stands a finger back. A gap would break up from afar.
            d = z-.02*(i % 2)
            wood.add([(x+a, foot, d), (x+b, foot, d), (x+b, top(b), d), (x+a, top(a), d)], [[0, 1, 2, 3]])
        for k in range(rows):
            y = foot+.28+(spring+half*.72-foot-.28)*k/(rows-1)
            reach = math.sqrt(max(0, half*half-max(0, y-spring)**2))-.1
            for i in range(studs):
                u = x+m*(.13+(reach-.2)*i/(studs-1))
                px, pz = SIDES[face](u, z+.002)
                put('stud-'+face, at[0]+px, y, at[1]+pz)
    block(wood, x-.05, x+.05, foot, top(.05), z, z+.04)
    # Dark ground, a little larger so that no light shows at the edge.
    return arch(half+.05, foot, spring, 20, x)


def dress(s, material, name, *where, **how):
    place(s, *where, **how).save(name, material)


for face in ('south', 'west', 'east'):
    s = Shape()
    r = .055
    s.add([(-r, 0, 0), (0, -r, 0), (r, 0, 0), (0, r, 0), (0, 0, .06)], [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]])
    dress(s, 'iron', 'stud-'+face, 0, 0, face)

# --- Brick doorway
f = floor
door = arch(1.33, f, f+3.24, 20)
outer = [(-4.9, 0), (-4.9, .3), (-4.62, .3), (-4.62, .5), (-3.98, .5), (-3.98, .3), (-3.72, .3), (-3.72, .2)]
inner = [(-2.46, .2), (-2.46, .42), (-1.94, .42), (-1.94, .2)]
low = outer+inner+[(-1.33, .2), (-1.33, -.3)]
s = Shape()
niche = [(x, y) for x, y in arch(.46, f+2.08, f+3.24, 14)]
for m in (-1, 1):
    def side(plan, m=m):
        return plan if m < 0 else [(-x, z) for x, z in plan[::-1]]
    # Flared foot, pedestal and its cap, then the pilasters.
    sweep(s, side(low), [(f-.02, .26), (f+.22, .26), (f+.24, .2), (f+.5, .06), (f+1.24, .06), (f+1.26, .1), (f+1.32, .1), (f+1.34, .15), (f+1.42, .15), (f+1.44, .2), (f+1.5, .2), (f+1.53, .06), (f+1.6, .04), (f+1.62, 0)])
    for piece in (outer, inner):
        sweep(s, side(piece), [(f+1.55, 0), (f+6.2, 0)])
    centre = m*3.09
    plate(s, .2, rect(centre-.63, centre+.63, f+1.55, f+6.2), [(x+centre, y) for x, y in niche])
    # Hollow of the niche with its half dome.
    r, k = .46, 12
    rows = [[(centre-r*cos(pi*i/k), y, .2-.8*r*sin(pi*i/k)) for i in range(k+1)] for y in (f+2.08, f+3.24)]
    rows += [[(centre-r*cos(a)*cos(pi*i/k), f+3.24+r*sin(a), .2-.8*r*cos(a)*sin(pi*i/k)) for i in range(k+1)] for a in [pi/2*j/7 for j in range(1, 8)]]
    grid(s, rows)
    s.add([(centre-r*cos(pi*i/k), f+2.08, .2-.8*r*sin(pi*i/k)) for i in range(k+1)], [list(range(k+1))])
    for q in (-1, 1):
        # Slender shafts, sill brackets.
        shaft = [(centre+q*.565+.09*cos(pi*j/6), .2+.11*sin(pi*j/6)) for j in range(6, -1, -1)]
        sweep(s, shaft, [(f+2.08, .02), (f+2.16, .02), (f+2.18, 0), (f+3.1, 0), (f+3.12, .03), (f+3.24, .03), (f+3.24, -.05)])
        block(s, *sorted((centre+q*.36, centre+q*.62)), f+1.86, f+1.96, .2, .31)
    block(s, centre-.7, centre+.7, f+1.96, f+2.08, .2, .34)
    # String, small gable and cross.
    block(s, centre-.63, centre+.63, f+4.08, f+4.14, .2, .27)
    gable = [(centre-.66, f+4.26), (centre+.66, f+4.26), (centre, f+4.82)]
    slab(s, .2, .29, gable, [(centre-.44, f+4.32), (centre+.44, f+4.32), (centre, f+4.7)])
    block(s, centre-.055, centre+.055, f+4.78, f+5.24, .2, .3)
    block(s, centre-.15, centre+.15, f+5.03, f+5.13, .2, .3)
    # Imposts of the arch.
    sweep(s, side([(-1.95, .2), (-1.95, .22), (-1.33, .22), (-1.33, -.3)]), [(f+2.92, 0), (f+2.95, .05), (f+3.02, .05), (f+3.04, .09), (f+3.12, .09), (f+3.14, .13), (f+3.21, .13), (f+3.24, 0)])
    band(s, m*1.62, f+4.98, 0, 2*pi, 16, [(.001, .29), (.05, .29), (.07, .24), (.135, .24), (.15, .29), (.2, .29), (.21, .2)], False)
    for i in range(8):
        a = pi*i/4+pi/8
        x, y = m*1.62, f+4.98
        s.add([(x+.06*cos(a-.2), y+.06*sin(a-.2), .24), (x+.14*cos(a-.1), y+.14*sin(a-.1), .24), (x+.14*cos(a+.1), y+.14*sin(a+.1), .24), (x+.06*cos(a+.2), y+.06*sin(a+.2), .24), (x+.1*cos(a), y+.1*sin(a), .285)], [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]])
plate(s, .2, [(-1.94, f+1.55), *[(x, y) for x, y in [(-1.33, f+1.55), *arch(1.33, f+1.55, f+3.24, 20)[:1:-1], (1.33, f+1.55)]], (1.94, f+1.55), (1.94, f+6.2), (-1.94, f+6.2)])
reveal(s, door, -.3, .2)
whole = mirror(outer+inner)
sweep(s, whole, [(f+4.98, 0), (f+5.0, .03), (f+5.06, .03), (f+5.08, 0), (f+5.2, 0), (f+5.22, .06), (f+5.28, .06), (f+5.3, .11), (f+5.36, .11), (f+5.38, .16), (f+5.46, .16), (f+5.5, 0)])
sweep(s, whole, [(f+5.68, 0), (f+5.7, .05), (f+5.76, .05), (f+5.78, 0)])
sweep(s, whole, [(f+6.02, 0), (f+6.04, .05), (f+6.12, .05), (f+6.14, .1), (f+6.24, .1), (f+6.26, .17), (f+6.36, .17), (f+6.38, .24), (f+6.48, .24), (f+6.5, .31), (f+6.6, .31), (f+6.62, .36), (f+6.7, .36), (f+6.72, -.5)])
s.save('doorway', 'brick')
s = Shape()
for m in (-1, 1):
    teeth(s, side(outer+inner) if m > 0 else outer+inner, f+5.1, f+5.2, -.01, .05, .13)
teeth(s, whole, f+6.25, f+6.34, .15, .22, .13)
for m in (-1, 1):
    plan = low[:-1] if m < 0 else [(-x, z) for x, z in low[:-1][::-1]]
    teeth(s, plan, f+1.5, f+1.58, .03, .1, .13)
s.save('doorway-teeth', 'brick')
s = Shape()
band(s, 0, f+3.24, -pi/2, pi/2, 32, [(1.33, -.3), (1.33, .3), (2.0, .3), (2.02, .35), (2.1, .35), (2.1, .2)])
s.save('doorway-arch', 'brick')
ring('doorway-arch', 0, f+3.24, 1.7)
for m, name in ((-1, 'left'), (1, 'right')):
    s = Shape()
    band(s, m*3.09, f+3.24, -pi/2, pi/2, 16, [(.46, .1), (.46, .26), (.7, .26), (.7, .2)])
    s.save('niche-arch-'+name, 'brick')
    ring('niche-arch-'+name, m*3.09, f+3.24, .58)
s = Shape()
tall = f+6.72
slab(s, 0, .3, [(-3.05, tall), (3.05, tall), (0, tall+1.88)], [(-2.42, tall+.06), (2.42, tall+.06), (0, tall+1.52)])
trace(s, [(-3.05, tall), (0, tall+1.88), (3.05, tall)], [(-.12, .28), (-.1, .37), (0, .4), (.05, .4), (.05, 0)])
s.save('doorway-gable', 'brick')
wood, iron, dark = Shape(), Shape(), Shape()
plate(dark, -.36, leaves(wood, 1.33, f, f+3.24, -.3, 9))

# --- Face of the church
centre, half = 3.19, .8
sill, lintel = f+7.95, f+10.3
windows = [rect(m*centre-half, m*centre+half, sill, lintel) for m in (-1, 1)]
eye = (0, 12.1)
round_hole = [(eye[0]+.46*cos(2*pi*i/24), eye[1]+.46*sin(2*pi*i/24)) for i in range(24)]
right = [(2.42, 13.62)]+[(2.62, 13.42)]+[(2.62+2.1*sin(pi/2*i/8), 12.55+.87*cos(pi/2*i/8)) for i in range(1, 9)]+[(6.9, 12.55)]
crown = [(2.42*sin(a)/sin(1.0), 13.62+1.15*(cos(a)-cos(1.0))/(1-cos(1.0))) for a in [1.0*i/9 for i in range(-9, 10)]]
line = [(-x, y) for x, y in right[::-1] if x < 6.5]
line = [(-6.25, 12.55)]+line[:-1]+crown+right[1:]
s = Shape()
face = [(-6.25, 0), (6.9, 0), *line[::-1]]
# The doorway covers this hole.
plate(s, 0, face, *windows, round_hole, rect(-4.6, 4.6, .2, f+6.4))
for loop in windows:
    reveal(s, loop, -.55, 0)
reveal(s, round_hole, -.6, 0)
back = Shape()
plate(back, 0, face)
s.add([(x, y, -1.05) for x, y, z in back.points], [q[::-1] for q in back.faces])
rim(s, face, -1.05, 0)
s.save('face', 'ashlar')
s = Shape()
trace(s, line, [(-.36, 0), (-.34, .1), (-.24, .12), (-.22, .2), (-.12, .22), (-.1, .32), (.04, .36), (.06, .36), (.06, -1.1), (-.2, -1.1)])
s.add([(-.42, 14.42, .1), (.42, 14.42, .1), (.2, 14.2, .1), (0, 14.08, .1), (-.2, 14.2, .1)], [[0, 4, 3, 2, 1]])
rim(s, [(-.42, 14.42), (-.2, 14.2), (0, 14.08), (.2, 14.2), (.42, 14.42)], 0, .1)
for m in (-1, 1):
    x = m*centre
    for q in (-1, 1):
        a, b = sorted((x+q*half, x+q*(half+.3)))
        sweep(s, [(a, 0), (a, .16), (b, .16), (b, 0)], [(sill-.55, .0), (sill-.53, .03), (sill-.3, .06), (sill-.28, .12), (sill-.16, .12), (sill-.14, .07), (sill+.02, .05), (sill+.04, 0), (lintel, 0)])
        block(s, a+.08, b-.08, sill+.1, lintel, .1, .2)
    sweep(s, [(x-half-.02, 0), (x-half-.02, .08), (x+half+.02, .08), (x+half+.02, 0)], [(sill-.12, 0), (sill-.1, .05), (sill-.02, .05), (sill, -.3)])
    plan = [(x-half-.32, 0), (x-half-.32, .18), (x-half+.02, .18), (x-half+.02, .1), (x+half-.02, .1), (x+half-.02, .18), (x+half+.32, .18), (x+half+.32, 0)]
    sweep(s, plan, [(lintel-.02, -.6), (lintel, 0), (lintel+.1, 0), (lintel+.12, .05), (lintel+.2, .05), (lintel+.22, 0), (lintel+.34, 0), (lintel+.36, .07), (lintel+.44, .07), (lintel+.46, .14), (lintel+.58, .14), (lintel+.6, -.2)])
    y = lintel+.58
    slab(s, 0, .16, [(x-.75, y), (x+.75, y), (x, y+.55)], [(x-.5, y+.05), (x+.5, y+.05), (x, y+.42)])
# Four lobes round the eye.
lobes = []
for i in range(56):
    a = 2*pi*i/56
    r = max(.42*cos(d)+math.sqrt(max(0, .43**2-(.42*sin(d))**2)) for d in [a-pi/2*q for q in range(4)] if cos(d) > .7)
    lobes.append((eye[0]+r*cos(a), eye[1]+r*sin(a)))
slab(s, 0, .16, lobes, round_hole)
band(s, *eye, 0, 2*pi, 28, [(.46, .1), (.46, .22), (.56, .22), (.58, .16)], False)
s.save('face-brick', 'brick')
for x in (-centre, centre):
    plate(dark, -.55, rect(x-half, x+half, sill, lintel))
    bars(iron, x-half, x+half, sill, lintel, -.12)
plate(dark, -.6, round_hole)

# --- Tower
tx, hw = -9.8, 3.6
tz = -hw
deck, string, waist = 12.9, 15.85, 9.7
top = 18.95
s = Shape()
ring4 = [(tx-hw, tz-hw), (tx-hw, tz+hw), (tx+hw, tz+hw), (tx+hw, tz-hw)]
sweep(s, ring4, [(-.1, .12), (.5, .12), (.56, 0), (deck, 0)], True)
s.save('tower', 'ashlar')
m4 = Shape()
sweep(m4, ring4, [(waist-.2, 0), (waist-.18, .05), (waist-.08, .07), (waist-.04, .17), (waist+.06, .17), (waist+.1, 0)], True)
sweep(m4, ring4, [(deck-.55, 0), (deck-.52, .07), (deck-.42, .07), (deck-.38, .16), (deck-.26, .2), (deck-.2, .36), (deck-.1, .4), (deck-.06, .48), (deck+.06, .48), (deck+.1, -.3)], True)
sweep(m4, ring4, [(top-.7, 0), (top-.66, .07), (top-.52, .07), (top-.46, .18), (top-.34, .22), (top-.26, .4), (top-.14, .46), (top-.1, .56), (top+.04, .56), (top+.1, .02)], True)
s = Shape()
hole = arch(1.12, deck+.08, string, 16)
t = .95
for q, side4 in enumerate(('south', 'east', 'north', 'west')):
    a, b = Shape(), Shape()
    plate(a, hw, rect(-hw, hw, deck, top), hole)
    reveal(a, hole, hw-t, hw)
    turn = Shape()
    plate(turn, 0, rect(-hw+t, hw-t, deck, top), hole)
    a.add([(x, y, hw-t) for x, y, z in turn.points], [q2[::-1] for q2 in turn.faces])
    band(b, 0, string, -pi/2, pi/2, 18, [(1.12, hw), (1.12, hw+.06), (1.6, hw+.06), (1.64, hw+.13), (1.78, hw+.13), (1.8, hw)])
    for m in (-1, 1):
        u0, u1 = sorted((m*1.12, m*hw))
        sweep(b, [(u0, hw), (u1, hw)], [(string-.22, 0), (string-.18, .08), (string-.08, .1), (string-.04, .2), (string+.05, .2), (string+.08, 0)])
    join(s, place(a, tx, tz, side4))
    join(m4, place(b, tx, tz, side4))
sweep(s, ring4, [(top, .0), (top+.95, 0), (top+1.0, .05), (top+1.1, .05), (top+1.1, -hw+.01)], True)
block(s, tx-hw+.5, tx+hw-.5, deck, deck+.08, tz-hw+.5, tz+hw-.5)
s.save('belfry', 'wall')
m4.save('tower-mouldings', 'dressed')
s = Shape()
block(s, tx-hw+.5, tx+hw-.5, top-.3, top, tz-hw+.5, tz+hw-.5)
s.save('belfry-ceiling', 'shade')
s = Shape()
for m in (-1, 1):
    block(s, tx-hw+.6, tx+hw-.6, string+.25, string+.45, tz+m*1.9-.1, tz+m*1.9+.1)
    block(s, tx+m*1.9-.1, tx+m*1.9+.1, string+.47, string+.67, tz-hw+.6, tz+hw-.6)
s.save('bell-beams', 'wood')
base = top+1.1
turned('dome', [(2.05*sin(pi/2*i/9), 2.86*cos(pi/2*i/9)+.002) for i in range(10)], 32, 'wall', True)
put('dome', tx, base, tz)
turned('finial', [(0, .42), (.12, .4), (.2, .3), (.34, .26), (.4, .16)], 10, 'dressed', True)
put('finial', tx, base+1.98, tz)
s = Shape()
y = base+2.3
block(s, tx-.03, tx+.03, y, 24, tz-.03, tz+.03)
for h, w in ((22.95, .3), (23.35, .46), (23.7, .22)):
    block(s, tx-w, tx+w, h-.025, h+.025, tz-.025, tz+.025)
    for m in (-1, 1):
        block(s, tx+m*w-.025, tx+m*w+.025, h-.1, h+.1, tz-.025, tz+.025)
s.save('weathervane', 'iron')
turned('bell', [(0, .56), (.05, .57), (.12, .5), (.3, .41), (.7, .34), (.95, .27), (1.05, .13), (1.1, .02)], 18, 'bell', True)
turned('clapper', [(-.18, .02), (-.12, .09), (-.02, .09), (.1, .03)], 8, 'iron', True)
s = Shape()
block(s, -.05, .05, 1.05, 1.5, -.05, .05)
s.save('bell-strap', 'iron')
for x, z in ((tx, tz+1.9), (tx-1.9, tz), (tx+1.9, tz), (tx, tz-1.9)):
    for name in ('bell', 'clapper', 'bell-strap'):
        put(name, x, string-1.1, z)
for side4 in ('south', 'west', 'north'):
    b = Shape()
    bars(b, -1.12, 1.12, deck+.1, deck+1.05, hw-.35, .2, .9)
    block(b, -1.12, 1.12, deck+1.02, deck+1.07, hw-.38, hw-.32)
    join(iron, place(b, tx, tz, side4))
# Saints in low relief, two on each open side. Only their outline is known.
turned('saint', [(0, .34), (.08, .36), (.5, .3), (.95, .27), (1.2, .36), (1.42, .33), (1.52, .1), (1.56, .12), (1.68, .16), (1.8, .11), (1.86, .01)], 12, 'dressed', True)
for x, z, sx, sz in ((tx-1.7, 0, 1, .5), (tx+1.7, 0, 1, .5), (tx-hw, tz-1.7, .5, 1), (tx-hw, tz+1.7, .5, 1), (tx-1.7, -2*hw, 1, .5), (tx+1.7, -2*hw, 1, .5)):
    put('saint', x, waist+.14, z, sx, 1, sz)
s = Shape()
band(s, tx, waist-.95, 0, 2*pi, 14, [(.16, -.3), (.16, .02), (.22, .02), (.22, 0)], False)
s.save('tower-eye', 'dressed')
plate(dark, .012, [(tx+.17*cos(2*pi*i/14), waist-.95+.17*sin(2*pi*i/14)) for i in range(14)])

# --- Spouts, pinnacles and the buttresses
s = Shape()
block(s, -.16, .16, 0, .3, 0, .85)
s.save('spout-south', 'dressed')
s = Shape()
block(s, -.85, 0, 0, .3, -.16, .16)
s.save('spout-west', 'dressed')
turned('pinnacle', [(0, .55), (.5, .55), (.55, .4), (.7, .4), (.74, .52), (.84, .52), (.88, .3), (1.02, .3), (1.05, .42), (1.13, .42), (1.17, .2), (1.32, .2), (1.35, .29), (1.42, .29), (1.46, .1), (1.75, .02)], 8, 'dressed', turn=pi/8)


def buttress(s, u, w, deep, shoulder, thin, high, foot):
    """Two steps with a sloped shoulder. Stands on z 0 of a wall."""
    loop = [(0, foot), (deep, foot), (deep, shoulder-.7), (thin, shoulder), (thin, high-.22), (0, high)]
    for x, flip in ((u-w/2, -1), (u+w/2, 1)):
        s.add([(x, y, o) for o, y in loop], [list(range(6))[::-flip]])
    for (o0, y0), (o1, y1) in zip(loop[1:], loop[2:]):
        s.add([(u-w/2, y0, o0), (u+w/2, y0, o0), (u+w/2, y1, o1), (u-w/2, y1, o1)], [[0, 1, 2, 3]])


s = Shape()
block(s, 6.7, 14.6, 0, 8.2, -31.6, -.45)
s.save('east-wall', 'ashlar')

# --- Long west side. The nave stands behind lower chapels.
wall, back = -6.3, -31.6
step = -12.42
eaves = 9.5
s = Shape()
block(s, -13.55, wall+.1, garden-.3, 9.0, step, tz-hw+.05)
block(s, wall+1.9, 7.3, 0, 12.2, back, -1)
join(s, place((lambda b: (buttress(b, 0, 1.7, .22, 7.6, .02, 8.6, garden-.3), b)[1])(Shape()), -13.55, step+2.4, 'west'))
side_wall, trimmed = Shape(), Shape()
u0, u1 = back, step
door_u, sill_u = -20.95, .45
nave_door = arch(1.12, sill_u, sill_u+3.2, 16, door_u)
square = [(-14.0, 7.15, .5, 1.35)]
holes, inside = [nave_door], []
for u, y, h2, tall2 in square+[(-27.9, 7.15, .5, 1.35)]:
    out4, in4 = rect(u-h2, u+h2, y, y+tall2), rect(u-h2+.08, u+h2-.08, y+.1, y+tall2)
    holes.append(out4)
    funnel(side_wall, out4, in4, -.6, 0)
    b = Shape()
    plate(b, -.6, in4)
    join(dark, place(b, wall, 0, 'west'))
    b = Shape()
    bars(b, u-h2, u+h2, y, y+tall2, -.4, .25, .4)
    join(iron, place(b, wall, 0, 'west'))
lunette = [(-30.0+.78*cos(pi*i/12), 7.1+.78*sin(pi*i/12)) for i in range(13)]
lunette = [(-30.78, 6.75), (-29.22, 6.75), *lunette]
holes.append(lunette)
reveal(side_wall, lunette, -.45, 0)
b = Shape()
plate(b, -.45, lunette)
join(dark, place(b, wall, 0, 'west'))
b = Shape()
band(b, -30, 7.1, -pi/2, pi/2, 12, [(.7, -.4), (.7, -.3), (.78, -.3)])
for a in (.5, 1.05, 1.57, 2.09, 2.64):
    x, y = -30+.7*cos(a), 7.1+.7*sin(a)
    n = (.03*sin(a), -.03*cos(a))
    b.add([(-30-n[0], 7.1-n[1], -.32), (-30+n[0], 7.1+n[1], -.32), (x+n[0], y+n[1], -.32), (x-n[0], y-n[1], -.32)], [[1, 2, 3, 0]])
block(b, -30.78, -29.22, 7.06, 7.13, -.38, -.3)
block(b, -30.03, -29.97, 6.75, 7.1, -.38, -.3)
join(wood, place(b, wall, 0, 'west'))
plate(side_wall, 0, rect(u0, u1, garden-.3, eaves), *holes)
reveal(side_wall, nave_door, -.4, 0)
side_wall.add([(u0, eaves, 0), (u1, eaves, 0), (u1, eaves, -2), (u0, eaves, -2)], [[0, 1, 2, 3]])
for u in (-16.1, -25.9):
    buttress(side_wall, u, 1.9, 1.25, 7.9, .75, eaves+.45, -.02)
buttress(side_wall, step-.0, .1, .1, 7.9, .05, eaves, 0)
join(s, place(side_wall, wall, 0, 'west'))
# Piers of the upper wall, over the buttresses.
for z in (-16.1, -25.9, -30.6):
    block(s, wall+.95, wall+2, eaves-.1, 12.0, z-.8, z+.8)
s.save('nave', 'wall')
b = Shape()
sweep(b, [(u0, 0), (u1, 0)], [(eaves-.16, 0), (eaves-.12, .08), (eaves+.02, .1), (eaves+.05, 0), (eaves+.05, -.4)])
band(b, door_u, sill_u+3.2, -pi/2, pi/2, 18, [(1.12, -.4), (1.12, .1), (1.6, .1), (1.62, .2), (1.78, .2), (1.8, 0)])
for m in (-1, 1):
    x0, x1 = sorted((door_u+m*1.12, door_u+m*1.6))
    block(b, x0, x1, 0, sill_u+3.2, 0, .1)
    x0, x1 = sorted((door_u+m*1.12, door_u+m*1.8))
    sweep(b, [(x0, -.1), (x0, .1), (x1, .1), (x1, 0)], [(sill_u+2.9, 0), (sill_u+2.94, .08), (sill_u+3.04, .08), (sill_u+3.08, .16), (sill_u+3.18, .16), (sill_u+3.2, 0)])
# Framed field over the door, with a figure in a niche.
for y, w, out in ((6.05, 2.05, .3), (8.7, 2.15, .34)):
    sweep(b, [(door_u-w, 0), (door_u-w, .04), (door_u+w, .04), (door_u+w, 0)], [(y, 0), (y+.06, out*.4), (y+.14, out*.4), (y+.2, out), (y+.3, out), (y+.33, 0)])
for m in (-1, 1):
    x0, x1 = sorted((door_u+m*1.75, door_u+m*2.0))
    block(b, x0, x1, 6.3, 8.72, 0, .1)
hollow = arch(.42, 6.4, 7.4, 10, door_u)
band(b, door_u, 7.4, -pi/2, pi/2, 10, [(.42, .02), (.42, .14), (.56, .14), (.58, 0)])
for m in (-1, 1):
    x0, x1 = sorted((door_u+m*.42, door_u+m*.56))
    block(b, x0, x1, 6.38, 7.4, 0, .14)
dress(b, 'dressed', 'nave-door', wall, 0, 'west')
b = Shape()
plate(b, .015, hollow)
dress(b, 'shade', 'nave-niche', wall, 0, 'west')
put('saint', wall-.06, 6.4, door_u, .55, .68, .75)
a, c = Shape(), Shape()
plate(c, -.45, leaves(a, 1.12, sill_u, sill_u+3.2, -.38, 8, door_u, 4, (wall, 0), 'west'))
for to, part in ((wood, a), (dark, c)):
    join(to, place(part, wall, 0, 'west'))
for z in (-17.4, -24.6, -13.2):
    put('spout-west', wall-.02, 8.95, z)
# Crossing: a plain block with a low dome and four stacked pinnacles.
s = Shape()
block(s, -3.4, 6.6, 12, 14.3, -31.4, -21.6)
s.save('crossing', 'wall')
s = Shape()
loop = [(-3.4, -31.4), (-3.4, -21.6), (6.6, -21.6), (6.6, -31.4)]
sweep(s, loop, [(14.1, 0), (14.16, .16), (14.3, .2), (14.34, -.5)], True)
s.save('crossing-moulding', 'dressed')
put('dome', 1.6, 14.3, -26.5, 1.35, 1.1)
for x in (-2.7, 5.9):
    for z in (-30.7, -22.3):
        put('pinnacle', x, 14.3, z)

# --- Block with the convent door, on the east side of the forecourt
gate = 13.85
u0, u1, ridge = 6.6, 17.65, 11.6
high = 8.1
s = Shape()
b = Shape()
door_e = arch(1.22, .15, 3.75, 18, ridge)
glass = arch(.44, 5.95, 6.95, 10, ridge)
plate(b, 0, [(u0, -1.4), (u1, -1.4), (u1, high), (ridge+4.2, high), (ridge, high+.95), (ridge-4.2, high), (u0, high)], door_e, glass)
reveal(b, door_e, -.45, 0)
reveal(b, glass, -.45, 0)
join(s, place(b, gate, 0, 'west'))
end = 23.85
block(s, gate+.35, end, -1.4, high-.25, -.4, u0+.2)
# Roof, the long plain wall on Zela and its east end.
s.add([(gate, y, z) for y, z in ((high, u0), (high, ridge-4.2), (high+.95, ridge), (high, ridge+4.2), (high, u1))]+[(end, y, z) for y, z in ((high, u0), (high, ridge-4.2), (high+.95, ridge), (high, ridge+4.2), (high, u1))],
      [[i, i+1, i+6, i+5] for i in range(4)])
s.add([(gate, -1.4, u1), (end, -1.4, u1), (end, high, u1), (gate, high, u1)], [[0, 1, 2, 3]])
s.add([(end, y, z) for y, z in ((-1.4, u1), (-1.4, u0), (high, u0), (high, ridge-4.2), (high+.95, ridge), (high, ridge+4.2), (high, u1))], [list(range(7))])
s.add([(gate, -1.4, u0), (end, -1.4, u0), (end, high, u0), (gate, high, u0)], [[3, 2, 1, 0]])
s.save('convent', 'ashlar')
b = Shape()
trace(b, [(u0, high), (ridge-4.2, high), (ridge, high+.95), (ridge+4.2, high), (u1, high)], [(-.1, 0), (-.08, .07), (.06, .07), (.1, -.35)])
band(b, ridge, 3.75, -pi/2, pi/2, 20, [(1.22, -.4), (1.22, .07), (1.7, .07), (1.72, .16), (1.84, .16), (1.86, .22), (1.95, .22), (1.97, 0)])
for m in (-1, 1):
    x0, x1 = sorted((ridge+m*1.22, ridge+m*1.75))
    block(b, x0, x1, 0, 3.75, 0, .05)
    x0, x1 = sorted((ridge+m*1.22, ridge+m*2.05))
    sweep(b, [(x0, -.2), (x0, .06), (x1, .06), (x1, 0)], [(3.4, 0), (3.44, .07), (3.52, .08), (3.56, .16), (3.64, .17), (3.68, .24), (3.75, .24), (3.75, -.05)])
    # Hood over the window, level at the sides and round in the middle.
    x0, x1 = sorted((ridge+m*.86, ridge+m*2.0))
    sweep(b, [(x0, 0), (x0, .02), (x1, .02), (x1, 0)], [(7.12, 0), (7.16, .1), (7.24, .12), (7.28, .24), (7.4, .26), (7.44, 0)])
    x0, x1 = sorted((ridge+m*.44, ridge+m*.74))
    block(b, x0, x1, 5.95, 6.9, 0, .06)
    sweep(b, [(x0, 0), (x0, .05), (x1, .05), (x1, 0)], [(6.8, 0), (6.84, .08), (6.94, .1), (6.98, 0)])
band(b, ridge, 7.0, -pi*.42, pi*.42, 14, [(.74, 0), (.76, .12), (.88, .14), (.9, .24), (1.06, .27), (1.1, 0)])
# Sill, with the bracket that hangs over the arch.
sweep(b, [(ridge-2.05, 0), (ridge-2.05, .02), (ridge-.32, .02), (ridge-.32, .12), (ridge+.32, .12), (ridge+.32, .02), (ridge+2.05, .02), (ridge+2.05, 0)], [(5.58, 0), (5.62, .08), (5.7, .1), (5.74, .2), (5.84, .22), (5.88, .28), (5.94, .28), (5.97, -.1)])
sweep(b, [(ridge-.2, 0), (ridge-.2, .12), (ridge+.2, .12), (ridge+.2, 0)], [(4.75, .02), (4.8, .06), (5.2, .1), (5.24, .16), (5.34, .16), (5.38, .06), (5.6, .1)])
# Two broken mouldings that turn the corner.
join_corner = Shape()
for y in (5.75, 6.95):
    sweep(join_corner, [(gate, 16.1), (gate, u1), (gate+1.7, u1)], [(y, 0), (y+.05, .08), (y+.13, .1), (y+.17, .2), (y+.28, .22), (y+.32, 0)])
place(b, gate, 0, 'west')
join(b, join_corner)
b.save('convent-stone', 'dressed')
a, b, c = Shape(), Shape(), Shape()
plate(c, -.47, leaves(a, 1.22, .15, 3.75, -.4, 8, ridge, 5, (gate, 0), 'west'))
plate(c, -.42, glass)
bars(b, ridge-.44, ridge+.44, 5.95, 7.0, -.12, .15, .3)
for to, part in ((wood, a), (iron, b), (dark, c)):
    join(to, place(part, gate, 0, 'west'))
for z in (7.4, 15.9):
    put('spout-west', gate, 7.35, z)

# --- Third Order, at the north end of the garden. d 0 is the axis of its door.
axis, line_z = -38.3, -30.3
deep = 1.25
g = garden
f3 = g+.17
west_end, east_end = -57.65-axis, -6.2-axis
s, b = Shape(), Shape()
holes = []
top3 = g+10.6
for u in (-14.6, -11.4, -5.75, 5.75, 11.2, 21.4, 27.6):
    out4, in4 = rect(u-1.15, u+1.15, g+6.7, g+9.4), rect(u-.5, u+.5, g+7.25, g+9.0)
    holes.append(out4)
    funnel(s, out4, in4, -.75, 0)
    c = Shape()
    plate(c, -.75, in4)
    join(dark, place(c, axis, line_z-deep))
    c = Shape()
    bars(c, u-.5, u+.5, g+7.25, g+9.0, -.62, .25, .35)
    join(iron, place(c, axis, line_z-deep))
bump = [(3.0*cos(pi*i/10), top3+.55*sin(pi*i/10)) for i in range(11)]
plate(s, 0, [(west_end, g-.2), (east_end, g-.2), (east_end, top3), *bump, (west_end, top3)], *holes, rect(-2.42, 2.42, g, g+9.0))
for u in (-8.8, 8.7, 24.5, -17.6):
    buttress(s, u, 1.8, deep, g+9.2, .8, g+11.3, g-.1)
block(s, 13.6, 17.4, g-.1, g+11.0, 0, deep-.05)
# Two tall piers with splayed inner sides.
for m in (-1, 1):
    plan = [(-4.55, 0), (-4.55, deep), (-2.95, deep), (-2.42, .1), (-2.42, 0)]
    plan = plan if m < 0 else [(-x, z) for x, z in plan[::-1]]
    sweep(s, plan, [(g-.1, .06), (g+.4, .06), (g+.45, 0), (g+6.0, 0)])
    cut = [(x+(.1 if x*m > 3 and x*m > 4 else 0)*-m, z-(.08 if z > .5 else 0)) for x, z in plan]
    sweep(s, plan, [(g+10.1, -.06), (g+11.6, -.06)])
    s.add([(x, g+11.6, z) for x, z in plan], [list(range(5))])
    # Carved in reality, with leaves on every side. Flat here.
    c = Shape()
    sweep(c, plan, [(g+6.2, -.07), (g+10.0, -.07)])
    dress(c, 'field', 'pier-field-'+('left' if m < 0 else 'right'), axis, line_z-deep)
    sweep(b, plan, [(g+5.95, 0), (g+5.99, .06), (g+6.08, .07), (g+6.12, .17), (g+6.24, .18), (g+6.27, -.08)])
    sweep(b, plan, [(g+9.8, -.07), (g+9.84, .04), (g+9.96, .06), (g+10.0, .16), (g+10.1, .18), (g+10.14, .26), (g+10.24, .26), (g+10.28, -.07)])
    for x0, x1 in ((-4.55, -4.4), (-3.1, -2.95)):
        x0, x1 = sorted((-m*x0, -m*x1))
        block(b, x0, x1, g+6.2, g+9.85, deep-.1, deep+.02)
# Hollow between the piers.
door3 = arch(1.35, f3, g+3.75, 18)
hollow = [(-2.42, g), (2.42, g), (2.42, g+9.0), *[(2.42*cos(pi*i/16), g+9.0+1.55*sin(pi*i/16)) for i in range(1, 16)], (-2.42, g+9.0)]
plate(s, -.02+.03, [p for p in hollow], door3)
reveal(s, door3, -.45, .01)
band3 = [(2.42*sin(a), g+9.0+1.55*cos(a)) for a in [pi/2*i/12 for i in range(-12, 13)]]
trace(b, band3, [(-.1, .01), (-.08, .2), (.1, .26), (.12, .4), (.3, .46), (.34, 0)])
block(s, west_end, east_end, g, top3-.02, -11, -.02-.75)
join(s, (lambda c: (c.add([(west_end, top3, 0), (east_end, top3, 0), (east_end, top3, -.8), (west_end, top3, -.8)], [[0, 1, 2, 3]]), c.add([(west_end, g, -.8), (west_end, g, 0), (west_end, top3, 0), (west_end, top3, -.8)], [[0, 1, 2, 3]]), c)[2])(Shape()))
dress(s, 'wall', 'third-order', axis, line_z-deep)
s = Shape()
block(s, west_end, east_end, g-.3, f3, .0, deep+.03)
dress(s, 'step', 'third-order-step', axis, line_z-deep)
band(b, 0, g+3.75, -pi/2, pi/2, 20, [(1.35, -.4), (1.35, .1), (1.42, .14), (1.6, .14), (1.63, .2), (1.7, .22), (1.74, .01)])
for m in (-1, 1):
    x0, x1 = sorted((m*1.35, m*1.7))
    block(b, x0, x1, f3, g+3.75, 0, .13)
    sweep(b, [(x0, -.2), (x0, .13), (x1, .13), (x1, 0)], [(g+3.5, 0), (g+3.54, .06), (g+3.62, .07), (g+3.66, .12), (g+3.75, .12), (g+3.75, -.05)])
    x = m*2.05
    # Pedestal, twisted column, capital and the block above it.
    sweep(b, [(x-.24, 0), (x-.24, .5), (x+.24, .5), (x+.24, 0)], [(f3, .03), (f3+.2, .03), (f3+.24, 0), (g+1.35, 0), (g+1.4, .05), (g+1.5, .05), (g+1.55, -.02), (g+1.95, -.02), (g+2.0, .05), (g+2.12, .05), (g+2.14, -.5)])
    sweep(b, [(x-.24, 0), (x-.24, .5), (x+.24, .5), (x+.24, 0)], [(g+4.85, 0), (g+5.3, 0), (g+5.34, .06), (g+5.48, .08), (g+5.52, .16), (g+5.68, .18), (g+5.72, .3), (g+5.92, .32), (g+5.95, -.5)])
    # Outer slopes of the hood and the urns on them.
    y = g+7.15
    b.add([(m*1.75, y+.55, .02), (m*2.45, y, .02), (m*2.45, y+.22, .02), (m*1.75, y+.8, .02), (m*1.75, y+.55, .38), (m*2.45, y, .38), (m*2.45, y+.22, .38), (m*1.75, y+.8, .38)],
          [q[::m] for q in ([4, 5, 6, 7], [7, 6, 2, 3], [5, 4, 0, 1])])
    block(b, *sorted((m*1.6, m*2.0)), g+6.0, g+7.6, .02, .22)
    put('urn', axis+x*.98, g+7.75, line_z-deep+.24)
    put('twisted', axis+x, g+2.12, line_z-deep+.26)
band(b, 0, g+6.55, -pi*.42, pi*.42, 22, [(1.62, .02), (1.62, .2), (1.72, .24), (1.76, .36), (1.94, .42), (1.98, .02)])
# The round relief shows two friars. Here only its frame.
band(b, 0, g+6.75, 0, 2*pi, 28, [(1.02, .06), (1.05, .16), (1.16, .18), (1.2, .02)], False)
sweep(b, [(-.62, 0), (-.62, .3), (.62, .3), (.62, 0)], [(g+5.4, -.24), (g+5.5, -.14), (g+5.68, -.04), (g+5.72, .06), (g+5.86, .1), (g+5.9, -.3)])
block(b, -.17, .17, g+4.95, g+5.42, 0, .3)
block(b, -.07, .07, g+8.6, g+9.85, 0, .14)
block(b, -.4, .4, g+9.32, g+9.47, 0, .14)
dress(b, 'dressed', 'third-order-stone', axis, line_z-deep)
b = Shape()
plate(b, .05, [(1.03*cos(2*pi*i/24), g+6.75+1.03*sin(2*pi*i/24)) for i in range(24)])
dress(b, 'field', 'third-order-relief', axis, line_z-deep)
turned('twisted', [(0, .24), (.08, .24), (.12, .19), (.75, .19), (.8, .23), (.86, .18)]+[(.86+.08*k, .165) for k in range(1, 18)]+[(2.3, .2), (2.36, .2), (2.42, .17), (2.62, .24), (2.74, .26)], 12, 'dressed', True,
       shift=lambda k, i: (0, .035*cos(3*2*pi*i/12-k*1.05), 0) if 5 < k < 23 else (0, 0, 0))
turned('urn', [(0, .2), (.1, .2), (.13, .09), (.22, .09), (.4, .22), (.56, .2), (.66, .1), (.72, .15), (.8, .15), (.95, .07), (1.05, .13), (1.12, .02)], 10, 'dressed', True)
a, c = Shape(), Shape()
plate(c, -.47, leaves(a, 1.35, f3, g+3.75, -.4, 9, 0, 5, (axis, line_z-deep)))
for to, part in ((wood, a), (dark, c)):
    join(to, place(part, axis, line_z-deep))
for u in (-9.9, 9.8, -5.0, 18.2):
    put('spout-south', axis+u, g+10.2, line_z-deep)
put('dome', axis+17, g+10.4, line_z-deep-6.5, 1.1, 1)

# --- El Fierro, the low building on the west side of the garden
front, mid = -64.42, -8.35
s, b, shade = Shape(), Shape(), Shape()
low4, tall4 = g+5.5, g+7.95
a0, a1 = -(17.1-mid), -(-30.2-mid)


def side_u(z):
    return -(z-mid)


def bay(kind, u, a=None):
    """Window or small door under a flat curve."""
    w = .92 if kind == 'window' else .85
    y0, y1 = (g+.4, g+2.95) if kind == 'window' else (g+.02, g+2.75)
    loop = [(u-w, y0), (u+w, y0), *[(u+w*cos(pi*i/10), y1+.3*sin(pi*i/10)) for i in range(11)]]
    if kind == 'window':
        plate(wood_w, -.5, loop)
        bars(iron_w, u-w, u+w, y0, y1+.2, -.2, .16, .55)
        block(b, u-w-.12, u+w+.12, y0-.16, y0, -.12, -.02)
    else:
        plate(wood_w, -.4, loop)
        block(iron_w, u-.012, u+.012, y0, y1+.28, -.41, -.385)
    # Flat arch of long blocks.
    trace(b, [(u+(w+.04)*cos(pi*i/10), y1+.32*sin(pi*i/10)) for i in range(10, -1, -1)], [(0, -.13), (0, -.085), (.42, -.085), (.42, -.13)])
    return loop


wood_w, iron_w = Shape(), Shape()
loops, posts = [], []
u = 4.35
north = [('post', 0), ('window', 1.95), ('post', 3.9), ('post', 5.7), ('door', 7.35), ('post', 9.0), ('window', 10.95), ('post', 12.9), ('post', 14.7), ('window', 16.4)]
for m, stop in ((1, a1), (-1, -a0)):
    for kind, d in north+[('post', 18.1), ('door', 19.6), ('post', 21.0)]:
        if m*(u+.45+d)*1 > 0 and u+.45+d+.95 < stop or m < 0 and u+.45+d+.95 < stop:
            if kind == 'post':
                posts.append(m*(u+.45+d))
            else:
                loops.append(bay(kind, m*(u+.45+d)))
plate(s, -.13, rect(a0, a1, g-.3, low4), *loops, rect(-4.2, 4.2, g-.2, low4-.1))
for loop in loops:
    reveal(s, loop, -.5, -.13)
for u2 in posts:
    sweep(b, [(u2-.3, -.13), (u2-.3, -.02), (u2+.3, -.02), (u2+.3, -.13)], [(g-.2, .04), (g+.45, .04), (g+.5, 0), (g+4.15, 0), (g+4.18, .05), (g+4.26, .06), (g+4.3, .13), (g+4.42, .14), (g+4.45, 0), (g+4.95, 0)])
cap = [(low4-.55, 0), (low4-.5, .05), (low4-.42, .06), (low4-.38, .16), (low4-.24, .18), (low4-.18, .32), (low4-.04, .36), (low4, .36), (low4+.04, -.7)]
for x0, x1 in ((a0, -4.35), (4.35, a1)):
    sweep(b, [(x0, -.13), (x1, -.13)], cap)
    teeth(b, [(x0, -.13), (x1, -.13)], low4-.38, low4-.27, .1, .22, .26)
# Taller block with the great door. Its open storey carries lattice windows.
great = arch(1.4, g+.02, g+3.05, 18)
plate(s, 0, rect(-4.35, 4.35, g-.3, tall4), great)
reveal(s, great, -.5, 0)
rim(s, rect(-4.35, 4.35, g-.3, tall4), -6, 0)
upper = g+11.6
openings = [arch(w, tall4+.18, tall4+1.75, 14, x) for x, w in ((-2.75, .62), (0, .72), (2.75, .62))]
plate(s, -.1, rect(-4.2, 4.2, tall4, upper), *openings)
rim(s, rect(-4.2, 4.2, tall4, upper), -.75, -.1)
for loop in openings:
    reveal(s, loop, -.75, -.1)
c = Shape()
plate(c, 0, rect(-4.2, 4.2, tall4, upper), *openings)
s.add([(x, y, -.75) for x, y, z in c.points], [q[::-1] for q in c.faces])
for m in (-1, 1):
    sweep(b, [(m*3.35-.36, 0), (m*3.35-.36, .16), (m*3.35+.36, .16), (m*3.35+.36, 0)], [(g-.2, .05), (g+.55, .05), (g+.6, 0), (g+5.9, 0), (g+5.95, .06), (g+6.05, .07), (g+6.1, .16), (g+6.25, .17), (g+6.3, 0), (g+7.3, 0)])
    # Toothed strips between the openings.
    for x in (m*1.18, m*1.62):
        for k in range(5):
            block(b, x-.13, x+.13, tall4+.35+.55*k, tall4+.62+.55*k, -.1, .02)
sweep(b, [(-4.35, -1), (-4.35, 0), (4.35, 0), (4.35, -1)], [(g+7.2, 0), (g+7.24, .07), (g+7.36, .08), (g+7.4, .2), (g+7.56, .22), (g+7.6, .34), (g+7.76, .38), (g+7.86, .38), (g+7.95, -.1)])
teeth(b, [(-4.35, 0), (4.35, 0)], g+7.42, g+7.54, .1, .27, .26)
loop = [(-4.2, -.75), (-4.2, -.1), (4.2, -.1), (4.2, -.75)]
sweep(b, loop, [(upper-.35, 0), (upper-.3, .08), (upper-.18, .1), (upper-.12, .24), (upper+.04, .26), (upper+.1, 0)], True)
b.add([(x, upper+.1, z) for x, z in loop], [[0, 1, 2, 3]])
band(b, 0, g+3.05, -pi/2, pi/2, 16, [(1.4, -.5), (1.4, .04), (1.95, .04), (1.95, 0)])
# Roofs and the back.
block(s, a0, a1, g-.2, low4, -7, -.6)
block(s, -4.3, 4.3, g, tall4-.02, -6, -.6)
dress(s, 'wall', 'fierro', front, mid, 'east')
dress(b, 'dressed', 'fierro-stone', front, mid, 'east')
a, c, d = Shape(), Shape(), Shape()
plate(d, -.52, leaves(a, 1.4, g+.02, g+3.05, -.45, 9, 0, 5, (front, mid), 'east'))
join(a, wood_w)
join(c, iron_w)
# Lattice of flat laths. Both sides show, since the storey is open.
for (x, w), loop in zip(((-2.75, .62), (0, .72), (2.75, .62)), openings):
    y0, y1, spring3 = tall4+.18, tall4+1.75+w, tall4+1.75
    for m in (-1, 1):
        k = -14
        while k < 14:
            pts = []
            for i in range(41):
                y = y0+(y1-y0)*i/40
                p = m*(y-y0)*.62+k*.24
                h = w if y < spring3 else math.sqrt(max(0, w*w-(y-spring3)**2))
                if abs(p) <= h:
                    pts.append((x+p, y))
            if len(pts) > 2:
                (xa, ya), (xb, yb) = pts[0], pts[-1]
                d0 = math.hypot(xb-xa, yb-ya)
                nx, ny = -(yb-ya)/d0*.022, (xb-xa)/d0*.022
                z = -.42+m*.012
                quad = [(xa-nx, ya-ny, z), (xa+nx, ya+ny, z), (xb+nx, yb+ny, z), (xb-nx, yb-ny, z)]
                a.add(quad, [[0, 3, 2, 1]])
                a.add([(p[0], p[1], z-.02) for p in quad], [[0, 1, 2, 3]])
            k += 1
    a_frame = Shape()
    band(a_frame, x, spring3, -pi/2, pi/2, 14, [(w-.07, -.46), (w-.07, -.38), (w, -.38)])
    for m in (-1, 1):
        block(a_frame, *sorted((x+m*(w-.07), x+m*w)), y0, spring3, -.46, -.38)
    join(a, a_frame)
for to, part in ((wood, a), (iron, c), (dark, d)):
    join(to, place(part, front, mid, 'east'))

wood.save('doors', 'wood')
iron.save('iron', 'iron')
dark.save('openings', 'dark')
write('church.json')
