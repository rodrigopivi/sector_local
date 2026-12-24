"""DCC_24. The Puente Bolognesi over the Chili, from references/puente-bolognesi/bridge.json.

Original geometry. Sizes come from the survey: published figures, and distances
scaled from published elevations. The look of the stone, towers and railing
follows references/puente-bolognesi/downstream.jpg and railing.jpg. No
photograph or drawing is used as a texture.

Metres. x runs east from the middle of arch 4, y up from the road at the east
end, z south. Road, sidewalks, river and banks belong to the game.
Run by tools/blender/puenteBolognesi/build.mjs.
"""
import json
import sys
from math import atan2
from pathlib import Path

here = Path(__file__).resolve()
sys.path.insert(0, str(here.parents[1]/'compania'))
from shape import Shape, box, cos, grid, out, pi, plate, put, sin, sweep, turned, write  # noqa: E402

data = json.loads((here.parents[4]/'references/puente-bolognesi/bridge.json').read_text())
level, width = data['levels'], data['width']
west, east = data['ends']
spans = [*data['riverArches'], *data['roadArches'], data['walkArch']]
arches = [(a, b, top, start) for (a, b), top, start in zip(spans, data['crowns'], data['springings'])]
half, line = width['masonry']/2, width['betweenRailings']/2
towers, bulge, reach = data['towers']['south'], data['towers']['beyondWall'], data['towers']['railingBeyond']
step, tall, under = data['sidewalkHeight'], data['railingHeight'], -.1
# Below the riverbed on the river side, below the road on the other.
deep, dug = level['riverbed']-1.5, level['laMarinaEast']-2
bottoms = [deep]*4+[dug]*3
ledge = level['water']+.5
n = 30


def deck(x):
    d = data['deck']
    for (a, ya), (b, yb) in zip(d, d[1:]):
        if x <= b:
            return ya+(yb-ya)*(x-a)/(b-a)
    return d[-1][1]


def raised(s):
    """Follow the slope of the road."""
    s.points = [(x, y+deck(x), z) for x, y, z in s.points]
    return s


def curve(a, b, top, start, grow=0., steps=n):
    """The arch from left to right."""
    c, r, h = (a+b)/2, (b-a)/2+grow, top-start+grow
    return [(c-r*cos(pi*i/steps), start+h*sin(pi*i/steps)) for i in range(steps+1)]


def both(make, name, material):
    """Draw the south side and mirror it."""
    s = Shape()
    make(s)
    points, faces = list(s.points), [f[::-1] for f in s.faces]
    s.add([(x, y, -z) for x, y, z in points], faces)
    s.save(name, material)


def bow(a, b, z, out_, steps=14):
    """Part of a circle through (a, z) and (b, z), standing out by out_."""
    c, w = (a+b)/2, (b-a)/2
    r = (w*w+out_*out_)/2/out_
    t = 2*atan2(out_, w)
    return [(c-r*sin(t-2*t*i/steps), z+out_-r+r*cos(t-2*t*i/steps)) for i in range(steps+1)]


# --- Walls on both sides, one surface with its openings
def walls(s):
    around = [(west, bottoms[0])]
    for i, (a, b, top, start) in enumerate(arches):
        around += [(a, bottoms[i]), *curve(a, b, top, start), (b, bottoms[i+1])]
    around += [(east, bottoms[-1]), (east, deck(east)+under)]
    around += [(x, y+under) for x, y in data['deck'][-2:0:-1]]+[(west, deck(west)+under)]
    plate(s, half, around)


both(walls, 'walls', 'sillar')
s = Shape()
for i, (a, b, top, start) in enumerate(arches):
    for x, foot, turn in ((a, bottoms[i], 1), (b, bottoms[i+1], -1)):
        s.add([(x, y, z) for y, z in ((foot, -half), (start, -half), (start, half), (foot, half))], [[0, 1, 2, 3][::turn]])
for x, foot, turn in ((west, bottoms[0], -1), (east, bottoms[-1], 1)):
    s.add([(x, y, z) for y, z in ((foot, -half), (deck(x)+under, -half), (deck(x)+under, half), (foot, half))], [[0, 1, 2, 3][::turn]])
s.save('jambs', 'sillar')

