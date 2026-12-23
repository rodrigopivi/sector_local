"""DCC_14. Parts of the long timber balcony in references/mercaderes/timber.jpg.

Original geometry. The photograph is by Pitxiquin (CC BY-SA 4.0) and is not used
as a texture. Sizes are read off it by eye, with the door frames as the scale.

Metres. x runs along the wall, y is up, z points into the street. The parts:

  foot, cap   stepped mouldings of a post, 27 cm and 24 cm high
  shaft       fluted post, 1 m high, to be stretched
  baluster    iron bar with three knops, 1 m high
  rib         one upright of the board under the balusters, 1 m high
  rail, skirt, eaves, ceiling   mouldings 1 m long, to be stretched
  scallop     one tooth of the pale board under the eaves, 32 cm wide
  tile        one tile at the edge of the roof, 20 cm wide

Run by tools/blender/kit/build.mjs. Writes parts.json in the folder given.
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from shared import moulding, part, turned, write  # noqa: E402


def cut(name, outline, thick):
    """Flat board with a cut edge, counter-clockwise from the street."""
    n = len(outline)
    points = [(x, y, thick) for x, y in outline]+[(x, y, 0) for x, y in outline]
    # The back lies against the eaves. The top and the two ends touch the next board.
    faces = [list(range(n))]
    faces += [[i, i+n, i+1+n, i+1] for i in range(n-1)
              if not (outline[i][1] == outline[i+1][1] == 0) and outline[i][0] != outline[i+1][0]]
    part(name, points, faces)


square = math.pi/4
turned('foot', [(0, .085), (.11, .085), (.12, .1), (.14, .1), (.152, .084), (.17, .096), (.19, .096),
                (.202, .08), (.222, .089), (.245, .089), (.27, .065)], 4, square)
turned('cap', [(0, .065), (.022, .078), (.042, .078), (.056, .084), (.078, .084), (.09, .091), (.112, .091), (.124, .07),
               (.24, .07)], 4, square)
# Two shallow flutes in each face of the shaft.
half, flute = .065, .012
side = [(-half, half), (-.045, half), (-.034, half-flute), (-.016, half-flute), (-.007, half),
        (.007, half), (.016, half-flute), (.034, half-flute), (.045, half)]
ring = []
for turn in range(4):
    c, s = round(math.cos(turn*math.pi/2)), round(math.sin(turn*math.pi/2))
    ring += [(x*c+z*s, z*c-x*s) for x, z in side]
count = len(ring)
part('shaft', [(x, y, z) for y in (0, 1) for x, z in ring],
     [[i, (i+1) % count, count+(i+1) % count, count+i] for i in range(count)])
turned('baluster', [(0, .009), (.4, .009), (.425, .019), (.45, .01), (.48, .024), (.51, .01), (.535, .019), (.56, .009),
                    (1, .009)], 3, 0, True)
part('rib', [(x, y, z) for y in (0, 1) for x, z in [(-.0275, 0), (-.017, .018), (.017, .018), (.0275, 0)]],
     [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6]])
# Rounded hand rail on a narrower dark strip, from above the back to below.
moulding('rail', [(.0, -.03), (.0, .03), (.035, .03), (.035, .05), (.06, .06), (.085, .05), (.095, .02), (.095, -.02),
                  (.085, -.05), (.035, -.05), (.035, -.03), (0, -.03)])
# From the underside of the floor up: a deep board, a moulding, a narrow board and its cap.
moulding('skirt', [(0, -.04), (0, 0), (.25, .03), (.25, .05), (.27, .062), (.29, .05), (.3, .05), (.43, .055),
                   (.43, .08), (.455, .08), (.46, 0)])
moulding('eaves', [(0, -.04), (0, 0), (.05, .012), (.05, .035), (.09, .06), (.13, .07), (.13, .1), (.17, .1), (.17, -.04)])
moulding('ceiling', [p for i in range(9) for p in ((0, .13*i), (0, .13*i+.118), (.012, .118+.13*i), (.012, .13*i+.13))])
# One large tooth between two small ones, hanging from a straight board.
drop = [(.0, -.095), (.02, -.075), (.045, -.105), (.066, -.142), (.09, -.13), (.118, -.185), (.16, -.212)]
drop += [(.32-x, y) for x, y in reversed(drop[:-1])]
cut('scallop', drop+[(.32, 0), (0, 0)], .022)
arch = [(.1*math.cos(math.pi*i/4), .062*math.sin(math.pi*i/4)) for i in range(5)]
part('tile', [(x, y, z) for z in (0, .5) for x, y in arch]+[(0, 0, .5)],
     [[i, i+1, i+6, i+5] for i in range(4)]+[[10, i+5, i+6] for i in range(4)])

write()
