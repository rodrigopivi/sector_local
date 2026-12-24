"""DCC_06. Barred windows, stone surrounds and shutters. See references/house-parts.

  zela.jpg       cage, sill, surroundPlain, shutter
  library.jpg    cageLoops, surroundDoor
  catalina.jpg   grille, surroundCut, sillBlocks, shutterBars
"""
from detail import Mesh, arc, curve, part, rect, spiral


def basket(half, top, deep, levels, bars, wide=.02, split=None):
    """Front and two ends of a projecting cage. Bars run from y=0 to top."""
    m = Mesh()
    for i in range(bars):
        x = -half+2*half*i/(bars-1)
        for a, b in split(i) if split else [(0, top)]:
            m.bar((x, a), (x, b), wide, deep-.012)
    for y in levels:
        m.box(-half-.012, half+.012, y-.007, y+.007, deep-.03, deep+.004, 'ftbk')
        for s in (-1, 1):
            x = s*half
            m.box(x-.012, x+.012, y-.007, y+.007, 0, deep-.03, 'ltbr')
    for s in (-1, 1):
        for z in (.03, deep*.5):
            m.bar((z, 0), (z, top), wide, 0, lambda u, v, d, s=s: (s*(half-.01+d), v, u), (s, 0, 0))
    return m


def far_basket(half, top, deep, levels, bars):
    """The same bars as single strips."""
    m = Mesh()
    for i in range(bars):
        x = -half+2*half*i/(bars-1)
        m.add([(x-.011, 0, deep), (x+.011, 0, deep), (x+.011, top, deep), (x-.011, top, deep)], [[0, 1, 2, 3]])
    for y in levels:
        m.add([(-half, y-.012, deep+.002), (half, y-.012, deep+.002), (half, y+.012, deep+.002), (-half, y+.012, deep+.002)], [[0, 1, 2, 3]])
    for s in (-1, 1):
        for z in (0, deep*.5):
            m.add([(s*half, 0, z), (s*half, 0, z+.022), (s*half, top, z+.022), (s*half, top, z)], [[0, 1, 2, 3]], (s, 0, 0))
        for y in (levels[0], levels[-1]):
            m.add([(s*half, y-.012, 0), (s*half, y-.012, deep), (s*half, y+.012, deep), (s*half, y+.012, 0)], [[0, 1, 2, 3]], (s, 0, 0))
    return m


# --- zela.jpg. Thirteen bars, six straps. Every second bar opens into a cross with
# curled tips, the middle one into two pairs of lobes, the corner ones into half a cross.
half, high, deep = .86, 2.7, .3
levels = [.007, .55, 1.03, 1.75, 2.27, 2.693]
pitch, y0 = 2*half/12, 1.42


def opened(i):
    """The bars that part into a cross or into lobes stop short of it."""
    gap = {2: .1, 4: .1, 8: .1, 10: .1, 6: .15}.get(i)
    return [(0, y0-gap), (y0+gap, high)] if gap else [(0, high)]


cage = basket(half, high, deep, levels, 13, split=opened)
tip = spiral(.112, .02, .018, .008, -90, 270, 7)
arm = [(0, .1), (.006, .062), (.022, .032), (.05, .014), (.085, .004), *tip]
for i in (0, 2, 4, 8, 10, 12):
    for sx in (-1, 1):
        if (i == 0 and sx < 0) or (i == 12 and sx > 0):
            continue
        for sy in (-1, 1):
            cage.ribbon([(-half+pitch*i+sx*x, y0+sy*y) for x, y in arm], .015, .006, deep, flat=True)
lobe = curve([(0, .15), (.02, .118), (.085, .11), (.125, .08), (.115, .036), (.06, .012), (.022, .026), (.03, .048), (.05, .04)], 2)
for sx in (-1, 1):
    for sy in (-1, 1):
        cage.ribbon([(sx*x, y0+sy*y) for x, y in lobe], .015, .006, deep, flat=True)
part('cage', cage)
part('cage/far', far_basket(half, high, deep, levels, 13))