brick = data['brickArch']
for name, material, chosen in (('vaults', 'vault', [a for i, a in enumerate(arches) if i != brick]), ('brick-vault', 'brick-vault', [arches[brick]])):
    s = Shape()
    for a in chosen:
        row = curve(*a)
        grid(s, [[(x, y, -half) for x, y in row], [(x, y, half) for x, y in row]])
    s.save(name, material, True)


# --- Wedge stones on a bed of mortar. The third arch has a deep ring of brick.
def flat_ring(s, a, r0, r1, z, steps=n):
    inner, outer = curve(*a, grow=r0, steps=steps), curve(*a, grow=r1, steps=steps)
    grid(s, [[(x, y, z) for x, y in outer[::-1]], [(x, y, z) for x, y in inner[::-1]]])




both(lambda s: [flat_ring(s, a, 0, .44, half+.012) for i, a in enumerate(arches) if i != brick], 'ring-mortar', 'mortar')


def wedges(s, pick):
    for i, a in enumerate(arches):
        if i == brick:
            continue
        count = max(13, round(pi*(a[1]-a[0])/2/.3))
        c, r, h = (a[0]+a[1])/2, (a[1]-a[0])/2, a[2]-a[3]
        for k in range(count):
            if (k*7+i*3) % 5 // 3 != pick:
                continue
            t0, t1 = pi*(k+.06)/count, pi*(k+.94)/count
            p = [(c-(r+g)*cos(t), a[3]+(h+g)*sin(t)) for g, t in ((0, t0), (0, t1), (.42, t1), (.42, t0))]
            s.add([(x, y, z) for z in (half, half+.04) for x, y in p], [[4, 5, 6, 7], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]])


both(lambda s: wedges(s, 0), 'wedges', 'wedge')
both(lambda s: wedges(s, 1), 'wedges-dark', 'wedge-dark')
both(lambda s: flat_ring(s, arches[brick], 0, .42, half+.03), 'brick-ring', 'brick-ring')
both(lambda s: flat_ring(s, arches[brick], .42, .83, half+.015), 'brick-ring-outer', 'brick-ring-outer')

# --- Mouldings inside the openings, where the arches begin
s = Shape()
lip = [(-.16, 0), (-.12, .07), (-.03, .1), (0, .1), (.02, 0)]
for a, b, _, start in arches:
    for x, turn in ((a, 1), (b, -1)):
        rows = [[(x+turn*o, start+y, z) for z in ((half, -half) if turn > 0 else (-half, half))] for y, o in lip]
        grid(s, rows)
        for z in (half, -half):
            face = [(x+turn*o, start+y, z) for y, o in lip]
            s.add(face, [list(range(5))[::turn*(1 if z > 0 else -1)]])
s.save('mouldings', 'sillar-plain')

# --- Round towers on the south side
s = Shape()
for a, b in towers:
    plan = bow(a, b, half, bulge)
    rows = []
    for k in range(3):
        rows.append([(x, deep+(deck(x)+under-deep)*k/2, z) for x, z in plan])
    grid(s, rows)
s.save('towers', 'tower', True)


# --- Feet
def loop_solid(s, plan, y0, y1):
    grid(s, [[(x, y, z) for x, z in plan] for y in (y0, y1)], True)
    s.add([(x, y1, z) for x, z in plan], [list(range(len(plan)))])


def grown(plan, by):
    cx, cz = sum(p[0] for p in plan)/len(plan), 0
    return [(x+by*(1 if x > cx else -1 if x < cx else 0), z+by*(1 if z > cz else -1)) for x, z in plan]


def rim(a, b, stand, steps=12):
    c, w = (a+b)/2, (b-a)/2
    return [(c-w*cos(pi*i/steps), half+stand*sin(pi*i/steps)) for i in range(steps+1)]


p1, p2, p3 = [(arches[i][1], arches[i+1][0]) for i in range(3)]
north = {'p1': 1.7, 'p2': 2.9}
feet = {
    'p1': rim(*p1, 1.2)+[(p1[1], -half), (sum(p1)/2, -half-north['p1']), (p1[0], -half)],
    'p2': bow(*p2, half, bulge)+[(p2[1], -half), (sum(p2)/2, -half-north['p2']), (p2[0], -half)],
    'p3': bow(*p3, half, bulge)+[(p3[1], -half), (p3[0], -half)],
}
s = Shape()
for plan in feet.values():
    loop_solid(s, grown(plan, .4), deep, ledge)
