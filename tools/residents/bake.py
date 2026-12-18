"""Bake the resident body model, clothing, hair and atlases (ART_14).

Inputs are MakeHuman 1.1 CC0 assets and the generated faces from faces.py:

  git clone --depth 1 --filter=blob:none --sparse https://github.com/makehumancommunity/makehuman.git mh
  git -C mh sparse-checkout set --no-cone /LICENSE.ASSETS.md /makehuman/data/3dobjs /makehuman/data/rigs \
      /makehuman/data/targets/macrodetails /makehuman/data/eyes
  curl -LO https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip
  curl -LO https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task

with the venv from faces.py plus pyfqmr. Output goes to src/residents:
residents.bin, residents.json and two WebP atlases. From the repository root:

  qa-output/ART_14/venv/bin/python tools/residents/bake.py \
      qa-output/ART_14/src/mh/makehuman/data qa-output/ART_14/src/sys qa-output/ART_14/faces src/residents

face_landmarker.task is read from beside the faces folder. Coordinates:
metres, Y up, the body faces -Z (MakeHuman faces +Z, so x and z flip), every
body scaled to 1.75 m with the soles at y = 0. Runtime scales it to the
resident's stature.
"""
import json, os, sys, struct, warnings
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
import mh
import atlas as A
import facemap
from simplify import simplify, compact
warnings.filterwarnings('ignore')

STATURE = 1.75
K = 16            # body shape components
SAMPLES = 900     # random bodies used to fit the components
BONES = ['root', 'hips', 'chest', 'head'] + [f'{part}{side}' for side in ('L', 'R') for part in ('thigh', 'shin', 'foot', 'arm', 'elbow')]
# MakeHuman .L is the character's left (+x there, -x here), drawn as limb s = -1 at runtime.
SIDE = {'.L': 'L', '.R': 'R'}
OUTFITS = ['male_casualsuit02', 'male_casualsuit03', 'male_casualsuit04', 'male_casualsuit05', 'male_casualsuit06',
           'male_worksuit01', 'male_elegantsuit01', 'female_casualsuit01', 'female_casualsuit02',
           'female_elegantsuit01', 'female_sportsuit01']
SHOES = ['shoes01', 'shoes02', 'shoes03', 'shoes04', 'shoes05', 'shoes06']
HATS = ['fedora01']
HAIR = ['short01', 'short02', 'short03', 'short04', 'long01', 'ponytail01', 'braid01', 'afro01']

def our(v):
    """MakeHuman decimetres to metres here, turned to face -Z."""
    return v * np.array([-.1, .1, -.1])

def bone_of(name, rig):
    """Our bone for a MakeHuman bone, following parents until one maps."""
    while name:
        side = SIDE.get(name[-2:], '')
        base = name[:-2] if side else name
        if base in ('root', 'pelvis', 'spine05'): return 'hips'
        if base in ('spine04',): return 'hips'
        if base.startswith('spine') or base in ('clavicle', 'shoulder01', 'breast'): return 'chest'
        if base.startswith('neck') or base == 'head': return 'head'
        if base.startswith('upperarm'): return 'arm' + side
        if base.startswith('lowerarm') or base in ('wrist',) or base.startswith('finger') or base.startswith('metacarpal'): return 'elbow' + side
        if base.startswith('upperleg'): return 'thigh' + side
        if base.startswith('lowerleg'): return 'shin' + side
        if base in ('foot',) or base.startswith('toe'): return 'foot' + side
        name = rig['bones'][name]['parent']
    return 'head'

def sample_params(rng):
    sex = float(rng.random() < .5)
    e = rng.dirichlet([2.2, 2.6, .9])  # asian (Andean), caucasian, african
    return dict(gender=sex, age=rng.uniform(.42, .98), muscle=rng.uniform(.2, .85), weight=rng.uniform(0, 1),
                height=rng.uniform(.3, .7), proportions=rng.uniform(.3, .85), asian=e[0], caucasian=e[1], african=e[2])

