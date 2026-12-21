"""Measure and draw the GEN_38 comparison from extract.py and control.mjs output.

  python tools/generative/bodies/study.py OUT EVIDENCE

Four arms share clothes, camera, stature and poses:
  control       shipped 16-component body on the 14-bone resident rig
  makehuman     uncompressed CC0 MakeHuman body on the same rig (no Anny)
  anny          Anny body on the same rig
  anny-native   Anny body and skin weights on Anny's own 104 bones
"""
import gzip, hashlib, json, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.spatial import cKDTree

HERE = Path(__file__).resolve().parent; ROOT = HERE.parents[2]
STUDY = json.loads((HERE / 'study.json').read_text())
MANIFEST = json.loads((ROOT / 'src/residents/residents.json').read_text())
BONES = MANIFEST['bones']
ARMS = ('control', 'makehuman', 'anny', 'anny-native')
RAW = (ROOT / 'src/residents/residents.bin').read_bytes()

def section(name):
    o, n, t = MANIFEST['sections'][name]; return np.frombuffer(RAW, t, n, o)

# ── Rigs ──

def matrices(flat): return np.array(flat).reshape(-1, 4, 4).transpose(0, 2, 1)

def deltas(rest, posed): return matrices(posed) @ np.linalg.inv(matrices(rest))

def rotation(m):
    u, _, vt = np.linalg.svd(m); d = np.sign(np.linalg.det(u @ vt))
    return u @ np.diag([1, 1, d]) @ vt

def between(a, b, t):
    """Rotation a fraction t of the way from a to b."""
    r = rotation(b @ a.T); angle = np.arccos(np.clip((np.trace(r) - 1) / 2, -1, 1))
    if angle < 1e-7: return a
    w = np.array([r[2, 1] - r[1, 2], r[0, 2] - r[2, 0], r[1, 0] - r[0, 1]]) / (2 * np.sin(angle))
    k = np.array([[0, -w[2], w[1]], [w[2], 0, -w[0]], [-w[1], w[0], 0]]) ; x = angle * t
    return (np.eye(3) + np.sin(x) * k + (1 - np.cos(x)) * k @ k) @ a

def native_turns(labels, d):
    """Spread the 14 resident rotations over Anny's bones.

    The runtime bends the trunk, neck and shoulder at one joint each. Anny has
    three to four, so the bend is shared. The fractions are authored for this
    study, not supplied by Anny.
    """
    r = {n: rotation(d[i][:3, :3]) for i, n in enumerate(BONES)}
    out = []
    for name in labels:
        side = {'.L': 'L', '.R': 'R'}.get(name[-2:], ''); base = name[:-2] if side else name
        if base in ('root', 'pelvis', 'spine05'): m = r['hips']
        elif base == 'spine04': m = between(r['hips'], r['chest'], 1 / 3)
        elif base == 'spine03': m = between(r['hips'], r['chest'], 2 / 3)
        elif base in ('spine02', 'spine01'): m = r['chest']
        elif base == 'clavicle': m = between(r['chest'], r['arm' + side], .1)
        elif base == 'shoulder01': m = between(r['chest'], r['arm' + side], .25)
        elif base.startswith('neck'): m = between(r['chest'], r['head'], int(base[-1]) / 4)
        elif base in ('head', 'eye'): m = r['head']
        elif base.startswith('upperarm'): m = r['arm' + side]
        elif base.startswith(('lowerarm', 'wrist', 'finger', 'metacarpal')): m = r['elbow' + side]
        elif base.startswith('upperleg'): m = r['thigh' + side]
        elif base.startswith('lowerleg'): m = r['shin' + side]
        elif base.startswith(('foot', 'toe')): m = r['foot' + side]
        else: raise ValueError('unmapped Anny bone ' + name)
        out.append(m)
    return np.array(out)

def chain(turns, heads, parents, root):
    """World transforms of a bone tree from world rotations. root moves the first bone."""
    pos = np.zeros_like(heads); out = np.zeros((len(heads), 4, 4)); out[:, 3, 3] = 1
    for i, p in enumerate(parents):
        pos[i] = root if p < 0 else pos[p] + turns[p] @ (heads[i] - heads[p])
        out[i, :3, :3] = turns[i]; out[i, :3, 3] = pos[i] - turns[i] @ heads[i]
    return out

