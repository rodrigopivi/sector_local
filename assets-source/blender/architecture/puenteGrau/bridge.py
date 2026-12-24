"""DCC_18. The Puente Grau over the Chili, from the dimensions in references/puente-grau/bridge.json.

Original geometry. Sizes come from REF_17: published figures, and distances
scaled from the drawing of the 2001 repair. The look of the stone, the cornice
and the lamps follows references/puente-grau/arches.jpg and deck.jpg. No
photograph or drawing is used as a texture.

Metres. x runs east from the middle of the third stone arch, y up from the
road, z south. Road, sidewalks and ground belong to the game.
Run by tools/blender/puenteGrau/build.mjs.
"""
import json
import sys
from pathlib import Path

here = Path(__file__).resolve()
sys.path.insert(0, str(here.parents[1]/'compania'))
from shape import Shape, box, cos, grid, pi, plate, put, reveal, sin, sweep, turned, write  # noqa: E402

data = json.loads((here.parents[4]/'references/puente-grau/bridge.json').read_text())
level = data['levels']
arches, (r0, r1), (west, east) = data['stoneArches'], data['roadArch'], data['endPilasters']
half = data['width']['outside']/2
crown, spring, shoulder = level['crown'], level['springing'], level['shoulder']
foot, bed = level['laMarinaWest']-.6, level['riverbed']-1.2
# Past the end pilasters the walls stand wider apart.
wide_west, wide_east = 6.75, 8.2
west_end, east_end = -62, 83.2
turn_west, turn_east = west-1.7, east+2.1
ledge = -.55
piers = [(arches[0][1], arches[1][0]), (arches[1][1], arches[2][0])]
# Pilasters of the parapet, one over each pillar and two near the ends.
posts = [west+.5, -44.8, -35.7, -21.8, -7.2, 6.8, 15.0, east-.5]
n = 30


def curve(x0, x1, top=crown, start=spring, grow=0., steps=n):
    """The arch from left to right."""
    c, a, b = (x0+x1)/2, (x1-x0)/2+grow, top-start+grow
    return [(c-a*cos(pi*i/steps), start+b*sin(pi*i/steps)) for i in range(steps+1)]


def both(make, name, material):
    """Draw the south side and mirror it."""
    s = Shape()
    make(s)
    points, faces = list(s.points), [f[::-1] for f in s.faces]
    s.add([(x, y, -z) for x, y, z in points], faces)
    s.save(name, material)


def wall(s, a, b, y0, y1):
    """Upright face from a to b, seen from the south."""
    s.add([(a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1])], [[0, 1, 2, 3]])


# --- The three stone arches: pale stone from where they begin
def spandrels(s):
    line = [(west, spring)]
    for x0, x1 in arches:
        line += curve(x0, x1)
    plate(s, half, [*line, (east, spring), (east, ledge), (west, ledge)])
    wall(s, (turn_west, wide_west), (west, half), -7.5, ledge)
    wall(s, (west_end, wide_west), (turn_west, wide_west), -7.5, ledge)
    wall(s, (east, half), (turn_east, wide_east), foot, ledge)


both(spandrels, 'spandrels', 'pale')
s = Shape()
for x0, x1 in arches:
    row = curve(x0, x1)
    grid(s, [[(x, y, -half) for x, y in row], [(x, y, half) for x, y in row]])
s.save('vaults', 'vault')


def ring(s, odd):
    """Wedge stones of uneven length, a little proud of the wall."""
    count = 34
    for x0, x1 in arches:
        inner, long, short = curve(x0, x1, steps=count), curve(x0, x1, grow=.95, steps=count), curve(x0, x1, grow=.72, steps=count)
        for i in range(odd, count, 2):
            outer = long if i % 2 else short
            a, b, c, d = inner[i], inner[i+1], outer[i+1], outer[i]
            z = half+(.1 if i % 2 else .075)
            s.add([(x, y, w) for w in (half-.02, z) for x, y in (a, b, c, d)],
                  [[4, 5, 6, 7], [5, 1, 2, 6], [6, 2, 3, 7], [7, 3, 0, 4], [4, 0, 1, 5]])