PARAMS = ['gender', 'age', 'muscle', 'weight', 'height', 'proportions', 'asian', 'african']
def features(x):
    """Quadratic features of the parameters (caucasian is 1 - asian - african)."""
    x = np.atleast_2d(x); cols = [np.ones(len(x))] + [x[:, i] for i in range(x.shape[1])]
    for i in range(x.shape[1]):
        for j in range(i, x.shape[1]): cols.append(x[:, i] * x[:, j])
    return np.stack(cols, 1)

class Writer:
    def __init__(self): self.buf = bytearray(); self.sections = {}
    def add(self, name, array, dtype):
        a = np.ascontiguousarray(np.asarray(array).astype(dtype))
        while len(self.buf) % 4: self.buf.append(0)
        self.sections[name] = [len(self.buf), int(a.size), np.dtype(dtype).name]
        self.buf += a.tobytes()

def islands(faces):
    """Connected components of faces sharing a vertex."""
    parent = {}
    def find(a):
        while parent.setdefault(a, a) != a:
            parent[a] = parent[parent[a]]; a = parent[a]
        return a
    for f in faces:
        for c in f[1:]: parent[find(f[0])] = find(c)
    return [find(f[0]) for f in faces]

def triangulate(face):
    return [face[:3]] + ([[face[0], face[2], face[3]]] if len(face) == 4 else [])