def skin(v, dense, m):
    blend = np.einsum('vb,bij->vij', dense, m[:, :3])
    return np.einsum('vij,vj->vi', blend[..., :3], v) + blend[..., 3]

def dense(index, weight, count):
    out = np.zeros((len(index), count)); np.add.at(out, (np.arange(len(index))[:, None], index), weight)
    return out / out.sum(1, keepdims=True)

# ── Measurements ──

def edges_of(tri): return np.unique(np.sort(np.concatenate([tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]]), 1), axis=0)

def bend(rest, posed, tri, centre_rest, centre_posed, radius):
    """Edge stretch, collapsed triangles and enclosed volume around one joint."""
    near = np.linalg.norm(rest - centre_rest, axis=1) < radius
    t = tri[near[tri].all(1)]; e = edges_of(t)
    length = lambda v: np.linalg.norm(v[e[:, 0]] - v[e[:, 1]], axis=1)
    area = lambda v: np.linalg.norm(np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]), axis=1)
    def cone(v, c): a = v[t] - c; return np.linalg.det(a).sum() / 6
    ratio = length(posed) / np.maximum(length(rest), 1e-9)
    return {'stretchP99': float(np.percentile(ratio, 99)), 'squashP1': float(np.percentile(ratio, 1)),
            'collapsedPct': float((area(posed) < .25 * area(rest)).mean() * 100),
            'volume': float(cone(posed, centre_posed) / cone(rest, centre_rest))}

def nearest(points, v, tri, k=16):
    """Signed distance from points to a mesh: positive outside, by interpolated normals."""
    a, b, c = v[tri[:, 0]], v[tri[:, 1]], v[tri[:, 2]]
    fn = np.cross(b - a, c - a); vn = np.zeros_like(v)
    for i in range(3): np.add.at(vn, tri[:, i], fn)
    vn /= np.maximum(np.linalg.norm(vn, axis=1, keepdims=True), 1e-12)
    _, near = cKDTree((a + b + c) / 3).query(points, k)
    p = points[:, None]; A, B, C = a[near], b[near], c[near]
    ab, ac, ap = B - A, C - A, p - A
    dot = lambda x, y: (x * y).sum(-1)
    d00, d01, d11, d20, d21 = dot(ab, ab), dot(ab, ac), dot(ac, ac), dot(ap, ab), dot(ap, ac)
    den = np.maximum(d00 * d11 - d01 * d01, 1e-18)
    s, t = (d11 * d20 - d01 * d21) / den, (d00 * d21 - d01 * d20) / den
    inside = (s >= 0) & (t >= 0) & (s + t <= 1)
    options = [(s, t)]
    e1 = np.clip(d20 / np.maximum(d00, 1e-18), 0, 1); options.append((e1, 0 * e1))
    e2 = np.clip(d21 / np.maximum(d11, 1e-18), 0, 1); options.append((0 * e2, e2))
    bc, bp = C - B, p - B; e3 = np.clip(dot(bc, bp) / np.maximum(dot(bc, bc), 1e-18), 0, 1); options.append((1 - e3, e3))
    best = np.full(len(points), np.inf); sign = np.ones(len(points)); rows = np.arange(len(points))
    for i, (u, w) in enumerate(options):
        q = A + u[..., None] * ab + w[..., None] * ac; dist = np.linalg.norm(p - q, axis=-1)
        if i == 0: dist = np.where(inside, dist, np.inf)
        j = dist.argmin(1); d = dist[rows, j]; hit = d < best
        f = tri[near[rows, j]]; uu, ww = u[rows, j][:, None], w[rows, j][:, None]
        n = vn[f[:, 0]] * (1 - uu - ww) + vn[f[:, 1]] * uu + vn[f[:, 2]] * ww
        g = np.sign(dot(points - q[rows, j], n)); best = np.where(hit, d, best); sign = np.where(hit, np.where(g == 0, 1, g), sign)
    return best * sign

