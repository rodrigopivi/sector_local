"""Original periodic portal studies. Run only with the DCC_01 Blender pin."""
from pathlib import Path
import json
import sys

import bpy
import numpy as np

out = Path(sys.argv[sys.argv.index("--") + 1])
N = 512
seed = 33
rng = np.random.default_rng(seed)


def noise(width, height):
    # Periodic, bilinearly interpolated seeded fields.
    values = rng.standard_normal((height, width))
    def interp(a, count, axis):
        coord = np.arange(N) * count / N
        i = coord.astype(int)
        t = coord - i
        if axis == 0:
            t = t[:, None]
        return a.take(i, axis) * (1-t) + a.take((i+1) % count, axis) * t
    return interp(interp(values, height, 0), width, 1)


def surfaces():
    v, u = np.mgrid[:N, :N] / N
    fine = noise(512, 512)
    grain = noise(170, 170)
    broad = noise(12, 12)
    # Two .79 m blocks by two .41 m courses. Relief in metres.
    x = (2*u + .5*np.floor(2*v)) % 1 - .5
    y = (2*v) % 1 - .5
    d = np.minimum((.5-abs(x))*.79, (.5-abs(y))*.41)
    joint = np.clip(1-d/.014, 0, 1)**2
    r = np.hypot(x*.79, y*.41)
    petals = np.cos(8*np.arctan2(y*.41, x*.79))
    mask = (v < .5) & (u < .5)
    carving = mask * (.009*np.exp(-((r-.14)/.009)**2)
                      + .016*np.exp(-((r-.073-.028*petals)/.023)**2)
                      + .014*np.exp(-(r/.026)**2))
    pore = np.maximum(0, -grain-.92)
    yield ('sillar', 1.58, .82, carving-.009*joint-.0018*pore+.00042*fine+.0007*grain,
           [227, 213, 191], 1+.036*broad+.034*fine+.027*grain-.10*pore-.15*joint,
           .83+.043*fine, 0)
    warp = .003*noise(7, 5)+.008*noise(3, 3)
    # Periodic oval knots bend the grain as it grows around the centre.
    knot = np.zeros_like(u)
    for cx, cy in [(.17, .28), (.61, .83), (.8, .41)]:
        a, b = (u-cx+.5) % 1-.5, (v-cy+.5) % 1-.5
        radius = np.hypot(a, b*1.1)
        warp += .68*a*np.exp(-(radius/.063)**2)
        knot += np.exp(-(radius/.022)**2)*(1+.44*np.cos(radius*530))
    fibers = np.sin(2*np.pi*67*(u+warp))
    lines = noise(127, 5)+.4*fibers+.27*noise(210, 21)
    yield ('timber', .72, 1.44, .00047*lines+.00013*fine,
           [137, 76, 47], 1+.058*lines+.046*broad+.023*fine-.34*knot, .59-.038*lines, 0)
    hammered = noise(32, 32)+.38*noise(83, 83)
    yield ('iron', .32, .32, .00018*hammered+.000035*fine,
           [66, 62, 57], 1+.08*hammered+.06*fine, .46+.055*hammered, .87)


def grid(z, width, height, pad=0):
    n = len(z)
    i = np.arange(-pad, n+pad+1)
    x, y = np.meshgrid(i*width/n, i*height/n)
    xyz = np.stack([x, y, np.pad(z, (pad, pad+1), mode='wrap')], axis=-1).astype('f')
    n += 2*pad
    idx = np.arange((n+1)**2).reshape(n+1, n+1)[:-1, :-1].ravel()
    faces = (idx[:, None] + [0, 1, n+2, n+1]).astype('i')
    mesh = bpy.data.meshes.new('relief')
    mesh.vertices.add(x.size)
    mesh.vertices.foreach_set('co', xyz.ravel())
    mesh.loops.add(faces.size)
    mesh.loops.foreach_set('vertex_index', faces.ravel())
    mesh.polygons.add(len(faces))
    mesh.polygons.foreach_set('loop_start', np.arange(0, faces.size, 4, dtype='i'))
    if pad:
        mesh.polygons.foreach_set('use_smooth', np.ones(len(faces), dtype=bool))
    mesh.update()
    obj = bpy.data.objects.new('surface', mesh)
    bpy.context.collection.objects.link(obj)
    obj.select_set(True)
    return obj


def bake(name, width, height, z):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 1
    scene.cycles.device = 'CPU'
    grid(z, width, height, pad=16)
    low = grid(np.zeros((1, 1)), width, height)
    bpy.context.view_layer.objects.active = low
    uv = low.data.uv_layers.new()
    for loop, coord in zip(uv.data, [(0, 0), (1, 0), (1, 1), (0, 1)]):
        loop.uv = coord
    low.data.calc_tangents()
    if any(loop.bitangent_sign != 1 for loop in low.data.loops):
        raise ValueError('mirrored UV')
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    low.data.materials.append(mat)
    node = mat.node_tree.nodes.new('ShaderNodeTexImage')
    mat.node_tree.nodes.active = node
    img = bpy.data.images.new(name, N, N, float_buffer=True)
    img.colorspace_settings.name = 'Non-Color'
    node.image = img
    bpy.ops.object.bake(type='NORMAL', normal_space='TANGENT', use_selected_to_active=True,
                        cage_extrusion=.045, max_ray_distance=.09, margin=16)
    pixels = np.empty(N*N*4, dtype='f')
    img.pixels.foreach_get(pixels)
    normals = pixels.reshape(N, N, 4)[:, :, :3]*2-1
    # Compare against the average slope of the four corners of each source quad.
    right, up = np.roll(z, -1, 1), np.roll(z, -1, 0)
    corner = np.roll(right, -1, 0)
    dx = (right+corner-up-z)*N/(2*width)
    dy = (up+corner-right-z)*N/(2*height)
    corr = [float(np.corrcoef(-s.ravel(), normals[:, :, k].ravel())[0, 1])
            for k, s in enumerate([dx, dy])]
    if not np.isfinite(normals).all() or normals[:, :, 2].min() <= 0 or min(corr) < .55:
        raise ValueError((name, corr, normals[:, :, 2].min()))
    return normals, corr


for name, w, h, z, pigment, color, roughness, metal in surfaces():
    normals, corr = bake(name, w, h, z)
    # Save linear albedo, signed normals and packed scalar data, bottom row first.
    srgb = np.clip(color[:, :, None]*pigment, 0, 255)/255
    albedo = np.where(srgb <= .04045, srgb/12.92, ((srgb+.055)/1.055)**2.4)
    orm = np.stack([np.ones_like(z), roughness.clip(.08, 1), np.full_like(z, metal)], axis=-1)
    for kind, data in [('color', albedo), ('normal', normals), ('orm', orm)]:
        data.astype('<f4').tofile(out / f'{name}-{kind}.f32')
    (out / f'{name}.json').write_text(json.dumps(dict(width=w, height=h, seed=seed, n=N, padding=16, corr=corr)))