def main(data_dir, sys_dir, faces_dir, out_dir):
    os.makedirs(out_dir, exist_ok=True)
    data = mh.Data(data_dir); obj = data.obj
    rig = json.load(open(os.path.join(data_dir, 'rigs/default.mhskel')))
    weights = json.load(open(os.path.join(data_dir, 'rigs/default_weights.mhw')))['weights']
    body_faces = [obj['f'][i] for i in obj['groups']['body']]
    body_verts = sorted({c[0] for f in body_faces for c in f})

    # Proxies (clothes, hair, eyes) fitted to the base mesh.
    assets = []
    for kind, names, folder in (('outfit', OUTFITS, 'clothes'), ('shoes', SHOES, 'clothes'), ('hat', HATS, 'clothes'),
                                ('hair', HAIR, 'hair')):
        for name in names:
            d = os.path.join(sys_dir, folder, name)
            proxy = mh.read_proxy(os.path.join(d, name + '.mhclo'))
            assets.append(dict(kind=kind, name=name, dir=d, proxy=proxy,
                               obj=mh.read_obj(os.path.join(d, proxy['head']['obj_file'][0][0]))))
    eyes_dir = os.path.join(data_dir, 'eyes/high-poly')
    assets.append(dict(kind='eyes', name='eyes', dir=eyes_dir, proxy=mh.read_proxy(os.path.join(eyes_dir, 'high-poly.mhclo')),
                       obj=mh.read_obj(os.path.join(eyes_dir, 'high-poly.obj'))))

    # Joints used by the runtime skeleton.
    joint_names = {'hipL': 'upperleg01.L____head', 'hipR': 'upperleg01.R____head', 'kneeL': 'lowerleg01.L____head',
                   'kneeR': 'lowerleg01.R____head', 'ankleL': 'foot.L____head', 'ankleR': 'foot.R____head',
                   'shoulderL': 'upperarm01.L____head', 'shoulderR': 'upperarm01.R____head',
                   'elbowL': 'lowerarm01.L____head', 'elbowR': 'lowerarm01.R____head', 'wristL': 'wrist.L____head',
                   'wristR': 'wrist.R____head', 'waist': 'spine04____head', 'neck': 'neck01____head',
                   'eyeL': 'eye.L____head', 'eyeR': 'eye.R____head', 'crown': 'head____tail'}
    used = set(body_verts)
    for a in assets:
        used |= {i for r in a['proxy']['refs'] for i in r[0]}
        for key in ('x_scale', 'y_scale', 'z_scale'):
            if key in a['proxy']['head']: used |= {int(a['proxy']['head'][key][0][0]), int(a['proxy']['head'][key][0][1])}
    for j in joint_names.values(): used |= set(rig['joints'][j])
    used = np.array(sorted(used)); slot = -np.ones(len(obj['v']), int); slot[used] = np.arange(len(used))
    print('used vertices', len(used))

    # Body shape model: principal components of normalised random bodies,
    # with a quadratic map from parameters to component weights.
    rng = np.random.default_rng(14)
    X, P = [], []
    for _ in range(SAMPLES):
        p = sample_params(rng); v = mh.body(data, p)
        y0 = v[body_verts, 1].min(); h = v[body_verts, 1].max() - y0
        v = our((v - [0, y0, 0]) * (STATURE / h * 10))
        X.append(v[used].ravel()); P.append([p[k] for k in PARAMS])
    X = np.array(X, np.float64); P = np.array(P)
    mean = X.mean(0)
    _, s, Vt = np.linalg.svd(X - mean, full_matrices=False)
    basis = Vt[:K]; C = (X - mean) @ basis.T
    F = features(P); W, *_ = np.linalg.lstsq(F, C, rcond=None)
    R = F @ W @ basis + mean
    err = np.linalg.norm((R - X).reshape(len(X), -1, 3), axis=2)
    print(f'shape error mean {err.mean()*1000:.1f} mm, worst {err.max()*1000:.1f} mm')
    scale = np.abs(basis).max(1) / 32767
    out = Writer()
    out.add('mean', mean, np.float32)
    out.add('basis', np.round(basis / scale[:, None]), np.int16)
    out.add('basisScale', scale, np.float32)
    out.add('map', W, np.float32)

    # Skin weights per used vertex, folded into our bones.
    acc = np.zeros((len(obj['v']), len(BONES)))
    for bone, rows in weights.items():
        b = BONES.index(bone_of(bone, rig))
        for i, w in rows: acc[i, b] += w
    acc = acc[used]; missing = acc.sum(1) == 0
    if missing.any():
        # Helper vertices without weights take the nearest weighted vertex.
        pts = mean.reshape(-1, 3); have = np.where(~missing)[0]
        for i in np.where(missing)[0]:
            acc[i] = acc[have[np.argmin(((pts[have] - pts[i]) ** 2).sum(1))]]
    order = np.argsort(-acc, 1)[:, :4]; top = np.take_along_axis(acc, order, 1)
    top /= top.sum(1, keepdims=True)
    q = np.round(top * 255).astype(int); q[:, 0] += 255 - q.sum(1)
    out.add('skinIndex', order, np.uint8); out.add('skinWeight', q, np.uint8)

    joints = {}
    for key, j in joint_names.items():
        joints[key] = [int(slot[i]) for i in rig['joints'][j]]

    # Body render mesh. Head faces form their own group with face-atlas uv.
    mean_v = mean.reshape(-1, 3)
    # The head group: faces whose vertices all follow the head bone (the
    # head and the upper neck); they take the face atlas.
    head_bone = BONES.index('head')
    head_vert = np.zeros(len(obj['v']), bool); head_vert[used] = acc[:, head_bone] >= .5
    is_head = [all(head_vert[c[0]] for c in f) for f in body_faces]
    head_faces = [f for f, h in zip(body_faces, is_head) if h]
    rest_faces = [f for f, h in zip(body_faces, is_head) if not h]
    head_set = {c[0] for f in head_faces for c in f}
    geometry = dict(head=head_faces, body=rest_faces)
    rects = A.layout(OUTFITS, HAIR, SHOES, HATS)
    manifest = dict(version=1, stature=STATURE, bones=BONES, params=PARAMS, k=K, used=int(len(used)), joints=joints,
                    assets=[], parts={})
    # Head uv: angle around the vertical axis through the skull and height,
    # stretched so the face takes most of the tile. Seam at the back.
    hv = mean_v[[slot[i] for i in head_set]]
    centre = np.array([0, 0, (hv[:, 2].min() + hv[:, 2].max()) / 2]); y_lo, y_hi = hv[:, 1].min(), hv[:, 1].max()
    eye_y = mean_v[joints['eyeL']].mean(0)[1]
    def head_uv(p):
        theta = np.arctan2(p[..., 0] - centre[0], -(p[..., 2] - centre[2]))  # 0 at the front
        t = np.abs(theta) / np.pi
        u = .5 + .5 * np.sign(theta) * (t * (2 - t) * .85 + .15 * t) * .96
        y = (p[..., 1] - y_lo) / (y_hi - y_lo)
        e = (eye_y - y_lo) / (y_hi - y_lo)
        # Piecewise: neck and chin below, the face band, the crown above.
        v = np.interp(y, [0, e - .28, e + .14, 1], [0, .18, .86, 1])
        return np.stack([u, v], -1)
    manifest['headUv'] = dict(centre=centre.tolist(), y=[float(y_lo), float(y_hi)], eye=float(eye_y))
    for part, faces in geometry.items():
        key = {}; pos, uv, tris = [], [], []
        for f in faces:
            corner = []
            for vi, ti in f:
                k = (vi, ti if part == 'body' else -1)
                if k not in key:
                    key[k] = len(pos); pos.append(slot[vi])
                    uv.append(obj['vt'][ti] if part == 'body' else head_uv(mean_v[slot[vi]]))
                corner.append(key[k])
            # Head faces across the back seam take the wrapped side.
            tris += triangulate(corner)
        uv = np.array(uv)
        if part == 'head':
            tris, uv = fix_seam(tris, pos, uv)
            pts = mean_v[pos]
            head_part = dict(centre_z=centre[2], points=pts, normals=normals(pts, np.array(tris), np.array(pos)), uv=uv, tris=np.array(tris))
        else:
            uv = A.to_atlas(uv, rects['skin'])
            skin_uv = uv
            # The body under the clothes and the hands need less detail than the face.
            tris = simplify(mean_v, np.array(tris), pos, uv, len(tris) * .6)
            keep, tris = compact(tris, len(pos)); pos = list(np.array(pos)[keep]); uv = uv[keep]
        out.add(part + '.pos', pos, np.uint16); out.add(part + '.uv', np.clip(uv, 0, 1) * 65535, np.uint16)
        out.add(part + '.tri', np.array(tris), np.uint16 if len(pos) < 65536 else np.uint32)
        manifest['parts'][part] = dict(verts=len(pos), tris=len(tris))
        print(part, len(pos), 'verts', len(tris), 'tris')

    # Proxies: three reference vertices, weights and offset per position.
    for a in assets:
        p = a['proxy']; o = a['obj']
        refs = np.array([slot[r[0]] for r in p['refs']]); w = np.array([r[1] for r in p['refs']])
        off = np.array([r[2] for r in p['refs']]) * [-1, 1, -1]
        sc = []
        for axis, k in enumerate(('x_scale', 'y_scale', 'z_scale')):
            if k in p['head']:
                i, j, den = p['head'][k][0]; sc.append([int(slot[int(i)]), int(slot[int(j)]), float(den)])
            else: sc.append([0, 0, 0])
        # MakeHuman scales each offset by (span between two vertices) / den.
        # Positions here are the MakeHuman ones times a uniform factor, so the
        # same ratio on them gives the offset already in metres.
        key = {}; pos, uv, tris = [], [], []
        faces = o['f']
        for f in faces:
            corner = []
            for vi, ti in f:
                if (vi, ti) not in key:
                    key[(vi, ti)] = len(pos); pos.append(vi); uv.append(o['vt'][ti] if ti >= 0 else [0, 0])
                corner.append(key[(vi, ti)])
            tris += triangulate(corner)
        uv = np.array(uv); a['raw_uv'] = uv; a['pos'] = pos; a['tris'] = np.array(tris)
        if a['kind'] == 'eyes':
            # Eyes show the photograph through the lids: same uv as the face.
            fit = (mean_v[refs] * w[..., None]).sum(1) + off * [abs(mean_v[s[0], ax] - mean_v[s[1], ax]) / s[2] if s[2] else 1 for ax, s in enumerate(sc)]
            uv = head_uv(fit[pos])
            eye_part = dict(points=fit[pos], normals=normals(fit[pos], np.array(tris), np.array(pos)), uv=uv, tris=np.array(tris))
        else:
            uv = A.to_atlas(uv, rects[a['name']])
        a['uv'] = uv
        region = np.zeros(len(pos), np.uint8)
        if a['kind'] == 'outfit':
            # Tops and bottoms by connected piece and height of the reference body.
            comp = islands([[c[0] for c in f] for f in faces]); root_of = {}
            for f, r in zip(faces, comp):
                for c in f: root_of[c[0]] = r
            fit = (mean_v[refs] * w[..., None]).sum(1)
            hip_y = mean_v[joints['hipL']].mean(0)[1]
            by_root = {}
            for vi, r in root_of.items(): by_root.setdefault(r, []).append(fit[vi, 1])
            # A piece reaching above the waist is a top; skirts and trousers end there.
            top = {r: max(ys) > hip_y + .3 for r, ys in by_root.items()}
            region = np.array([0 if top[root_of[vi]] else 1 for vi in pos], np.uint8)
            # Shirt and blouse hems lie over the waistband: lift them 6 mm
            # outward so the skirt or trousers never show through.
            for vi, r in root_of.items():
                if top[r] and fit[vi, 1] < hip_y + .14:
                    d = np.array([fit[vi, 0], 0, fit[vi, 2] - mean_v[joints['hipL']].mean(0)[2]])
                    n = np.linalg.norm(d)
                    if n > 1e-6: off[vi] += d / n * .06
        # Hair cards are thin alpha strips that simplification tears apart.
        if a['kind'] in ('outfit', 'shoes'):
            fit = (mean_v[refs] * w[..., None]).sum(1) + off * [abs(mean_v[s[0], ax] - mean_v[s[1], ax]) / s[2] if s[2] else 1 for ax, s in enumerate(sc)]
            target = len(tris) * .5 if a['kind'] == 'shoes' else max(2500, min(len(tris) * .55, 6000))
            before = len(tris)
            tris = simplify(fit, np.array(tris), pos, uv, target)
            keep, tris = compact(tris, len(pos))
            pos = np.array(pos)[keep]; uv = uv[keep]; region = region[keep]; a['uv'] = uv; a['region'] = region
            # Keep only the referenced positions.
            used_pos = np.unique(pos); remap = -np.ones(len(refs), int); remap[used_pos] = np.arange(len(used_pos))
            refs, w, off, pos = refs[used_pos], w[used_pos], off[used_pos], remap[pos]
            print('  simplified', a['name'], before, '->', len(tris))
        name = a['name']
        out.add(name + '.ref', refs, np.uint16); out.add(name + '.w', np.round(w * 4096), np.int16)
        out.add(name + '.off', np.round(off * 1e4), np.int16)
        a['region'] = region; a['uv'] = uv
        out.add(name + '.pos', pos, np.uint16); out.add(name + '.uv', np.clip(uv, 0, 1) * 65535, np.uint16)
        out.add(name + '.tri', np.array(tris), np.uint16); out.add(name + '.region', region, np.uint8)
        delete = sorted({int(slot[i]) for i in p['delete'] if slot[i] >= 0})
        out.add(name + '.delete', delete, np.uint16)
        manifest['assets'].append(dict(name=name, kind=a['kind'], positions=len(refs), verts=len(pos), tris=len(tris),
                                       scale=sc, tags=[t[0].lower() for t in p['head'].get('tag', []) if t]))
        print(a['kind'], name, len(refs), 'positions', len(tris), 'tris', 'delete', len(delete))

    # Atlas and the mean luminance of every tinted region, so runtime tints
    # can be given as target colours.
    image = A.build(sys_dir, assets, rects, os.path.join(sys_dir, 'skins/middleage_asian_male/middleage_lightskinned_male_diffuse2.png'),
                    os.path.join(out_dir, 'clothes.webp'), os.path.dirname(faces_dir.rstrip('/')))
    for a in assets:
        if a['kind'] in ('outfit', 'hair'): A.normalise(image, rects[a['name']], a['uv'])
    A.save(image, os.path.join(out_dir, 'clothes.webp'))
    for a, m in zip(assets, manifest['assets']):
        if a['kind'] in ('outfit', 'hair'):
            m['lum'] = [float(A.mean_at(image, a['uv'][a['region'] == r]).mean()) if (a['region'] == r).any() else 1.0 for r in (0, 1)]
    manifest['skinColour'] = A.mean_at(image, skin_uv).tolist()
    # Faces: MakeHuman head render with its own uv for the landmark pass.
    hv = sorted({c[0] for f in head_faces for c in f}); hslot = {v: i for i, v in enumerate(hv)}
    corners, cuv, ctri = [], [], []
    for f in head_faces:
        ids = []
        for vi, ti in f:
            ids.append(len(corners)); corners.append(mean_v[slot[vi]]); cuv.append(obj['vt'][ti])
        ctri += triangulate(ids)
    skin_png = os.path.join(sys_dir, 'skins/young_caucasian_male/young_lightskinned_male_diffuse.png')
    from PIL import Image
    eye = next(a for a in assets if a['kind'] == 'eyes')
    iris = np.array(Image.open(os.path.join(data_dir, 'eyes/materials/brown_eye.png')).convert('RGB'))
    # The atlas and the skin share triangles, but the skin has extra UV seams.
    head_part["skin_uv"] = np.array(cuv)[np.array(ctri)]
    render = [(np.array(corners), np.array(ctri), np.array(cuv), np.array(Image.open(skin_png).convert('RGB'))),
              # The clear cornea shell maps to a corner of the eye texture: leave it out.
              (eye_part['points'], eye['tris'][~((eye['raw_uv'][eye['tris']][..., 0] > .8) & (eye['raw_uv'][eye['tris']][..., 1] < .2)).any(1)],
               eye['raw_uv'], iris)]
    debug = os.path.join(os.path.dirname(faces_dir.rstrip('/')), 'facemap'); os.makedirs(debug, exist_ok=True)
    manifest['faces'] = facemap.build(faces_dir, os.path.join(os.path.dirname(faces_dir.rstrip('/')), 'face_landmarker.task'),
                                      head_part, eye_part, render, os.path.join(out_dir, 'faces.webp'), debug)
    print('faces', len(manifest['faces']))
    # The PCA fit is adult only. Keep two school-age bodies from the
    # MakeHuman child targets, with the identical joint and proxy indices.
    for sex in (0, 1):
        child = mh.body(data, dict(gender=sex, age=.1875, muscle=.4, weight=.48, height=.5,
                                   proportions=.5, asian=.55, caucasian=.45, african=0))
        y = child[body_verts, 1]
        child = our((child - [0, y.min(), 0]) * (STATURE / np.ptp(y) * 10))
        out.add('child' + str(sex), np.round(child[used] * 16000), np.int16)
    manifest['sections'] = out.sections
    open(os.path.join(out_dir, 'residents.bin'), 'wb').write(out.buf)
    json.dump(manifest, open(os.path.join(out_dir, 'residents.json'), 'w'), separators=(',', ':'))
    np.savez(os.path.join(os.path.dirname(faces_dir.rstrip('/')), 'bake.npz'), mean=mean, used=used,
             head_faces=np.array([[c[0] for c in f] for f in head_faces]))
    print('bytes', len(out.buf))

