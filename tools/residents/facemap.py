"""Project the generated face photographs onto the MakeHuman head (ART_14).

1. Render the mean head from the front with a MakeHuman CC0 skin and find its
   478 MediaPipe landmarks. 2. Find the same landmarks on each photograph.
3. A smoothed thin-plate spline maps head x, y (metres) to photo pixels.
4. Every texel of the face tile looks up its point on the head, then the
   photograph, weighted by how squarely that point faces forward and whether
   it lies inside the face outline. Elsewhere the tile takes the photo's skin
   tone. The eyes use the same mapping, so the photo's eyes show between the lids.
"""
import json, os
import numpy as np
import cv2
from PIL import Image

OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149,
        150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109]
CHEEKS = [50, 280, 205, 425, 101, 330]
ATLAS, COLS, ROWS = 2048, 7, 6
TILE_W, TILE_H = ATLAS // COLS, ATLAS // ROWS

_landmarker = None
def landmarks(rgb, model):
    """478 landmarks in pixels, or None."""
    global _landmarker
    import mediapipe as mp
    from mediapipe.tasks.python import vision, BaseOptions
    if _landmarker is None:
        _landmarker = vision.FaceLandmarker.create_from_options(
            vision.FaceLandmarkerOptions(base_options=BaseOptions(model_asset_path=model), num_faces=1))
    r = _landmarker.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=np.ascontiguousarray(rgb)))
    if not r.face_landmarks: return None
    h, w = rgb.shape[:2]
    return np.array([[p.x * w, p.y * h] for p in r.face_landmarks[0]])

def raster(px, tris, attrs, w, h, depth=None):
    """Barycentric rasteriser: px (N, 2) pixel coords, attrs (N, C). Returns image and coverage."""
    out = np.zeros((h, w, attrs.shape[1])); cover = np.zeros((h, w), bool)
    zbuf = np.full((h, w), np.inf)
    for t in tris:
        p = px[t]
        x0, y0 = np.floor(p.min(0)).astype(int); x1, y1 = np.ceil(p.max(0)).astype(int)
        x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, w - 1), min(y1, h - 1)
        if x1 < x0 or y1 < y0: continue
        ys, xs = np.mgrid[y0:y1 + 1, x0:x1 + 1]
        q = np.stack([xs + .5, ys + .5], -1).reshape(-1, 2)
        a, b, c = p
        d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(d) < 1e-12: continue
        l0 = ((b[1] - c[1]) * (q[:, 0] - c[0]) + (c[0] - b[0]) * (q[:, 1] - c[1])) / d
        l1 = ((c[1] - a[1]) * (q[:, 0] - c[0]) + (a[0] - c[0]) * (q[:, 1] - c[1])) / d
        l2 = 1 - l0 - l1
        inside = (l0 >= -1e-4) & (l1 >= -1e-4) & (l2 >= -1e-4)
        if not inside.any(): continue
        L = np.stack([l0, l1, l2], 1)[inside]; qx = q[inside, 0].astype(int); qy = q[inside, 1].astype(int)
        z = L @ depth[t] if depth is not None else np.zeros(len(L))
        closer = z < zbuf[qy, qx]
        qx, qy, L, z = qx[closer], qy[closer], L[closer], z[closer]
        zbuf[qy, qx] = z
        out[qy, qx] = L @ attrs[t]; cover[qy, qx] = True
    if depth is not None: raster.zbuf = zbuf
    return out, cover

class Spline:
    """Thin-plate spline from 2-D points to 2-D points, with smoothing."""
    def __init__(self, src, dst, smooth):
        self.src = src; n = len(src)
        K = self.kernel(src, src) + smooth * np.eye(n)
        P = np.hstack([np.ones((n, 1)), src])
        A = np.zeros((n + 3, n + 3)); A[:n, :n] = K; A[:n, n:] = P; A[n:, :n] = P.T
        b = np.zeros((n + 3, 2)); b[:n] = dst
        self.coef = np.linalg.solve(A, b)
    @staticmethod
    def kernel(a, b):
        r2 = ((a[:, None] - b[None]) ** 2).sum(-1)
        return np.where(r2 > 0, r2 * np.log(r2 + 1e-20), 0)
    def __call__(self, p):
        n = len(self.src)
        return self.kernel(p, self.src) @ self.coef[:n] + np.hstack([np.ones((len(p), 1)), p]) @ self.coef[n:]