# --- library.jpg. Bars end in pointed arches that cross, a row of crosses in the
# middle and a row of ovals at the foot.
levels = [.007, .32, 1.3, 1.45, 2.4, 2.693]
cage = basket(half, 2.4, deep, levels, 13)
for i in range(13):
    x = -half+pitch*i
    for s in (-1, 1):
        if -half-.01 < x+s*pitch < half+.01:
            cage.ribbon([(x+s*a*pitch, 2.4+b*.29) for a, b in [(0, 0), (.06, .3), (.2, .55), (.42, .77), (.7, .92), (1, 1)]], .014, .006, deep-.003, flat=True)
            if s > 0:
                cage.ribbon([(x, 1.3), (x+pitch, 1.45)], .012, .008, deep+.002)
                cage.ribbon([(x, 1.45), (x+pitch, 1.3)], .012, .008, deep+.002)
    if 0 < i < 12:
        cage.ribbon(arc(x, .163, pitch*.68, 0, 360, 14, .15)[:-1], .013, .006, deep+.001*(i % 2), closed=True, flat=True)
for s in (-1, 1):
    for z in (.03, deep*.5):
        cage.bar((z, 2.4), (z, 2.69), .02, 0, lambda u, v, d, s=s: (s*(half-.01+d), v, u), (s, 0, 0))
    cage.bar((s*half, 2.4), (s*half, 2.69), .02, deep-.012)
part('cageLoops', cage)
part('cageLoops/far', far_basket(half, 2.7, deep, levels, 13))


# --- catalina.jpg. Traced over the photograph, left half, in pixels of two enlarged
# halves of it. Straightened with the edges of the opening.
def upper(x, y):
    return straight(320+x/1.2857, 240+y/1.2857)


def lower(x, y):
    return straight(320+(x-823)/1.2857, 840+y/1.2857)


def straight(x, y):
    side = 229+(y-430)*(262-229)/(1528-430)
    return ((x-641)/side*.6, (1530-y)/(1530-262)*2.55)


U = [  # curves of the upper half
    [(325, 60), (322, 98), (290, 125), (240, 125), (195, 105), (170, 60), (185, 38), (212, 38), (224, 58), (208, 75), (197, 62)],
    [(325, 60), (308, 34), (272, 28), (243, 48), (246, 74), (268, 82), (284, 66), (270, 54)],
    [(165, 88), (195, 105), (218, 150), (215, 190), (185, 218), (145, 208), (130, 180), (145, 155), (172, 158), (182, 178), (165, 188)],
    [(165, 88), (135, 98), (120, 125), (132, 146), (154, 142), (156, 122), (143, 124)],
    [(412, 90), (330, 100), (250, 142), (200, 205), (186, 275), (193, 318), (218, 334), (245, 320), (247, 295), (228, 284), (212, 298), (224, 310)],
    [(412, 153), (350, 165), (292, 205), (262, 260), (258, 288)],
    [(165, 90), (300, 200), (412, 290), (462, 330)],
    # Four pairs of curls round the crossing: above, beside and below.
    [(412, 256), (378, 252), (355, 225), (362, 196), (390, 188), (406, 206), (396, 226), (382, 214)],
    [(362, 288), (355, 250), (325, 233), (298, 246), (296, 272), (318, 280), (328, 262), (314, 258)],
    [(362, 288), (355, 325), (325, 344), (298, 332), (296, 304), (318, 296), (328, 314), (314, 318)],
    [(412, 318), (378, 325), (355, 352), (364, 383), (390, 390), (407, 372), (396, 352), (382, 364)],
    # Branches of the stem.
    [(412, 545), (402, 480), (365, 425), (300, 410), (252, 435), (238, 480), (262, 512), (300, 508), (322, 478), (308, 448), (282, 448), (274, 468), (292, 474)],
    [(412, 580), (396, 520), (360, 482), (330, 482), (306, 512)],
    [(410, 800), (395, 745), (345, 690), (328, 630), (345, 590), (380, 580), (409, 602), (406, 634), (380, 646), (362, 628), (374, 612), (386, 622)],
    [(410, 825), (385, 765), (350, 732), (318, 740), (300, 768), (312, 798), (340, 806), (358, 788), (350, 766), (336, 774)],
    [(410, 860), (385, 820), (350, 806), (326, 818), (322, 850)],
    [(290, 868), (250, 858), (292, 815), (302, 760), (280, 716), (235, 706), (190, 730), (182, 770), (205, 797), (240, 794), (256, 768), (242, 744), (220, 748), (222, 766)],
]
L = [  # curves of the lower half
    [(1090, 93), (1060, 88), (1104, 120), (1122, 170), (1110, 220), (1070, 250), (1025, 243), (1003, 210), (1015, 172), (1048, 162), (1075, 180), (1070, 210), (1045, 214), (1042, 196)],
    [(1243, 385), (1225, 325), (1170, 275), (1149, 215), (1165, 175), (1205, 166), (1236, 190), (1232, 224), (1203, 232), (1186, 212), (1200, 196)],
    [(1243, 410), (1215, 350), (1170, 328), (1130, 350), (1125, 390), (1155, 412), (1184, 395), (1180, 366), (1158, 362), (1152, 380)],
    [(1243, 470), (1215, 420), (1175, 408), (1150, 425), (1156, 460)],
    [(1125, 372), (1060, 400), (1010, 465), (995, 540), (1015, 610), (1070, 660), (1130, 665), (1190, 625), (1222, 555), (1205, 490), (1155, 458), (1095, 472),
     (1060, 525), (1072, 580), (1115, 604), (1155, 590), (1174, 550), (1155, 518), (1120, 522), (1110, 545), (1124, 556)],
    [(1243, 560), (1230, 640), (1180, 715)],
    [(1243, 806), (1190, 790), (1150, 740), (1140, 675)],
    [(990, 688), (1040, 700), (1072, 745), (1070, 820), (1030, 870), (975, 880), (925, 850), (912, 800), (935, 757), (980, 748), (1012, 775), (1008, 812), (975, 826), (958, 804), (974, 788)],
]
left = Mesh()
strap, ridge = .0125, .009
for where, lines in ((upper, U), (lower, L)):
    for line in lines:
        left.ribbon(curve([where(*p) for p in line], 2), strap, ridge, .006, flat=True)