# ── Drawing: an orthographic z-buffer, so no browser is involved ──

def raster(v, tri, view, centre, span, size):
    """Nearest triangle per pixel. view 'front' looks along +Z at the face, 'side' from the right."""
    w, h = size; scale = h / span
    x, depth = (-v[:, 0], v[:, 2]) if view == 'front' else (v[:, 2], v[:, 0]) if view == 'side' else (.7071 * (v[:, 2] - v[:, 0]), .7071 * (v[:, 0] + v[:, 2]))
    if view == 'front': cx = -centre[0]
    elif view == 'side': cx = centre[2]
    else: cx = .7071 * (centre[2] - centre[0])
    px = np.stack([(x - cx) * scale + w / 2, h / 2 - (v[:, 1] - centre[1]) * scale], 1)
    a, b, c = px[tri[:, 0]], px[tri[:, 1]], px[tri[:, 2]]
    lo = np.floor(np.minimum(np.minimum(a, b), c)).astype(int); hi = np.ceil(np.maximum(np.maximum(a, b), c)).astype(int)
    lo = np.clip(lo, 0, [w, h]); hi = np.clip(hi, 0, [w, h]); n = np.maximum(hi - lo, 0); count = n[:, 0] * n[:, 1]
    who = np.repeat(np.arange(len(tri)), count); k = np.arange(count.sum()) - np.repeat(np.cumsum(count) - count, count)
    gx, gy = lo[who, 0] + k % np.maximum(n[who, 0], 1), lo[who, 1] + k // np.maximum(n[who, 0], 1)
    cross = lambda p, q, x, y: (q[who, 0] - p[who, 0]) * (y - p[who, 1]) - (q[who, 1] - p[who, 1]) * (x - p[who, 0])
    qx, qy = gx + .5, gy + .5; w0, w1, w2 = cross(b, c, qx, qy), cross(c, a, qx, qy), cross(a, b, qx, qy); s = w0 + w1 + w2
    ok = (np.abs(s) > 1e-9) & (w0 * s >= 0) & (w1 * s >= 0) & (w2 * s >= 0)
    who, gx, gy, w0, w1, w2, s = (q[ok] for q in (who, gx, gy, w0, w1, w2, s))
    f = tri[who]; z = (w0 * depth[f[:, 0]] + w1 * depth[f[:, 1]] + w2 * depth[f[:, 2]]) / s
    face = np.full((h, w), -1); best = np.full((h, w), np.inf); order = np.argsort(-z, kind='stable')
    face[gy[order], gx[order]] = who[order]; best[gy[order], gx[order]] = z[order]
    return face, best

COLOUR = np.array([[196, 148, 118], [196, 148, 118], [240, 240, 240], [74, 116, 160], [60, 52, 48], [44, 34, 28]])
def shade(v, tri, part, view, centre, span, size):
    face, _ = raster(v, tri, view, centre, span, size)
    n = np.cross(v[tri[:, 1]] - v[tri[:, 0]], v[tri[:, 2]] - v[tri[:, 0]]); vn = np.zeros_like(v)
    for i in range(3): np.add.at(vn, tri[:, i], n)
    n = vn[tri].sum(1); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
    light = {'front': [-.35, .5, -.8], 'side': [-.8, .5, -.35], 'three': [-.45, .5, -.75]}[view]; light = np.array(light) / np.linalg.norm(light)
    lit = .35 + .65 * np.clip(np.abs(n @ light), 0, 1)
    image = np.full((*face.shape, 3), 232.); hit = face >= 0
    image[hit] = COLOUR[part[tri[face[hit], 0]]] * lit[face[hit], None]
    return Image.fromarray(image.astype(np.uint8))

# ── Study ──