box(s, p3[0]-1.1, p3[0]-.3, deep, ledge+.6, -half-.3, half+.3)
s.add([(x, y, -half-.3) for x, y in ((p3[0]-1.1, deep), (p3[0]-1.1, ledge+.6), (p3[0]-.3, ledge+.6), (p3[0]-.3, deep))], [[0, 1, 2, 3]])
# The foot of the west end stands out 4 cm, clear of the planes of the wall (ENV_90).
box(s, west-.04, arches[0][0]+.5, deep, ledge, -half-.04, half+.04)
s.save('feet', 'concrete')

# Low cones on the south side of two pillars.
s = Shape()
p4 = (arches[3][1], arches[4][0])
for (a, b), low, base, top in ((p1, deep, -10.1, -8.6), (p4, dug, level['laMarinaEast']+.05, -6.6)):
    ring = rim(a, b, 1.2)
    grid(s, [[(x, y, z) for x, z in ring] for y in (low, base)])
    m = len(ring)
    s.add([(x, base, z) for x, z in ring]+[((a+b)/2, top, half)], [[i, i+1, m] for i in range(m-1)])
s.save('cones', 'rubble')

# Pointed feet against the current on the north side.
s = Shape()
for (a, b), stand, top, tip in ((p1, north['p1'], -7.56, -6.7), (p2, north['p2'], -7.06, -6.4)):
    c = (a+b)/2
    plan = [(b, -half), (c, -half-stand), (a, -half)]
    grid(s, [[(x, y, z) for x, z in plan] for y in (deep, top)])
    s.add([(x, top, z) for x, z in plan]+[(c, tip, -half)], [[0, 1, 3], [1, 2, 3]])
s.save('cutwaters', 'sillar')

# --- Edge of the slab, railing line and platforms over the towers
def dense(a, b):
    """Points where the slope changes, so that long pieces follow it."""
    return [a, *[x for x, _ in data['deck'] if a+.3 < x < b-.3], b]


south = [(x, line) for x in dense(west, towers[0][0])][:-1]
for i, (a, b) in enumerate(towers):
    south += bow(a, b, line, reach)
    if i == 0:
        south += [(x, line) for x in dense(b, towers[1][0])][1:-1]
south += [(x, line) for x in dense(towers[1][1], east)][1:]
northern = [(x, -line) for x in dense(west, east)][::-1]
sides = (south, northern)
s = Shape()
for plan in sides:
    sweep(s, plan, [(under, -.3), (under, .06), (under+.04, .08), (step-.03, .08), (step, .06), (step, -.3)])
raised(s).save('slab', 'slab')
s = Shape()
for a, b in towers:
    plan = [(x, z-.2) for x, z in bow(a, b, line, reach)]
    s.add([(x, step-.004, z) for x, z in plan], [list(range(len(plan)))])
raised(s).save('platforms', 'paving')

s, t = Shape(), Shape()
for plan in sides:
    for y0, y1, w in ((0, .03, .022), (.19, .215, .016), (.7, .725, .016)):
        sweep(s, plan, [(step+y0, -w), (step+y0, w), (step+y1, w), (step+y1, -w), (step+y0, -w)])
    sweep(t, plan, [(step+y, o) for y, o in ((tall-.1, -.024), (tall-.1, .024), (tall-.05, .024), (tall-.03, .042), (tall, .034), (tall, -.034), (tall-.03, -.042), (tall-.05, -.024), (tall-.1, -.024))])
raised(s).save('rails', 'iron')
raised(t).save('handrail', 'handrail')

# One bay of the railing, 0.3 m wide, stored once. Bays give two points each.
bay, bays, post = .3, [], []
for plan in sides:
    gone = 0
    for (x0, z0), (x1, z1) in zip(plan, plan[1:]):
        d = ((x1-x0)**2+(z1-z0)**2)**.5
        k = max(1, round(d/bay))
        for i in range(k):
            ends = [(x0+(x1-x0)*j/k, z0+(z1-z0)*j/k) for j in (i, i+1)]
            bays.append([round(v, 3) for x, z in ends for v in (x, deck(x)+step, z)])
            if gone % 10 == 0:
                post.append(ends[0])
            gone += 1