for where, a, b in [(upper, (118, 245), (225, 245)), (upper, (112, 461), (205, 461)), (upper, (104, 864), (255, 864)), (upper, (183, 461), (183, 895)),
                    (upper, (300, 515), (300, 895)), (upper, (325, 30), (325, 145)), (upper, (190, 340), (252, 340)), (upper, (236, 408), (330, 408)),
                    (upper, (236, 408), (236, 516)), (upper, (236, 516), (300, 516)), (lower, (1003, 0), (1003, 690)), (lower, (1121, 0), (1121, 350)),
                    (lower, (916, 537), (1015, 537)), (lower, (910, 673), (1140, 673)), (lower, (1115, 640), (1112, 885)), (lower, (1072, 813), (1243, 813))]:
    left.bar(where(*a), where(*b), .013)
for where, x, y, w, h in [(upper, 236, 245, 20, 11), (upper, 215, 463, 18, 10), (upper, 270, 864, 24, 12), (upper, 325, 160, 10, 16), (upper, 274, 290, 20, 12),
                          (upper, 346, 288, 18, 10), (lower, 1034, 534, 20, 12), (lower, 1115, 632, 9, 24)]:
    left.diamond(*where(x, y), w/1.2857*.0024, h/1.2857*.002, .008)
left.bar((-.592, .01), (-.592, 2.5), .016)
grille = Mesh()
grille.mirrored(left)
grille.bar(upper(412, 400), (0, .01), .018)
grille.box(-.6, .6, 0, .014, 0, .02, 'ftk')
for where, y, w, h in [(upper, 180, 9, 20), (upper, 240, 9, 14), (upper, 340, 10, 18), (upper, 410, 11, 24), (lower, 742, 22, 40)]:
    grille.diamond(0, where(412 if where is upper else 1243, y)[1], w/1.2857*.0024, h/1.2857*.002, .012)
part('grille', grille)

plain = Mesh()
for line in ([(412, 90), (250, 142), (186, 275)], [(165, 90), (462, 330)], [(412, 545), (365, 425), (252, 435), (262, 512)], [(410, 800), (328, 630), (409, 602)],
             [(250, 864), (302, 760), (182, 770)]):
    plain.ribbon([upper(*p) for p in line], .02, .002, .006)