def load(out):
    out = Path(out); npz = np.load(out / 'bodies.npz'); control = json.loads((out / 'control.json').read_text())
    labels = json.loads((out / 'extract.json').read_text())['bones']; r = STUDY['resident']
    names = ['head', 'body', 'eyes', r['outfit'], r['shoes'], r['hair']]
    n_bones, slots = len(labels), MANIFEST['used']
    si, sw = section('skinIndex').reshape(-1, 4), section('skinWeight').reshape(-1, 4) / 255
    folded = dense(si, sw, len(BONES)); native = dense(npz['indices'].astype(int), npz['weights'].astype(float), n_bones)[npz['used']]
    part, blend, order = [], [], []
    for i, n in enumerate(names):
        pos = section(n + '.pos').astype(int)
        if n in ('head', 'body'): b = native[pos]
        else:
            ref, w = section(n + '.ref').reshape(-1, 3).astype(int), np.abs(section(n + '.w').reshape(-1, 3).astype(float))
            b = np.einsum('pr,prb->pb', w, native[ref]); b = (b / np.maximum(b.sum(1, keepdims=True), 1e-9))[pos]
        part.append(np.full(len(pos), i)); blend.append(b)
        order.append(pos)
    return dict(out=out, npz=npz, control=control, labels=labels, folded=folded, native=native, part=np.concatenate(part), blend=np.concatenate(blend), position=np.concatenate(order),
                index=np.fromfile(out / 'render.index', np.uint32).reshape(-1, 3).astype(int), tri=npz['triangles'],
                render=dense(np.fromfile(out / 'render.skinIndex', np.uint8).reshape(-1, 4).astype(int), np.fromfile(out / 'render.skinWeight', np.float32).reshape(-1, 4).astype(float), len(BONES)))

def pose(s, item, arm, name):
    """Posed body slots and render vertices, 1.75 m frame, plus the joint mover."""
    d = deltas(item['rest'], item['poses'][name]) if name != 'rest' else np.repeat(np.eye(4)[None], len(BONES), 0)
    body = np.fromfile(s['out'] / (item['name'] + '.body'), np.float32).reshape(-1, 3).astype(float)
    mesh = np.fromfile(s['out'] / (item['name'] + '.pos'), np.float32).reshape(-1, 3).astype(float)
    if arm != 'anny-native': return body, mesh, skin(body, s['folded'], d), skin(mesh, s['render'], d), d
    heads = s['npz'][item['name'] + '-heads'].astype(float); parents = [int(p) if p >= 0 else -1 for p in s['npz']['parents']]; parents[0] = -1
    hips = d[BONES.index('hips')]; m = chain(native_turns(s['labels'], d), heads, parents, hips[:3, :3] @ heads[0] + hips[:3, 3])
    return body, mesh, skin(body, s['native'], m), skin(mesh, s['blend'], m), native_joints(s['labels'], m, d)

def native_joints(labels, m, d):
    """The 14 joint movers read from Anny's bones, so each rig is measured about its own joints."""
    d = d.copy()
    for side in 'LR':
        for ours, theirs in (('arm', 'upperarm01'), ('elbow', 'lowerarm01'), ('thigh', 'upperleg01'), ('shin', 'lowerleg01'), ('foot', 'foot')):
            d[BONES.index(ours + side)] = m[labels.index(f'{theirs}.{side}')]
    return d

REGIONS = {'shoulder': ('shoulder', 'arm', .13), 'knee': ('knee', 'shin', .13), 'hip': ('hip', 'thigh', .15)}