both(lambda s: ring(s, 0), 'ring-short', 'wedge')
both(lambda s: ring(s, 1), 'ring-long', 'wedge-light')

def block4(s, x0, x1, y0, y1):
    """All four sides. The shared box leaves out the back."""
    box(s, x0, x1, y0, y1, -half, half)
    s.add([(x1, y0, -half), (x0, y0, -half), (x0, y1, -half), (x1, y1, -half)], [[0, 1, 2, 3]])


# --- Pillars and abutments of dark stone, with a moulding where the arches begin
s = Shape()
for x0, x1 in piers:
    block4(s, x0, x1, shoulder, spring)
# West bank, its feet in the river.
block4(s, west, arches[0][0], bed, spring)
drain = [(7.05, foot), (9.75, foot), (9.75, -10.6)]+[(8.4+1.35*cos(pi*i/10), -10.6+1.2*sin(pi*i/10)) for i in range(1, 10)]+[(7.05, -10.6)]
side = [(arches[2][1], foot), (east, foot), (east, spring), (arches[2][1], spring)]
t = Shape()
plate(t, half, side, drain)
reveal(t, drain, half-1.6, half)
s.add(t.points, t.faces)
s.add([(x, y, -z) for x, y, z in t.points], [f[::-1] for f in t.faces])
s.add([(arches[2][1], y, z) for y, z in ((foot, -half), (foot, half), (spring, half), (spring, -half))], [[0, 1, 2, 3]])
s.save('pillars', 'dark')
s = Shape()
for z, turn in ((half-1.6, 1), (-half+1.6, -1)):
    t = Shape()
    plate(t, z, drain)
    s.add(t.points, [f[::turn] for f in t.faces])
s.save('drain', 'black')
s = Shape()
lip = [(spring-.3, 0), (spring-.26, .1), (spring-.12, .13), (spring-.08, .2), (spring+.06, .2), (spring+.1, 0)]
for x0, x1 in piers:
    sweep(s, [(x0, -half), (x0, half), (x1, half), (x1, -half)], lip, True)
for x0, x1 in ((west+8, arches[0][0]), (arches[2][1], arches[2][1]+4.2)):
    corner = [(x0, half), (x1, half), (x1, -half), (x0, -half)] if x0 < 0 else [(x1, -half), (x0, -half), (x0, half), (x1, half)]
    sweep(s, corner, lip)
s.save('springing', 'pale')

# Feet: wider, with rounded ends that part the water.
s = Shape()
for x0, x1 in piers:
    c, a = (x0+x1)/2, (x1-x0)/2+.42

    def plan(grow, c=c, a=a):
        nose = [(c-(a+grow)*cos(pi*i/12), half+.15+(1.25+grow)*sin(pi*i/12)) for i in range(13)]
        return nose+[(2*c-x, -z) for x, z in nose]
    rows = [(bed, .5), (-16.6, .32), (-16.4, .1), (shoulder-.12, 0), (shoulder, -.12)]
    loops = [[(x, y, z) for x, z in plan(g)] for y, g in rows]
    grid(s, loops, True)
    m = len(loops[-1])
    s.add(loops[-1], [list(range(m))])
s.save('feet', 'rubble')

# --- Newer arch over the second road, in plain concrete
def road_arch(s):
    opening = curve(r0, r1, -1.0, -6.6)
    plate(s, wide_east, [(turn_east, foot), (r0, foot), *opening, (r1, foot), (r1+3.6, foot), (r1+3.6, ledge), (turn_east, ledge)])
    line = [(r0, foot), *opening, (r1, foot)]
    grid(s, [[(x, y, 0) for x, y in line], [(x, y, wide_east) for x, y in line]])
    # The sloping buttress beside it.
    x0, x1, z0, z1 = turn_east+.15, turn_east+1.35, wide_east-.05, wide_east+1.8
    s.add([(x, y, z) for x in (x0, x1) for y, z in ((foot, z0), (foot, z1), (-5.9, z0+.35), (-5.4, z0))],
          [[0, 1, 2, 3], [7, 6, 5, 4], [1, 5, 6, 2], [2, 6, 7, 3]])


