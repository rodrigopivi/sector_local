"""Clothing, hair, shoe, hat and body-skin atlas for residents (ART_14).

One 2048 x 2048 RGBA texture in 512 slots. Clothing and hair are reduced to
luminance so each resident tints them through vertex colours; shoes and the
hat keep their colours. MakeHuman logos on the T-shirts are painted out.
"""
import glob, os
import numpy as np
import cv2
from PIL import Image

SIZE, SLOT = 2048, 512
# Outfits whose shirts carry the MakeHuman logo or lettering.
LOGOS = {'male_casualsuit02', 'male_casualsuit04', 'female_casualsuit01', 'female_casualsuit02', 'male_casualsuit06'}

def layout(outfits, hair, shoes, hats):
    """Pixel rectangle [x, y, w, h] for every asset (and 'skin')."""
    rects, n = {}, 0
    def big():
        nonlocal n
        x, y = (n % 4) * SLOT, (n // 4) * SLOT; n += 1
        return x, y
    for name in outfits: rects[name] = [*big(), SLOT, SLOT]
    small = hair + hats + ['skin']
    for i in range(0, len(small), 4):
        x, y = big()
        for j, name in enumerate(small[i:i + 4]):
            rects[name] = [x + (j % 2) * 256, y + (j // 2) * 256, 256, 256]
    for i in range(0, len(shoes), 4):
        x, y = big()
        for j, name in enumerate(shoes[i:i + 4]):
            rects[name] = [x + (j % 2) * 256, y + (j // 2) * 256, 256, 256]
    assert n <= (SIZE // SLOT) ** 2, n
    return rects

def to_atlas(uv, rect):
    """Asset uv (v up) to atlas uv (v up, image flipped on upload)."""
    x, y, w, h = rect
    return np.stack([(x + uv[:, 0] * w) / SIZE, 1 - (y + (1 - uv[:, 1]) * h) / SIZE], 1)

def diffuse(folder):
    files = [f for f in glob.glob(os.path.join(folder, '*diffuse*.png'))]
    return Image.open(files[0]).convert('RGBA')

def paint_out_logo(rgb):
    """Inpaint pixels whose chroma or brightness departs from the local cloth colour."""
    small = cv2.resize(rgb, (1024, 1024), interpolation=cv2.INTER_AREA)
    lab = cv2.cvtColor(small, cv2.COLOR_RGB2LAB).astype(np.float32)
    med = cv2.medianBlur(cv2.cvtColor(small, cv2.COLOR_RGB2LAB), 61).astype(np.float32)
    chroma = np.hypot(lab[..., 1] - med[..., 1], lab[..., 2] - med[..., 2])
    light = np.abs(lab[..., 0] - med[..., 0])
    mask = ((chroma > 14) | (light > 40)).astype(np.uint8) * 255
    mask = cv2.dilate(mask, np.ones((7, 7), np.uint8))
    fixed = cv2.inpaint(small, mask, 9, cv2.INPAINT_TELEA)
    return cv2.resize(fixed, rgb.shape[1::-1], interpolation=cv2.INTER_CUBIC), mask

def build(sys_dir, assets, rects, skin_png, out_path, debug_dir=None):
    atlas = np.zeros((SIZE, SIZE, 4), np.uint8); atlas[..., 3] = 255
    lum_of = {}
    for a in assets:
        name, kind = a['name'], a['kind']
        if name not in rects: continue
        x, y, w, h = rects[name]
        img = np.array(diffuse(a['dir']))
        rgb, alpha = img[..., :3], img[..., 3]
        if name in LOGOS:
            rgb, mask = paint_out_logo(rgb)
            if debug_dir: Image.fromarray(mask).save(os.path.join(debug_dir, name + '-logo-mask.png'))
        if kind in ('outfit', 'hair'):
            l = (rgb.astype(np.float32) @ [.2126, .7152, .0722])
            rgb = np.repeat(np.clip(l, 0, 255)[..., None], 3, 2).astype(np.uint8)
        tile = cv2.resize(np.dstack([rgb, alpha]), (w, h), interpolation=cv2.INTER_AREA)
        if kind != 'hair': tile[..., 3] = 255
        atlas[y:y + h, x:x + w] = tile
    x, y, w, h = rects['skin']
    skin = np.array(Image.open(skin_png).convert('RGB'))
    atlas[y:y + h, x:x + w, :3] = cv2.resize(skin, (w, h), interpolation=cv2.INTER_AREA)
    # Two free quarters in the last shoe slot. Project in rest space on
    # the selected garments so the pattern stretches with the skeleton.
    assert rects['shoes06'] == [1792, 1536, 256, 256]
    y, x = np.mgrid[:256, :256]
    for start, pattern in [(1536, ((y % 34 < 5) | (y % 34 == 9))),
                           (1792, (np.abs(x % 20 - 10) + np.abs(y % 20 - 10) < 7))]:
        weave = np.where(pattern, 232, 118) + 7*((x+y)%2)
        atlas[1792:, start:start+256, :3] = weave[..., None]
    return atlas

def normalise(atlas, rect, uv, target=.55):
    """Scale a greyscale tile so its mean at the asset's vertices is target."""
    x, y, w, h = rect
    m = mean_at(atlas, uv).mean()
    tile = atlas[y:y + h, x:x + w, :3].astype(np.float32) * (target / max(m, 1e-3))
    atlas[y:y + h, x:x + w, :3] = np.clip(tile, 0, 255).astype(np.uint8)

def save(atlas, out_path):
    Image.fromarray(atlas).save(out_path, 'WEBP', quality=88, method=6)

def mean_at(atlas, uv, weights=None):
    """Mean colour (0-1) of the atlas at atlas uv points."""
    px = np.clip((uv[:, 0] * SIZE).astype(int), 0, SIZE - 1)
    py = np.clip(((1 - uv[:, 1]) * SIZE).astype(int), 0, SIZE - 1)
    return atlas[py, px, :3].astype(np.float64).mean(0) / 255
