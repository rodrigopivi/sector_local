"""DCC_17. The carving of La Compañía as one relief picture, from the photograph
"Arequipa Iglesia de la Compania de Jesus" by Unukorno, 2013, CC BY 3.0.
https://commons.wikimedia.org/wiki/File:Arequipa_Iglesia_de_la_Compania_de_Jesus.jpg

Grey is height: carved ridges are light, the ground between them dark, plain stone middle grey.
The picture lies on the model's own metres: x -7 to 7, y 1.4 to 15.4.
Large light and shade are taken out, and so are the columns that stand before the fields,
a bird in flight, and everything the model does not draw as carved.

  blender --background --factory-startup --python relief.py -- ORIGINAL.jpg CHURCH.json OUT.jpg SIZE
"""
import hashlib
import json
import sys
from pathlib import Path

import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from heights import heights  # noqa: E402

source, church, target, size = sys.argv[sys.argv.index('--')+1:]
size = int(size)
if hashlib.sha256(Path(source).read_bytes()).hexdigest() != '5d63ccf966f795ddb2d41033dce744c7dc5882a1234486326acec84d9d2cbffb':
    raise ValueError('This is not the pinned photograph')
image = bpy.data.images.load(str(Path(source).resolve()))
image.colorspace_settings.name = 'Non-Color'
w, h = image.size
pixels = np.empty(w*h*4, np.float32)
image.pixels.foreach_get(pixels)
rgb = pixels.reshape(h, w, 4)[::-1, :, :3]
rgb = rgb**2.2
light = .2126*rgb[..., 0]+.7152*rgb[..., 1]+.0722*rgb[..., 2]

# Put it on the model's metres. The scale was read on the 1,280 pixel copy.
left, right, low, high = -7, 7, 1.4, 15.4
k = w/1280
xs = left+(np.arange(size)+.5)*(right-left)/size
ys = high-(np.arange(size)+.5)*(high-low)/size
read = np.interp(ys, [b for a, b in heights], [a for a, b in heights])
col, row = np.clip(k*(640+94.5*xs), 0, w-1.001), np.clip(k*(1545-94.5*read), 0, h-1.001)
c, r = col.astype(int), row.astype(int)
u, v = (col-c)[None, :], (row-r)[:, None]


def take(a):
    return (a[r][:, c]*(1-u)+a[r][:, c+1]*u)*(1-v)+(a[r+1][:, c]*(1-u)+a[r+1][:, c+1]*u)*v


light = np.log(take(light)+.02)
metre = size/(right-left)
fy, fx = np.meshgrid(np.fft.fftfreq(2*size), np.fft.rfftfreq(2*size), indexing='ij')


def smooth(a, sigma):
    """Gaussian blur, sigma in metres, mirrored at the edges."""
    b = np.pad(a, ((0, size), (0, size)), 'symmetric')
    return np.fft.irfft2(np.fft.rfft2(b)*np.exp(-2*(np.pi*sigma*metre)**2*(fx**2+fy**2)), s=b.shape)[:size, :size]


X, Y = np.meshgrid(xs, ys)
clear = np.ones((size, size))


def cover(x0, x1, y0, y1):
    clear[(X > x0) & (X < x1) & (Y > y0) & (Y < y1)] = 0


for m in (-1, 1):
    for x in (2.31, 3.04, 4.84, 5.51):
        cover(m*x-.3, m*x+.3, 1.4, 5.05)
    for x in (2.17, 2.8):
        cover(m*x-.27, m*x+.27, 6.9, 10.45)
# Averages leave the covered places out, so that no bright edge remains beside a column.
part = np.maximum(smooth(clear, .16), 1e-3)
mean = smooth(light*clear, .16)/part
flat = (light-mean)*clear
spread = np.sqrt(smooth(flat**2, .3)/np.maximum(smooth(clear, .3), 1e-3))
flat = np.clip(flat/(spread+.12), -2.2, 2.2)
# Steep sun: ridges catch it and the ground lies in shade. Fine grain is noise, not carving.
height = .75*smooth(flat, .006)+.25*smooth(flat, .03)
soft = np.clip(smooth(clear, .02)*2-1, 0, 1)

# Keep the carved fields that face the street, and a few pixels round them.
used = np.zeros((size, size), bool)
for name, p in json.loads(Path(church).read_text())['parts'].items():
    if p['material'] != 'field' or name == 'yard-field':
        continue
    points = np.array(p['position']).reshape(-1, 3)/1000
    for a, b, d in points[np.array(p['index']).reshape(-1, 3)]:
        area = (b[0]-a[0])*(d[1]-a[1])-(b[1]-a[1])*(d[0]-a[0])
        if area < 1e-5:
            continue
        x0, x1 = np.searchsorted(xs, [min(a[0], b[0], d[0]), max(a[0], b[0], d[0])])
        y1, y0 = size-np.searchsorted(ys[::-1], [min(a[1], b[1], d[1]), max(a[1], b[1], d[1])])
        cut = np.s_[y0:y1, x0:x1]
        side = [(q[0]-o[0])*(Y[cut]-o[1])-(q[1]-o[1])*(X[cut]-o[0]) for o, q in ((a, b), (b, d), (d, a))]
        used[cut] |= (side[0] >= 0) & (side[1] >= 0) & (side[2] >= 0)
used = np.clip(smooth(used.astype(float), .03)*6, 0, 1)
# The photograph ends 6.77 m from the axis.
used *= np.clip((6.74-np.abs(X))/.08, 0, 1)
# A bird crosses the frieze left of the bracket. Use the same place on the right.
bird = np.exp(-(((X+.83)/.2)**2+((Y-5.67)/.15)**2)**2)
height = height*(1-bird)+height[:, ::-1]*bird
grey = np.clip(.5+.23*height*soft*used, 0, 1)

out = bpy.data.images.new('relief', size, size, alpha=False)
out.colorspace_settings.name = 'Non-Color'
full = np.ones((size, size, 4), np.float32)
full[..., :3] = grey[::-1, :, None]
out.pixels.foreach_set(full.ravel())
scene = bpy.context.scene
scene.render.image_settings.file_format = 'JPEG' if target.endswith('.jpg') else 'PNG'
scene.render.image_settings.color_mode = 'BW'
scene.render.image_settings.quality = 86
scene.view_settings.view_transform = 'Raw'
out.save_render(str(Path(target).resolve()), scene=scene)
print('relief', size, 'mean', round(float(grey.mean()), 4))