for line in ([(1060, 88), (1122, 170), (1003, 210)], [(1243, 385), (1149, 215), (1236, 190)], [(1125, 372), (995, 540), (1130, 665), (1222, 555), (1060, 525)],
             [(990, 688), (1070, 820), (912, 800)]):
    plain.ribbon([lower(*p) for p in line], .02, .002, .006)
for a, b in [((-.59, 0), (-.59, 2.5)), ((-.41, .4), (-.41, 1.86)), ((-.6, 2.27), (0, 2.27)), ((-.6, 1.86), (0, 1.86)), ((-.6, 1.24), (0, 1.24)), ((-.6, .33), (0, .33))]:
    plain.ribbon([a, b], .018, .002)
far = Mesh()
far.mirrored(plain)
far.ribbon([(0, 0), (0, 2.1)], .02, .002)
part('grille/far', far)

# --- Stone. zela.jpg: strips at both sides of the opening, a capital of two steps on
# each, and the upper step run across between them.
W, H = .7, 2.4
lowcap = [(2.72, .05), (2.72, .065), (2.75, .065), (2.765, .085), (2.8, .09), (2.815, .115), (2.86, .125), (2.88, .15), (2.915, .15)]
upcap = [(2.915, .06), (2.955, .06), (2.965, .08), (3., .085), (3.015, .11), (3.055, .12), (3.075, .15), (3.12, .155)]
frame = Mesh()
for s in (-1, 1):
    a, b = sorted((s*W, s*(W+.34)))
    frame.box(a, b, -.16, 2.72, 0, .05, 'flr')
    frame.wrap(lowcap, a, b, bottom=True)
    frame.wrap(upcap, a+.01, b-.01)
frame.run([(y, d-.035) for y, d in upcap]+[(3.12, 0)], -W-.02, W+.02, ends=False)
part('surroundPlain', frame)
plain = Mesh()
for s in (-1, 1):
    a, b = sorted((s*W, s*(W+.34)))
    plain.box(a, b, -.16, 2.72, 0, .05, 'flr')
    plain.wrap([(2.72, .05), (2.88, .15), (2.915, .15)], a, b)
    plain.wrap([(2.94, .06), (3.09, .155), (3.12, .155)], a+.01, b-.01)
plain.run([(2.94, .02), (3.09, .12), (3.12, .12), (3.12, 0)], -W-.02, W+.02, ends=False)
part('surroundPlain/far', plain)

# Ledge that carries the cage. The lower course is set back and rounded.
part('sill', (lambda m: (m.wrap([(-.3, .12), (-.29, .2), (-.25, .27), (-.19, .31), (-.13, .33)], -.78, .78, bottom=True, top=False),
                         m.wrap([(-.13, .36), (0, .36)], -.95, .95, bottom=True), m)[-1])(Mesh()))
part('sill/far', (lambda m: (m.wrap([(-.3, .12), (-.13, .33)], -.78, .78, top=False), m.wrap([(-.13, .36), (0, .36)], -.95, .95, bottom=True), m)[-1])(Mesh()))

# catalina.jpg: narrow strips, two end stones, two long stones and a keystone, cut to a
# low arch. The arch rises 7 cm: cut the hole in the wall with a flat top.
w, top = .6, 2.55


def soffit(x):
    return top-.07*(x/w)**2


cut = Mesh()
for s in (-1, 1):
    a, b = sorted((s*w, s*(w+.17)))
    cut.box(a, b, 0, top-.07, 0, .05, 'flr')
    for stone, z in (([(.55, soffit(.55)), (w, soffit(w)), (w+.24, soffit(w)-.005), (w+.23, 2.87), (.6, 2.87)], .1),
                     ([(.115, soffit(.115)), (.33, soffit(.33)), (.55, soffit(.55)), (.6, 2.9), (.135, 2.93)], .075)):
        if s < 0:
            stone = [(-x, y) for x, y in stone][::-1]
        cut.prism(stone, -.12, z)
cut.prism([(-.115, 2.5), (.115, 2.5), (.135, 3.), (-.135, 3.)], -.12, .16)
part('surroundCut', cut)
plain = Mesh()
for s in (-1, 1):
    a, b = sorted((s*w, s*(w+.17)))
    plain.box(a, b, 0, top-.07, 0, .05, 'f')