both(road_arch, 'road-arch', 'concrete')
both(lambda s: wall(s, (r1+3.6, wide_east), (east_end, wide_east), foot, ledge), 'park-wall', 'pale')

# --- Cornice, breaking forward under each pilaster on a small bracket
def cornice(s):
    line = [(west_end, wide_west), (turn_west, wide_west), (west, half)]
    for x in posts[1:-1]:
        line += [(x-.62, half), (x-.62, half+.22), (x+.62, half+.22), (x+.62, half)]
    line += [(east, half), (turn_east, wide_east), (east_end, wide_east)]
    sweep(s, line, [(ledge-.02, 0), (ledge, .1), (-.42, .12), (-.36, .24), (-.12, .3), (-.06, .36), (.06, .36), (.1, .02), (.1, -.5)])
    for x in posts[1:-1]:
        sweep(s, [(x-.32, half), (x-.32, half+.02), (x+.32, half+.02), (x+.32, half)], [(-1.12, 0), (-1.0, .2), (-.8, .26), (ledge+.02, .28)])


both(cornice, 'cornice', 'pale')

# --- Parapet: thick, with a rounded top. Stone balusters towards the city.
thick, tall = data['width']['parapet'], data['parapetHeight']


def solid(s, line):
    """The parapet along a line of points. The bends are mitred, so no wedge stays open between two stretches (ENV_89)."""
    profile = [(0, 0), (tall-.24, 0), (tall-.22, .04), (tall-.13, .05), (tall-.03, -.08), (tall, -.25), (tall-.03, -.42), (tall-.13, -.55), (tall-.22, -.54), (tall-.24, -.5), (0, -.5)]
    # Each cap stone is rounded along its length too.
    plan, lift = [line[0]], [0]
    for a, b in zip(line, line[1:]):
        k = 4*max(1, round(((b[0]-a[0])**2+(b[1]-a[1])**2)**.5/1.05))
        plan += [(a[0]+(b[0]-a[0])*i/k, a[1]+(b[1]-a[1])*i/k) for i in range(1, k+1)]
        lift += [i % 4 for i in range(1, k+1)]
    start = len(s.points)
    sweep(s, plan, profile)
    for i in range(start, len(s.points)):
        x, y, z = s.points[i]
        if y > tall-.2:
            s.points[i] = (x, y+(.05, .01, -.05, .01)[lift[(i-start) % len(plan)]]-.02, z)
    # The city end shows between the last pilaster and the railing.
    x, z = line[-1]
    s.add([(x, y, z+o) for y, o in profile], [list(range(len(profile)))[::-1]])


both(lambda s: solid(s, [(west_end, wide_west), (turn_west, wide_west), (west, half), (east, half)]), 'parapet', 'cap')


def block(s, x, z, w=1.0, d=.86, top=tall+.16):
    ring4 = [(x-w/2, z-d/2), (x-w/2, z+d/2), (x+w/2, z+d/2), (x+w/2, z-d/2)]
    sweep(s, ring4, [(0, 0), (top-.2, 0), (top-.16, .06), (top-.04, .06), (top, 0)], True)
    s.add([(a, top, b) for a, b in ring4], [[0, 1, 2, 3]])


city = [turn_east+(east_end-turn_east)*i/12 for i in range(13)]
both(lambda s: [block(s, x, half-.18) for x in posts]+[block(s, west_end+4.6*i, wide_west-.25) for i in range(3)], 'pilasters', 'cap')
both(lambda s: [block(s, x, wide_east-.3, .8, .7, 1.16) for x in city], 'pedestals', 'white')


