"""DCC_15. Parts of two ordinary stone doorways, after the photographs in references/doorways.

  a   cruz-verde.jpg      raised panels
  b   san-francisco.jpg   three square panels with corner rosettes

Original geometry. Both photographs are by Pitxiquin (CC BY-SA 4.0) and are not
used as textures. Sizes are read off them, with a door 2 m wide as the scale.
The people in the second one agree with it.

  leafA, leafB   one leaf, 1 m wide and 3.1 m high, x from the middle, to be stretched
  guardL, guardR sloped stones at the feet of the two jambs

Run by tools/blender/kit/build.mjs.
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from shared import part, write  # noqa: E402


class Relief:
    """Faces collected on one board."""
    def __init__(self):
        self.points, self.faces = [], []

    def add(self, points, faces):
        n = len(self.points)
        self.points += points
        self.faces += [[i+n for i in f] for f in faces]

    def panel(self, x0, x1, y0, y1, steps, fill=True):
        """Nested rectangles (inset, z). Fill closes the innermost."""
        points = [p for d, z in steps for p in [(x0+d, y0+d, z), (x1-d, y0+d, z), (x1-d, y1-d, z), (x0+d, y1-d, z)]]
        faces = [[4*k+i, 4*k+(i+1) % 4, 4*k+4+(i+1) % 4, 4*k+4+i] for k in range(len(steps)-1) for i in range(4)]
        self.add(points, faces+([[len(points)-4+i for i in range(4)]] if fill else []))

    def rosette(self, x, y, r):
        ring = [(math.cos(math.pi*i/3), math.sin(math.pi*i/3)) for i in range(6)]
        points = [(x+r*q*c, y+r*q*s, z) for q, z in [(1, 0), (.8, .022)] for c, s in ring]+[(x, y, .01)]
        self.add(points, [[i, (i+1) % 6, 6+(i+1) % 6, 6+i] for i in range(6)]+[[6+i, 6+(i+1) % 6, 12] for i in range(6)])


raised = [(0, 0), (.008, .014), (.022, .014), (.03, .002), (.085, .024)]
leaf = Relief()
leaf.panel(-.5, .5, 0, 3.1, [(0, 0)])
for x0, x1 in [(-.39, -.05), (.04, .39)]:
    leaf.panel(x0, x1, 2.28, 2.96, raised)
    for y0, y1 in [(.38, 1.1), (1.26, 1.95)]:
        leaf.panel(x0+.03 if x0 < 0 else x0, x1 if x0 < 0 else x1-.03, y0, y1, raised)
# The four lower panels stand inside one moulded frame.
leaf.panel(-.42, .42, .2, 2.12, [(0, 0), (.012, .02), (.03, .02), (.042, 0)], False)
part('leafA', leaf.points, leaf.faces)

leaf = Relief()
leaf.panel(-.5, .5, 0, 3.1, [(0, 0)])
for y0, y1 in [(.2, 1), (1.08, 1.84), (2.07, 2.88)]:
    leaf.panel(-.3, .3, y0+.03, y1-.03, [(0, 0), (.02, .016), (.05, .016), (.07, 0)], False)
    leaf.panel(-.18, .18, y0+.17, y1-.17, [(0, 0), (.012, .018), (.05, .024)])
    for y in (y0, y1):
        # Reeded rail between two rosettes.
        for d in (-.026, .004):
            leaf.panel(-.26, .26, y+d, y+d+.022, [(0, 0), (.008, .016)])
        for x in (-.33, .33):
            leaf.rosette(x, y, .06)
part('leafB', leaf.points, leaf.faces)

# A low stone that keeps wheels off the jamb. It leans back into the opening.
stone = [(0, 0, .06), (.2, 0, .02), (.2, 0, -.3), (0, .3, .035), (.06, .3, .02), (.06, .3, -.3), (0, .3, -.3)]
sides = [[0, 1, 4, 3], [1, 2, 5, 4], [3, 4, 5, 6]]
part('guardL', stone, sides)
part('guardR', [(-x, y, z) for x, y, z in stone], [f[::-1] for f in sides])
write()
