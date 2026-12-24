"""DCC_06. Iron gallery.

  ../mercaderes/pierola.jpg      railWheel, galleryEdge
  ../santa-catalina/moral.jpg    galleryPost, galleryEaves
"""
from detail import Mesh, arc, curve, part

# --- pierola.jpg. One wheel and one narrow panel, 1.24 m along the rail. The narrow
# panel is centred on both ends of the piece, so each end carries half of it.
wide, mid, tall = 1.24, .49, .43
strap, ridge = .013, .011
rail = Mesh()
c = wide/2
rail.ribbon(arc(c, mid, .165, 0, 360, 24)[:-1], .018, ridge, 0, closed=True, flat=True)
flower = []
for q in range(4):
    a = 90*q
    flower += arc(c+.068*(q == 0)-.068*(q == 2), mid+.068*(q == 1)-.068*(q == 3), .058, a-96, a+96, 7)
rail.ribbon(flower, strap, ridge, 0, closed=True, flat=True)
petal = [(.115, .118), (.2, .185), (.3, .195), (.4, .15), (.43, .07), (.39, .025), (.335, .04), (.33, .08), (.365, .09)]
for q in range(4):
    for s in (-1, 1):
        out = [((x, s*y), (-s*y, x), (-x, -s*y), (s*y, -x))[q] for x, y in petal]
        rail.ribbon([(c+x*1.05, mid+y) for x, y in curve(out, 2)], strap, ridge, flat=True)
    rail.ribbon([(c+x, mid+y) for x, y in arc(0, 0, .5, 90*q+31, 90*q+59, 6)], strap, ridge, flat=True)
for a, b in (((c+.165, mid), (wide-.09, mid)), ((.09, mid), (c-.165, mid)), ((c, mid+.165), (c, mid+tall)), ((c, mid-.165), (c, mid-tall))):
    rail.bar(a, b, strap)
sway = [(0, 1), (.06, .95), (.062, .86), (0, .72), (-.075, .5), (0, .28), (.062, .14), (.06, .05), (0, 0)]
for end, s in ((0, 1), (wide, -1)):
    rail.bar((end+s*.09, mid-tall), (end+s*.09, mid+tall), .018)
    rail.ribbon([(end+s*abs(x), mid-tall+2*tall*y) for x, y in curve(sway, 2)], strap, ridge, flat=True)
rail.box(0, wide, .93, 1., -.045, .045, 'fktb')
rail.box(0, wide, .905, .93, -.02, .02, 'fkb')
rail.box(0, wide, .04, .065, -.02, .02, 'fktb')
part('railWheel', rail)
plain = Mesh()
plain.ribbon(arc(c, mid, .165, 0, 360, 6)[:-1], .02, .002, 0, closed=True)
for q in range(4):
    out = [((x, y), (-y, x), (-x, -y), (y, -x))[q] for x, y in ((.12, .12), (.3, .195), (.43, .07), (.43, -.07), (.3, -.195), (.12, -.12))]
    plain.ribbon([(c+x, mid+y) for x, y in out], .018, .002)
for x in (.09, wide-.09, c):
    plain.ribbon([(x, mid-tall), (x, mid+tall)], .02, .002)
plain.box(0, wide, .92, 1., -.045, .045, 'fktb')
plain.box(0, wide, .04, .065, -.02, .02, 'f')
part('railWheel/far', plain)

# Floor edge: a lip, a deep board and three narrow ones stepping back under it.
# z=0 is the front of the floor, y=0 its top.
edge = [(-.44, -.3), (-.44, -.26), (-.4, -.255), (-.39, -.2), (-.35, -.195), (-.34, -.14), (-.3, -.135), (-.29, 0), (-.27, .02), (-.25, .005), (-.05, .005), (-.04, .04), (0, .05), (0, -.3)]
board = Mesh()
board.add([(x, y, z) for y, z in edge for x in (0, 3)], [[2*k, 2*k+1, 2*k+3, 2*k+2] for k in range(len(edge)-1)])
part('galleryEdge', board)
simple = [(-.44, -.3), (-.29, 0), (-.05, .005), (0, .05), (0, -.3)]
plain = Mesh()
plain.add([(x, y, z) for y, z in simple for x in (0, 3)], [[2*k, 2*k+1, 2*k+3, 2*k+2] for k in range(len(simple)-1)])
part('galleryEdge/far', plain)

# --- moral.jpg. Square foot as high as the rail, round shaft, a ring and a flat cap.
post = Mesh()
post.box(-.1, .1, 0, 1., -.1, .1, 'fklr')
post.wrap([(1., .1), (1.02, .135), (1.06, .14), (1.08, .11), (1.1, .085)], -.1, .1, back=-.14, bottom=True, behind=True)
post.turned([(1.08, .072), (1.14, .062), (3.6, .05), (3.62, .068), (3.66, .068), (3.68, .05), (3.84, .055), (3.92, .09)], 8)
post.box(-.1, .1, 3.92, 4., -.1, .1, 'fklrbt')
part('galleryPost', post, smooth=50)
plain = Mesh()
plain.box(-.1, .1, 0, 1.06, -.1, .1, 'fklrt')
plain.turned([(1.06, .065), (3.92, .055)], 4)
plain.box(-.1, .1, 3.9, 4., -.1, .1, 'fklrt')
part('galleryPost/far', plain)

# Beam over the posts, rafter ends and the thin edge of the roof. y=0 is the top of a post.
eaves = Mesh()
eaves.box(0, 1, 0, .16, -.07, .07, 'fkb')
eaves.box(0, 1, .15, .19, -.07, .11, 'fb')
for x in (.25, .75):
    eaves.box(x-.045, x+.045, .19, .29, -.07, .34, 'fblr')
eaves.box(0, 1, .29, .34, -.3, .42, 'ftb')
part('galleryEaves', eaves)
plain = Mesh()
plain.box(0, 1, 0, .19, -.07, .09, 'fkb')
plain.box(0, 1, .27, .34, -.3, .42, 'ftb')
part('galleryEaves/far', plain)