# The first rail begins inside the last pilaster, so no gap stays open between them (ENV_89).
slant = ((turn_east-east)**2+(wide_east-half)**2)**.5
first = (east-.75*(turn_east-east)/slant, half-.75*(wide_east-half)/slant)


def rails(s):
    for a, b in zip([first, *[(x, wide_east) for x in city]], [(x, wide_east) for x in city]):
        sweep(s, [a, b], [(0, -.04), (.2, -.04), (.24, -.12), (.24, -.5), (0, -.5)])
        sweep(s, [a, b], [(.84, -.38), (.84, -.14), (.88, -.06), (.98, -.04), (1.03, -.12), (1.03, -.44), (.98, -.52), (.88, -.5), (.84, -.38)])


both(rails, 'balustrade', 'white')
turned('baluster', [(0, .085), (.05, .085), (.08, .05), (.22, .1), (.36, .06), (.5, .045), (.54, .08), (.6, .08)], 6, 'white', True)
for m in (-1, 1):
    for a, b in zip([(east, half), *[(x, wide_east) for x in city]], [(x, wide_east) for x in city]):
        d = ((b[0]-a[0])**2+(b[1]-a[1])**2)**.5
        k = int((d-.9)/.3)
        for i in range(k):
            u = (i+.5-k/2)*.3/d+.5
            put('baluster', a[0]+(b[0]-a[0])*u, .24, m*(a[1]+(b[1]-a[1])*u-.3))

# --- Lamps: a fluted post with three lanterns
turned('lamp-post', [(0, .2), (.1, .2), (.14, .15), (.42, .15), (.5, .095), (.56, .13), (.62, .09), (2.2, .065), (2.24, .11), (2.3, .11), (2.34, .055), (2.86, .045), (2.9, .12), (2.94, .12)], 10, 'iron', True)
turned('lantern', [(0, .07), (.05, .15), (.07, .15)], 6, 'iron')
turned('lantern-glass', [(.07, .13), (.46, .2)], 6, 'glow')
turned('lantern-crown', [(.46, .24), (.5, .24), (.53, .17), (.66, .08), (.68, .1), (.76, .11), (.78, .02)], 6, 'iron')
s = Shape()
for m in (-1, 1):
    for i in range(6):
        a0, a1 = pi*i/6, pi*(i+1)/6
        p = [(m*(.21-.21*cos(a)), 2.42-.13*sin(a)+.1*a/pi) for a in (a0, a1)]
        (xa, ya), (xb, yb) = p
        for off, turn in ((.018, 1), (-.018, -1)):
            s.add([(xa, ya-.02, off), (xb, yb-.02, off), (xb, yb+.02, off), (xa, ya+.02, off)], [[0, 1, 2, 3][::turn*m]])
        s.add([(xa, ya+.02, .018), (xb, yb+.02, .018), (xb, yb+.02, -.018), (xa, ya+.02, -.018)], [[0, 1, 2, 3][::m]])
        s.add([(xa, ya-.02, .018), (xb, yb-.02, .018), (xb, yb-.02, -.018), (xa, ya-.02, -.018)], [[3, 2, 1, 0][::m]])
s.save('lamp-arms', 'iron')
for m in (-1, 1):
    spots = [(x, half-.18, tall+.16) for x in posts[1:-1]]+[(x, wide_east-.3, 1.16) for x in city[1::2]]+[(west_end+4.6, wide_west-.25, tall+.16)]
    for x, z, y in spots:
        put('lamp-post', x, y, m*z)
        put('lamp-arms', x, y, m*z)
        for dx, dy in ((0, 2.94), (-.42, 2.5), (.42, 2.5)):
            for part in ('lantern', 'lantern-glass', 'lantern-crown'):
                put(part, x+dx, y+dy, m*z, 1 if dx == 0 else .85)
write('bridge.json')