def render_head(parts, size=768):
    """Front orthographic render of textured parts [(points, tris, uv, image)]; the face looks toward -Z."""
    xy = np.vstack([p[0][:, :2] for p in parts[:1]])
    lo, hi = xy.min(0), xy.max(0); c = (lo + hi) / 2; half = (hi - lo).max() / 2 * 1.08
    to_px = lambda p: np.stack([size - ((p[:, 0] - c[0]) / half * size / 2 + size / 2), (c[1] - p[:, 1]) / half * size / 2 + size / 2], 1)
    from_px = lambda q: np.stack([c[0] - (q[:, 0] - size / 2) / (size / 2) * half, c[1] - (q[:, 1] - size / 2) / (size / 2) * half], 1)
    img = np.full((size, size, 3), 150.0); z = np.full((size, size), np.inf)
    for points, tris, uv, skin in parts:
        th, tw = skin.shape[:2]
        tex, cover = raster(to_px(points), tris, uv, size, size, depth=points[:, 2])
        nearer = cover & (raster.zbuf < z)
        sx = np.clip((tex[..., 0] * tw).astype(int), 0, tw - 1); sy = np.clip(((1 - tex[..., 1]) * th).astype(int), 0, th - 1)
        img[nearer] = skin[sy, sx][nearer]; z[nearer] = raster.zbuf[nearer]
    return img.astype(np.uint8), to_px, from_px

def bilinear(img, x, y):
    x0 = np.floor(x).astype(int); y0 = np.floor(y).astype(int); fx = (x - x0)[:, None]; fy = (y - y0)[:, None]
    x1 = np.minimum(x0 + 1, img.shape[1] - 1); y1 = np.minimum(y0 + 1, img.shape[0] - 1)
    return (img[y0, x0] * (1 - fx) * (1 - fy) + img[y0, x1] * fx * (1 - fy) + img[y1, x0] * (1 - fx) * fy + img[y1, x1] * fx * fy)