def normals(points, tris, pos):
    """Smooth normals shared by render vertices on the same base vertex."""
    a, b, c = points[tris[:, 0]], points[tris[:, 1]], points[tris[:, 2]]
    fn = np.cross(b - a, c - a)
    acc = {}
    n = np.zeros_like(points)
    for k in range(3):
        np.add.at(n, tris[:, k], fn)
    # Merge across uv seams.
    by = {}
    for i, p in enumerate(pos): by.setdefault(int(p), []).append(i)
    for ids in by.values():
        if len(ids) > 1: n[ids] = n[ids].sum(0)
    return n / np.maximum(1e-12, np.linalg.norm(n, axis=1, keepdims=True))

def fix_seam(tris, pos, uv):
    """Triangles across the u = 0/1 seam at the back of the head get
    duplicated corners pinned to the high side, hidden under hair."""
    extra, out = [], []
    for t in tris:
        us = uv[t, 0]
        if us.max() - us.min() > .5:
            t = list(t)
            for k in range(3):
                if uv[t[k], 0] < .5:
                    pos.append(pos[t[k]]); extra.append([us.max(), uv[t[k], 1]]); t[k] = len(pos) - 1
        out.append(t)
    return out, (np.vstack([uv, extra]) if extra else uv)

if __name__ == '__main__':
    main(*sys.argv[1:5])