def measure(s, item, arm):
    k = item['stature'] / 1.75; out = {'joints': {n: (np.array(p) * k).tolist() for n, p in item['joints'].items()}}
    j = {n: np.array(p) for n, p in item['joints'].items()}; dist = lambda a, b: float(np.linalg.norm(j[a] - j[b]) / 1.75 * 100)
    out['percent'] = {'hipHeight': float((j['hipL'][1] + j['hipR'][1]) / 3.5 * 100), 'thigh': dist('hipL', 'kneeL'), 'shin': dist('kneeL', 'ankleL'), 'upperArm': dist('shoulderL', 'elbowL'),
                      'forearm': dist('elbowL', 'wristL'), 'shoulders': dist('shoulderL', 'shoulderR'), 'hips': dist('hipL', 'hipR'), 'headAboveNeck': float((1.75 - j['neck'][1]) / 1.75 * 100)}
    garment = s['part'] >= 3; clothes = np.unique(np.stack([s['part'][garment], s['position'][garment]]), axis=1, return_index=True)[1]; clothes = np.flatnonzero(garment)[clothes]; clothes = clothes[s['part'][clothes] < 5]
    out['poses'] = {}
    for name in ['rest', *item['poses']]:
        body, _, posed, mesh, d = pose(s, item, arm, name); q = {}
        if name != 'rest':
            for region, (joint, bone, radius) in REGIONS.items():
                sides = [bend(body, posed, s['tri'], j[joint + e], (d[BONES.index(bone + e)] @ [*j[joint + e], 1])[:3], radius) for e in 'LR']
                q[region] = {key: float((max if key in ('stretchP99', 'collapsedPct') else min)(x[key] for x in sides)) for key in sides[0]}
        gap = nearest(mesh[clothes], posed, s['tri']) * k * 1000
        for n, g in (('outfit', gap[s['part'][clothes] == 3]), ('shoes', gap[s['part'][clothes] == 4])):
            q[n] = {'insidePct': float((g < -2).mean() * 100), 'deepestMm': float(max(0, -g.min())), 'p99Mm': float(max(0, -np.percentile(g, 1)))}
        # Skin the player would see poking through: visible skin at most 20 mm in front of cloth.
        shown = 0
        for view in ('front', 'side'):
            part = s['part'][s['index'][:, 0]]; centre = np.array([0, .9, 0.]); size = (240, 400)
            _, skin_z = raster(mesh, s['index'][part == 1], view, centre, 2.1, size); _, cloth_z = raster(mesh, s['index'][part == 3], view, centre, 2.1, size)
            both = np.isfinite(skin_z) & np.isfinite(cloth_z); shown += int((both & (cloth_z - skin_z > 0) & (cloth_z - skin_z < .02)).sum())
        q['pokePixels'] = shown; out['poses'][name] = q
    return out

def silhouette(s, items, case):
    res = {}
    for view in ('front', 'side'):
        masks = {}
        for arm in ARMS[:3]:
            it = items[f'{case}-{arm}']; _, mesh, _, _, _ = pose(s, it, arm, 'rest'); k = it['stature'] / 1.75
            masks[arm] = raster(mesh * k, s['index'], view, np.array([0, 1.0, 0]), 2.2, (500, 1000))[0] >= 0
        a = masks['control']
        res[view] = {m: {'iou': float((a & b).sum() / (a | b).sum()), 'areaPct': float((b.sum() / a.sum() - 1) * 100)} for m, b in masks.items() if m != 'control'}
    return res

def item_for(items, case, arm): return items[f"{case}-{arm.split('-')[0]}"]

def sheet(s, items, cases, poses, path, view_of, bare=False, focus=None, span=2.05, cell=(300, 520)):
    rows = [(c, p) for c in cases for p in poses]; w, h = cell
    page = Image.new('RGB', (w * 4, (h + 18) * len(rows)), (250, 250, 250)); draw = ImageDraw.Draw(page)
    for y, (case, name) in enumerate(rows):
        for x, arm in enumerate(ARMS):
            it = item_for(items, case, arm); k = it['stature'] / 1.75; _, _, body, mesh, d = pose(s, it, arm, name)
            v, tri, part = (body, s['tri'], np.ones(len(body), int)) if bare else (mesh, s['index'], s['part'])
            centre = np.array([0, .93, 0.])
            if focus: b, joint = focus; centre = (d[BONES.index(b)] @ [*it['joints'][joint], 1])[:3] * k
            page.paste(shade(v * k, tri, part, view_of[name], centre, span, (w, h)), (x * w, y * (h + 18) + 18)); draw.text((x * w + 6, y * (h + 18) + 3), f'{arm} | {case} | {name}', fill=(20, 20, 20))
    page.save(path, quality=88)

def packed(a): return len(gzip.compress(np.ascontiguousarray(a).tobytes(), 9, mtime=0))