def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def bake_tile(photo, marks, mh_marks, head, eyes, debug=None):
    """One face tile (TILE_H x TILE_W RGB) and the photo's skin tone."""
    spline = Spline(mh_marks, marks, smooth=1e-6)
    s = 2; W, H = TILE_W * s, TILE_H * s
    # Photo skin tone from cheek patches.
    patches = []
    for i in CHEEKS:
        x, y = marks[i].astype(int)
        patches.append(photo[max(0, y - 6):y + 6, max(0, x - 6):x + 6].reshape(-1, 3))
    tone = np.median(np.concatenate(patches), 0)
    # The cheeks catch the most light; the jaw, temples and neck run darker.
    tone = tone * .93
    oval = np.zeros(photo.shape[:2], np.uint8)
    cv2.fillPoly(oval, [marks[OVAL].astype(np.int32)], 255)
    face_w = np.ptp(marks[OVAL][:, 0])
    oval = cv2.erode(oval, np.ones((int(face_w * .07) | 1,) * 2, np.uint8))
    # Well inside the outline every surface takes the photo whatever its
    # angle (eyelid rims, nostrils); towards the outline only forward faces do.
    core = cv2.erode(oval, np.ones((int(face_w * .2) | 1,) * 2, np.uint8))
    core = cv2.GaussianBlur(core.astype(np.float32) / 255, (0, 0), face_w * .04)
    oval = cv2.GaussianBlur(oval.astype(np.float32) / 255, (0, 0), face_w * .03)
    tile = np.zeros((H, W, 3)); weight = np.zeros((H, W)); covered = np.zeros((H, W), bool)
    # Forward-facing skin first, then the eyeballs, then the remaining skin
    # (lid rims, nostrils), which share uv with them.
    a, b, c = (head['points'][head['tris'][:, k]] for k in range(3))
    facing = np.cross(b - a, c - a)[:, 2] < -.35 * np.linalg.norm(np.cross(b - a, c - a), axis=1)
    order = [dict(head, tris=head['tris'][facing]), eyes, dict(head, tris=head['tris'][~facing])]
    for part in order:
        px = np.stack([part['uv'][:, 0] * W, (1 - part['uv'][:, 1]) * H], 1)
        attrs = np.hstack([part['points'], part['normals']])
        # Several surfaces share uv (lips and the mouth interior): keep the outermost.
        radius = np.hypot(part['points'][:, 0], part['points'][:, 2] - part['points'][:, 2].mean())
        img, cover = raster(px, part['tris'], attrs, W, H, depth=-radius)
        cover &= ~covered
        p = img[cover]
        q = spline(p[:, :2])
        qx = np.clip(q[:, 0], 0, photo.shape[1] - 1.001); qy = np.clip(q[:, 1], 0, photo.shape[0] - 1.001)
        colour = bilinear(photo.astype(np.float32), qx, qy)
        front = smoothstep(.2, .55, -p[:, 5] / np.maximum(1e-6, np.linalg.norm(p[:, 3:6], axis=1)))
        inside = bilinear(oval[..., None], qx, qy)[:, 0]
        centre = bilinear(core[..., None], qx, qy)[:, 0]
        # The override is for eyelid rims and nostrils, near the middle of the face.
        centre = centre * (np.abs(p[:, 0]) < .045)
        w = np.maximum(front, centre) * inside if part is not eyes else np.ones(len(p))
        tile[cover] = colour; weight[cover] = w; covered |= cover
        if debug and part is order[0] and os.environ.get('FACEDEBUG'):
            xy = np.zeros((H, W, 3)); xy[cover, 0] = (p[:, 0] + .1) / .2 * 255; xy[cover, 1] = (p[:, 1] - p[:, 1].min()) / np.ptp(p[:, 1]) * 255
            Image.fromarray(xy.clip(0, 255).astype(np.uint8)).save(debug.replace('.png', '-xy.png'))
            dots = photo.copy()
            for (a, b) in q[::50].astype(int): cv2.circle(dots, (a, b), 2, (0, 255, 0), -1)
            for (a, b) in marks.astype(int): cv2.circle(dots, (a, b), 2, (255, 0, 0), -1)
            Image.fromarray(dots).save(debug.replace('.png', '-dots.png'))
            print('mh marks range', mh_marks.min(0), mh_marks.max(0), 'head x range', p[:, 0].min(), p[:, 0].max(), 'y', p[:, 1].min(), p[:, 1].max())
    # Skin elsewhere: the photo's tone with fine mottling from its cheeks.
    rng = np.random.default_rng(int(tone.sum()))
    noise = cv2.GaussianBlur(rng.normal(0, 1, (H, W)).astype(np.float32), (0, 0), 1.2)
    fill = tone[None, None] * (1 + .035 * noise[..., None])
    out = fill * (1 - weight[..., None]) + tile * weight[..., None]
    out = cv2.resize(out.astype(np.float32), (TILE_W, TILE_H), interpolation=cv2.INTER_AREA)
    if debug: Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save(debug)
    return np.clip(out, 0, 255).astype(np.uint8), tone

def tile_rect(i):
    c, r = i % COLS, i // COLS
    return dict(u=c * TILE_W / ATLAS, v=1 - (r + 1) * TILE_H / ATLAS, w=TILE_W / ATLAS, h=TILE_H / ATLAS), (c * TILE_W, r * TILE_H)

def build(faces_dir, model, head, eyes, render, out_path, debug_dir):
    """head/eyes: dicts of points, normals, uv (tile-local, v up), tris. render: mean head with MakeHuman uv and skin."""
    img, to_px, from_px = render_head(render)
    if debug_dir: Image.fromarray(img).save(os.path.join(debug_dir, 'mh-front.png'))
    mh_px = landmarks(img, model)
    if mh_px is None: raise RuntimeError('no landmarks on the MakeHuman render')
    mh_marks = from_px(mh_px)
    meta = json.load(open(os.path.join(faces_dir, 'faces.json')))
    atlas = np.zeros((ATLAS, ATLAS, 3), np.uint8)
    faces = []
    for key in sorted(meta):
        photo = np.array(Image.open(os.path.join(faces_dir, key + '.png')).convert('RGB'))
        marks = landmarks(photo, model)
        if marks is None:
            print('no face found in', key); continue
        i = len(faces)
        tile, tone = bake_tile(photo, marks, mh_marks, head, eyes,
                               os.path.join(debug_dir, f'tile-{key}.png') if debug_dir else None)
        rect, (x, y) = tile_rect(i)
        atlas[y:y + TILE_H, x:x + TILE_W] = tile
        m = meta[key]
        faces.append(dict(id=key, sex=m['sex'], age=m['age'], ancestry=m['ancestry'], tone=(tone / 255).round(4).tolist(),
                          tile=rect))
    Image.fromarray(atlas).save(out_path, 'WEBP', quality=90, method=6)
    return faces