s = Shape()
for x, z in post:
    q = .03
    grid(s, [[(x+a, y+step, z+b) for a, b in ((-q, -q), (-q, q), (q, q), (q, -q))] for y in (0, tall-.06)], True)
raised(s).save('posts', 'iron')

s = Shape()


def bar(x, w, y0, y1, tip=0.):
    ring = [(x-w, -w), (x-w, w), (x+w, w), (x+w, -w)]
    grid(s, [[(a, y, b) for a, b in ring] for y in (y0, y1)], True)
    if tip:
        s.add([(a, y1, b) for a, b in ring]+[(x, y1+tip, 0)], [[i, (i+1) % 4, 4] for i in range(4)])


def strip(points, w):
    """Flat iron, seen from both sides."""
    for z, turn in ((.008, 1), (-.008, -1)):
        for (xa, ya), (xb, yb) in zip(points, points[1:]):
            d = ((xb-xa)**2+(yb-ya)**2)**.5
            u, v = -(yb-ya)/d*w, (xb-xa)/d*w
            s.add([(xa-u, ya-v, z), (xb-u, yb-v, z), (xb+u, yb+v, z), (xa+u, ya+v, z)], [[0, 1, 2, 3][::turn]])


bar(0, .011, 0, tall-.08)
bar(bay/2, .009, .2, .8, .08)
for m in (0, 1):
    # Pointed arch between two bars, and one curl below.
    leg = [(.011, .72), (.04, .84), (.09, .92), (bay/2, .97)]
    curl = [(.02, .19), (.1, .15), (.12, .08), (.06, .05)]
    for path, w in ((leg, .009), (curl, .008)):
        strip([(bay-x, y) for x, y in path[::-1]] if m else path, w)
s.save('bay', 'iron')

# --- Lamps on the north side: a thin post with one lantern
turned('lamp-post', [(0, .1), (.5, .09), (1.0, .075), (1.06, .1), (1.16, .1), (1.2, .055), (3.2, .042), (5.0, .034), (5.04, .06), (5.1, .06), (5.14, .034), (5.42, .034)], 8, 'iron', True)
turned('lantern', [(5.4, .03), (5.46, .1), (5.5, .1)], 4, 'iron')
turned('lantern-glass', [(5.5, .09), (5.98, .2)], 4, 'glow')
turned('lantern-crown', [(5.97, .21), (5.98, .25), (6.02, .25), (6.15, .06), (6.25, .015)], 4, 'iron')
for x in data['lamps']['s']:
    for part in ('lamp-post', 'lantern', 'lantern-glass', 'lantern-crown'):
        put(part, x, round(deck(x)+step, 3), -line+.13)
write('bridge.json')

# Plain numbers for the streets, copied from the survey.
file = out/'bridge.json'
packed = json.loads(file.read_text())
packed['bays'] = bays
packed['facts'] = {
    'axis': data['axis'], 'ends': data['ends'], 'deck': data['deck'], 'inner': width['betweenRailings'], 'outer': width['outside'],
    'masonry': width['masonry'], 'sidewalkHeight': step, 'roadway': width['roadway'], 'levels': level,
    'arches': [[round(v, 3) for v in a] for a in arches], 'towers': [[a, b, bulge, reach] for a, b in towers],
    'piers': {k: [[round(x, 3), round(z, 3)] for x, z in v] for k, v in feet.items()} | {
        'p4': [[round(x, 3), round(z, 3)] for x, z in rim(*p4, 1.2)+[(p4[1], -half), (p4[0], -half)]],
        'p5': [[arches[4][1], half], [arches[5][0], half], [arches[5][0], -half], [arches[4][1], -half]],
        'west': [[west, half], [arches[0][0], half], [arches[0][0], -half], [west, -half]],
        'east': [[arches[5][1], half], [east, half], [east, -half], [arches[5][1], -half]]},
    'feet': {k: [[round(x, 3), round(z, 3)] for x, z in grown(v, .4)] for k, v in feet.items()} | {
        'west': [[west, half], [arches[0][0]+.5, half], [arches[0][0]+.5, -half], [west, -half]]},
    'bottoms': {'west': deep, 'p1': deep, 'p2': deep, 'p3': deep, 'p4': dug, 'p5': dug, 'east': dug},
}
file.write_text(json.dumps(packed, separators=(',', ':'), sort_keys=True))
print('bays', len(bays))