def sizes(s):
    from safetensors.numpy import load_file
    basis = ['mean', 'basis', 'basisScale', 'map', 'skinIndex', 'skinWeight']
    files = sorted((s['out'] / 'anny-cache').rglob('build_compact*.safetensors')); t = load_file(files[0]); used = s['npz']['used']
    shapes = t['blendshapes'][:, used]; one = np.round(s['npz']['reference-average-anny'] * 16000).astype(np.int16)
    influence = (s['npz']['weights'][used] > 0).sum(1)
    q = np.round(shapes / np.abs(shapes).max((1, 2), keepdims=True) * 32767).astype(np.int16)
    return {'controlParametric': {'raw': sum(section(n).nbytes for n in basis), 'gzip': sum(packed(section(n)) for n in basis)},
            'annyParametricInt16': {'raw': int(q.nbytes), 'gzip': packed(q), 'components': len(q)}, 'annyFixedBodyInt16': {'raw': int(one.nbytes), 'gzip': packed(one)},
            'nativeWeights8bit': {'raw': int(influence.sum() * 2), 'gzip': packed(np.stack([s['npz']['indices'][used], np.round(s['npz']['weights'][used] * 255).astype(np.uint8)]))},
            'influences': {'control': 4, 'native': int(influence.max()), 'nativeOverFourPct': float((influence > 4).mean() * 100)}, 'bones': {'control': len(BONES), 'native': len(s['labels'])},
            'boneMatrixBytesPerResident': {'control': len(BONES) * 64, 'native': len(s['labels']) * 64}}

def self_check(s):
    """Our skinning against Anny's own posed output for the same rotations."""
    z = s['npz']; w = dense(z['indices'].astype(int), z['weights'].astype(float), len(s['labels'])); parents = [int(p) for p in z['parents']]; parents[0] = -1
    m = chain(z['check-turn'], z['check-heads'], parents, z['check-heads'][0])
    return float(np.linalg.norm(skin(z['check-rest'], w, m) - z['check-posed'], axis=1).max() * 1000)

def study_case(out, case):
    s = load(out); items = {i['name']: i for i in s['control']['items']}
    return {**{arm: measure(s, item_for(items, case, arm), arm) for arm in ARMS}, 'silhouette': silhouette(s, items, case)}

def main(out, evidence):
    s = load(out); evidence = Path(evidence); evidence.mkdir(parents=True, exist_ok=True); items = {i['name']: i for i in s['control']['items']}
    cases = [f'{a}-{b}' for a in STUDY['statures'] for b in STUDY['builds']]
    result = {'schema': 1, 'nativeSkinningErrorMm': self_check(s), 'walk': s['control']['walk'], 'seat': s['control']['seat'], 'cases': {}, 'sizes': sizes(s)}
    with ProcessPoolExecutor(4) as pool: result['cases'] = dict(zip(cases, pool.map(study_case, [str(out)] * len(cases), cases)))
    result['sha256'] = {n: hashlib.sha256((s['out'] / n).read_bytes()).hexdigest() for n in ('control.json', 'extract.json')}
    (evidence / 'results.json').write_text(json.dumps(json.loads(json.dumps(result), parse_float=lambda x: round(float(x), 4)), separators=(',', ':')) + '\n')
    trio = ['short-light', 'reference-average', 'tall-heavy']
    sheet(s, items, trio, ['rest'], evidence / 'standing-front.jpg', {'rest': 'front'}, span=2.15, cell=(370, 520)); sheet(s, items, trio, ['walk2', 'sit'], evidence / 'walk-seated-side.jpg', {'walk2': 'side', 'sit': 'side'}, cell=(300, 440))
    close = dict(bare=True, span=.62, cell=(300, 300)); sheet(s, items, trio, ['sit'], evidence / 'knee-seated.jpg', {'sit': 'side'}, focus=('shinR', 'kneeR'), **close)
    sheet(s, items, trio, ['walk2'], evidence / 'shoulder-walk.jpg', {'walk2': 'three'}, focus=('armR', 'shoulderR'), **close)
    print(json.dumps({'selfCheckMm': result['nativeSkinningErrorMm'], 'sizes': result['sizes']}, indent=1))

if __name__ == '__main__':
    if len(sys.argv) != 3: raise SystemExit(__doc__)
    main(*sys.argv[1:])