plain.prism([(-w-.24, top-.075), (w+.24, top-.075), (w+.23, 2.87), (0, 2.93), (-w-.23, 2.87)], -.12, .085)
plain.box(-.125, .125, 2.5, 3., .08, .16, 'ftlr')
part('surroundCut/far', plain)
ledge = Mesh()
for a, b in ((-.95, -.335), (-.31, .32), (.345, .95)):
    ledge.wrap([(-.32, .13), (-.17, .14)], a+.02, b-.02, bottom=True, top=False)
    ledge.wrap([(-.17, .22), (-.03, .22), (0, .2)], a, b, bottom=True)
part('sillBlocks', ledge)
part('sillBlocks/far', (lambda m: (m.box(-.93, .93, -.32, -.17, 0, .14, 'flrb'), m.box(-.95, .95, -.17, 0, 0, .22), m)[-1])(Mesh()))

# library.jpg: plain door posts with a moulded head and foot. The lintel is the wall.
post = Mesh()
base = [(0, .1), (.33, .1), (.35, .115), (.4, .12), (.44, .1), (.46, .08), (.5, .075), (.52, .06)]
head = [(3.12, .06), (3.12, .08), (3.15, .08), (3.17, .1), (3.23, .11), (3.25, .14), (3.31, .14), (3.33, .12), (3.35, .12)]
for s in (-1, 1):
    a, b = sorted((s*.975, s*1.395))
    post.wrap(base, a-.0, b+.0, top=False)
    post.box(a+.0, b-.0, .52, 3.12, 0, .06, 'flr')
    post.wrap(head, a, b, bottom=True)
part('surroundDoor', post)
plain = Mesh()
for s in (-1, 1):
    a, b = sorted((s*.975, s*1.395))
    plain.box(a, b, 0, .46, 0, .1, 'ftlr')
    plain.box(a, b, .46, 3.12, 0, .06, 'flr')
    plain.box(a-.05, b+.05, 3.17, 3.35, 0, .13, 'ftblr')
part('surroundDoor/far', plain)


# --- Timber. One leaf of the inner shutters of zela.jpg: a low panel, a tall one and a
# low one. The moulding inside each turns round the corners.
def notched(x0, x1, y0, y1, r):
    return [*arc(x0, y0, r, 90, 0, 3), *arc(x1, y0, r, 180, 90, 3), *arc(x1, y1, r, 270, 180, 3), *arc(x0, y1, r, 0, -90, 3)]


leaf = Mesh()
leaf.box(-.35, .35, 0, 2.4, -.04, 0, 'f')
for a, b, notch in ((.06, .4, 0), (.5, 1.93, 0), (2.02, 2.34, 0)):
    leaf.panel(rect(-.3, .3, a, b), [(0, 0), (.008, .02), (.03, .02), (.042, .002)], False)
    leaf.panel(notched(-.23, .23, a+.07, b-.07, .05 if b-a < .5 else .12), [(0, .001), (.006, .012), (.016, .012), (.022, .003)], False)
part('shutter', leaf, relief=True)
plain = Mesh()
plain.box(-.35, .35, 0, 2.4, -.04, 0, 'f')
for a, b in ((.06, .4), (.5, 1.93), (2.02, 2.34)):
    plain.panel(rect(-.3, .3, a, b), [(0, 0), (.02, .02), (.04, .002)], False)
part('shutter/far', plain, relief=True)

# catalina.jpg: a narrow leaf of raised boards, with a drip strip under each long one.
leaf = Mesh()
leaf.box(-.3, .3, 0, 2.5, -.04, 0, 'f')
edge = [(0, 0), (.01, .016), (.03, .02)]
boards = [(.05, .27), (.37, .74), (.83, .99), (1.13, 1.23), (1.4, 1.5), (1.6, 1.82), (1.92, 2.42)]
for a, b in boards:
    leaf.panel(rect(-.23, .23, a, b), edge)
for y in (.31, .78, 1.33, 1.87):
    leaf.box(-.26, .26, y-.012, y+.012, 0, .035, 'ftblr')
part('shutterBars', leaf, relief=True)
plain = Mesh()
plain.box(-.3, .3, 0, 2.5, -.04, 0, 'f')
for y in (.31, .78, 1.33, 1.87):
    plain.box(-.26, .26, y-.02, y+.02, 0, .035, 'ftb')
part('shutterBars/far', plain, relief=True)
