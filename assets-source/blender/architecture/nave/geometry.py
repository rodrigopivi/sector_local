"""DCC_29. Work in aisle metres (Y up), convert to Blender Z up at the mesh boundary."""
from functools import lru_cache
from math import pi, sin, cos, ceil

import bpy
from mathutils import Matrix, Vector

cream, stone, gold, ochre = 0xfff1d7, 0xe9b478, 0xefbe69, 0xa57a47
walnut, trim, shadow, ivory = 0x492e21, 0x79513a, 0x241310, 0xfff4dc
sides = (-1, 1)
plaster, timber, tile, pipes = range(4)


class Shape:
    """A template with a local transform, shared by all identical placements."""
    def __init__(self, kind, points, faces, smooth=False, transform=None):
        self.kind, self.points, self.faces = kind, points, faces
        self.smooth = smooth
        self.transform = transform if transform is not None else Matrix.Identity(4)

    def moved(self, matrix):
        return Shape(self.kind, self.points, self.faces, self.smooth, matrix @ self.transform)

    def rotateX(self, angle):
        return self.moved(Matrix.Rotation(angle, 4, 'X'))

    def rotateY(self, angle):
        return self.moved(Matrix.Rotation(angle, 4, 'Y'))

    def rotateZ(self, angle):
        return self.moved(Matrix.Rotation(angle, 4, 'Z'))

    def scale(self, x, y, z):
        return self.moved(Matrix.Diagonal((x, y, z, 1)))

    def translate(self, x, y, z):
        return self.moved(Matrix.Translation((x, y, z)))


def grid(kind, cols, rows, point, wrap=False, tube=False, smooth=True):
    """Join a rectangular patch. Merge coincident poles and wrap closed seams."""
    vertices, faces = {}, []
    last = None
    for j in range(rows+1):
        row = []
        for i in range(cols+1):
            p = point(0 if wrap and i == cols else i/cols, 0 if tube and j == rows else j/rows)
            key = tuple(round(a, 7) for a in p)
            row.append(vertices.setdefault(key, len(vertices)))
            if i and j:
                face = tuple(dict.fromkeys((last[i-1], last[i], row[i], row[i-1])))
                if len(face) >= 3:
                    faces.append(face)
        last = row
    return Shape(kind, list(vertices), faces, smooth)


@lru_cache(None)
def cuboid(w, h, d):
    # Large faces need intermediate samples for the pools of light.
    points, faces = [], []
    for axis, (a, b, c) in enumerate(((w,h,d), (h,d,w), (d,w,h))):
        for sign in sides:
            def point(u, v):
                p = ((u-.5)*a*sign, (v-.5)*b, sign*c/2)
                return p[-axis:]+p[:-axis]
            patch = grid('Panel', ceil(a/2), ceil(b/2), point)
            faces.extend(tuple(len(points)+k for k in f) for f in patch.faces)
            points.extend(patch.points)
    return Shape('Panel', points, faces)


@lru_cache(None)
def cylinder(top, bottom, height, n, rows=1, opened=False, start=0, span=2*pi):
    def point(u, v):
        r = bottom+(top-bottom)*v
        a = start+span*u
        return r*sin(a), height*(v-.5), r*cos(a)
    shape = grid('Vault' if opened else 'Shaft', n, rows, point, span == 2*pi)
    if not opened:
        shape.faces.extend([tuple(reversed(range(n))), tuple(range(n, 2*n))])
    return shape


@lru_cache(None)
def ring(radius, section_radius, steps, segments, arc=2*pi):
    def point(u, v):
        r = radius+section_radius*cos(v*2*pi)
        return r*cos(u*arc), r*sin(u*arc), section_radius*sin(v*2*pi)
    return grid('Moulding', segments, steps, point, arc == 2*pi, True)


@lru_cache(None)
def sphere(radius, n, rows):
    def point(u, v):
        a, b = 2*pi*u, pi*(v-.5)
        return radius*sin(a)*cos(b), radius*sin(b), radius*cos(a)*cos(b)
    return grid('Bead', n, rows, point, True)


def apse():
    def point(u, v):
        a = (1-u)*pi
        r = 4.78+.09*cos(32*a)
        return r*sin(a), 9.2*(v-.5), r*cos(a)
    return grid('Fluted apse', 64, 12, point)


def section(name):
    global collection
    collection = bpy.data.collections.get(name)
    if collection is None:
        collection = bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(collection)


@lru_cache(None)
def finish(rgb):
    material = bpy.data.materials.new(f'{rgb:06x}')
    material.diffuse_color = (*[((rgb >> k & 255)/255)**2.2 for k in (16, 8, 0)], 1)
    return material


meshes = {}


def put(shape, x, y, z, color, shine=0, batch=None):
    if batch is None:
        batch = timber if color in (walnut, trim) else plaster
    # End the near vault inside the front wall. No bright ribs outside.
    limit = 11.4-z if z > 7 and y > 1 else None
    key = (shape.kind, tuple(shape.points), tuple(map(tuple, shape.transform)), limit, color, shine, batch)
    if key not in meshes:
        points = []
        for p in shape.points:
            u, v, w = shape.transform @ Vector(p)
            if limit is not None and v+y > 1:
                w = min(w, limit)
            points.append((u, -w, v))
        mesh = bpy.data.meshes.new(shape.kind)
        mesh.from_pydata(points, [], shape.faces)
        if mesh.validate():
            raise ValueError(mesh.name)
        if shape.smooth:
            for poly in mesh.polygons:
                poly.use_smooth = len(poly.vertices) <= 4
        mesh.materials.append(finish(color))
        mesh['batch'], mesh['rgb'], mesh['shine'] = batch, color, shine
        meshes[key] = mesh
    obj = bpy.data.objects.new(collection.name+' '+shape.kind, meshes[key])
    obj.location = (x, -z, y)
    collection.objects.link(obj)


def box(x, y, z, w, h, d, color, tilt=0, batch=None):
    put(cuboid(w, h, d).rotateZ(tilt), x, y, z, color, 0, batch)


def rod(x, y, z, r, h, color, top=None):
    put(cylinder(r if top is None else top, r, h, 8 if r < .1 else 12), x, y, z, color, 1.6 if color == gold else .2)


def bead(x, y, z, r, color, stretch=1, tilt=0):
    ball = sphere(r, 6, 4) if r < .13 else sphere(r, 8, 5)
    put(ball.scale(1, stretch, 1).rotateX(tilt), x, y, z, color, 1)


def arch(x, y, z, r, t, color):
    put(ring(r, t, 6, 28, pi).rotateY(pi/2), x, y, z, color, .2)


def leaf(x, y, z, size, angle, color, end=False):
    g = sphere(1, 5, 3).scale(.33*size, size, .24*size).rotateZ(angle)
    put(g.rotateY(pi/2) if end else g, x, y, z, color, .36)


def rose(x, y, z, r, color, end=False):
    for j in range(8):
        a = j*pi/4
        d = .58*r*sin(a)
        leaf(x if end else x-d, y+.58*r*cos(a), z+d if end else z, .49*r, a, color, end)
    bead(x, y, z, r*.18, gold)
